import { notFound } from 'next/navigation'
import { NOT_FOUND_META } from '@/lib/seo'
// Unmatched URLs go through this route so the 404 page gets its own metadata (title, single robots tag) inside the site layout.
export const metadata = NOT_FOUND_META
export default function Missing() { notFound() }
