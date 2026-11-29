import {
  BANDS_HEADING, GAPS_HEADING, NARROW_TITLE, REVIEW_EMPTY, REVIEW_HEADING,
  bandSentence, gapSentence, introParts, reviewSentence, type ScoreNarrowing,
} from '../../../../lib/scoreNarrowing'

/** Idea-page section. Words come only from the template in lib/scoreNarrowing. */
export function ScoreNarrowingPanel({ model }: { model: ScoreNarrowing }) {
  if (!model.show) return null
  const intro = introParts(model)
  return (
    <section aria-labelledby="score-narrowing" className="score-narrowing">
      <h2 id="score-narrowing">{NARROW_TITLE}</h2>
      <p>
        {intro.before}
        {intro.href && intro.versionLabel ? <a href={intro.href}>{intro.versionLabel}</a> : intro.versionLabel}
        {intro.after}
      </p>
      <h3>{BANDS_HEADING}</h3>
      <ul>
        {model.criteria.map((c) => <li key={c.key}>{bandSentence(c)}</li>)}
      </ul>
      <h3>{REVIEW_HEADING}</h3>
      {model.pending.length
        ? <ul>{model.pending.map((c) => <li key={c.key}>{reviewSentence(c)}</li>)}</ul>
        : <p>{REVIEW_EMPTY}</p>}
      <h3>{GAPS_HEADING}</h3>
      <ul>
        {model.gaps.map((c) => <li key={c.key}>{gapSentence(c, model)}</li>)}
      </ul>
    </section>
  )
}
