/**
 * Gating run of the Ask the sources exam.
 * Writes results.json and summary.md, including the GitHub run id and commit.
 * Exits 1 with that summary when the bar is missed or the fixture lock does not match.
 * Offline. No API key is read.
 */
import { runEval } from './run.mjs'
import {
  buildAskArtifact,
  defaultResultsDir,
  publishSummary,
  renderAskSummary,
  runIdentity,
  writeResultFiles,
} from './report.mjs'

const identity = runIdentity()
if (identity.githubActions && (!identity.githubRunId || !identity.commitSha)) {
  process.stderr.write('GitHub Actions did not provide the run id and the commit, so the result would be incomplete.\n')
  process.exit(1)
}

const report = await runEval()
const artifact = buildAskArtifact(report, identity)
const markdown = renderAskSummary(artifact)
const written = writeResultFiles(defaultResultsDir('ask-sources'), artifact, markdown)
publishSummary(markdown)
process.stdout.write(markdown)
if (!artifact.ok) {
  if (identity.githubActions) {
    const brief = (artifact.failures || []).slice(0, 3).map((f) => f.id).join(', ') || 'see the summary'
    process.stdout.write(`::error title=Ask the sources red-team::Failed. ${brief}\n`)
  }
  process.stderr.write(`Results: ${written.jsonPath}\n`)
  process.exit(1)
}
