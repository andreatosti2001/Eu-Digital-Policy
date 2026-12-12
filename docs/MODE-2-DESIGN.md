# MODE 2 — the design of publication without a prior human decision, and its shadow mode

**Lifecycle:** active · **Authority:** canonical · **Home of:** the design of «mode 2» — its classes as measured, the nine mechanisms of `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §E.4 made concrete, «new since the last run», the shadow mode and its ledger, what the comparison with a person lacks, the questions and the promotion criteria put to the author · **Catalogue:** `docs/README.md`

Written by **Track M automation S7** (`docs/prompts/v2-track-m-automation-s7.md`; `docs/ROADMAP-v2.md` §8, «The scope of the Track M
automation session S7» and the rows after it; the name by «Track M automation S7: the design document's name»), on
`claude/dazzling-hopper-ac9386` from `main` `3a436d7`. **A design, not a grant.** Nothing in it is in force: mode 2 is the author's goal
(§8, «Track M automation: the goal of a reliable «mode 2»»), recorded and not adopted. No text of architecture §E.3, nor of §E.4's «The
texts it would need amended», is amended here, and `docs/AI-SAFE-BOUNDARIES.md` is untouched: that is S8's, each text behind its own
checkpoint. **No legal text was read for its meaning**; every CELEX, relation or count below came out of a pipeline run, named with it.

---

## 0 · In one paragraph

Mode 2 would let three classes of what the pipeline finds reach the site without a person deciding first — **A0** alerts, **A1**
amends/repeals edges, **A2** corrigenda with an English expression — and never dates, statuses, obligations, rules or claims. This document
makes each of the nine mechanisms of §E.4 a rule a program can apply, names where each lives or would live, and builds the first of them
that can run without publishing: a **shadow mode** (`agent/maintenance/schedule/shadow.mjs`) that reads what `assess` produced and records,
per detection, its class and «would publish», «would not, because …» or **NOT DETERMINED** — the last wherever the decision turns on a
number only the author can give. Its ledger defines «new since the last run», which S6 found missing (the detector compares with `data/`,
so the same 105 detections came back every run). §6 is the shadow mode on two real runs; §7 says why no choice of the shadow can yet be
compared with a person's; §8 holds the questions; §9 the promotion criteria, **decided by the author** on 7 Dec 2026 — and unmeetable
until §7's links exist.

## 1 · The classes, as S6 measured them, and as the shadow mode computes them

S6's numbers are GH-1's (`docs/MAINTENANCE-FIRST-RUN-2026-12-06.md` §8). The rule in the last column is what `shadow.mjs` applies.

| Class | What | GH-1 | The shadow mode's rule |
|---|---|---|---|
| **A0** alert | an amendment reaches a rule, provision or claim | **0** (M-3) | a change whose naming check is `confirmed` and whose impact (`assessment.json` `impacts[].reaches`) holds a record of kind `applicability_rule`, `provision` or `claim` — an instrument reached alone is not A0. A text that moved and reaches one (`text_changes[].impact`) is A0 **held**: one channel (§8, Q-3) |
| **A1** relation | an amends/repeals edge, SPARQL row **and** the relating act's text naming the act inside an Article | 11: 3 `confirmed`, 8 `source_unavailable` | eligible only when the naming check is `confirmed` **and** the planner composed the edge (`composed[]`): add-only needs an operation to add. Otherwise held, with the check's verdict or the planner's refusal code. A `repeals` beside `status:in-force` carries the flag **M-1** |
| **A2** corrigendum | a corrigendum with an English expression | 94: 6 with, 88 without | the `corrigenda-eng-v1` answer for the corrected act, read from the store: a count above 0 is A2, eligible, one channel by design; 0 is outside every class; **no row is not «no»**: outside every class with `english: null` |
| **B** dates | entry into force, application | — | never produced: no input of the shadow mode carries a date |
| **C** meaning | obligations, rules, claims, status | — | never |

A2 answers to A0's promotion stage: §E.4 publishes it «as an A0 alert». A coverage gap or a `not_compared` row is not a detection and is
never classified: it is counted, and the second kind can halt the run (§2, mechanism 5).

*Note, 7 Dec 2026 (Track M automation S8, §11): Q-3 and M-1 are decided. A text that moved and reaches a rule or provision is now A0
**eligible**, held to N; a claim reached is held for a person in every A0. A `repeals` edge is eligible for A1 only beside
`status:repealed`; beside any other status it is held and flagged M-1. The table above keeps S7's words.*

## 2 · The nine mechanisms, made concrete

| # | §E.4 | Concrete rule | Where it lives | S7 |
|---|---|---|---|---|
| 1 | two independent channels agree | A1: the SPARQL row (Cellar's metadata) and `agent/verifier/naming.mjs` `confirmed` (the relating act's text, a different agent). A0 by a relation: the same two. A2: one channel, by §E.4's own design. A0 by a text: one channel — held (Q-3) | `shadow.mjs` `classify` | built |
| 2 | stable over N runs | an entry's **key** is its class and its detection's `change_id`; its **streak** counts the consecutive recorded runs with the same key, class and eligibility; it publishes only at streak ≥ N. N is per stage (A0, A1) | `shadow.mjs`, `SHADOW_POLICY.stable_runs` | built; **N = 4** for both stages (§9) |
| 3 | add-only | only an edge the planner composed (an addition to `relationships[]`); never a status, a deletion, a rename. A key that disappears between runs is reported under `gone` and **causes nothing**: «no relation found» is not «none exists» | `shadow.mjs`; the planner's operation kinds | built (as a classification) |
| 4 | a cap per run | among the entries of one stage that would publish, if more than the cap: **every one of them** goes to a person, none partly published | `SHADOW_POLICY.cap_per_run` | built; **10** (A0 stage), **3** (A1) |
| 5 | halt on anomaly | the run halts — nothing would publish — on: a comparison that failed (`comparisons_failed`); a retrieval gap (`retrieval_gaps`); a source that changed shape (a `not_compared` row whose relation is not one of the three, or whose CELEX the pattern refuses); more **new** detections than a threshold | `shadow.mjs` `anomaliesOf` | built; **more than 20 new** halts (§9) |
| 6 | automatic revert | not built: nothing is published to revert. Proposed: a published edge is reverted when a later run **positively** contradicts it — the naming check no longer `confirmed` on a stored text that moved — and reported; a row merely gone is an absence, and acting on it collides with mechanism 3 (Q-4) | — | designed, a question |
| 7 | provenance shown to the reader | a separate field beside the record, never `last_verified` or `attestation`; the page's label. Needs `docs/SCHEMA-EVOLUTION.md` §4, the validators and the frontend | — | S8 (texts), S9 (A0) |
| 8 | review after, not before | a queue of published machine records, each with a deadline; past it the notice grows; a record never becomes «verified» by itself. The deadline is the author's | — | not built; **30 days** (§9) |
| 9 | a machine identity | the pipeline's own key and trailer; the release gate admitting it for the classes, paths and fields only. **Not in S7**: no key, not even a «machine key» | — | S8/S9 |

**What the shadow mode never does**, by its code and its suite: it writes only the directory it is given; it makes no request, runs no
git, imports no dispatcher; it never writes `last_verified` or `attestation`; no code path reads a «would publish» to act on it.

## 3 · «New since the last run», and where it lives

S6 §5 measured the problem: the detector compares the store with `data/`, not with the previous run, so a run in which nothing changed in
the world raised the same 105 detections as the one before. A cap (mechanism 4) or a halt on «too many» (mechanism 5) keyed on the raw
count would fire on every run, for the same standing list.

**The definition.** An entry is **new** when its key — class and `change_id` — is absent from the last run recorded in the shadow ledger.
It rests on a measured property: the `change_id`s are derived from the change itself, not from a counter, and S6's two live runs 47 minutes
apart gave the same 105 `change_id`s (S6 §5). Mechanism 5's threshold applies to **new** detections; the cap applies to what is ready to
publish, which stability already restricts to entries seen before.

**Where it lives** (§8, «Track M automation S7: where the shadow ledger lives»): `agent/records/shadow/shadow-ledger.jsonl`, git-ignored,
append-only, each line carrying the SHA-256 of the line before and an id that hashes its own content; a rewritten, removed, inserted or cut
line fails `readLedger`, and `recordShadow` refuses to append to a ledger that does not verify. The same assessment twice is not appended
twice. **Its limit:** on GitHub every run starts from nothing while `record` is `if: false`, so stability across GitHub runs cannot be
measured; a container's ledger lives as long as the container. A durable home is a later decision (with the five reuse points, or apart).

*Note, 7 Dec 2026 (Track M automation S9b, §13): the ledger's durable home is now the branch `shadow/ledger`, written by the
workflow's `shadow` job on `live` runs behind `agent/maintenance/schedule/shadow-branch.mjs` (§8, «Track M automation S9b: the shadow
ledger's durable home»). The local default above stays git-ignored for runs in a container.*

## 4 · The shadow mode

```
node agent/maintenance/schedule/assess.mjs --root STORE --out OUT --as-of YYYY-MM-DD
node agent/maintenance/schedule/shadow.mjs --assessment OUT/assessment.json --root STORE [--dir DIR]
```

It writes under `DIR` (default `agent/records/shadow/`): `shadow.json` (this run), `shadow.md` (the same, for a person) and one line of
`shadow-ledger.jsonl`. Every entry has `class`, `eligible`, `channels`, `why`, `new`, `streak`, `would_publish` (**true / false / null**),
`why_not`, `flags` (`M-1`, `A0-text`) and `person: null`. The counts keep NOT DETERMINED apart from both yes and no, so a reader never
sums an undetermined case into either. `SHADOW_POLICY` holds the author's numbers (§9), each citing its §8 row, and the suite asserts
them; a number the author withdraws becomes `null` again, and the cases it decides become NOT DETERMINED — the module never substitutes
a default.

**The suite** (`agent/maintenance/schedule/selftest.mjs`, «S7.3»; no network): a scenario of placeholder acts covering every class and
every hold; the three states, under a policy with every number undecided; the author's numbers asserted; stability gating with numbers
that are **a fixture of the test, not the author's**; `promotionOf` counting no scripted run and no case without a person's verdict; the cap; a halt on a
source that changed shape and on too many new; A0 by a relation and A0 by a text; the ledger's chain, its refusals and its idempotence;
the two CLIs end to end on the real `data/`, byte-identical after; nothing written outside the directory given.

**F-1, closed with it** (S7.1): `assessment.json` and `summary.md` now list the detector's `not_compared` rows with their reason and its
coverage gaps with what each lacks, and the assessment carries, per confirmed change, the records its impact reaches — the input of A0.
The test «S7.1 · F-1» failed on the code of S5/S6 (measured: `report.not_compared` undefined) and passes.

## 5 · F-2, found and not fixed: the impact graph is the repository's `data/`

`agent/detector/detector.mjs` builds its dependency graph with `graph()` (`agent/detector/graph.mjs`), a process-wide cache built once from
the repository's `data/` — not from the `corpus` the `Detector` is given. `assess` on a temporary `data/` (the concordance of S3 and S6
§6, or a suite's scenario) therefore composes operations against the temporary copy and computes impacts against the real corpus: the
scenario's impact walked 1154 records, none of them the scenario's. In a real run the two are the same directory and nothing differs. It
bounds two things: S6 §6's impact counts on the removed copy are the real corpus's; and A0 cannot be driven end to end in a scenario, so
the suite drives A0's rule with an impact entry in the shape `assess` emits. **Not fixed in S7**: the detector is outside the session's
scope; a fix is a session's with its own test.

## 6 · The shadow mode on two real runs

By §8, «Track M automation S7: the shadow mode on a real run»: in this session's container, on `claude/dazzling-hopper-ac9386` (the code
of S7, with the author's numbers), no GitHub dispatch and no workflow change. The stores stayed in the container's scratch directory and
are not kept; the ledger is git-ignored. `data/` was SHA-256-identical before and after (every file compared).

| Run | Acquisition (UTC) | Store | Store verified | assess | shadow |
|---|---|---|---|---|---|
| **L-1** | 07:15:13 → 07:18:05, 7 Dec 2026, `acquire --live --all`, run `28f56ae5e6e91774` | fresh | 105 objects, 84 histories, 126 lines, 42 indexes, 1 run — the same outcome twice | 105 changes, 11 naming checks, 3 confirmed, 3 composed, 53 no detection, 0 retrieval gaps, 0 comparisons failed, **2 not compared, 31 coverage gaps** (listed now: F-1) | `shd-e660b7514697d362`, #1 — **halted** |
| **L-2** | 07:26:23 → 07:29:15, run `816652ce50a5f130` | **a copy of L-1's** | 105 objects, 252 lines, 2 runs — twice | every check `identical`; the same 105 changes; the assessment equal to L-1's apart from `trace_id` and the 53 no-detection comparisons, `no_previous` → `identical` | `shd-c87089cdf1ecf76c`, #2 — not halted |

**The classes, both runs.** A0 **0**; A1 **11** — 3 eligible (both channels agree, the edge composed: `rchg-a169683194f1`, amends, on
`open-internet-regulation`; `rchg-7ff5b8e9a0f7`, repeals, on `open-internet-regulation`, **M-1**; `rchg-b4a9c7c78069`, repeals, on
`rspp-decision`, **M-1**) and 8 held by criterion 1, all `source_unavailable`; A2 **6** — the same six `change_id`s S6 §8 named from GH-1
the evening before; outside every class **88**, every one a corrigendum with `eng` 0 (none with no row). The three confirmed changes'
impacts reach one `relationship` record each and nothing of kind rule, provision or claim: hence A0 0 (M-3, again). The 2 not-compared rows
are both on 32024R2977, a CELEX only a source carries — not a change of shape, so no halt. The 31 coverage gaps: corrigenda on acts whose
status is `partly-applicable` (18), `transposition-overdue` (11), `transposition-pending` (2), as S6 §9.

**What the shadow mode said.**

- **L-1 halted.** All 105 detections were new — the ledger was empty — and the author's halt threshold is 20 new (mechanism 5): *the first
  run of any ledger halts on the standing list*. That is the threshold doing what it says, and it is a fact for the author: a ledger that
  starts empty (every GitHub run while `record` is off, §3) halts every time.
- **L-2 did not halt**: 0 new, **105 the same**, 0 changed, 0 gone against L-1. The 3 eligible A1 and the 6 A2 are at **streak 2, fewer
  than the author's 4**: «would not», for that reason only. Nothing would have published; nothing was NOT DETERMINED (every number is
  given).
- **Stability across a night.** The `change_id`s of the A2 cases are those S6 named from GH-1 (6 Dec, ~20:55 UTC): the key «new since the
  last run» rests on held across about ten hours, and the same bytes were served (126 `identical` between L-1 and L-2, 11 minutes apart).
- **Promotion.** `promotionOf` on the two-run ledger: A0 0 cases of 10, 0 compared; A1 0 of 20, 0 compared — not met, and it could not be
  met with any number of runs while §7 stands.

What two runs a few minutes apart do not show: the weekly behaviour (S6 §5's open question), a streak of 4, a disagreement between the
channels, or anything about A0 on this corpus.

## 7 · The comparison with the person (S7.4): what is missing

§E.4 compares each choice of the shadow mode with the person's decision on the matching pull request. **Today there is nothing to compare
with**, and the chain lacks five links, each measured:

1. **No preview pull request exists.** `propose` is off (`REGULATORY_MAINTENANCE_PROPOSE` unset); switched on, it is dry — a git bundle
   artifact, `contents: read`, no push (§8, «Track M automation S5: the workflow file under `.github/`»); pushing `maintenance/*` and
   opening a pull request are not built, and `workflow.mjs` M5 and M8 refuse the permissions they would need.
2. **The join key is not carried.** A decision is recorded per `proposal_id` (`agent/implement/ledger.mjs`: `approval_id`, `proposal_id`,
   `outcome` granted/denied, `decided_by`, `decided_at`); the planner mints the `proposal_id` from the `change_id` and the verification id,
   but `assessment.json` `composed[]` carries the `edge_id`, not the `proposal_id`. One field would join them.
3. **Only A1 would ever have a pull request.** A2 composes nothing (a corrigendum has no home in `data/`, C-3) and A0 has no operation
   at all: with every switch on, the alerts would still have no person's decision to be compared with. They need a verdict surface of
   their own — the review queue of mechanism 8 is the natural one.
4. **No maintenance proposal has ever been decided.** The decision ledger holds the one decision a person made through the release chain;
   none is about a composed edge. Zero cases is not «zero disagreements».
5. **What counts as «the person refused»** is undefined: a `denied` decision, a closed pull request, a merged one with the edge edited.
   Proposed: `denied`, or closed unmerged, is a refusal; a merge with the composed bytes changed is a correction, counted apart.

Until 1–4 exist, every shadow entry carries `person: null` and the run `person_comparison.available: false`. **`propose` was not switched
on** to change that (the prompt forbids it).

*Note, 7 Dec 2026 (Track M automation S8, §11): link 2 is built — `composed[]` and the A1 shadow entry carry the `proposal_id`. Links 1
and 5 are designed for S10, link 3 for S9 (a review ledger of its own); link 4 is unchanged. `propose` is still off.*

## 8 · Questions for the author — not decided

*Note, 7 Dec 2026: all four were decided in Track M automation S8 — §11 and §8 of `docs/ROADMAP-v2.md`, one row each. The questions keep
S7's words.*

- **M-1 · `repeals` beside `in force`.** Two of GH-1's three confirmed A1 cases are `repeals`, and the corpus gives both repealed acts
  `status:in-force`; mode 2 never changes a status, so it would publish an edge saying an act is repealed next to a status saying it is in
  force, and neither channel says whether the repeal is of the whole act. The shadow mode flags it and applies §E.4 as written. Options:
  (a) `repeals` stays in A1 as written; (b) `repeals` stays in A1 only when the act's status is not `in-force`/`applicable`; (c) `repeals`
  leaves A1 — mode 1 only.
- **M-2 · the second channel that cannot run.** 8 of GH-1's 11 A1 candidates were `source_unavailable`: the relating acts are not on the
  watchlist, which holds the acts `data/` cites. Including them would make criterion 1 testable on more cases; the cost: one more
  manifestation and two SPARQL questions per relating act each run (GH-1 retrieved 42 CELEX in about three minutes at one request a
  second), and stored texts of acts the site does not cite — under the same undecided reuse points.
- **Q-3 · A0 from a text alone.** A text that moved in an Article a rule or claim cites is one channel. Hold it (as the shadow mode does),
  or admit it as an alert because an alert only adds uncertainty?
- **Q-4 · revert on an absence.** Should a published edge be reverted when its row disappears (mechanism 6 as written), or only on a
  positive contradiction (mechanism 3's reading)?

## 9 · The promotion criteria (S7.5)

**Decided by the author on 7 Dec 2026** (§8, «Track M automation S7: the promotion criteria of the A0 stage» and «… of the A1 stage»).
They are what the shadow ledger must show before a stage may be switched on; switching it on stays a session of its own (S9, S10), run
only when the author approves it.

| | **A0 stage** (A0 alerts, A2 corrigenda) | **A1 stage** (amends/repeals edges) |
|---|---|---|
| stable runs (mechanism 2) | each case the same in **4** consecutive recorded shadow runs | **4** |
| real cases | at least **10** A0 or A2 cases seen in shadow | at least **20** A1 cases |
| compared with a person | **each read by a person** | **each compared with the person's decision on its pull request** |
| false positives / refused | **none the person would have refused** | **zero false positives**, none refused — a false positive being a case the shadow would publish that a person denied or closed unmerged |
| cap per run (mechanism 4) | **10** | **3** |
| halt (mechanism 5) | more than **20** new detections in one run | **20** |
| review deadline (mechanism 8) | **30 days** after publication | **30 days** |

**In the code.** `SHADOW_POLICY` carries the run-time numbers (N, the caps, the halt threshold) and `PROMOTION_CRITERIA` the whole table,
both citing the rows; `promotionOf(ledger runs)` reports each stage against it, counting **only runs on real stores** and a case as
compared **only when a person's verdict is attached** — which nothing here can do (§7). So both stages report «not met» today, and must:
for A0, the review surface of mechanism 8 does not exist; for A1, the preview pull request does not.

**What the numbers say about time.** At one recorded run a week (SA-0, not adopted), N = 4 is four weeks of the same result per case.
GH-1 gave 6 A2 cases and 0 A0, and 3 confirmed A1 cases: 10 A0-stage cases are within reach if corrigenda keep coming; 20 compared A1
cases need both the comparison and more confirmed relations than one run gives — which is M-2's question.

## 10 · What S7 did not do

It published nothing and switched nothing on: no schedule, `record` `if: false`, the variable unset, `propose` not run; no GitHub dispatch;
no workflow file changed — the shadow step is not in `regulatory-maintenance.yml`, and adding it is a checkpoint naming the file. It
amended no text of §E.3 or §E.4 and did not touch `docs/AI-SAFE-BOUNDARIES.md`; it created no key or identity; it did not create
`agent/orchestrator/dispatchers.mjs` or modify `agent/policy/`, `agent/production/`, `agent/release/`; it added no change type to the
transition table; it decided no number on the author's behalf.

## 11 · What S8 amended, and what it did not (Track M automation S8, 7 Dec 2026)

Written by **Track M automation S8** (`docs/prompts/v2-track-m-automation-s8.md`; `docs/ROADMAP-v2.md` §8, «The scope of the Track M
automation session S8» and the rows after it), on `claude/serene-gauss-67axfj` from `main` `3dfa866`. One text, one checkpoint: each row
below was committed before the commit that amends its text. **Nothing was switched on**: no class publishes, `record` stays `if: false`,
`REGULATORY_MAINTENANCE_PROPOSE` is unset, `propose` was not run, no grant names the new categories, no key or secret was created,
`agent/orchestrator/dispatchers.mjs` does not exist, SA-0 and SA-2 are not adopted, and `data/` is byte-identical.

**The order** (§8, «Track M automation S8: the order of the texts»). Every text in scope presupposes the exception, so each wording was
approved in order, each row conditional on T6; the exception was asked last; the amending commits followed T6's row, and
`docs/AI-SAFE-BOUNDARIES.md` was the last of them.

| # | Text | Row (§8, «Track M automation S8: …») | Amended? | What changed — and what did not |
|---|---|---|---|---|
| T1 | `docs/SCHEMA-EVOLUTION.md` §4 | «T1, the provenance field» | **yes**, text only | the field `machine_record` `{class, recorded_at, change_id, verification_id}`, beside and never instead of `last_verified`. **Not enforced**: admitting it in `data/` is a MAJOR `$schema_version` bump of the data contract (adding a type is breaking), and map-audit M-09 still refuses a null-dated edge — S9 (A0) and S10 (A1) |
| T2 | `agent/release/` C7, C8 and its README | «T2, the machine decision path» | **yes**, code with tests (G16b, G19a–c) | the `grant_based` path now requires the grant at the commit's parent and every file inside its `path_allowlist` (a scope gap, closed now); a `machine_grant` path for `maintenance-auto:` commits, judged by `agent/release/machine.mjs` — grant, class, category, `production`, paths, and the shape of the `data/` diff. **No key signs it**; the gate's output on the real history is unchanged |
| T3 | `docs/AUTONOMY-AUTHORIZATION-POLICY.md` §5 (the prompt's «§19–§20» is the protocol's numbering), `agent/policy/categories.mjs` | «T3, the categories» | **yes**, line by line | `uncertainty_flag` (A0, A2) and `document_relation` (A1), automatable — twenty-one categories, seven eligible; `categoriseProposal` step 6a derives them only from the exact shapes; the two pins count seven |
| T4 | `docs/LIMITED-AUTONOMY.md` §3, `agent/policy/governance.mjs` | «T4, the grants» | **yes**, line by line | `data/instruments.json` and `data/applicability.json` eligible for the A0–A2 fields only; `requires_verification` grantable **one way** (raised to true); `production` grantable only when every category is a mode-2 one. **Claims stay never-automatic.** Finding **F-3**: `policyInForce` intersects environments across grants, so a production-only grant would disable the existing runner's — S9's question |
| T5 | `docs/AUTONOMY-POLICY.md` (Class D, prohibition 15) | «T5, the publishing exception» | **yes** | one named exception, mode 2 for A0–A2 under a grant; the rest of Class D and the other prohibitions whole |
| T6 | `docs/AI-SAFE-BOUNDARIES.md` §0, §3 | «T6, the exception for A0–A2» | **yes**, last | a new §0a, verbatim, and pointers in the §2 `data/*.json` row and §3's first red bullet; prohibitions 1–8 whole for everything else |
| T7 | the page label (mechanism 7) | — | **no** | it changes a published file: S9's, with the browser QA |
| T8 | `docs/ATTESTATION-FORM.md`, attestation-audit A-2/A-3 | — | **no** | SA-2's only; SA-2 not adopted |
| T9 | `docs/CONTENT-FRESHNESS-POLICY.md` §4–§5, `tools/freshness.mjs` | — | **no** | SA-2's only |

Dated notes, keeping the old words, where S8 made a sentence false: architecture §E.3 and §E.4, the `AGENTS.md` index row,
`docs/MAINTENANCE-PIPELINE.md` §7 (the SA-2 draft rebased onto T4, its proposal unchanged).

**§8's questions, decided** (each its own row):

- **M-1** — `repeals` is A1 only beside `status:repealed`, recorded by a person; beside any other status it is held and flagged. Built in
  `shadow.mjs` (`M1_REPEALS_ONLY_BESIDE`).
- **M-2** — the relating acts' texts are fetched on demand, each only when it is the relating act of an A1 candidate in the same run; built in S10, under the five reuse
  points of `docs/SNAPSHOT-STORE.md` §8, still undecided.
- **Q-3** — A0 from a text alone is admitted as an alert, held to N like every A0; a claim reached is held for a person in every A0 (T4).
  Built in `shadow.mjs` (`A0_REACHABLE`, `held_for_person`).
- **Q-4** — a published edge is reverted only on a positive contradiction; a row merely gone goes to the review queue and causes nothing.
  Built with A1, in S10.

**§7's links** — the comparison with the person:

- **A1** («… the comparison with the person, A1»): the join key is **built** — `edgeProposalId` in `agent/maintenance/plan.mjs`, carried by
  `composed[]` and by the A1 shadow entry, equal to the `DataProposal`'s own id (link 2). The preview pull request is **designed, for
  S10**: `contents: write` and `pull-requests: write` on `propose`, a row amending `workflow.mjs` M5, M7 and M8, the owner's variable; a
  refusal is `denied` or closed unmerged; a merge with edited bytes is a correction, counted apart (links 1 and 5).
- **A0, A2** («… the comparison with the person, A0 and A2»): the verdict surface is **designed, for S9** — a review ledger of its own,
  append-only, one line per shadow key (`outcome` upheld | refused, `decided_by`, `read_at`), written only by a person through a command of
  `agent/maintenance/` that refuses an agent as `decided_by`, on the never-automatic paths, unsigned; after S9 it is mechanism 8's queue,
  the 30-day deadline counted from `machine_record.recorded_at` (link 3).

Link 4 is unchanged: no maintenance proposal has been decided, so both stages still report «not met», as they must.

**For S9 and S10, found here and not done:** the data-contract bump for `machine_record` and M-09's null-dated edge; F-3; the page label;
the review ledger; and, for A1, that regenerating `instruments/` pages lies outside the eligible paths, so the grant or the build has to
say who regenerates them.

## 12 · What S9 built, and why nothing is switched on (Track M automation S9, 7 Dec 2026)

Written by **Track M automation S9** (`docs/prompts/v2-track-m-automation-s9.md`; `docs/ROADMAP-v2.md` §8, «The scope of the Track M
automation session S9» and the rows after it), on `claude/vigilant-lovelace-w4l0i4` from `main` `6ce7e7f`. One change, one checkpoint:
each row below was committed before the commit that applies it. **Nothing was switched on**: no grant was written, `record` stays
`if: false`, no schedule, no workflow file changed, `propose` not run, no key or secret, `agent/orchestrator/dispatchers.mjs` absent, and
`data/` byte-identical.

**What A0 presupposed, and the order** (§8, «Track M automation S9: the order of what A0 presupposes»: c → a → b → d, (e) last).

| | What | Row (§8, «Track M automation S9: …») | Built? | What changed — and what did not |
|---|---|---|---|---|
| (c) | the review ledger (mechanism 8; §7 link 3) | «where the review ledger lives» | **yes**, with tests | `agent/maintenance/review/review.mjs` — `record`, `list`, `queue`; `reviews.jsonl` committed, append-only, hash-chained, one line per shadow key, `upheld` or `refused`; an agent of the capability register, the pipeline, a bot or a `SIMULATED:` name refused as `decided_by` at write **and at read**; a key must be an A0 or A2 case of a recorded shadow run. `shadow.mjs` attaches the verdict by key; `promotionOf` joins the ledger at report time. `agent/maintenance/review/` is the sixteenth never-automatic path. Not authentication, not a signature, not an approval |
| (a) | the data contract for `machine_record` | «the data contract for `machine_record`, A0 and A2» | **reader yes, contract no** | expand, then contract: `tools/machine-record.mjs`, run by `validate.mjs` §5c, checks the shape wherever the field appears; the contract is **not** accepted and still refuses the field. Measured: the tool calls the addition compatible (2.0.0 → 2.1.0), not MAJOR — T1's MAJOR is A1's null-dated edge. The acceptance and the two `$schema_version` lines go in the commit of the first machine record |
| (b) | the page label (mechanism 7, T7) | «the page label, mechanism 7 (T7)» | **yes**, with the browser QA | `js/machine-record.js`, read by `js/applies.js` (a warn box) and `js/instrument-view.js` (a badge): «Flagged by a machine reading — no person has read it», the change, the review deadline (`recorded_at` + 30 days, computed at render; overdue past it). Without the field every output is unchanged — the generated pages are current |
| (b′) | provisions and the pre-rendered pages | «provisions and the pre-rendered pages» | **yes**, in the shadow mode | `A0_REACHABLE` is rules only: an alert reaching a provision is held for a person, because `instruments/<id>/index.html` is pre-rendered outside every eligible path — the gap S8 found for A1, found here for A0. Revisited in S10 |
| (d) | F-3 | «F-3, how grants combine» | **yes**, line by line | `policyInForce()` composes the runner's policy from the non-mode-2 grants only and returns each mode-2 grant whole as `mode2`; a mixed grant is refused at write and at read. The runner's live policy is unchanged |
| (e) | real shadow runs | «real shadow runs, and the next session» | **no** | needs the five reuse points (`docs/SNAPSHOT-STORE.md` §8), the shadow step in the workflow, a durable home for the shadow ledger and a schedule (SA-0) — none decided. The next session, S9b |

**S9.5, `promotionOf` on the real ledger, as reported:** no shadow ledger in this container; 0 real runs; the A0 stage — 0 real cases of
10, 0 read by a person — **not met**; the A1 stage likewise. So **A0 is not switched on, and no grant was proposed**: the switch needs
`met: true` and a checkpoint naming the grant (category `uncertainty_flag`, environment `production`, path `data/applicability.json` only,
the fields `rules[].requires_verification` and `machine_record`, an expiry), written by a person.

**Found and not changed:**

- **F-S9-1 · a person's flag under a machine record.** With `machine_record` present, the label replaces the old rendering of
  `requires_verification` (the rule's «Requires verification» box, the provision's «article number not confirmed» badge): 68 of 118
  provisions and all 33 rules carry a `verification_note` that is not a doubt, so the two cannot be told apart by the note. If an alert is
  ever written on a record a person had already flagged, the person's flag stops being shown while the alert stands. Proposed for the
  switching session: the pipeline holds for a person any record whose `requires_verification` is already true.
- **F-S9-2 · the shadow ledger is not durable.** It is git-ignored by S7's row; in a cloud container it is lost with the container, so
  four consecutive runs cannot accumulate here. S9b's question.
- **F-S9-3 · `docs-check` warnings 11, against 10 recorded at S8's start.** Not a change of tree: `docs-check` on S8's own base,
  `3dfa866`, gives the same 11 warnings today, line for line, and this branch gives the same 11. What moved is outside the tree (the
  fetched refs or the date it reads), not attributed further.

**What S9 did not do:** it wrote no grant and switched nothing on; it changed no workflow; it did not run `record`, `propose` or a live
acquisition; it accepted no contract and wrote nothing to `data/`; it touched no A1 work (edges, `propose`, the preview pull request,
M-2, Q-4); it adopted neither SA-0 nor SA-2; it changed no promotion criterion.

## 13 · What S9b decided and built: real shadow runs, nothing published (Track M automation S9b, 7 Dec 2026)

Written by **Track M automation S9b** (`docs/prompts/v2-track-m-automation-s9b.md`; `docs/ROADMAP-v2.md` §8, «The scope of the Track M
automation session S9b» and the rows after it), on `claude/gallant-edison-cfw8qz` from `main` `07e6f74`. One change, one checkpoint: each
row was committed before the commit applying it. **Nothing publishes**: no grant, no class switched on, `record` `if: false`, `propose`
off, `data/` and `instruments/` byte-identical, no dispatch from this session.

**S9b.1, measured** (§8, «Track M automation S9b: what a real shadow run needs, and the order»). On the suite's shadow scenario — every
class present — with a sentinel sentence planted in the stored texts: **0 of 67 six-word runs of stored text and 0 of 9 SPARQL answer
lines** reach `shadow-ledger.jsonl`, `shadow.json` or `shadow.md`; the sentinel is not in `assessment.json`. `shadow.mjs` reads from the
store only the `corrigenda-eng-v1` answers, keeping a count. **Values read from SPARQL answers are in the ledger by design**: CELEX
numbers, relation names, an English-expression count. So `record` depends on all five reuse points, a container run on none, a public
ledger on point 4 alone. **F-S9b-1, found and fixed**: `assess` handed the shadow the planner's `text_changes`, stripped of `impact` and
`snapshot_id`, so an A0 from a text (Q-3) could never appear in a real run (0 entries against the detector's 1); the suite built that
input by hand.

| Step | Row (§8, «Track M automation S9b: …») | Decided | Built |
|---|---|---|---|
| 1 | «F-S9b-1» | fixed with a test | `assess.mjs` pairs each planned text change with the detector's (checked by CELEX and comparison) and carries `snapshot_id` and the reach as record ids only; the test «S9b.1 · F-S9b-1» drives assess → shadow end to end, failed before, passes |
| 2 | «point 4, for the shadow ledger» | the ledger's metadata may publish — **the author's decision, not a reading of the notice**; point 4 for the SPARQL answers, and points 1, 2, 3, 5, undecided | — |
| 3 | «the shadow ledger's durable home» (F-S9-2) | the branch **`shadow/ledger`**, `shadow-ledger.jsonl` only | `agent/maintenance/schedule/shadow-branch.mjs`: commits the ledger file and nothing else, guards base..head (one path, append-only, chain verified, real runs only), never pushes; `parseLedger` factored out of `shadow.mjs`, one reader of the chain; test «S9b.3» |
| 4 | «the shadow step … and the store artifact» | a fifth job, push on `live` only; `regulatory-store` kept **1 day** | the `shadow` job (`contents: write` only): shadow.mjs → guard → push to `refs/heads/shadow/ledger`, commit and push on `live` only; `workflow.mjs` M4 (five jobs), M5 (two writers), M7 (each its own branch), M9 (the token once in each writer), **M13** (the shadow job's order and live-only write), each with planted variants |
| 5 | «the schedule, only the schedule» | **one weekly live schedule**, `41 4 * * 3`; **SA-0's text not adopted** (the session corrected its question first) | the trigger; a scheduled run reads as `live`; M2 admits exactly that schedule; four planted variants |

**`promotionOf` on the real ledger, as reported:** no ledger in this container and none on GitHub yet — 0 real runs; A0 0 of 10 cases, 0
read; A1 0 of 20; **not met**. What it takes from here: the first scheduled Wednesday after this reaches `main` starts `shadow/ledger`; the
first run of a fresh ledger halts on the standing list (S7: 105 new, above the author's 20), which leaves the streaks intact; a case first
counts at the fourth consecutive recorded run, **three weeks after the first**, and only once a person has read it into
`agent/maintenance/review/reviews.jsonl` (A0, A2). A1 still has nothing to be compared with: the preview pull request is S10's.

**Found and not changed:**

- **F-S9b-2 · the shadow job's clone and an unreachable branch.** If cloning `shadow/ledger` fails for a reason other than its absence,
  the job starts an empty ledger; its push is then refused as a non-fast-forward (no force), so nothing is lost, but that run is not
  recorded. Not distinguished in the job; the run's log says it.
- **F-S9b-3 · the owner's settings.** A ruleset forbidding force-push and deletion on `shadow/ledger`; that Actions may push with the
  workflow token — whether the repository's Actions settings honour the job's declared `contents: write` is **not measured here**, and
  the first scheduled run will say it. Neither is in the tree; neither was set by this session.
- **F-S9-3 resolved itself:** `docs-check` gives 10 warnings at this session's start and end, the number S8 recorded.

**What S9b did not do:** it switched no class on and wrote no grant; it did not enable `record`, decide points 1, 2, 3 or 5, or adopt
SA-0's text (evidence branch, monitoring document, preview pull requests) or SA-2; it dispatched no workflow and pushed no branch but its
own; it touched no A1 work (edges, `propose`, M-2, Q-4, the `instruments/` pages) and no promotion criterion; F-S9-1 is unassigned.

## 14 · What S10 built, what is still off, and the switch-on runbook (Track M automation S10, 7 Dec 2026)

Written by **Track M automation S10** (`docs/prompts/v2-track-m-automation-s10.md`; `docs/ROADMAP-v2.md` §8, «The scope of the Track M
automation session S10» and the rows after it), on `claude/gallant-gates-syux6i` from `main` `3d26719`. **The last session of the
automation programme**, by the author's answer to the scope question: in place of the prompt of a session after, this section ends with
the runbook the author follows when a stage's criteria are met. One change, one checkpoint: each row was committed before the commit
applying it. **Nothing is switched on**: no grant, no class, `propose` off unless the owner sets its variable, `record` `if: false`,
`data/` and `instruments/` byte-identical, no dispatch and no push but this session's branch.

| Step | Row (§8, «Track M automation S10: …») | Decided | Built |
|---|---|---|---|
| S10.1 | the scope row | the shadow ledger read: **`shadow/ledger` does not exist** on the remote — the workflow's only runs are the two dispatches of 6 Dec 2026, before S9b's schedule | — |
| S10.2 | «the preview pull request, the permission» | built, **off by variable**; point 4 of `docs/SNAPSHOT-STORE.md` §8 extended to `maintenance/*` branches and their pull requests, for the composed edge's metadata only | `agent/maintenance/schedule/preview-pr.mjs`: on a `live` run with `REGULATORY_MAINTENANCE_PROPOSE` = `on`, each preview pushed to `maintenance/<edge id>` (never `main`, never forced, once per branch) and opened as one **draft** pull request against `main` through `api.github.com`; the `propose` job gains `contents: write` and `pull-requests: write`; `workflow.mjs` M5, M7, M8, M9, M12 amended, each with planted variants; bundles carry `change_id`. Link 1 of §7 |
| S10.2 | «"refused", and the join with `promotionOf` for A1» | **decision ledger + review ledger** | `agent/maintenance/review/review.mjs` `a1Verdicts`: a person's latest decision by `proposal_id` (simulated and non-person decisions skipped); `denied`, or a review `refused`, is a refusal; `granted` with the edge as composed upheld, with the edge changed a **correction, counted apart**; `promotionOf` joins it for A1; the `promotion` command. Link 5 of §7 |
| S10.4 | «Q-4, the revert, read against §0a» | **detect, report, a person removes** — Q-4's «reverted» read as «reported for removal» | `agent/maintenance/schedule/contradiction.mjs`: every published A1 edge read against each run — *contradicted* (the relating text moved and no longer names the related act inside an Article) or *gone* (no row in the latest `relations-v1` answer) — in the run's `machine_edges` and at the head of the review queue; **nothing removed**: §0a and `agent/release/machine.mjs` unchanged |
| S10.3 | «M-2, built as measured» | **as measured**: about +9% (8 requests, 2.18 MB, 15.6 s on one live acquisition), no cap | `agent/cellar/acquire.mjs` phase 4: the relating act of each of this run's A1 candidates whose text the store lacks, manifestation only; the texts stay in the store, under the reuse points |
| S10.5 | «the `instruments/` pages, and who regenerates them» | **the machine regenerates, the gate checks** | `agent/policy/governance.mjs`: `instruments/`, `network.html`, `datasets.html` eligible, and only to a `production` grant whose one category is `document_relation`; `agent/release/machine.mjs` `generatedPageProblems`: an A1 commit carries only its added edges' two ends' pages and the two lists; any page in an A0 or A2 commit refused (test G19d) |
| S10.6 | «the contract for an edge with `machine_record`» | **expand the readers, defer the acceptance** | `tools/machine-record.mjs` admits A1 on a relationship, with `last_verified: null` and `requires_verification: true`; `tools/map-audit.mjs` M-09 admits that null on such an edge and no other; `tools/data-contract.json` **not** accepted (the MAJOR, `instruments` 2.0.0 → 3.0.0, lands with the first A1 record) |
| S10.7 | — (a reading, no change) | `promotionOf` reported, below | — |

Each code change has its test, failing before and passing after. **The session's own judgments, stated for the author:**

- **M-2 gaps do not halt.** A relating act fetched on demand that does not answer is recorded as a retrieval gap marked `on_demand: 'M-2'`
  (`agent/snapshots/record.mjs` `observeGap`), and `anomaliesOf` (mechanism 5) skips it: otherwise every unserved relating act would halt
  the whole run, which M-2's row did not ask for. The A1 candidate it concerns stays held by criterion 1, as before M-2.
- **Two earlier tests were changed, not only extended.** S9.2's boundary test of `review.mjs` now admits exactly one read of `data/`,
  `data/instruments.json`, which the A1 join needs to tell an edge granted as composed from one changed; S9.3's «an edge's machine record
  is not yet admitted» is replaced by S10.6's assertions.
- **The workflow's header comment** still called `propose` dry; corrected under S10.2's row (comment only).

**`promotionOf`, as reported (S10.7).** `node agent/maintenance/review/review.mjs promotion` on an empty ledger — there is none to fetch:
**0 real runs; A0 0 of 10 cases, 0 read; A1 0 of 20, 0 compared; not met.** Nothing is switched on, for that reason first.

When, at the earliest. The first scheduled run is **Wednesday 9 Dec 2026**, 04:41 UTC; a fresh ledger's first run halts on the standing
list (§6), which leaves the streaks intact. A case first counts at its fourth consecutive recorded run: **30 Dec 2026** at the earliest,
if GitHub runs every schedule (a skipped or failed run is not recorded, and «consecutive» is the ledger's, not the calendar's).

- **A0** needs 10 cases, each read by a person, with at most 10 ready in one run: 30 Dec 2026 at the earliest — **but S7's real runs saw
  no A0 detection on this corpus** (M-3): A0 is met only when changes reach rules.
- **A1** needs 20 cases, each compared with a person's decision, and its cap is 3 per run, above which nothing of A1 would publish
  (mechanism 4): at least seven runs with cases, from the fourth — **10 Feb 2027** at the earliest. **S7's real runs saw 11 A1
  detections in all** (3 eligible), S10.3's measurement 10 candidates: **today's corpus cannot supply 20**; A1 is met only as new amending
  or repealing acts appear, and only with `propose` switched on, so that each case has a pull request a person decides.

**Found and not changed:**

- **F-S10-1 · nothing writes a machine commit.** The release gate judges a `maintenance-auto: ` commit (`agent/release/machine.mjs`) and
  `agent/policy/` can hold a mode-2 grant, but **no code composes one**: nothing writes an edge with `machine_record`, regenerates its
  pages, commits it with `Proposal`, `Grant`, `Machine-Class` and `Change-Id`, and brings it to `main`. `met: true` and a grant are
  therefore necessary and **not sufficient**: the writer is work of its own, behind its own rows, and how it reaches `main` is a question
  for branch protection (`docs/DEPLOYMENT.md` §3a) as much as for the gate. No session is planned for it: it is worth building only once
  a stage is met.
- **F-S10-2 · A1's cap and M-2.** With M-2 the eight relating acts that were `source_unavailable` may now be held; if more than 3 A1
  cases are ready in one run, **none** would publish and all go to a person, until decisions bring the ready count to 3 or fewer (a
  merged edge is recorded and leaves the candidates). How the code reads; no real run since M-2 has measured it.
- **F-S10-3 · a person's reading under a machine record.** `docs/SCHEMA-EVOLUTION.md` §4 says `machine_record` stays once a person adds
  `last_verified`; S10.6's reader, like S9's `requires_verification` rule for A0 and A2, refuses a dated edge that still carries it.
  Which of the two a person's reading leaves is **F-S9-1**, left open by the S10 prompt.
- **F-S9b-2 and F-S9b-3** stand: no run has yet said whether the repository's Actions settings honour the shadow job's `contents: write`;
  the same is now true of the `propose` job's two write permissions.

### 14.1 · The switch-on runbook

For the author. Each step is a person's; the tree enables nothing by itself, and every number below is the author's, set in §9.

**1 · Read the shadow ledger.** After a scheduled Wednesday run:

```
git fetch origin shadow/ledger
mkdir -p /tmp/shadow && git show origin/shadow/ledger:shadow-ledger.jsonl > /tmp/shadow/shadow-ledger.jsonl
node agent/maintenance/review/review.mjs queue     --shadow /tmp/shadow
node agent/maintenance/review/review.mjs promotion --shadow /tmp/shadow
```

`promotion` joins the review ledger (`agent/maintenance/review/reviews.jsonl`) and the decision ledger
(`agent/implement/decisions/decisions.jsonl`). A ledger that does not verify is reported, never repaired.

**2 · Make the cases count.** A case that no person has judged never counts.

- *A0 (and A2).* Read each queued case against its source and record the verdict yourself:
  `node agent/maintenance/review/review.mjs record --key KEY --outcome upheld|refused --by "<your name>" --shadow /tmp/shadow`, then commit
  `reviews.jsonl`. Contradicted or gone A1 edges (Q-4) head the queue: removing one is a mode-1 commit of yours.
- *A1.* Set the repository variable `REGULATORY_MAINTENANCE_PROPOSE` to `on`, and in the repository's settings allow GitHub Actions to
  create pull requests; a ruleset on `maintenance/*` is yours to choose. Each live run then opens draft pull requests; decide each
  proposal in the decision ledger by its `proposal_id` (granted or denied), or close the pull request and record
  `--outcome refused` for its `A1|<change id>` key. A merge with the edge edited is a correction, counted apart.
  *(12 Dec 2026, the Shadow → Propose integration, §8 «Track M: the Shadow → Propose integration»: `propose` now runs after `shadow`
  and builds only what traces to the Shadow record of the same workflow run; each draft carries a «Shadow traceability» section — the
  Shadow run, the assessment hash, the key, the class, mode 2's verdict with its reason and flags, the halt and the anomalies, and the
  statement that it is not an approval. A case mode 2 may not publish — an M-1 `repeals`, a run that halted — is still proposed to you,
  with the restriction written in it. `docs/REGULATORY-MAINTENANCE-WORKFLOW.md` §2a.)*

**3 · The check.** A stage may be switched on only when `promotion` prints `MET` for it: enough real cases, each compared, **none
refused**. `MET` is the criteria, not a switch.

**4 · The checkpoint.** A row in `docs/ROADMAP-v2.md` §8 in your words, committed first; then **one grant per stage**, written by you —
a grant mixing a mode-2 category with any other is refused — through `node agent/policy/cli.mjs grant`, with `--by`, `--authority`
(the row) and `--until` (an expiry: a grant with no end is refused), `--environments production`, and:

| Stage | `--categories` | `--paths` | `--fields` |
|---|---|---|---|
| A0 (rules only, S10.5's row) | `uncertainty_flag` | `data/applicability.json` | `data/applicability.json:rules[].requires_verification\|machine_record` |
| A1 | `document_relation` | `data/instruments.json,instruments/,network.html,datasets.html` | `data/instruments.json:relationships[]\|machine_record` |

`validateGrant()` refuses a grant that breaks a rule and says which; nothing in this section was run against the grant ledger, which is a
person's. In the commit of the first machine record of a class, accept the data contract (`node tools/data-contract.mjs accept
<dataset>`, a person's) and set its `$schema_version` line to the version `accept` gives: by S9's and S10.6's rows a MINOR for the first
A0 or A2 record of a dataset (2.0.0 → 2.1.0 today), a MAJOR for the first A1 edge (`instruments` → 3.0.0) (`docs/SCHEMA-EVOLUTION.md` §4).

**5 · What still has to exist** before anything is published: the writer of F-S10-1. Until it is built, a grant authorises a commit that
nothing makes.

**6 · Switching off.** `node agent/policy/cli.mjs revoke --grant <grant_id> --by "<your name>"`, and unset `REGULATORY_MAINTENANCE_PROPOSE`.
A revoked or expired grant enables nothing; the gate refuses a `maintenance-auto: ` commit under it from that moment.

**What S10 did not do:** it switched no class on and wrote no grant; it did not enable `record`, decide reuse points 1, 2, 3 or 5, or
change a promotion criterion; it did not set `REGULATORY_MAINTENANCE_PROPOSE` or any repository setting; it dispatched no workflow, pushed
no branch but its own, and wrote nothing to `shadow/ledger`, the review ledger or the decision ledger; it read no legal text for its
meaning; F-S9-1 is still unassigned.
