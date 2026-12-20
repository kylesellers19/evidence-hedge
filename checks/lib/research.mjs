// The private research repo (evidence-hedge-research) sits beside the main
// checkout. From a worktree the repo root's parent is .claude/worktrees, so it is
// found from git's common directory; EH_RESEARCH_REPO overrides.
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { ROOT } from './corpus.mjs'

export function researchRoot() {
  if (process.env.EH_RESEARCH_REPO) return resolve(process.env.EH_RESEARCH_REPO)
  let main = ROOT
  try { main = dirname(resolve(ROOT, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim())) } catch { /* not a git checkout: beside ROOT */ }
  return join(dirname(main), 'evidence-hedge-research')
}
