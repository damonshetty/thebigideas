import fs from 'node:fs/promises'
import path from 'node:path'
import { notFound } from 'next/navigation'
import { marked } from 'marked'
const DIR = path.join(process.cwd(), 'content/legal')
import { legalTitles as titles } from '@/lib/legal'
export function generateStaticParams() { return Object.keys(titles).map((slug) => ({ slug })) }
export async function generateMetadata({ params }: any) { return { title: `${titles[(await params).slug] ?? 'Legal'} (draft)` } }
export default async function Legal({ params }: any) {
  const { slug } = await params; if (!titles[slug]) notFound()
  const md = await fs.readFile(path.join(DIR, `${slug}.md`), 'utf8')
  return <div className="prose"><span className="tag draft">Draft</span><div dangerouslySetInnerHTML={{ __html: await marked.parse(md) }} /></div>
}
