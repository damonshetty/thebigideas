import { getPayload } from 'payload'
import config from '@payload-config'
export const db = () => getPayload({ config })
export const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3210'
