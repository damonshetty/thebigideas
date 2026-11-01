import fs from 'node:fs/promises'
import path from 'node:path'
import { notFound } from 'next/navigation'
import { marked } from 'marked'
const DIR = path.join(process.cwd(), 'content/legal')
import { legalTitles as titles } from '@/lib/legal'
export function generateStaticParams() { return Object.keys(titles).map((slug) => ({ slug })) }
export async function generateMetadata({ params }: any) { const t = titles[(await params).slug] ?? 'Legal'; return { title: /\(draft\)/i.test(t) ? t : `${t} (draft)` } }
export default async function Legal({ params }: any) {
  const { slug } = await params; if (!titles[slug]) notFound()
  const md = await fs.readFile(path.join(DIR, `${slug}.md`), 'utf8')
  let n = 0
  // Wrap every table in a keyboard-focusable, labelled scroll region (WCAG 2.1.1).
  const html = (await marked.parse(md)).replace(/<table>/g, () => `<div class="table-scroll" role="region" aria-label="Table ${++n}" tabindex="0"><table>`).replace(/<\/table>/g, '</table></div>')
  return <div className="prose"><span className="tag draft">Draft</span><div dangerouslySetInnerHTML={{ __html: html }} /></div>
}
