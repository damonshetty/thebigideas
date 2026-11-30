import { s3Storage } from '@payloadcms/storage-s3'
import type { Plugin } from 'payload'
import { readEnv } from './dbPool'

type Env = Record<string, string | undefined>

/**
 * Media uploads. Local development leaves every S3 variable unset, so this
 * returns nothing and Payload keeps writing files to app/media on disk.
 *
 * When the Supabase Storage variables are all set, uploads go to that bucket
 * through Payload's S3 adapter. Supabase Storage speaks the S3 API at
 * https://<project-ref>.storage.supabase.co/storage/v1/s3 and requires
 * forcePathStyle. The bucket stays private: Payload reads files back with
 * these server-side keys. Keys are never given to the browser.
 */
export function mediaStoragePlugins(env: Env = process.env): Plugin[] {
  const bucket = readEnv(env, 'S3_BUCKET')
  const endpoint = readEnv(env, 'S3_ENDPOINT')
  const region = readEnv(env, 'S3_REGION')
  const accessKeyId = readEnv(env, 'S3_ACCESS_KEY_ID')
  const secretAccessKey = readEnv(env, 'S3_SECRET_ACCESS_KEY')
  if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) return []
  return [
    s3Storage({
      collections: { media: true },
      bucket,
      config: {
        endpoint,
        region,
        forcePathStyle: true,
        credentials: { accessKeyId, secretAccessKey },
      },
    }),
  ]
}
