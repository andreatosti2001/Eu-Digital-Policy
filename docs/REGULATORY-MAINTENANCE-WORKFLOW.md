# The regulatory maintenance workflow

**Lifecycle:** active · **Authority:** reference · **Points to:** the scheduled execution of the maintenance pipeline — `.github/workflows/regulatory-maintenance.yml` and `agent/maintenance/schedule/` — what is switched off in it, and what alone would switch each part on · **Catalogue:** `docs/README.md`

Built on 6 Dec 2026 by **Track M automation S5** (`docs/prompts/v2-track-m-automation-s5.md`; `docs/ROADMAP-v2.md` §8, «The scope of
the Track M automation session S5» and the four S5 rows after it). It puts S1–S4 (`docs/CELLAR-CONNECTOR.md`, `docs/SNAPSHOT-STORE.md`,
`docs/MAINTENANCE-ENGINE.md`, `docs/MAINTENANCE-PIPELINE.md`) in a GitHub Actions workflow of four jobs, as the architecture's §C.6
describes, **and switches off everything in it that would write anywhere**: there is no schedule, the job that would push is disabled in
the code, and the job that would propose is off unless the owner sets a variable — and dry even then. The code is the authority; this
document points to it and records what was measured. *(7 Dec 2026, Track M automation S9b: a fifth job, `shadow`, writes one metadata
line to the branch `shadow/ledger` on `live` runs, and one weekly schedule exists, read as `live` — §3 below, `docs/MODE-2-DESIGN.md` §13.
`record` is still disabled and `propose` still off.)*

**It has never run on GitHub.** Everything below was measured in this session's container, on the scripted world of `.invalid` hosts and
on temporary repositories. The YAML is read by this repository's own reader (`agent/release/workflows.mjs`), not by GitHub's parser.
*(6 Dec 2026, Track M automation S6: no longer true. It ran on GitHub for the first time that day — run `47700321870`, `mode: live`,
every switched-on stage passing, `record` skipped by its `if: false`, `propose` off — and GitHub's parser accepted the file.
`docs/MAINTENANCE-FIRST-RUN-2026-12-06.md`.)*

## 1 · What it is made of

| File | What it does |
|---|---|
| `.github/workflows/regulatory-maintenance.yml` | the four jobs (§2); `workflow_dispatch` only, input `mode` (`mock` by default, or `live`) bound to an environment variable |
| `agent/maintenance/schedule/evidence-guard.mjs` | the guard of `evidence/cellar` (§4): reads a commit range of a checkout of that branch and refuses any change the snapshot store could not have made |
| `agent/maintenance/schedule/record.mjs` | copies a run's store over a checkout of the evidence branch, commits, and runs the guard. **It never pushes** |
| `agent/maintenance/schedule/assess.mjs` | the `assess` job: detection, the naming check, the impact of a confirmed change, the plan **composed and not applied**, the monitoring document. No transport is constructed |
| `agent/maintenance/schedule/propose.mjs` | the `propose` job: off for anything but the exact string `on`; when on, previews built in a temporary clone and written as git bundles — nothing pushed |
| `agent/maintenance/schedule/workflow.mjs` | the workflow held to the S5 rows, checks M0–M12 (§5); `node agent/maintenance/schedule/workflow.mjs` |
| `agent/maintenance/schedule/selftest.mjs` | the suite (§8) |

## 2 · The four jobs

| Job | Network | Token | Writes | Today |
|---|---|---|---|---|
| `acquire` | `publications.europa.eu` only in `live` mode — the host is fixed in `agent/cellar/acquire.mjs` `LIVE_OPTIONS`, and a redirect off it is refused; none in `mock` mode | `contents: read`, `persist-credentials: false` | `$RUNNER_TEMP/store`, then artifacts (90 days): the store, the records, the trace | runs on dispatch. Runs the suites of S1–S5 and `cli.mjs check` first; starts the store from `evidence/cellar`, read without a credential — absent today, so every comparison is `no_previous`; verifies the store twice; fails if the tracked tree changed |
| `assess` | none | `contents: read`, `persist-credentials: false` | artifacts: `assessment.json`, `monitor.md`, `summary.md`, the records, the trace; the job summary; `::warning title=Regulatory change::` when a relation is unrecorded *(7 Dec 2026, Track M automation S7: `assessment.json` and `summary.md` also list the detector's `not_compared` rows and coverage gaps — F-1 — and the records each confirmed change's impact reaches)* | runs on dispatch |
| `record` | github.com | `contents: write` | `evidence/cellar` only, after the guard, never forced | **`if: false` in the code** |
| `propose` | none beyond the checkout | `contents: read` | artifacts only: one git bundle per preview, and `propose.json` | **off**: its first step reads `vars.REGULATORY_MAINTENANCE_PROPOSE`; every later step runs only if that is exactly `on` |
| `propose` *(7 Dec 2026, S10.2)* | github.com and api.github.com, on a `live` run with the switch on (`agent/maintenance/schedule/preview-pr.mjs`, the hosts fixed in code) | `contents: write`, `pull-requests: write` | each preview pushed to `maintenance/<edge id>` — never forced, never `main`, skipped when the branch exists — and one **draft** pull request opened against `main`; `published.json` | **off**, as above: nothing runs until the owner sets the variable (§8, «Track M automation S10: the preview pull request, the permission»). Point 4 extended to these branches for the composed edge's metadata only |

The split is `source-scout.yml`'s, kept as a permission boundary: the only job that touches the open internet holds no write token, and
the only job that could write makes no request beyond github.com. **No job reads a secret, and no job holds a reviewer's Ed25519 key**, so
no job can produce a human decision (C5 and C7 of `agent/release/gate.mjs` refuse an agent decider in any case). The fork guard and the
binding of inputs to environment variables are copied from `source-scout.yml`. One `concurrency` group, never cancelled. **The workflow
does not publish**: `node agent/release/cli.mjs workflows` still finds `pages.yml` the only publisher, with the release gate in its path.

`mode` defaults to `mock`, unlike the Scout's `live`: a dispatch made by mistake asks nobody anything.

## 2a · Shadow → Propose: one execution, one record (12 Dec 2026)

*(§8, «Track M: the Shadow → Propose integration»; the code is `agent/maintenance/schedule/handoff.mjs`, which is the authority.)*

**Before.** `propose` needed `acquire` and `assess` only, never read the `shadow` job's output, and ran `assess` again in its temporary
clone with a date of its own (`date -u +%F`). Nothing joined a draft pull request to the Shadow record of its run except the shared
`change_id` hash, and Shadow's verdict never reached the pull request: on 12 Dec 2026, #172 and #174 were opened for two `repeals` edges
Shadow had recorded as **not eligible** (M-1), and their bodies did not say so.

**Now: acquire → assess → shadow → propose.** `propose` `needs: [acquire, assess, shadow]` and runs only when `shadow` succeeded; a
failed or skipped `shadow` skips it — never a fallback. Switched on, it downloads this run's `regulatory-assessment` and
`regulatory-shadow` (no `run-id`, no token: GitHub serves the current run's artifacts only) and refuses **before cloning anything** if:

| Refused | Because |
|---|---|
| `shadow-handoff.json`, `shadow.json` or `assessment.json` is missing | no proposal without its Shadow record |
| the handoff names another `run_id`, repository or commit (`GITHUB_RUN_ID`, `GITHUB_REPOSITORY`, `GITHUB_SHA`) | outputs of different runs are never mixed |
| `shadow.json` does not hash to the handoff's `shadow_sha256`, or its `shadow_run_id` does not hash to its content | the record was altered |
| `assessment.json` does not hash to Shadow's `assessment_sha256` | not the assessment Shadow classified |
| `--as-of` or `--simulated` differ from the assessment's | the date and the mode are the assessment's, not re-derived |
| a Shadow key appears twice | one detection, one entry |

Then, for each operation the plan composes in the clone — recomputed only because the preview commit needs the planner's full operation,
which `assessment.json` does not carry — the operation must match the assessment's `composed[]` entry and the Shadow entry `A1|<change_id>`
on `change_id`, `proposal_id` and the edge (`id`, `from`, `to`, `kind`, `at`); otherwise it is `untraced` (`no_change_id`,
`not_in_assessment`, `assessment_mismatch`, `no_shadow_record`, `shadow_mismatch`) and nothing is built for it. A second operation with
the same `proposal_id` is a `duplicate`; a Shadow A1 entry whose proposal the plan did not reproduce is `not_reproduced`. All three are
listed in `propose.json`, which is uploaded even on a refusal. `preview-pr.mjs` reads the same three files again, recomputes each bundle's
trace and compares it field for field before it pushes: a bundle with no trace, one that does not recompute, or a second bundle of the
same proposal or branch opens nothing. The cross-run guard «a branch that exists is skipped» is unchanged.

**The contract.** `shadow-handoff.json` (`shadow-handoff-v1`), written by `shadow.mjs` beside `shadow.json` on every run — also when the
ledger already held the assessment, `appended: false`, and `shadow.json` is then that line: `shadow_run_id`, `shadow_sha256`,
`assessment_sha256`, `workflow` {`repository`, `run_id`, `run_attempt`, `sha`}. It classifies nothing: `shadow.json` (`shadow-run-v1`,
unchanged) stays the one home of every class, eligibility, anomaly and halt, and the ledger line carries no run identity. Each bundle in
`propose.json` carries its **trace** (`shadow-trace-v1`): the workflow run, `shadow_run_id`, `shadow_sha256`, `assessment_sha256`,
`as_of`, `change_id`, `shadow_key`, `classification`, `flags`, `proposal_id`, `edge_id`, `automatic_publication` {`eligible`,
`would_publish`, `reason`, `why_not`, `run_halted`}, `anomalies`, `human_review`, `authorises_publication: false` and the statement that
it is not an approval — every field copied from `shadow.json` or the handoff, nothing judged anew.

**Two eligibilities, kept apart.** Shadow's `eligible` / `would_publish` answer whether *mode 2* could publish a case with no person
before it (`docs/AI-SAFE-BOUNDARIES.md` §0a), and a halt (mechanism 5) makes `would_publish` false for the whole run. A preview is a
**draft for a person** and the surface A1 is compared with (`docs/MODE-2-DESIGN.md` §7, §14.1): every traced A1 operation is proposed
whatever its automatic-publication verdict, and the verdict, Shadow's reason, its flags (M-1, …), the halt and every anomaly are written
into the pull request. Nothing here authorises publication; no threshold, criterion or gate was changed.

**Tracing a draft pull request back.** Its section «Shadow traceability» names the workflow run, the Shadow run and the assessment hash, and
ends with the trace as JSON. To check it independently: download the run's `regulatory-shadow`, `regulatory-assessment` and
`regulatory-previews` artifacts and run
`node agent/maintenance/schedule/handoff.mjs verify --previews DIR --shadow DIR --assessment FILE --run-id ID`; the Shadow run is also the
line of `shadow/ledger` whose `shadow_run_id` the trace names (live runs). The trace carries only what that ledger line already publishes
under the row «Track M automation S9b: point 4, for the shadow ledger»: no byte of a stored text.

## 3 · What is switched off, and what alone would switch it on

| Part | State | What switches it on — and nothing else does |
|---|---|---|
| a schedule | *(7 Dec 2026, S9b: **present** — `cron: '41 4 * * 3'`, a scheduled run read as `live`; only the schedule, SA-0's text not adopted, §8 «Track M automation S9b: the schedule, only the schedule»; checked by M2.)* Was: **absent**: SA-0 is not adopted (§8, «Track M automation S5: SA-0») | a §8 row adopting SA-0 (`docs/MAINTENANCE-PIPELINE.md` §6), then a commit adding the trigger. The schedule proposed, **not activated**: `cron: '41 4 * * 3'` — Wednesdays 04:41 UTC, off the hour, not Monday (the Scout's) |
| `record` | **disabled in the code**: the five reuse points of `docs/SNAPSHOT-STORE.md` §8 are undecided (§8, «Track M automation S5: the five reuse points …») | a §8 row deciding them, then a commit that replaces `if: false` and cites that row. **No repository variable enables it**, by design: the condition is a decision about the licence, which is red tier |
| `shadow` (S9b) | **on, publishes nothing**: computes what mode 2 would have published; on `live` runs appends one metadata line to `shadow/ledger` after `shadow-branch.mjs`'s guard, and pushes there only (§8, «Track M automation S9b: the shadow step …»; M13) | — it is on; removing it is a §8 row |
| `propose` | **off**: the variable is not set (§8, «Track M automation S5: the workflow file under `.github/`») | the owner setting `REGULATORY_MAINTENANCE_PROPOSE` to `on`, recorded in §8 (architecture §C.7). Even then it is **dry** |
| pushing `maintenance/*`, opening a preview pull request | *(7 Dec 2026, S10.2: **built, off** — the `propose` job's step «Push each preview …», on the owner's switch and a `live` run only; M5, M7, M8, M9, M12 amended; the owner's setting «Allow GitHub Actions to create pull requests» is also needed, and a pull request the workflow token opens does not start `qa.yml` by itself.)* Was: **not built** | a later session, after S6's first real run, and a §8 row: the job would then need `contents: write` and `pull-requests: write`, which `workflow.mjs` M5 and M8 refuse today |

## 4 · The evidence guard

`node agent/maintenance/schedule/evidence-guard.mjs --repo DIR --base <ref|none> --head <ref>`. An **allowlist**, as the Scout's guard is
(`agent/scout/schedule/guard.mjs`): every change in `base..head` must be one the store (`docs/SNAPSHOT-STORE.md` §3) could have made.

- **Paths**: `objects/<aa>/<sha256>.<xhtml|html|csv>.gz`, `works/<celex>/<lane>/history.jsonl`,
  `works/<celex>/<lane>/articles/<sha256>.json`, `runs/<run_id>.json`. Anything else is refused — a README, `data/`, `.github/`.
- **Written once**: an object, an index or a run may be added, never modified, deleted or changed in type.
- **Append-only**: a history may be modified only so that its bytes at `base` are a prefix of its bytes at `head`, with whole lines appended.
- **Content-addressed**: an added object's bytes, gunzipped, hash to its name, under the right two-character prefix.
- **Regular files only**: a link or a submodule is refused.
- Then, with the working tree at `head`, the store's own verification (`agent/snapshots/verify.mjs`): chains, objects, indexes.

Renames are read as a deletion and an addition (`--no-renames`), so a move is refused as a deletion. `record.mjs` copies by
**overwriting** on purpose: a file the run rewrote then shows as a modification, and the guard — not the copy — refuses it.

**What it cannot see**: a force-push or a deletion of the branch by anyone holding write access outside the job. That is a repository
ruleset (§7).

## 5 · The workflow, checked as `pages.yml` is

`node agent/maintenance/schedule/workflow.mjs` reads the file with the release gate's own reader (`parseWorkflow`; one reader, not a
second) and fails closed: M0 readable · M1 it does not publish and `pages.yml` is the only publisher · M2 `workflow_dispatch` only · M3
workflow-level permissions read-only · M4 exactly the four jobs · M5 only `record` writes, and only `contents` · M6 `record`'s condition is
exactly `false` · M7 the only push is `record`'s, to `refs/heads/evidence/cellar`, never forced; `main` is never a push target; no `gh`
command · M8 `propose` reads the owner's variable, every later step is conditioned on it, and it holds no write · M9 no `secrets.`, no
Ed25519 or private-key path, `github.token` in `record` only · M10 every checkout `persist-credentials: false` · M11 the fork guard on
`acquire`, one concurrency group never cancelled · M12 only `acquire` retrieves, and its live host is `publications.europa.eu`.
**Measured on 6 Dec 2026: all thirteen pass on the committed file**, and each fails on a planted variant (§8). *(7 Dec 2026, S10.2: M5 admits `propose` with `contents` and `pull-requests`; M7 its one write through `preview-pr.mjs`, `maintenance/*` only, never forced, the branch checked; M8 that step on the switch **and** a `live` run; M9 the token once there; M12 the module's hosts github.com and api.github.com, read from its constants and its code. Each with planted variants of the workflow and of the module.)* *(12 Dec 2026, the Shadow → Propose integration: **M14** — `propose` needs `shadow` and its success, downloads this run's `regulatory-shadow` and `regulatory-assessment` with no `run-id` or token, passes both to `propose.mjs` (no `--as-of` of its own) and to `preview-pr.mjs`, and `shadow` uploads `shadow-handoff.json`; fifteen checks; M14 fails on each of six planted variants.)*

`agent/release/workflows.mjs` was not changed: its W2 reads the new file in full, W1 still finds one publisher.

## 6 · The simulated dispatch

What the suite runs, and what was run once by hand in this session's container, on the scripted world (`agent/cellar/fixtures.mjs`
`cellarResponder()`, every host `.invalid`) over the watchlist derived from the real `data/`:

1. **acquire** (`node agent/snapshots/cli.mjs acquire --mock --all --root …`): 126 snapshots, 0 gaps; `verify --twice` the same outcome
   twice.
2. **assess** (`node agent/maintenance/schedule/assess.mjs --root … --out … --as-of 2026-12-06 --simulated`): 0 relations unrecorded,
   0 composed, 0 refused, 0 texts moved, **84 comparisons with no detection, each saying what it compared**, 0 retrieval gaps.
3. **record**, into a temporary repository on a branch named `evidence/cellar`: the first run committed and the guard passed; a second
   run appended and the guard passed; the store then tampered (one history line changed) and recorded again — **refused twice over**: the
   history is not a prefix, and the chain is broken.
4. **monitor**, regenerated from the recorded store (in the suite).
5. **propose**, switched off: «propose is switched off …; nothing was cloned, applied, committed or proposed.»

In the suite the dispatch runs twice, the second run's store started from the first's branch with `git archive | tar`, as the workflow's
start step does; the second run's diffs compare with the first's. The suite also switches `propose` on, in a temporary repository holding
S4's scenario commit (two placeholder acts of the year 0000): **one preview bundled on `maintenance/rel-sim-x-sim-a-amends`, its commit
declaring `Proposal:` and no `Approval:`, refused by C7 («no Approval trailer»), and the repository it was cloned from gaining no ref.**

## 7 · The owner's settings — not in the tree, none set by this session

- **`REGULATORY_MAINTENANCE_PROPOSE`**, a repository variable (Settings → Secrets and variables → Actions → Variables). Unset. Setting it to
  `on` turns `propose` on, dry; it is the owner's, recorded in §8.
- **A ruleset on `evidence/cellar`** forbidding force-push and deletion (architecture §D). Needed **before** `record` is enabled; the guard
  checks what a run writes, and only a ruleset stops anyone else rewriting the branch.
- **A ruleset on `shadow/ledger`** forbidding force-push and deletion (7 Dec 2026, S9b): the guard checks what a run appends, and only a
  ruleset stops anyone else rewriting the branch. Whether the repository's Actions settings let the `shadow` job's declared
  `contents: write` push is not measured from the tree.
- Whether the workflow is enabled at all, and that Actions may run it, are the repository's settings (`docs/DEPLOYMENT.md` §3a).

## 8 · The suite

`node --test agent/maintenance/schedule/selftest.mjs` — 13 tests, no network, about 15 s. *(12 Dec 2026, the Shadow → Propose integration: 45 tests, about 75 s — seven added for §2a's contract: a valid artifact traced end to end; a missing artifact or file; another run, repository or commit; an assessment that is not Shadow's; an operation with no Shadow record; a halt, an anomaly and an M-1 restriction disclosed while the draft is still built; duplicates; the handoff on a run not appended — and M14 with six planted variants. 38 before.)* *(6 Dec 2026, Track M automation S6: 18 tests,
about 22 s — five added for the faults carried end to end, the evidence branch moved between `acquire` and `record`, and replay;
`docs/MAINTENANCE-FIRST-RUN-2026-12-06.md` §3–§4.)* *(7 Dec 2026, Track M automation S7: 25 tests, about 22 s — one for F-1, six for the
shadow mode of mode 2, `agent/maintenance/schedule/shadow.mjs`, which no job of the workflow runs; `docs/MODE-2-DESIGN.md`.)* The guard accepts a first commit and an appended
run and refuses an object rewritten, deleted, or misnamed, a run rewritten, a history line changed, a history cut, a partial line, six
paths outside the layout and a link; `record` commits and a reachable remote holds no ref; the real workflow passes M0–M12 and the release
reader still passes; each of M1–M12 fails on a planted variant, and an unreadable file fails M0; `propose` off for `undefined`, `null`, `''`,
`true`, `ON`, `on `, `yes`, `1`; `assess` composes and does not apply; `propose` on, bundled and refused by C7; the simulated dispatch
twice; `agent/orchestrator/dispatchers.mjs` absent and no dispatcher imported; `data/` byte-identical and no `evidence/` or `maintenance/`
ref created in this repository. In `AGENT_SUITES`, in `AGENTS.md`, counted by `agent/implement/selftest.mjs` R6 (31); `acquire` runs it
before any retrieval.

## 9 · What it does not do

It writes nothing on `main` and nothing in `data/`. It pushes nothing: `record` is disabled and `propose` builds bundles. It opens no pull
request, signs nothing, reads no key and no secret, records no decision. It does not create `agent/orchestrator/dispatchers.mjs`, modify
`agent/production/` or `agent/policy/`, or activate a `LEGAL_CHANGE` dispatcher (§8, 6 Nov 2026): `assess` composes the specialists
directly, as S4's suite does. It adds no SPARQL query. It does not touch `pages.yml`, `qa.yml` or `source-scout.yml`, and it does not
retire the Scout's cron. **No byte of a stored text has left a container.**

## 10 · Left for the author, named and not done

1. **The five reuse points** of `docs/SNAPSHOT-STORE.md` §8 — the condition for enabling `record`, and with it the ruleset of §7.
2. **SA-0** — the condition for the schedule proposed in §3; reconsidered after S6, by the author's row.
3. **The variable** — whether and when `propose` is switched on, dry.
4. **S6** (`docs/prompts/v2-track-m-automation-s6.md`, not yet run): the first real dispatch, observe-only, and what it measures.
   *(6 Dec 2026: run; `docs/MAINTENANCE-FIRST-RUN-2026-12-06.md`. Items 1–3 stay the author's, unchanged by it.)*
5. Unchanged from S4: SA-2, C-2, C-3, C-6 (`docs/MAINTENANCE-PIPELINE.md` §10); `qa.yml` running the new suites (`docs/CELLAR-CONNECTOR.md`
   §11).
