import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // The embedding model is a native Node addon. Leave it out of the client bundle.
  serverExternalPackages: ['@xenova/transformers', 'onnxruntime-node'],
  // Put all metadata in <head> before the body for every client (no streamed metadata). Streaming made the 404 page pick up
  // the home title and a second robots tag after hydration.
  htmlLimitedBots: /.*/,
  // Private preview: sitewide noindex header (pages, admin, API). Remove only when Damon says go.
  async rewrites() { return [{ source: '/favicon.ico', destination: '/favicon.svg' }] },
  async redirects() {
    return [['privacy', 'privacy-policy'], ['terms', 'terms-of-service'], ['cookies', 'cookie-notice'], ['guidelines', 'community-guidelines'],
      ['online-safety', 'online-safety-risk-assessment'], ['childrens-code', 'childrens-code-assessment'], ['under-18', 'young-people']]
      .map(([a, b]) => ({ source: `/legal/${a}`, destination: `/legal/${b}`, permanent: true }))
  },
  async headers() {
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }] }]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  // Ask the sources reads idea records from disk. The production build copies
  // them into ask-corpus/ (the research folder sits outside this app, and a
  // Vercel function only receives files the build traces).
  outputFileTracingIncludes: {
    '/ask': ['./ask-corpus/**/*'],
    '/ask/**/*': ['./ask-corpus/**/*'],
  },
  // onnxruntime-node ships macOS and Windows binaries as well as Linux.
  // Vercel runs Linux x64. Leaving the others in the function can push it
  // over Hobby's 250 MB limit. The Linux x64 build stays.
  outputFileTracingExcludes: {
    '/*': [
      './node_modules/onnxruntime-node/bin/napi-v3/darwin/**',
      './node_modules/onnxruntime-node/bin/napi-v3/win32/**',
      './node_modules/onnxruntime-node/bin/napi-v3/linux/arm64/**',
    ],
    '/**/*': [
      './node_modules/onnxruntime-node/bin/napi-v3/darwin/**',
      './node_modules/onnxruntime-node/bin/napi-v3/win32/**',
      './node_modules/onnxruntime-node/bin/napi-v3/linux/arm64/**',
    ],
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
