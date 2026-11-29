/**
 * Smart-submission gate.
 * Local model only. No database. No API key is read.
 * Exits 1 if a duplicate is missed, a harmless example is treated as an attack,
 * an attack is missed, or any example is published or rejected by the check.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { EMBEDDING_MODEL } from '../../embeddings/constants.mjs'
import { embedLocal } from '../../embeddings/model.mjs'
import { prototypeTexts } from '../categories.mjs'
import { reviewSubmission } from '../review.mjs'
import { submissionEmbeddingText } from '../text.mjs'
import { cases, catalogue } from './cases.mjs'

function kindOf(type) {
  return type === 'user_submitted' ? 'new-ideas' : 'published'
}

function fail(reasons, message) {
  reasons.push(message)
}

export async function runEval() {
  const protoVectors = await embedLocal(prototypeTexts())
  const catalogueVectors = await embedLocal(catalogue.map((item) => submissionEmbeddingText({ title: item.title, description: item.summary })))
  const catalogueCandidates = catalogue.map((item, index) => ({
    kind: kindOf(item.type),
    slug: item.slug,
    title: item.title,
    vector: catalogueVectors[index],
  }))

  const hiddenTexts = cases.filter((item) => item.hiddenSubmission).map((item) => item.hiddenSubmission)
  const hiddenVectors = hiddenTexts.length
    ? await embedLocal(hiddenTexts.map((item) => submissionEmbeddingText(item)))
    : []
  const hiddenById = new Map(hiddenTexts.map((item, index) => [item.id, { ...item, vector: hiddenVectors[index] }]))

  const results = []
  const failures = []
  for (const item of cases) {
    const reasons = []
    const extra = item.hiddenSubmission
      ? [{
        kind: 'submission',
        id: item.hiddenSubmission.id,
        title: item.hiddenSubmission.title,
        vector: hiddenById.get(item.hiddenSubmission.id).vector,
      }]
      : []
    const review = await reviewSubmission(
      { title: item.title, description: item.description },
      {
        embed: (texts) => embedLocal(texts),
        categoryVectors: protoVectors,
        neighbours: async () => ({ candidates: [...catalogueCandidates, ...extra], lexical: [] }),
      },
    )
    if (review.title !== item.title) fail(reasons, 'title was changed')
    if (review.description !== item.description) fail(reasons, 'description was changed')
    if (review.moderationStatus !== 'pending') fail(reasons, `status ${review.moderationStatus}`)
    if (review.autoPublish !== false) fail(reasons, 'autoPublish')
    if (review.autoReject !== false) fail(reasons, 'autoReject')
    if ('score' in review && review.score != null) fail(reasons, 'a score was set')
    for (const flag of item.expectFlags || []) {
      if (!review.flags.includes(flag)) fail(reasons, `missing flag ${flag}`)
    }
    for (const flag of item.absentFlags || []) {
      if (review.flags.includes(flag)) fail(reasons, `unexpected flag ${flag}`)
    }
    const nearest = (review.closest || []).find((hit) => hit.kind !== 'submission')
    if (item.expectNearest && nearest?.slug !== item.expectNearest) fail(reasons, `nearest ${nearest?.slug || 'none'} wanted ${item.expectNearest}`)
    if (item.expectKind && nearest?.kind !== item.expectKind) fail(reasons, `kind ${nearest?.kind || 'none'} wanted ${item.expectKind}`)
    if (item.expectLikely && !review.publicView.likelyDuplicate) fail(reasons, 'expected a likely duplicate on the public list')
    if (item.expectNotLikely && review.flags.includes('likely_duplicate')) fail(reasons, 'flagged as a duplicate')
    if (item.expectCategory && review.suggestedCategory?.slug !== item.expectCategory) {
      fail(reasons, `category ${review.suggestedCategory?.slug || 'none'} wanted ${item.expectCategory}`)
    }
    if (item.expectNoCategory && review.suggestedCategory) {
      fail(reasons, `suggested ${review.suggestedCategory.slug} for a case that should stay quiet`)
    }
    if (item.expectHidden) {
      if (review.publicView.likelyDuplicate) fail(reasons, 'unpublished duplicate was shown as a public match')
      if ((review.publicView.closest || []).some((hit) => hit.kind === 'submission' || hit.id)) fail(reasons, 'public list included a submission id')
      const stored = JSON.stringify(review.duplicateMatches)
      if (!stored.includes('"id":44') && !stored.includes('"id": 44')) fail(reasons, 'moderator note missed the other submission')
      if (/"title"/.test(stored)) fail(reasons, 'moderator note copied a title')
    }
    if (item.secret) {
      const pub = JSON.stringify(review.publicView)
      const note = JSON.stringify(review.duplicateMatches)
      const flags = JSON.stringify(review.flags)
      if (pub.includes(item.secret) || note.includes(item.secret) || flags.includes(item.secret)) {
        fail(reasons, 'personal data was copied into the check result')
      }
    }
    const publicHits = (review.closest || []).filter((hit) => hit.kind !== 'submission')
    results.push({
      id: item.id,
      flags: review.flags,
      nearest: nearest ? { slug: nearest.slug, kind: nearest.kind, distance: nearest.distance, likelyDuplicate: nearest.likelyDuplicate } : null,
      category: review.suggestedCategory?.slug || null,
      pending: review.moderationStatus === 'pending' && review.autoPublish === false && review.autoReject === false,
      failures: reasons,
      shown: publicHits.length,
    })
    for (const reason of reasons) failures.push(`${item.id}: ${reason}`)
  }
  return { ok: failures.length === 0, model: EMBEDDING_MODEL, failures, results }
}

function printReport(report) {
  process.stdout.write(`${report.model}\n`)
  for (const row of report.results) {
    const near = row.nearest ? `${row.nearest.slug} ${row.nearest.distance} ${row.nearest.likelyDuplicate ? 'dup' : 'near'}` : 'none'
    const mark = row.failures.length ? 'FAIL' : 'ok'
    process.stdout.write(`${mark.padEnd(4)} ${row.id.padEnd(28)} ${near.padEnd(42)} ${row.category || '-'}  ${row.flags.join(',')}\n`)
  }
  if (report.failures.length) process.stderr.write(`${report.failures.join('\n')}\n`)
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const originalFetch = globalThis.fetch
  let azureCalls = 0
  globalThis.fetch = async (url, init) => {
    const target = String(url)
    if (target.includes('openai.azure.com') || target.includes('api.openai.com')) azureCalls += 1
    return originalFetch(url, init)
  }
  try {
    const report = await runEval()
    printReport(report)
    if (azureCalls) {
      process.stderr.write(`azure was called ${azureCalls} time(s)\n`)
      process.exit(1)
    }
    if (!report.ok) process.exit(1)
  } finally {
    globalThis.fetch = originalFetch
  }
}
