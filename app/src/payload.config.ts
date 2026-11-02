import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { devMailAdapter } from './lib/devMail'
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
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL || '' }, push: false, migrationDir: path.resolve(dirname, 'migrations') }),
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3210',
  sharp,
  email: devMailAdapter as any,
  plugins: [],
})
