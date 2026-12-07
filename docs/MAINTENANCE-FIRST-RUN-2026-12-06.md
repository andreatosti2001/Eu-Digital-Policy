# The first real runs of the regulatory maintenance workflow, 6 Dec 2026

**Lifecycle:** active · **Authority:** canonical · **Home of:** what Track M automation S6 measured on 6 Dec 2026 — the first real dispatch of `.github/workflows/regulatory-maintenance.yml`, the faults injected, the replay, the noise, the concordance on a live store, the readiness facts and the measurements for «mode 2» · **Catalogue:** `docs/README.md`

Written by **Track M automation S6** (`docs/prompts/v2-track-m-automation-s6.md`; `docs/ROADMAP-v2.md` §8, «The scope of the Track M
automation session S6» and the rows after it), on `claude/blissful-clarke-7er0q3` from `main` `7ee6502`. **Observe only**: nothing was
switched on, nothing was pushed but this branch, `data/` was not written (SHA-256 of every file compared before and after each step that
read it). **No text was read for its meaning.** Every CELEX, relation and row below is what the pipeline retrieved or produced on that day,
named with its run; none is a fact this document asserts about the law, and none has been read by a person.

---

## 0 · In one paragraph

The workflow ran on GitHub for the first time — run `47700321870`, `mode: live`, 20:52:25–20:56:22 UTC — and every stage that is
switched on ran and passed: `acquire` retrieved 42 CELEX (126 checks, 0 gaps) from `publications.europa.eu` in 3 min 3 s and verified the
store twice; `assess` ran with no network and wrote its report; `record` was skipped by its `if: false`; `propose` read the owner's switch,
found it off and did nothing. The same acquisition run from this session's container three minutes later gave **126 of 126 identical
SHA-256**, and the two assessments are identical apart from their `trace_id`. Every fault injected — 404, 429, 503, a cut body, an off-host
redirect, a changed row, a rewritten object, an evidence branch moved — ended as a named gap or a refusal. Two things the job shows a
person are less complete than the detector's own output (§3, F-1). Two more live runs 47 minutes later found **no byte changed** in any
check — and the same 105 detections again, because the detector compares with `data/`, not with the last run (§5). `record`, the schedule and
`propose` stay off; §7 says what each would need.

## 1 · What ran, where

| Run | Where | Started → ended (UTC) | Code | Store | Result |
|---|---|---|---|---|---|
| **GH-1** | GitHub Actions, run `47700321870`, `workflow_dispatch`, `mode: live`, started by the session through the API (§8, «Track M automation S6: the real dispatch, and the store artifact») | 20:52:25 → 20:56:22 | `main` `7ee6502` | fresh: `evidence/cellar` absent, so every comparison `no_previous` | success: `acquire` ✓ `assess` ✓ `record` skipped (`if: false`) `propose` ✓ (off) |
| **C-1** | this session's container, `node agent/snapshots/cli.mjs acquire --live --all --root <scratch>` | 20:52:39 → 20:55:45 | the same tree | fresh | 126 snapshots, 0 gaps; `verify --twice` the same outcome |
| **GH-2** | GitHub Actions, run `47705261794`, `mode: live`, the same row | 21:39:41 → 21:43:34 | `main` `7ee6502` | fresh | success, as GH-1 (§5) |
| **C-2** | this session's container | 21:39:52 → 21:42:43 | the same tree | **a copy of C-1's store** | 126 `identical`, 0 gaps (§5) |

GH-1 in numbers: the S1–S5 suites and `cli.mjs check` 19 s; retrieval 3 min 3 s — 84 manifestation retrievals and 84 SPARQL questions,
one request a second (the trace: 84 `cellar.retrieve`, 168 `cellar.sparql` spans); `verify --twice` 1 s; `assess` 1 s. The store: 105
objects, 84 histories, 126 lines, 42 indexes, 1 run; 4.9 MB unpacked, an artifact of 3,150,321 bytes. Annotations, as written: the
notice «No evidence branch», the warning «Regulatory change: 105 relation(s) the corpus does not record», the notice «Propose switched off».

**The store artifact.** By the §8 row, the session downloaded every artifact, verified the downloaded store here (`VERIFIED — 105
object(s), 84 history(ies), 126 line(s) (0 void), 42 index(es), 1 run(s)`, the same outcome twice), and then **deleted the
`regulatory-store` artifact** (`DELETE …/actions/artifacts/16008134951`, 204, at 20:57:07). It had been uploaded at 20:55:57: the stored
texts were downloadable from this public repository for about seventy seconds. The other five artifacts — the assessment, the records and
the traces of both jobs — stay, to 6 Mar 2027.

## 2 · S6.1 — GitHub against the container

| | GH-1 | C-1 |
|---|---|---|
| CELEX asked about | 42 | 42 — the same set |
| checks (manifestations + two SPARQL queries per CELEX) | 126 | 126 |
| **checks whose SHA-256 is identical** | **126 of 126** | |
| gaps | 0 | 0 |
| `store_digest` | `3d459ec0…` | `6b812ae5…` |
| `assessment.json` | identical to C-1's **apart from `trace_id`** | |
| `summary.md` | byte-identical | |
| `monitor.md` | different only in the retrieval timestamps it prints | |

The two `store_digest`s differ although every object is the same: the digest covers the history lines and the run record, which carry the
run's id, trace and retrieval times. **Cellar answers from GitHub's runners**, which `docs/CELLAR-CONNECTOR.md` §10 had left unmeasured.

## 3 · S6.2 — faults, end to end

The connector's and the store's suites inject each fault into one unit (`docs/CELLAR-CONNECTOR.md` §8, `docs/SNAPSHOT-STORE.md` §9). S6
carries each through the chain the workflow runs — acquire → verify → assess — in `agent/maintenance/schedule/selftest.mjs` (five tests
added; no network; the scripted world on `.invalid` hosts over the watchlist derived from the real `data/`):

| Fault | On | What it became |
|---|---|---|
| 404 on every format | the first CELEX of the watchlist, after a clean first run | a `DataGap(retrieval_blocked)` named by the connector; the store still verifies; the assessment lists it under `retrieval_gaps`, the last known hash carried and `last_known_is_current: false`; no comparison of the faulted retrieval among «no detection» |
| 429, persistent | the same | the same, after three attempts (the agent's default) |
| 503, persistent | the same | the same, after three attempts |
| a body cut at the limit | the same | the same |
| a redirect off the allowed host | the same | the same, and **no request reached the other host** |
| a SPARQL row added between two runs | an instrument's CELEX | `rows_changed`; a change the assessment names; its naming check not `confirmed` (the relating act was never retrieved); nothing composed |
| the same row | a CELEX only a source cites | `not_compared` at the detector, with its reason — **and absent from the assessment** (F-1) |
| an object rewritten after `acquire` | the store | `verify` fails and names the object: the workflow's «Verify the store, twice» step stops the job before `assess` |
| `evidence/cellar` moved between `acquire` and `record` | the committed workflow's own step, extracted from the file and run with `bash` against a local bare repository standing in for github.com (`url.insteadOf`, `GIT_ALLOW_PROTOCOL=file`) | exit 1, «Evidence branch moved:: acquire started from …, the branch is at … Nothing is recorded.»; also when `acquire` found no branch and one appeared; an unmoved branch and an absent one pass |

The object rewritten, a line changed and the branch rewritten **in git** were already refused by S5's guard tests, and still are.

**F-1 · what the assessment leaves out.** `agent/maintenance/schedule/assess.mjs` writes into `assessment.json` and `summary.md` neither
the rows the detector names `not_compared` nor the list of the detector's coverage gaps, which it only counts — 31 on GH-1 (§6). Both stay
in the contract records, which the workflow uploads. The job summary can therefore read more complete than the detector's own output.
**Not fixed in S6**, by the author's row «Track M automation S6: what the assessment leaves out»: S7 carries it. *(7 Dec 2026, Track M
automation S7: fixed — both files list the `not_compared` rows with their reason and the coverage gaps with what each lacks; the test
«S7.1 · F-1» failed on the code above and passes. `docs/MODE-2-DESIGN.md` §4.)*

## 4 · S6.3 — replay

- **The same `run_id` twice writes nothing** (the suite: the same seed mints the same `run_id`; every file of the store hashes the same
  before and after).
- **`assess` twice on the same store, the same `--as-of`**: through the CLI on C-1's store, `monitor.md` and `summary.md` byte-identical,
  the store's digest unchanged; **`assessment.json` not byte-identical: it differs in one field, `trace_id`**, which the tracer mints at
  random in a real run. The suite asserts the same: byte-identical under a deterministic tracer, equal apart from `trace_id` under two.
  The prompt asked for byte-identity; this is the difference, named.

## 5 · S6.4 — the noise between two live runs

Two more live runs, **47 minutes** after the first: **GH-2**, GitHub run `47705261794` (21:39:41–21:43:34, `main` `7ee6502`, every
switched-on stage passing; its `regulatory-store` artifact downloaded, verified here and deleted by 21:43:55, under a minute
after its upload), and **C-2**, in the container, **starting from a copy of C-1's store** — what `record` would give a weekly run — so
the pipeline's own diff classifies every check. The interval was the session's choice; the prompt names none.

| | |
|---|---|
| C-2's 126 checks against C-1's | **126 `identical`** — 42 manifestations, 42 `relations-v1`, 42 `corrigenda-eng-v1`; 0 `metadata_only`, 0 `text_changed`, 0 `rows_changed`; no new object (105) |
| GH-2's store against GH-1's, and against C-2's | 126 of 126 SHA-256 identical, each |
| GH-2's `assessment.json` against GH-1's | equal apart from `trace_id` |
| C-2's assessment against C-1's | **the same 105 changes, the same `change_id`s, the same checks, the same three operations composed**; the 53 comparisons with no detection now `identical` instead of `no_previous` |

**What it says, and what it does not.** Over 47 minutes, from two hosts, the Publications Office served the same bytes for every check:
no re-rendering, no flapping row. That is a floor, not a weekly rate: whether Cellar re-renders a manifestation between weeks, or a SPARQL
answer lags and catches up, is not measured by four runs on one evening, and `docs/SNAPSHOT-STORE.md` §10's open question stays open.

**What SA-0 would produce every week — measured, and the main fact for the author's reconsideration.** The detector compares the store
with `data/`, not with the previous run: C-2, with nothing changed in the world, raised **the same 105 changes and the same warning** as
C-1. With `record` on, a weekly schedule would therefore repeat, every week until a person acts on them, the warning «105 relation(s) the
corpus does not record» — 94 of them corrigenda the corpus has no home for (C-3), 8 relations whose second channel cannot run, 3 composed
operations. Without `record`, every week would also be `no_previous` throughout (§7). Either way the weekly signal would be the same
standing list, not what changed that week: a schedule without a «new since the last run» view, or without a home for the corrigenda
already examined, would be noise by construction rather than by the source.

## 6 · S6.5 — the concordance (§F.1) on a live store

The module of S3 (`agent/detector/store/concordance.mjs`) runs offline on answers typed from a reading. S6 repeated it **on C-1's store**:
the same relation and event taken out of a temporary copy of `data/` (`rel-eidas2-eidas-amends`, `tl-eidas2-2024-05-20-entry-into-force`),
`assess` run on that copy and on an untouched one, with a deterministic tracer; GH-1's store gives the same result. `data/` byte-identical
before and after. **Every difference is reported; none is resolved.**

| | removed copy | untouched copy |
|---|---|---|
| changes · naming checks · confirmed · composed | 106 · 12 · 4 · 4 | 105 · 11 · 3 · 3 |
| concordant · not compared | 12 · 2 | 13 · 2 |
| retrieval gaps · comparisons failed | 0 · 0 | 0 · 0 |

- **C-1 again, now confirmed.** The one detection the removal caused is the removed relation: `eidas` amended by 32024R1183, the naming
  check **`confirmed`** (the live store holds the amending act's text; S3's offline run could not read it), and the operation composed is
  **the person's edge exactly** — `rel-eidas2-eidas-amends`, `rel-kind:amends`, from `eidas2` to `eidas`, named at «Art. 1» (a position in
  the markup, not an article number read as a fact).
- **C-2 unchanged.** The removed event is not found: no input of the engine carries a date of an event.
- **The recorded answers against the live ones.** For the three acts S3 typed from `docs/TRACK-M-EIDAS2-READING.md` §3, the live
  `relations-v1` answers on both stores hold **the same relations**: 32024R1183 7 rows and 32024R2977 2 rows, identical with their dates;
  32014R0910 15 rows, the same relation and CELEX each, **each carrying a date the reading did not record** (S3 left those empty, as its
  module says). A difference of the record, not of the world; not resolved.
- **Not compared:** the answers recorded in `docs/FRESHNESS-READING-2026-12-05.md` §3 — S3's module typed none of them, and S6 did not.

## 7 · S6.6 — the readiness facts

| Part | Today | What S6 measured for it | What S6 measured against it | The §8 row it would need |
|---|---|---|---|---|
| a schedule (SA-0) | absent | the workflow runs end to end on GitHub in four minutes; Cellar answers from the runners; the hashes are the same from two hosts | **without `record`, every scheduled run starts from nothing**: every comparison is `no_previous`, and the same warning — 105 relations on GH-1 — would be raised every week for the same rows; most are corrigenda the corpus has no home for (§8 of this document, C-3 of `docs/MAINTENANCE-ENGINE.md`). The noise in §5 is measurable only by starting a run from an earlier store, which on GitHub only `record` does. **With `record`, the same list still repeats** (§5: C-2 raised C-1's 105 changes again): the warning says what `data/` lacks, not what changed since the last run | a row adopting SA-0 (`docs/MAINTENANCE-PIPELINE.md` §6) — and, for a schedule to compare anything, a row enabling `record` first |
| `record` | `if: false` | the guard, the branch-moved refusal and the store verified across hosts; ~3.2 MB a run, growth only on change | the five reuse points of `docs/SNAPSHOT-STORE.md` §8 undecided; the ruleset on `evidence/cellar` not set (`docs/REGULATORY-MAINTENANCE-WORKFLOW.md` §7); the store is public text once pushed | a row deciding the five points; the owner's ruleset, recorded |
| `propose` | off (variable unset) | its off path ran for real and did nothing; GH-1 would have given it 3 composed operations | **its on path has never run on GitHub**; even on, it is dry | the owner setting `REGULATORY_MAINTENANCE_PROPOSE`, recorded (architecture §C.7) |
| pushing `maintenance/*`, a preview pull request | not built | — | M5 and M8 of `workflow.mjs` refuse the write it needs | a later session and a row |

**None is switched on in S6.** SA-0 not adopted, the five points undecided, the variable unset — each by the S5 rows of 6 Dec 2026, which
nothing in S6 changed.

## 8 · S6.7 — the measurements for «mode 2»

Every detection of GH-1 (identical to C-1's) classified by `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §E.4, **without publishing anything
and without writing `data/`**. S6 proposes no criterion; S7 does.

| Class | Detections | Both channels agree? | What a mode 2 would have published | Why not, where it would not |
|---|---|---|---|---|
| **A0** alert (an amendment reaches a rule, provision or claim) | **0** | — | nothing | the three confirmed changes each reach their instrument and one edge from a proposal (the `ImpactAssessment` records), no rule, provision or claim |
| **A1** amends/repeals edge | 11 relations unrecorded: 8 amends, 3 repeals | **3 confirmed** (SPARQL row + the relating act's text naming the act inside an Article); 8 `source_unavailable` | at most **3 edges**, if the stability criterion held (§5) | 8: the relating act's text is not in the store — the relating act is not on the watchlist, so the second channel cannot run (criterion 1) |
| **A2** corrigendum with an English expression (`corrigenda-eng-v1`) | 94 corrigenda unrecorded: **6** with an English expression, 88 without | one channel by design | **6 alerts** | 88: no English expression — outside every class; a person has judged such cases before (`docs/FRESHNESS-READING-2026-12-05.md` §3) |
| **B** dates | — | — | nothing | the composed edges carry no date and no event; the SPARQL date column is not read into any field |
| **C** meaning | — | — | nothing | never |

The three A1 cases, as composed (each `last_verified: null`, `requires_verification: true`, its `verification_note` naming the answer
and the text by SHA-256): `rel-eecc-rspp-decision-repeals` (named at «Art. 35»), `rel-berec-regulation-open-internet-regulation-amends`
(«Art. 3»), `rel-eecc-open-internet-regulation-repeals` («Art. 1»). The six A2 cases: `rchg-18db99f27211` (on `avmsd`),
`rchg-ecf5e2acda5e` and `rchg-8eeb47b2faf5` (`eecc`), `rchg-aed5b6e7b2ae` (`mica`), `rchg-b501ccd766ca` and `rchg-c91ccf065ba5` (`csa`).

**What the measurement shows for S7, named and not decided:**

- **M-1 · a «repeals» edge beside an «in force» status.** Two of the three A1 cases are `repeals`, and the corpus gives both repealed
  acts `status:in-force`. Mode 2 is add-only and never changes a status (§E.4, mechanism 3), so it would publish an edge saying an act is
  repealed next to a status saying it is in force. Neither channel says whether a repeal is of the whole act or of part of it: the
  pipeline's own note says so («what it repeals has not been read»). Whether `repeals` belongs in A1 at all is a question for the criteria.
- **M-2 · the second channel fails more often than it disagrees.** Of 11 A1 candidates, none was contradicted; 8 could not be checked,
  because the watchlist holds the acts `data/` cites, not the acts that amend them. Criterion 1 then holds them back — correctly — but
  the measurement says little about how often the two channels *disagree*: GH-1 has no case of disagreement at all.
- **M-3 · A0 fired zero times.** On this corpus and this day, nothing the pipeline confirmed reaches a rule, a provision or a claim; the
  first class mode 2 would switch on would have published nothing.
- **M-4 · stability.** Between the two live runs of §5, every class gave the same result: the same 3 A1 cases confirmed, the same 8
  `source_unavailable`, the same 6 A2 corrigenda, 0 A0 — stable over 47 minutes, which says nothing yet about N runs a week apart (§E.4,
  mechanism 2: N is the author's).

## 9 · What S6 did not do

It switched nothing on: no schedule, `record` still `if: false`, the variable unset, no `evidence/cellar` or `maintenance/*` branch, no
pull request of a preview. It did not create `agent/orchestrator/dispatchers.mjs`, modify `agent/production/` or `agent/policy/`, or
activate a `LEGAL_CHANGE` dispatcher. It did not change `assess.mjs` (F-1 is S7's) or any workflow file. It signed nothing, read no key or
secret, recorded no decision in the ledger. It implemented no part of mode 2 and proposed no promotion criterion. It added no change type
to the transition table — the 31 coverage gaps of GH-1 (a corrigendum on an act whose status is `partly-applicable`, 18;
`transposition-overdue`, 11; `transposition-pending`, 2) are named and left. **No byte of a stored text left the container or GitHub's
artifacts**, and the artifact holding them was deleted once read.

## 10 · Reproducing it

```
node --test agent/maintenance/schedule/selftest.mjs        # S6.2, S6.3: no network
node agent/snapshots/cli.mjs acquire --live --all --root DIR
node agent/snapshots/cli.mjs verify --twice --root DIR
node agent/maintenance/schedule/assess.mjs --root DIR --out OUT --as-of 2026-12-06
```

The comparisons of §2, §5, §6 and §8 were made with short scripts over the stores in this session's scratch directory, which is not kept;
what they compute is stated with each table. The stores themselves are not kept anywhere: that is what the undecided reuse points mean.
