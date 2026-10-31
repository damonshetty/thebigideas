import type { MetadataRoute } from 'next'
// Private preview: block everything. Lift only when Damon says go.
export default function robots(): MetadataRoute.Robots { return { rules: [{ userAgent: '*', disallow: '/' }] } }
