# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Data safety:** real records are never lost or silently changed. Reset, clear and import save a backup first and stop if it fails. A change is saved completely or not at all. An import saves what its preview showed, and a blank cell never wipes a value. Tests never touch `data/accountable.db`.
- **Bugs:** the code does what it's meant to, including when something goes wrong. Look hardest at money, dates, card order on the pipeline, and rules that exist in both Python and TypeScript.
- **Security:** no secrets or personal data are exposed, in the code, the logs or git. There is no sign-in, so both servers must listen only on this computer. Text that people type or import is treated as text, never run as code or SQL.
- **Matches the documents:** the change does what `spec.md` says, and what the `intent.md` and `plan.md` in its own folder, `docs/changes/<branch name>/`, say. Nothing is missing and nothing is extra. If they disagree, `spec.md` wins, and the disagreement is a finding.
- **Described in the spec:** flag any code that `spec.md` doesn't describe. Either the spec is out of date or the code shouldn't be there.
- **Tests:** `npm test` passes, and changed behavior has a test that would fail if the behavior broke.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change does any of these:

- loses, corrupts or leaks data
- breaks behavior that should work, or misses a requirement in `spec.md`
- shows a wrong figure, such as a total, an expected revenue or a late deal
- adds something that `spec.md` lists as not included
- needs an internet connection to run
- breaks a rule in `AGENTS.md`
- makes a test fail, or skips or weakens one to get a pass

## Minor

A real problem that doesn't meet the bar above, such as an unclear error message or a missing test for a rare case. It doesn't block the merge. The owner decides whether to fix it now or add it to `docs/STATUS.md`.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.

## Reporting

- List findings with the most serious first. Give each one its level, the file and line, what goes wrong, and the steps or input that cause it.
- Check a finding against the code before reporting it. If it can't be confirmed, say so.
- Report a problem that was there before the change separately. It doesn't block the merge, unless it puts data at risk.
- A choice recorded under "Decisions and known limits" in `spec.md` or Risks in the change's `plan.md` is not a finding. Code that doesn't follow the decision is.
- Say what was not checked. If there are no Important findings, say that plainly.
