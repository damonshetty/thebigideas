/** Split facts for display. Only confirmed facts are shown. Downsides are displayed separately and never feed scoring. */
export function splitFacts<T extends { kind?: string | null; status?: string | null; supports?: string | null }>(all: T[]) {
  const ok = all.filter((f) => f.status === 'confirmed')
  return { facts: ok.filter((f) => f.kind !== 'downside'), downsides: ok.filter((f) => f.kind === 'downside') }
}
/** Facts that may support a scoring criterion: confirmed impact facts with a `supports` key. Downsides are excluded. */
export const scoringFacts = <T extends { kind?: string | null; status?: string | null; supports?: string | null }>(all: T[]) =>
  splitFacts(all).facts.filter((f) => !!f.supports)
