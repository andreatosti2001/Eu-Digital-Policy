# The maintenance engine

**Lifecycle:** active · **Authority:** reference · **Points to:** the code of the maintenance engine — `agent/detector/store/`, `agent/verifier/naming.mjs`, `agent/orchestrator/legal-change-dispatchers.mjs` — and the concordance of `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §F.1 · **Catalogue:** `docs/README.md`

Built on 6 Dec 2026 by **Track M automation S3** (`docs/prompts/v2-track-m-automation-s3.md`; `docs/ROADMAP-v2.md` §8, «The scope of
the Track M automation session S3» and the four S3 rows after it). It reads what S1's Cellar connector (`docs/CELLAR-CONNECTOR.md`)
leaves in S2's snapshot store (`docs/SNAPSHOT-STORE.md`), and answers three questions: **what moved** that the corpus does not record,
**is it confirmed** in a second channel, and **what does it reach**. It answers none of them for a reader: nothing here writes `data/`,
reads a sentence for its meaning, or runs outside a test or a command a person starts. The code is the authority; this document points
to it and records what was measured.

## 1 · What it is made of

| Module | Agent | What it does |
|---|---|---|
| `agent/detector/store/delta.mjs` | — (pure) | one `relations-v1` answer against `data/`: per row, whether the corpus records it and where |
| `agent/detector/store/detect.mjs` | `regulatory-change-detector` | `StoreDetector`: relation and text candidates through the **unchanged** transition table of `agent/detector/classify.mjs` |
| `agent/detector/store/articles.mjs` | — (pure) | Article → rule → provision → claim → page, with `tools/attestation-audit.mjs` `parseLocator` and `provisionArticle` (A-4) |
| `agent/verifier/naming.mjs` | `legal-verifier` | `NamingCheck`: does the relating act's stored text name the act? |
| `agent/orchestrator/legal-change-dispatchers.mjs` | — | the three dispatchers `LEGAL_CHANGE` needs; **written and not activated** (§5) |
| `agent/detector/store/concordance.mjs` | — | the concordance of §F.1 (§8), re-runnable: `node agent/detector/store/concordance.mjs` |
| `agent/detector/store/selftest.mjs` | — | the suite (§9), in `AGENT_SUITES` |

`agent/detector/detector.mjs` gained one public method, `assess(parent, change, {derived_from})`, so a change detected from the store
becomes an `ImpactAssessment` through the same map as a change detected from a `VerificationRecord`; the two private methods behind it
now take the id list they always used instead of the record they read it from.

## 2 · Detection

**A relation.** For each CELEX, the latest `relations-v1` answer the store holds (live and simulated never mixed) is compared with
`data/` by `relationDelta`. What «recorded» means differs by relation, and says so:

| Relation | Recorded when | Why |
|---|---|---|
| `amends`, `repeals` | an edge of kind `rel-kind:amends` / `rel-kind:repeals` in `data/instruments.json` `relationships`, **from** the instrument carrying the row's CELEX **to** the one asked about | that edge is what `tools/trigger-audit.mjs` T-12 reads; a mention in prose is not (G8) |
| `corrects` | the corrigendum's CELEX **occurs, as written, in some record of `data/`** | `data/` has no structured home for a corrigendum — no field, no taxonomy term, no event type (measured 6 Dec 2026: no key containing «corrig» in any dataset, none in `data/taxonomy.json`, and none of the fourteen `event_type`s of `data/timeline.json`). A mention is not a reading, and the weaker test is named as one |

An unrecorded row enters the table as the corpus's status of the act → the status the relation would place it in
(`RELATION_STATUS`: amends → `amended`, repeals → `repealed`, corrects → `corrected`): `entered_into_force → amended` is **AMENDED**,
`→ corrected` is **CORRECTED**. A pair the table does not hold is a `DataGap` (`coverage_gap`, `no_rule_matched`), as for a
`VerificationRecord`. Each detection carries `source_snapshot` with the approved extension (§8, «Track M automation S3: the
`RegulatoryChange.source_snapshot` extension»): the two snapshot ids, the comparison, `article_changes` null; and two open questions —
whether the relating act's text names the act (§3), and what the relation changes for the rules that cite it (a person's).

**A text.** A manifestation whose comparison is `text_changed`, `text_changed_outside_articles` or `text_changed_not_located` becomes
an unclassified `DataGap` naming both snapshots and, where located, the Article keys, with the impact of §4 beside it — the author's
decision (§8, «Track M automation S3: an Article's text changed, with the transition table unchanged»). The table is untouched.

**No detection, by rule, each listed with what it compared:** `no_previous`, `identical`, `metadata_only`; a relation the corpus records
(`concordant`); an answer with no row («not "no relation"»). **Not compared, and said why:** a row whose relation or CELEX is not one the
query asks about; a CELEX no instrument record carries; and **a CELEX two instrument records carry — the conflict is set aside, never
resolved by choosing which record the row is about.** A retrieval that failed is carried from the connector's run record, not re-emitted.

**An earlier date** has no kind: the table's DELAYED is «later» only, so an earlier date reaches `emitCandidate` and comes back a
`DataGap`. No registered query yields such a date today (`relations-v1`'s `date` is the relating act's document date), so this is
tested through `emitCandidate` directly (§9) and is otherwise a bound.

## 3 · The independent check

`LEGAL_CHANGE` forbids a detection verifying itself (H3). `NamingCheck` is the Legal Verifier reading what the detector did not: the
stored text of the act SPARQL says relates (X), searched for the identifier of the act it relates to (Y). The identifier is formed
from Y's CELEX, deterministically — sector 3, year, type letter, number: `YYYY/N` and `N/YYYY`; in English the type's word
(Regulation, Directive, Decision for R, L, D) must occur within 40 characters before it. A corrigendum's CELEX has no such form.

| Verdict | When | What follows |
|---|---|---|
| `confirmed` | the number, with the type's word, occurs in X's stored text | X's text **names** Y — not that it amends it |
| `not_determinable` | the text is held and the identifier is not found, or found without the word | **the relation stays unconfirmed; never `contradicted`** — an act can cite another in a form this search does not build |
| `source_unavailable` | X's text is not in the store | a `DataGap` (`missing_source`, `null_not_researched`) beside the record; **a gap of the store is never a confirmation** |

## 4 · What an Article reaches

`articleImpact` maps each Article key of S2's diff to a locator unit: `art_N` (the ELI markup id) and `legacy:N` (the number in an
«Article N» heading) become «Art. N» — **a position in the markup, not an article number asserted as a fact**; nothing checks that the
block keyed `art_5` is what a reader would call Article 5. Any other key is listed as not mapped, never guessed. For each unit: the rules
whose tier-1 citation of the act names it (sources and exemption bases), the provisions whose `number` is it, the rules reaching those
provisions through `obligations` or `condition_provisions`, the claims citing it or one of those provisions, the relationships citing
it, and the pages (`agent/detector/surfaces.mjs` `affectedPages`). A citation whose locator the parser cannot read is listed as
unplaced, not taken as unreached. **Not located is not «none»**: `text_changed_not_located` and `text_changed_outside_articles` name no
Article and list everything citing the act's tier-1 text, marked `whole_act`.

## 5 · The dispatchers, and why they are not at the prompt's path

`legalChangeDispatchers()` builds the three a `LEGAL_CHANGE` workflow needs: `detect` (StoreDetector, impact not assessed),
`verify` (NamingCheck per change) and `assess_impact` (`Detector.assess`, **only for a change whose check came back `confirmed`**; the
rest are listed as not assessed). `editorial_impact` has none. Measured in the suite: `detect`, `verify` and `assess_impact` are `ok`,
`editorial_impact` is `not_dispatched`, the gates after it `not_reached`, and the workflow stops at **`human_review_required`**, with the
stage that did not run among the reasons (`LEGAL_CHANGE` never completes without a person in any case). The `DataGap`s the stages
write go to the record store: each stage's grant admits one contract (`RegulatoryChange`, `VerificationRecord`), and a gap is not that.

**Nothing imports the module but its suite**, and the suite asserts it over every file of the tree. **The S3 prompt names the path
`agent/orchestrator/dispatchers.mjs`.** `agent/production/readiness.mjs` `production_dispatcher_wired` measures that path by its
existence, and the §8 row of 6 Nov 2026 («The production dispatcher: deferred, and what reopens it») keeps it uncreated and that
condition blocking; a file there would have passed the condition with nothing wired, and `agent/release/selftest.mjs` R3 failed on it,
measured. The author chose the name `legal-change-dispatchers.mjs` (§8, «Track M automation S3: where the `LEGAL_CHANGE` dispatchers
live»); readiness, R3 and `agent/production/` are unchanged.

`cellar-connector` is in the capability register (`agent/orchestrator/capabilities.mjs`; `docs/CELLAR-CONNECTOR.md` §11, point 5):
role Scout, produces `DocumentSnapshot` and `DataGap`, consumes nothing, **`dispatchable: false`** — no stage of the ten workflow types
names it, and scheduling it is S5's. *(6 Dec 2026, Track M automation S5: the workflow runs the connector through `agent/snapshots/cli.mjs acquire`, not through the Orchestrator; the register is unchanged, `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`.)* The snapshot store is not an agent and is not entered.

## 6 · V-3, I-1, I-2 (`docs/FIRST-END-TO-END-AUDIT.md`)

- **I-1 and I-2, fixed** (`agent/orchestrator/conflict.mjs`). `refusalSoftened` and `epistemicUpgraded` now require the later record's
  stage to come **strictly after** the earlier one's, by position in the workflow's stages: an upstream stage is not downstream (I-1),
  and two records one dispatch returned together are siblings, not a pair (I-2). `epistemicUpgraded` keeps every holder of an
  `entity::field` and picks the nearest strictly-upstream one by position, then by id — no longer the last one a `Map` kept.
- **V-3, bounded** (`agent/orchestrator/policy.mjs`, `orchestrator.mjs`). `rollbackGate([])` still passes — refusing would stop
  `IMPLEMENTATION_REQUEST`, whose stages before it are all gates, on every run — and now returns `examined: 0, vacuous: true`; the
  trace says «Examined nothing … enforced by agent/implement/ preflight gate 10 (rollback_available)» instead of «0 rollback plan(s),
  each naming a method, steps and a verification».

## 7 · What it does not do

- It never writes `data/`, `i18n/`, a page, `tools/` or the store; it reads the store through its own read methods.
- It reads **one** of the two registered queries: `corrigenda-eng-v1` (which corrigenda have an English expression) is stored by S2 and
  not read here (§8, C-3).
- The delta runs **one way**: a row the corpus does not record is reported; an edge the corpus records and the answer does not hold is
  not (§8, C-5).
- No registered query detects an **event** of the act asked about (§8, C-2), or an implementing act **based on** it: the «based on»
  query is not registered in `docs/RULE-MAINTENANCE.md` §2, no CDM ontology was read in S3, and its test stays open (§9).
- It compares a relation with an **edge**, not with `legislative_status` (§8, C-6).
- SPARQL metadata lags publication by an unmeasured interval (`docs/FRESHNESS-READING-2026-12-05.md` §8, point 4): «no row» is not
  «no relation».

## 8 · The concordance (§F.1), 6 Dec 2026

`node agent/detector/store/concordance.mjs`, no network. **Input:** the `relations-v1` answers `docs/TRACK-M-EIDAS2-READING.md` §3
records for 32014R0910, 32024R1183 and 32024R2977, typed row by row in the module with that citation; a date the reading does not give
is left empty. **On a temporary copy of `data/`**, the relation `rel-eidas2-eidas-amends` and the event
`tl-eidas2-2024-05-20-entry-into-force` — both recorded by a person — are taken out; the run is repeated on an untouched copy.
`data/` byte-identical before and after (SHA-256 of every file). **Every difference below is a result; none is resolved here.**

| | Removed copy | Untouched copy |
|---|---|---|
| detections | 20: 1 AMENDED, 19 CORRECTED | 19 CORRECTED |
| concordant | 2 | 3 |
| not compared | 2 | 2 |
| unclassified gaps · refused | 0 · 0 | 0 · 0 |
| retrieval gaps carried | 3 | 3 |
| naming check | `source_unavailable` for all 20 | `source_unavailable` for all 19 |

- **C-1 · the removed relation is found again.** `eidas` AMENDED by 32024R1183 — the one detection the removal caused, and what the
  person recorded as `rel-eidas2-eidas-amends`. The other row of the answer, `amends,32022L2555`, is concordant with
  `rel-nis2-eidas-amends` in both runs. The check could not confirm it: the store held no text in this offline run, so it would not be
  assessed. 32024R1183 is on the watchlist (`eidas2` carries it), so a live run would hold its text.
- **C-2 · the removed event is not found.** No input of the engine carries a date of an event of the act asked about; the person's
  record of it has no counterpart the pipeline could produce. Closes with a registered query for it, or stays a person's.
- **C-3 · nineteen corrigenda are CORRECTED in both runs** — thirteen of 32014R0910 (R(01)–R(13)) and six of 32024R1183 (all but
  R(02)). `data/` mentions only 32024R1183R(02), the one with an English expression. The person recorded the language of every one
  of them in `docs/TRACK-M-EIDAS2-READING.md` §3 (none of 32014R0910's in English), and `docs/FRESHNESS-READING-2026-12-05.md` §3
  judged, for 32024R1183's R(01) and R(03)–R(07), that a corrigendum in other languages only does not change the English text read.
  That record lives in `docs/`, which the engine does not read; the engine would raise nineteen detections a person had already
  examined. Two ways it could close, neither decided: a structured home for a corrigendum in `data/`,
  or the engine reading `corrigenda-eng-v1`.
- **C-4 · two rows not compared.** `amends,32026R1731,2026-07-15` and `corrects,32024R2977R(01),2025-05-16` on 32024R2977: no
  instrument record carries that CELEX (a source record does), so there is no position to compare. The person recorded the amendment
  in the reading.
- **C-5 · an edge the answer does not hold is not reported.** `rel-data-omnibus-eidas-amends` (from `data-omnibus`, CELEX
  52025PC0837, a proposal) has no row in the answer for 32014R0910. That a proposal amends nothing yet is the expected reason; the
  engine is silent either way, because the delta runs one way.
- **C-6 · the status is not compared.** With the edge present, `eidas` stays `status:in-force` and the relation is concordant; the
  engine raises no question about an act an amending edge points to whose status is not `status:amended`. Whether that is a difference
  is the status taxonomy's, not this engine's.
- **C-7 · three retrieval gaps** are the offline run's own: the scripted world serves no text, so every manifestation request answered
  404. Stated so they are not read as a finding about Cellar.

*(6 Dec 2026, Track M automation S4: each of C-2…C-6 now has an outcome — C-5 closed (the monitoring document reports a recorded edge the
answer holds no row for), C-3 and C-4 bounded in writing, C-2 and C-6 remitted to the author with a recommendation, and the C-3 choice
remitted with one. `docs/MAINTENANCE-PIPELINE.md` §8. The words above are kept as S3 measured them.)*

## 9 · The suite

`node --test agent/detector/store/selftest.mjs` — 15 tests, 14 pass, **1 skipped with its reason**, no network; fixtures on `.invalid`
hosts, CELEX and dates of the year 0000, placeholder text. In the order of the S3 prompt: an unrecorded amendment found (and a recorded
one not); a corrigendum CORRECTED (and a mention counting as recorded for a corrigendum only); **«based on» — open, skipped: the query
is not registered**; an earlier date unclassified (and the same path reaching DELAYED for a later one); a conflict set aside (two
records carrying one CELEX), with the I-1/I-2 regressions and V-3's «examined nothing»; `metadata_only`, `no_previous` and `identical`
producing no detection; a located Article change reaching its rules, provisions and claims; `text_changed_not_located` declaring no
Article; the naming check's three verdicts; `LEGAL_CHANGE` through the Orchestrator with the dispatchers; the dispatchers imported by
nothing else, and `agent/orchestrator/dispatchers.mjs` not created; fixtures; `data/` byte-identical.

## 10 · Left for the author, named and not done

1. **Activating the dispatchers**, and an `editorial_impact` dispatcher: not S3's (architecture §E.3, item 17).
2. **A kind for an Article's text changing**: until decided, `article_changes` stays null on every detection (§8 row of 6 Dec 2026).
3. **The «based on» query**: registering it in `docs/RULE-MAINTENANCE.md` §2 needs a reading of the CDM ontology.
4. **C-3**: a structured home for corrigenda, or reading `corrigenda-eng-v1`.
5. **C-2, C-4, C-5, C-6**: whether each is a gap of the engine to close or a bound to keep.
   *(6 Dec 2026, Track M automation S4: items 4 and 5 are answered, each with its outcome, in `docs/MAINTENANCE-PIPELINE.md` §8; what
   remains the author's is listed in its §10.)*
6. Unchanged from S2: the five open points of `docs/SNAPSHOT-STORE.md` §8, before S5 pushes anything. *(6 Dec 2026, Track M automation S5: left undecided; S5 pushes nothing, `docs/REGULATORY-MAINTENANCE-WORKFLOW.md` §10.)*
