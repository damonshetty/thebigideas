import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { devMailAdapter } from './lib/devMail'
import { databasePoolConfig, readEnv } from './lib/dbPool'
import { mediaStoragePlugins } from './lib/mediaStorage'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Categories } from './collections/Categories'
import { IdeaLinks, Arguments } from './collections/Relations'
import { Ideas } from './collections/Ideas'
import { Facts, Leads } from './collections/Facts'
import { MethodVersions, Scores } from './collections/Method'
import { Votes, Comments, Submissions, Reports, FactCorrections, ModerationLog, TakedownRequests, PageHits } from './collections/People'

const dirname = path.dirname(fileURLToPath(import.meta.url))
export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' · The Big Ideas admin', robots: 'noindex, nofollow' } as any,
    components: { graphics: { Logo: '/components/AdminLogo#Logo', Icon: '/components/AdminLogo#Icon' }, beforeDashboard: ['/components/AdminLogo#Welcome'] },
  },
  collections: [Categories, Ideas, IdeaLinks, Facts, Leads, MethodVersions, Scores, Submissions, Votes, Comments, Arguments, Reports, FactCorrections, ModerationLog, TakedownRequests, PageHits, Users, Media],
  editor: lexicalEditor(),
  // Bracket access so the bundler cannot bake a build-time value into the function.
  secret: readEnv(process.env, 'PAYLOAD_SECRET'),
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  // push stays off. Migrations are applied by `npm run deploy:content` against
  // the direct or session connection, not on each serverless cold start
  // (Payload's prodMigrations option slows Vercel cold starts).
  db: postgresAdapter({ pool: databasePoolConfig(process.env), push: false, migrationDir: path.resolve(dirname, 'migrations') }),
  serverURL: readEnv(process.env, 'NEXT_PUBLIC_SITE_URL') || 'http://localhost:3210',
  sharp,
  email: devMailAdapter as any,
  plugins: mediaStoragePlugins(process.env),
})
