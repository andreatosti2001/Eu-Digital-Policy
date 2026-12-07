# The maintenance pipeline

**Lifecycle:** active · **Authority:** reference · **Points to:** the code of the maintenance pipeline — `agent/maintenance/` — the SA-0 and SA-2 drafts for the author, and what S4 did with C-2…C-6 of `docs/MAINTENANCE-ENGINE.md` §8 · **Catalogue:** `docs/README.md`

Built on 6 Dec 2026 by **Track M automation S4** (`docs/prompts/v2-track-m-automation-s4.md`; `docs/ROADMAP-v2.md` §8, «The scope of
the Track M automation session S4» and the S4 rows after it). It takes what S3's maintenance engine (`docs/MAINTENANCE-ENGINE.md`)
leaves — a `RegulatoryChange` and the naming check's `VerificationRecord` — and goes one step further than any module before it:
**a confirmed relation becomes an operation on a file of `data/`, and the operation is applied**. Applied in a temporary clone and
nowhere else; proposed `human_only`; decided, in the suite, only on a temporary ledger with a key the suite generates. Nothing here
writes the repository's `data/`, opens a pull request, pushes, signs a real decision or runs on a schedule. The code is the
authority; this document points to it and records what was measured.

## 1 · What it is made of

| File | What it does |
|---|---|
| `agent/maintenance/plan.mjs` | `MaintenancePlanner`: a `RegulatoryChange` and its `VerificationRecord` → a `DataProposal` of kind `create_relationship` and an `ApprovalRequest` (red tier), or a refusal with its code; `EXPECTED_FAILURES`, the two checks the edge fails by design |
| `agent/maintenance/preview.mjs` | in a temporary clone only (`assertTemporary` refuses the repository itself): `preview` — apply, `node tools/_footer.mjs`, the checks before and after, one commit declaring `Proposal:`; `decided` — the same operation re-applied after a decision, the bytes compared, one commit with `Approval:` and `Dispatch-Key:`; `gateReading` — the release gate's C5, C6, C7 on the clone |
| `agent/maintenance/monitor.mjs` | the monitoring document, a pure function of `data/`, the snapshot store and a stated date |
| `agent/maintenance/cli.mjs` | `monitor --as-of YYYY-MM-DD [--root DIR] [--simulated] [--write]`, the one verb; there is no verb that plans, previews or decides |
| `agent/maintenance/drafts/sa-2.patch` | the SA-2 draft (§7), applied by the suite in a temporary clone only |
| `agent/maintenance/selftest.mjs` | the suite (§9) |

The contract layer gained one operation kind, `create_relationship` (`agent/schemas/types.mjs` `RELATIONSHIP_OPERATION_KIND`;
`agent/schemas/contracts/data-proposal.mjs`): the dataset must be `data/instruments.json`, the record kind `relationship`, the class is
**forced** to `human_only` and the change is substantive. No new contract (§8, «Track M automation S4: the operation kind of a
machine-composed edge»).

## 2 · From a confirmed detection to one operation

`MaintenancePlanner.compose` refuses, in order, each with a code and a reason and never a substitute: a change that is not a relation
(`not_a_change`); a corrigendum (`corrigendum` — no structured home in `data/`, C-3); a relation other than amends or repeals
(`relation_not_planned`); no check (`unchecked`) or a check that did not come back `confirmed` (`check_not_determinable`,
`check_source_unavailable`); no subject, or not exactly one instrument at each end (`no_subject`, `relating_act_not_one_record`); not
exactly one tier-1 source record for the relating act (`relating_source_not_one_record`); the related act's identifier not found inside
one Article block of the relating act's stored text (`not_located`); an edge of that kind already there (`edge_recorded`) or its id
taken (`id_taken`); a file not byte-identical to its own `JSON.stringify(…, null, 2)` (`file_shape`).

What the edge carries is the author's, row by row (§8, 6 Dec 2026):

- **`last_verified: null`, `requires_verification: true`** («what a machine-composed edge carries in `last_verified`»): the machine
  never writes a date of human reading. Measured: the edge then fails **two** checks, `tools/validate.mjs` DATA-CONTRACT and
  `tools/evidence-audit.mjs` M-09 (the dated correction of that row); `plan.mjs` `EXPECTED_FAILURES` names both, and a person adding the
  date after reading is what clears them.
- **`sources[0].supports: 'supports:direct'` at «Art. N», flagged** («what a machine-composed edge's reference says it supports»):
  «Art. N» is the key of the Article block in the stored markup where the identifier occurs — a position, not an article number read as a
  fact — and the composed `verification_note` says that the text **names** the act and that what it amends has not been read.
- The id `rel-<from>-<to>-<amends|repeals>`, the summary and the note are **composed** from ids, CELEX, snapshot ids and SHA-256; the
  suite recomputes each.

**A text that changed becomes no operation.** `plan()` returns it under `text_changes` with `operation: null`: no `last_verified`, no
`attestation`, no `requires_verification` written — a checkpoint for a person, not an assumption.

## 3 · The files changed, in a temporary clone

The suite clones the committed tree into a temporary directory and adds **one scenario commit**: placeholder acts of the year 0000 and
their placeholder source records, so the real `tools/_footer.mjs`, validators and release gate run on an edge between two acts that do
not exist. No real act is given a relation, even in a temporary directory.

- **Preview.** `apply.mjs` makes the one exact edit; `_footer.mjs` regenerates `datasets.html`, `network.html` and the relating act's
  page; the proposal is written **after** the regeneration is measured, so its scope holds every file the commit carries; the six checks
  run before and after. **Measured:** the difference is exactly the two errors of `EXPECTED_FAILURES`, naming the edge, and nothing
  else. The commit declares `Proposal:` and `Proposal-SHA256:` and **C7 refuses it**: «no Approval trailer; no Dispatch-Key trailer».
- **Decided.** A key generated in the suite is added to the clone's registry; `recordDecision` writes a granted decision bound to the
  proposal's fingerprint on the clone's ledger; on a branch cut fresh from the base, the same operation is re-applied — the fingerprint
  compared, not trusted — and the regenerated bytes are identical to the preview's. The commit carries `Approval:`, `Dispatch-Key:`,
  `Decided-By:` and `Evidence:`; **C5, C6 and C7 pass**.
- `preflight` on the proposal stays `pending` (a red-tier proposal waits for a person) and fails `proposal_valid` because the suite's
  proposal is simulated — both asserted, so a simulated proposal cannot pass for a real one.

## 4 · The monitoring document

`node agent/maintenance/cli.mjs monitor --as-of YYYY-MM-DD`: per watched CELEX (`agent/cellar/watchlist.mjs`) the last check the store
holds and its SHA-256, the text held, the rows of the last `relations-v1` answer and whether `data/` records each, **the amends/repeals
edges `data/` records that the answer holds no row for** (C-5, §8), whether the text moved since the last human reading of each rule that
cites it, and every retrieval that failed. `docs/DOCUMENTATION-ARCHITECTURE.md` §4 has its row; **no generated copy is committed** while
the store is local and git-ignored (§8, «Track M automation S4: the monitoring document»). Run against this repository's `data/` on
6 Dec 2026: 42 CELEX watched, none with a check held — no live check has been stored in a session's container.

## 5 · What it does not do

It writes nothing in the repository's `data/`, and its preview module refuses to open a context there. It opens no pull request and
pushes nothing (S5). It signs nothing and reads no key. It creates no instrument, no source record, no timeline event and no status. It
plans no operation for a corrigendum, an unconfirmed relation or a changed text. It does not create `agent/orchestrator/dispatchers.mjs`,
modify `agent/production/` or activate a `LEGAL_CHANGE` dispatcher (§8, 6 Nov 2026). It does not change `agent/policy/`: SA-2 is a patch
applied in a clone.

## 6 · SA-0 · monitoring and acquisition — a draft for the author, not adopted

*Note, 7 Dec 2026 (Track M automation S9b; §8, «Track M automation S9b: the schedule, only the schedule»): **only a weekly live schedule**
of `.github/workflows/regulatory-maintenance.yml` was adopted — acquire, assess and the shadow mode; the text below is **not** adopted:
no evidence branch, no regenerated monitoring document, no preview pull request, and none of the texts it names amended.*

**The text proposed.** «The pipeline may, on a schedule: retrieve from the Publications Office the texts and the registered SPARQL
answers of the CELEX `agent/cellar/watchlist.mjs` derives from `data/`; append them to the evidence branch, outside the working tree and
never rewritten; regenerate `docs/REGULATORY-MONITOR.md` from that store; and open a **preview** pull request for a confirmed relation,
which the release gate refuses until a person decides it. It writes no field of `data/`, signs nothing, merges nothing, and every request
it makes is one of the registered queries or a retrieval by CELEX.» Adopting it is one §8 row naming the action (architecture §E.2).

**The texts of §E.3 it would need amended — named, not modified:** 1 (`docs/SESSION-ARCHITECTURE.md`, the programme's place);
2 (`docs/ROADMAP-v2.md` §8, the row); 3 (`docs/RULE-MAINTENANCE.md` §2, «no tool … runs it», «no answer is kept», and §8); 4
(`docs/PHASE-4-SETUP.md` §3, «a fetch is a network act»); 5 (`docs/AUTONOMY-POLICY.md`, a CI write outside the working tree); 6 and 7
only if the author wants acquisition enforced as a grant rather than stated in a row (`document_acquisition` in
`agent/policy/categories.mjs`, and `agent/policy/governance.mjs`, which a person writes); 12 (`docs/AGENT-ROLES.md`, acquisition in the
Scout's role); 13 (`docs/DATA-GOVERNANCE.md` §5, the evidence branch as a home); 16 (`docs/PRODUCTION-OPERATING-MODE.md`,
`agent/production/readiness.mjs`); 17 (`docs/ORCHESTRATOR.md` §12, for the preview pull requests a dispatcher would open); 18
(`docs/DEPLOYMENT.md`, `agent/release/` C8, commits attributed to the pipeline); 19 (the suite list, mechanically, when S5 adds one *(6 Dec 2026, Track M automation S5: added, `agent/maintenance/schedule/selftest.mjs`, R6 31)*); 20
(the reading of «no third-party requests» as a rule about the published site). Item 15 (`docs/DOCUMENTATION-ARCHITECTURE.md` §4) was
amended in this session by the author's row. Items 8–11 and 14 are not SA-0's.

## 7 · SA-2 · a machine-confirmed «no change» — a draft for the author, not adopted

**The text proposed.** «A rule of `data/applicability.json` may carry a **separate** field, `machine_check` —
`{ of, snapshot_ids, articles_sha256 }`: the date of the comparison, the snapshots compared and the SHA-256 of each cited Article's
normalised text — written by the pipeline when the cited Articles' text is identical to the snapshot of the last attestation and no
relation is new. It is never `last_verified` and never `attestation`, which stay a person's. It closes a staleness prompt only if the
author redefines `RULE_STALE` to need a machine check within one interval **and** a human reading within a longer one; the intervals
are the author's, and none is proposed.» Designed in S4; adopted, if at all, after S6 (architecture §E.2).

**The patch, `agent/maintenance/drafts/sa-2.patch`,** against `agent/policy/governance.mjs` and `agent/policy/categories.mjs`:
`data/applicability.json` joins `AUTOMATIC_ELIGIBLE_PATHS`; `GRANTABLE_FIELDS['data/applicability.json']` is `['machine_check']` and
nothing else; `attestation` joins `last_verified` on `NEVER_AUTOMATIC_FIELDS`; the category `machine_check_record` exists, automatable.
**Measured in a temporary clone (the suite, §9):** `governanceSelfCheck` passes; a test grant recorded in a temporary directory admits
`machine_check`, and `fieldsPermitted` permits a write of it under the grant in force; a grant naming `last_verified` or `attestation` is
refused («may never be written automatically»), and a write of either is refused under the admitted grant; after its expiry the grant
enables nothing. The module in force refuses the same grant on three rules (categories, paths, fields) and writes nothing. Measured once,
by hand, on the patched clone and not by the suite: `agent/policy/selftest.mjs` test 25 and `agent/autonomy/selftest.mjs` test 32 fail,
each pinning **five** automatable categories («protocol §20 names five») — a sixth category is a governance change, and those two
assertions say so; every other suite that imports the policy passed.

*Note, 7 Dec 2026 (Track M automation S8, `docs/ROADMAP-v2.md` §8, «Track M automation S8: T4, the grants» and «… T3, the
categories»): T4 made `data/applicability.json` an eligible path for A0/A2's fields (`rules[].requires_verification`,
`machine_record`), so the patch was rebased: it no longer adds the path, and adds `machine_check` beside T4's two fields instead of
alone. What SA-2 proposes is unchanged, and it stays a draft. The module in force now refuses the same grant on two rules
(categories, fields), not three; the two pins count **seven** automatable categories (T3), and an eighth fails them by design.*

**The texts of §E.3 it would need amended — named, not modified:** 2 (the §8 row); 5 (`docs/AUTONOMY-POLICY.md`: that prohibitions 2
and 3 concern `last_verified`); 6 (`docs/AUTONOMY-AUTHORIZATION-POLICY.md` §19–§20 and `agent/policy/categories.mjs` —
`machine_check_record`; with them, the two pins above, which §E.3 does not name); 7 (`docs/LIMITED-AUTONOMY.md`,
`agent/policy/governance.mjs` and the grant ledger — the patch); 8 (`docs/ATTESTATION-FORM.md`, `tools/attestation-audit.mjs` A-2,
A-3 — how a machine check couples to the form); 9 (`docs/CONTENT-FRESHNESS-POLICY.md` §4–§5, `tools/freshness.mjs` and its pins in
`tools/selftest.mjs` — `RULE_STALE`); 10 (`docs/SCHEMA-EVOLUTION.md` §4, a field added to `data/`). Whether `tools/validate.mjs`
accepts a rule carrying `machine_check` was not measured: no `data/` file was given one.

## 8 · C-2…C-6 of `docs/MAINTENANCE-ENGINE.md` §8, each with its outcome

| | Outcome | What, and the recommendation where the author decides |
|---|---|---|
| **C-2** the removed event is not found | **remitted to the author** | No input carries a date of an event, and S4 adds no query (its prompt forbids an unregistered one); the planner composes relations only. Recommendation: keep timeline events a person's until a dates query is registered in `docs/RULE-MAINTENANCE.md` §2 — a reading of the CDM ontology, as for «based on» — and decide then whether a date read from metadata may be proposed at all. |
| **C-3** nineteen corrigenda CORRECTED | **bounded in writing; the choice remitted** | Bounded: a corrigendum becomes no operation (`corrigendum`, asserted by the suite); the monitor shows its row. The engine still raises a detection for each. Recommendation: the engine reads `corrigenda-eng-v1`, which is **already registered** (`agent/cellar/sparql.mjs`), and keeps a corrigendum with no English expression out of the detections — no new query and no new field in `data/`; a structured home for corrigenda is a `docs/SCHEMA-EVOLUTION.md` change, larger and not needed for that. |
| **C-4** two rows not compared | **bounded in writing** | An operation needs exactly one instrument at each end (`relating_act_not_one_record`, `no_subject`); creating an instrument record is a person's, and the monitor says «not compared». Kept as a bound, not a gap. |
| **C-5** an edge the answer does not hold is not reported | **closed** | The monitor lists every amends/repeals edge `data/` records to the CELEX that the last answer holds no row for, as «recorded, no row in the answer» — reported, not resolved (`recordedNotAnswered`; asserted). |
| **C-6** the status is not compared | **remitted to the author** | The pipeline writes no status. Recommendation: a decided amends edge does not move `legislative_status` by itself; the status stays a person's reading, and a later session may add the question to the decided change's `ApprovalRequest` rather than to the engine. |

## 9 · The suite

`node --test agent/maintenance/selftest.mjs` — 11 tests, no network; fixtures on `.invalid` hosts, CELEX and dates of the year 0000
(and 2000 for the scripted clocks), placeholder text. A confirmed relation becomes **one** operation, `human_only`, applied exactly, its
composed values recomputed; `not_determinable`, `source_unavailable` and a corrigendum become nothing; each refusal condition; a changed
text becomes no operation; the temporary clone — preview refused by C7, decided change accepted; the module refusing the repository
itself; the monitoring document (including C-5's other direction) with the store read and never written; SA-2's patch in a clone;
`agent/orchestrator/dispatchers.mjs` absent; fixtures; `data/` byte-identical before and after. In `AGENT_SUITES`, in `AGENTS.md`, and
counted by `agent/implement/selftest.mjs` R6 (30).

## 10 · Left for the author, named and not done

1. **SA-0 and SA-2** (§6, §7): adopting either is a §8 row and, for SA-2, a person writing `agent/policy/` and the texts §7 names.
2. **C-2, C-3, C-6**: the recommendations of §8.
3. **Scheduling, the evidence branch, pushing the store, opening a preview pull request**: S5, as the architecture orders them.
   *(6 Dec 2026, Track M automation S5: the workflow is written with `workflow_dispatch` only — SA-0 not adopted; the evidence branch's guard is written and `record` is disabled in code; nothing of the store is pushed; `propose` builds previews as git bundles and opens no pull request. `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`.)*
4. Unchanged from S3: the dispatchers' activation, the kind for an Article's text changing, the «based on» query
   (`docs/MAINTENANCE-ENGINE.md` §10).
