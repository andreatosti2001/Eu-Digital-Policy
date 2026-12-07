# Limited autonomy, activated

**Lifecycle:** active · **Authority:** normative · **Home of:** the grant ledger, allowlists and gates (the code governs) · **Catalogue:** `docs/README.md`

**Session:** 26 · 9 September 2026
**Status:** binding. `agent/policy/governance.mjs` and `agent/autonomy/` are the mechanism;
this document describes it. Where the two disagree, the code governs and the disagreement is
a defect in this file.

**Relationship to what was already here.** `docs/AUTONOMY-POLICY.md` (SESSION 01) defines the
four classes and the nineteen prohibited automatic actions, unchanged.
`docs/AUTONOMY-AUTHORIZATION-POLICY.md` (SESSION 23) defines the twelve mandatory conditions,
the eighteen action categories and the 84-row capability matrix, unchanged. This document
adds the one thing both of them named and neither could do: **a governance decision that
switches a category on, and a runner that acts on it.**

---

## 1 · What changed, in one paragraph

SESSION 23 built the policy and left every category switched off, because filling
`DEFAULT_POLICY.enabled_categories` is a governance change and protocol §24 says the system
must not make one to itself. SESSION 26 is that decision arriving from the repository author.
It is recorded as a **grant** in `agent/policy/governance/grants.jsonl` — git-tracked, named,
dated, expiring — and the policy in force is **derived** from it. `DEFAULT_POLICY` is still
empty and still asserted empty by four suites: it is the base case, not a second home.

**One governance grant is in force:**

| | |
|---|---|
| Grant | `gov-5c5d9d87d8ca4478` |
| Decided by | `andreatosti2001 (repository author)`, 9 September 2026 |
| Expires | 9 March 2027 |
| Categories | the five protocol §20 names, and no others |
| Paths | `data/sources.json` and `docs/` |
| Fields | `data/sources.json`: `url_status`, `last_retrieved`, `retrieved_at`, `checksum`, `content_hash`, `recheck_interval`, `freshness_window`, `url` |
| Risk ceiling | `low` · environments `local`, `ci` · **never `production`** |

---

## 2 · Why the grant is not an edit to the policy object

Appending five strings to a frozen array in `agent/policy/categories.mjs` would have been
three characters of work, and it would have been the wrong shape twice over.

**It is a fact with no author.** A category switched on in a literal is switched on by
whoever last edited the file, and `git blame` in this repository answers "Add files via
upload" for anything older than SESSION 00 (`docs/AUTONOMY-POLICY.md` §4, AUDIT F-06). An
authorization has to name a person, a date and an authority, the way
`agent/implement/decisions/` does for a proposal.

**It would make `DEFAULT_POLICY` a second home.** What is switched on is one fact; it lives
in the grant ledger and the policy in force is derived from it — `docs/DATA-GOVERNANCE.md`'s
own two rules, one home per fact and derivation over storage.

The consequence is worth stating because it looks like a contradiction and is not:
`agent/policy/selftest.mjs` tests 1b, 29 and 32 still assert `enabled_categories` is `[]`,
word for word and at their original strength, **and five categories are switched on.** The
first is a statement about the base; the second about the policy in force. Ask
`policyInForce()`, never `DEFAULT_POLICY`, when the question is "what may happen now".

---

## 3 · What a grant cannot say

Checked when it is written **and again on every read**. A check that runs only at write time
protects only the file that process wrote — the reasoning `agent/implement/ledger.mjs`
records about self-approval, applied here. `agent/autonomy/selftest.mjs` test 7 writes a
forged line straight into a ledger file, exactly as anybody with write access to the tree
could, and asserts that nothing it names is honoured.

| Refusal | |
|---|---|
| **Category** | Only the five §20 names. The fourteen §19 categories may never be granted by any policy — `categoryAllowed()` reads `automatable` before it reads any enabled list, and the grant is refused a layer earlier so the list never contains one. |
| **Path** | Only at or under `AUTOMATIC_ELIGIBLE_PATHS`, which is two entries and each carries its reason *(four since 7 Dec 2026: `data/instruments.json` and `data/applicability.json` for mode 2 only — T4, below)* *(seven since 7 Dec 2026, S10: `instruments/`, `network.html` and `datasets.html`, the pages `tools/_footer.mjs` regenerates from an added edge, grantable only to a `production` grant whose one category is `document_relation` — `docs/ROADMAP-v2.md` §8, «Track M automation S10: the `instruments/` pages, and who regenerates them»)*. `NEVER_AUTOMATIC_PATHS` is an independent second refusal over fifteen paths *(sixteen since 7 Dec 2026: `agent/maintenance/review/`, the review ledger of mode 2 — `docs/ROADMAP-v2.md` §8, «Track M automation S9: where the review ledger lives»)*, and `governanceSelfCheck()` asserts no eligible path reaches one. |
| **Field** | `data/sources.json` carries both bookkeeping and what a source is said to support. A grant names fields; `tier`, `role`, `supports`, `last_verified`, `verification_note`, `requires_verification`, `reference_gap`, `gap_note`, `title`, `publisher`, `type` and `celex` may never be named. A dataset in the path allowlist that names no field is refused too — silence would read as all of them, and all of them includes `tier`. *Since 7 Dec 2026 the never list is matched on a field's leaf too (`provisions[].last_verified` is `last_verified`), and `requires_verification` may be named in **one direction only** — raised to `true`, by a grant enabling `uncertainty_flag` (`ONE_WAY_FIELDS`); every other write of it stays refused.* |
| **Risk** | `low` is the ceiling and no grant may raise it. |
| **Environment** | `production` is not grantable. Nothing here deploys, Pages publishes `main` on push, and that is Class D. *Since 7 Dec 2026, one exception: a grant whose **every** category is `uncertainty_flag` or `document_relation` may name `production` (`MODE2_CATEGORIES`; `docs/AUTONOMY-POLICY.md`, «The one exception: mode 2»). No such grant exists.* |
| **Expiry** | Required, and an expired grant enables nothing — it does not decay into a narrower grant. |
| **Author** | Refused where the name belongs to an agent in this system. |

`agent/policy/` is itself on the never-automatic path list, so **no grant can widen the rules
that admitted it.**

*(7 Dec 2026, Track M automation S8: `docs/ROADMAP-v2.md` §8, «Track M automation S8: T4, the grants», under
`docs/AI-SAFE-BOUNDARIES.md` §0a. The three amendments above are a person's — approved line by line, as `agent/policy/` requires —
and **enable nothing**: the grant in force is still `gov-5c5d9d87d8ca4478`, its five categories, `data/sources.json` and `docs/`.
`data/claims.json` stays never-automatic, so an A0 alert that reaches a claim is held for a person. **Measured and not changed
(F-3):** `policyInForce()` takes the intersection of the environments of all active grants and the union of their categories and
paths; a mode-2 grant naming only `production` would empty `automatic_environments` and so switch this grant's runner off. The release
gate judges each grant on its own (`agent/release/machine.mjs`) and is unaffected. How a second grant combines with this one is S9's
question, before any mode-2 grant is written.)*

*(7 Dec 2026, Track M automation S9: `docs/ROADMAP-v2.md` §8, «Track M automation S9: F-3, how grants combine». **F-3 is closed
in code, and nothing is switched on.** `policyInForce()` composes the runner's policy from the grants that are not mode-2 only —
identical with and without a mode-2 grant in the ledger — and returns each mode-2 grant whole as `mode2`, for the release gate's
machine path and the maintenance pipeline. A grant mixing a mode-2 category with any other is refused, at write and at read. No
mode-2 grant exists.)*

*(7 Dec 2026, Track M automation S10: `docs/ROADMAP-v2.md` §8, «Track M automation S10: the `instruments/` pages, and who
regenerates them». An added edge changes, besides `data/instruments.json`, the page of each of its two ends under `instruments/`,
`network.html` and `datasets.html` — measured in a clone, not assumed. The machine regenerates them and the gate checks them:
`validateGrant()` refuses any of the three paths unless the grant is `production` and its one category is `document_relation`;
the release gate's machine path admits, in an A1 commit, only the pages of the added edges' ends and the two lists, and refuses
any page in an A0 or A2 commit (`agent/release/machine.mjs`, test G19d). A0 is unchanged: rules only. **Nothing is switched on**:
no grant names these paths.)*

---

## 4 · What autonomy actually bought

A governance grant stands in for **exactly two** of `agent/implement/preflight.mjs`'s ten
gates — `approved` and `approval_attributable` — and only when the policy in force
independently routes the act `automatic`. Every other gate must pass, unchanged and
unweakened. `agent/autonomy/selftest.mjs` test 13 asserts the replaced list is those two and
names the eight that stay.

That substitution is what SESSION 18's preflight header anticipated and left unbuilt: *"the
approval is attributable to an authorized human **or an explicitly permitted autonomy
policy**"*. There was no such policy until a person wrote a grant.

### The six gates before anything is written

All six are evaluated, always.

1. **`governance_grant`** — a grant is in force, and the module's two path lists still agree.
2. **`preflight_less_approval`** — every preflight gate except the two above.
3. **`policy_route_pre`** — no mandatory condition *fails*, and the only `unknown`s are the
   four that are measurements.
4. **`fields_permitted`** — reads the operation **targets**. A target naming a never-automatic
   field is refused however the proposal categorised itself.
5. **`no_human_review_trigger`** — none of the conditions §19 reserves to a person.
6. **`legal_record_named`** — every legal-record path in scope is named **exactly** by a
   grant, never reached by a prefix that happens to cover it.

Gate 4 is the one that keeps substantive legal content out of an enabled category.
`categoriseProposal()` reads records, not prose (`docs/AUTONOMY-AUTHORIZATION-POLICY.md`
§10.4), so a proposal that declares itself a non-substantive annotation of
`data/sources.json` and in fact re-tiers a source would reach `source_metadata_maintenance`.
Reading the target closes that specific hole. **It does not close the general one**, and §7
below says so.

### The seven steps

| | | |
|---|---|---|
| 1 | `isolate` | A real branch, `autonomy/<action-id>`, cut from the working branch, plus the pre-change commit and a per-file sha256 of every permitted path. |
| 2 | `implement` | `agent/implement/apply.mjs`, called. Each operation applies only where its quoted `current` occurs **exactly once**. |
| 3 | `validators` | The four validators against `docs/CURRENT-ARCHITECTURE.md` §12, plus the agent suites and the contract check where the change touches `agent/` or `tools/`. |
| 4 | `browser` | The browser suite where the change touches a page, stylesheet, module or locale. A required run that did not happen is a blocking finding. |
| 5 | `trace` | Every stage on the observability trace. |
| 6 | `merge` | Into the **working branch**, `--no-ff`, and only if every mandatory condition is satisfied on the **measured** facts, git says the scope held, and the checks are at baseline. Otherwise: revert, re-hash, delete the branch. |
| 7 | `rollback` | Retained: the base commit, the branch, the per-file hashes, the executable procedure, and how a revert is confirmed. |

**Merge means into the session branch.** Not `main`, not a push, not deployment.
`mergeBack()` has no `target` parameter, so there is no argument through which a caller could
name `main`, and it refuses one anyway.

---

## 5 · The two supplied facts are derived, not asserted

Four of the twelve conditions are measurements a caller supplies, and
`agent/policy/conditions.mjs` says plainly that within one process a caller can pass a false
fact. Two of the four — the validators and the browser suite — are measured by runs that just
happened. The other two are the easy ones to fake, and `agent/autonomy/facts.mjs` derives
both from the record store:

- **`verification_succeeded`** — live `VerificationRecord`s over the same entities, superseded
  ones excluded, simulated ones excluded.
- **`no_unresolved_conflict`** — a scan for a contradicting verification, an open blocking
  gap, or a competing proposal writing the same target.

**Both return `undefined` where there is nothing to read**, never a default. An absent fact
is `unknown` in the engine and `unknown` does not execute. This module's failure mode is
refusing a change that could have been made.

---

## 6 · The first real run: fourteen proposals, fourteen refusals

Run on 9 September 2026 against the real corpus, after Data Depth and the Gap Proposals
router produced 57 gaps and 14 `DataProposal`s from `data/`.

```
node agent/autonomy/cli.mjs run --as-of 2026-09-09
  0 merged · 0 reverted · 14 refused · 0 rehearsed
  trace 44b4813604b011a1a490761191704ad8
```

Every one of the fourteen was refused, and **not by one gate but by four independent ones**.
The derived categories were `substantive_data_change` (13) and `taxonomy_change` (1) — none
is one of the five the grant enables. One refusal in full, `prop-annotate-ae6b2d48872f` over
`data/enforcement.json`:

| Gate | |
|---|---|
| `governance_grant` | **pass** — `gov-5c5d9d87d8ca4478` in force |
| `preflight_less_approval` | **pass** — 8 of 10, the two failures being the ones a grant stands in for |
| `policy_route_pre` | **fail** — 5 conditions fail, among them declared risk `medium` above the ceiling `low`, and 4 of six rollback elements absent |
| `fields_permitted` | **fail** — the operation target names `verification_note` |
| `no_human_review_trigger` | **fail** — `substantive_data_change` |
| `legal_record_named` | **fail** — `data/enforcement.json` is not named by any grant |

The field gate firing on `verification_note` against a real proposal, rather than a fixture,
is the part worth carrying: that is the record of what was and was not established, and a
machine writing it is prohibition 2.

**SESSION 27 re-read this table and found the `policy_route_pre` row means more than it
looks.** Its "4 of six rollback elements absent" was true of these fourteen proposals and of
every other proposal that could ever be written, because the elements read a change context
that does not exist when the gate runs. Four other gates refused each of the fourteen, so this
row was never the one that mattered and nothing was in a position to notice.
`docs/CONTINUOUS-IMPROVEMENT.md` §4.

**Nothing was written.** `git status --porcelain` was empty of any `data/`, `i18n/`, `js/`,
`css/` or page change throughout, and all fourteen ledger lines record `wrote_files: false`.

---

## 7 · What this does not prove

Every one of these is a real limit, and it is here rather than in a footnote because the
site's own argument is that a record should say what it cannot support.

1. **No autonomous change has ever merged anything.** The gate ladder, the rehearsal path and
   the git mechanics of steps 1 and 6 are each exercised — the last against a real temporary
   repository created with `git init` (`agent/autonomy/selftest.mjs` tests 34–37) — but the
   full seven steps have never run end to end with `--execute` against a proposal that
   passed. Nothing in this repository currently produces a proposal in one of the five
   enabled categories, and manufacturing one to demonstrate the mechanism would be a fixture
   dressed as work.

   > **SESSION 27 CORRECTION, AND IT IS THE IMPORTANT HALF OF THIS ITEM.** The sentence above
   > is true and it was **not the binding constraint**. Gate 3 (`policy_route_pre`) refused
   > *every* proposal, however well formed, for two structural reasons: `rollback_mechanical`
   > reported `failed` about a change context that `openContext()` only produces in step 2,
   > and the gate's third clause asked `route !== 'blocked'`, which is unsatisfiable before
   > the measurements exist because every measured condition is on
   > `NOT_WAIVABLE_BY_APPROVAL`. So the permitting half was **unreachable**, not merely
   > unexercised. Both are repaired under an explicit warrant from the repository author,
   > and the repair weakened no check: an established-missing rollback element still fails,
   > an unauthorized actor is still refused, and step 6 still requires every mandatory
   > condition satisfied on the measured facts.
   > **The headline statement is unchanged — no autonomous change has merged anything** — but
   > the reason has moved from an impossibility to a measurement.
   > `docs/CONTINUOUS-IMPROVEMENT.md` §4.
2. **It is not process isolation.** Anything running in this process can call the engine with
   whatever facts it likes. What the design gives instead: an absent fact is `unknown`, eight
   of the twelve conditions cannot be supplied at all, and here the four that can are return
   values of runs that just happened.
3. **The grant ledger is not authentication.** Anybody who can write to the working tree can
   append a line, exactly as `agent/implement/ledger.mjs` says about the decision ledger. The
   refusals a forged line must still pass are real and are tested; the write access is not
   controlled.
4. **`categoriseProposal()` reads records, not prose.** Gate 4 closes the case where the
   *field* gives away a substantive change. A proposal that edits an allowed field with a
   substantively wrong value is still a proposal this system would categorise as bookkeeping,
   and the four validators cannot read prose either.
5. **The six-month expiry is this session's judgement**, not something the brief stated.
6. **`data/sources.json` is inside the legal record.** It is eligible because §20's first
   three categories are about it and nothing else, and the field allowlist is the whole of
   what separates its bookkeeping from what a source is said to support. That separation is a
   list somebody wrote; a field added to `data/sources.json` later is refused by absence,
   which is the safe direction, but the list needs revisiting when the schema moves.

---

## 7b · One finding in an existing check, corrected

`agent/simulation/selftest.mjs` test 1b's own comment said *"the assertion is that THIS run
added nothing"*, and its code asserted four run-state directories were **empty**. Those are
different claims, and the second is about the machine rather than about the simulation:
`agent/records/` is git-ignored run state that any agent run populates, so the test passed in
a fresh clone and in CI and failed the moment this session ran Data Depth first. It now
snapshots, runs and compares, which is stricter — the old form could not have caught a
simulation writing into a directory that already held a file. A change to a check is Class C
and it is named here and in `docs/HANDOVER.md` so a reader can disagree with it.

`.github/workflows/qa.yml` also ran seventeen suites while `AGENT_SUITES` listed nineteen:
`agent/simulation/selftest.mjs` had never been in CI. Both it and
`agent/autonomy/selftest.mjs` are now.

---

## 7c · A note on the test count

**1036 tests across twenty-one suites, 0 failures**, measured on SESSION 26's branch (SESSION
27 took it to 1069 across twenty-two). On `main` it is 1035 with one skipped: `agent/autonomy/selftest.mjs` test 28 rehearses the real
cycle, and the cycle refuses to run on `main` because a push there publishes to the live site
and there is no deploy gate. The test skips itself rather than passing for the wrong reason.

---

## 8 · Commands

```
node agent/policy/cli.mjs governance          what is switched on, by whom, until when
node agent/policy/cli.mjs policy              the policy in force, and the base beside it
node agent/policy/cli.mjs grant  --by "<person>" --authority "<why>" --until <date> \
        --categories a,b --paths p,q --fields data/x.json:f1|f2
node agent/policy/cli.mjs revoke --grant <id> --by "<person>" --authority "<why>" --until <date>

node agent/autonomy/cli.mjs status            what is on, and what it has done
node agent/autonomy/cli.mjs survey [--all]    what could run automatically right now
node agent/autonomy/cli.mjs run --as-of YYYY-MM-DD [--proposal <id>] [--execute]
node agent/autonomy/cli.mjs actions [--json]  every attempt, merged, reverted and refused
node agent/autonomy/cli.mjs rollback --action <id>
```

`run` without `--execute` writes nothing. `rollback` prints; undoing a merged change is a
person's decision.

**In the Control Room:** the Autonomy tab, `GET /api/autonomy`, behind `autonomy:read` — held
by every role that holds `live:read`. There is no route that records a grant, revokes one,
triggers a run or rolls one back, and **the absence is the control**: an interface that could
switch autonomy on is an interface a bug in that server could switch autonomy on through.

## Moved from `AGENTS.md` (26 Nov 2026, D4)

> **Moved verbatim from `AGENTS.md`** at `064488c` (lines 193–208; 268–276; 748–755) on 26 Nov 2026 by documentation session D4, on the
> author's row «Checkpoint D4.1 of the documentation session D4: the map of the moves out of `AGENTS.md`» (`docs/ROADMAP-v2.md` §8;
> `docs/AGENTS-ENTRY-MOVES.md`, units N7, N11, H17). Kept as `AGENTS.md` carried it: «above» and «below» in it refer to
> that file, and each dated claim is as of its own date. `AGENTS.md` keeps one line for each, pointing here.

**LIMITED AUTONOMY IS SWITCHED ON, AND WHAT THAT MEANS IS NARROW.** SESSION 26 recorded the
first governance grant this repository has ever had: `agent/policy/governance/grants.jsonl`,
git-tracked, naming the repository author, dated, expiring 9 March 2027, enabling the five
protocol §20 low-risk categories over exactly two paths — `data/sources.json` and `docs/` —
and, on the first of those, exactly eight bookkeeping fields.
**`DEFAULT_POLICY.enabled_categories` is still `[]` and four suites still assert it.** That is
not a contradiction: it is the BASE — what the policy permits when nobody has decided
anything — and the policy in force is DERIVED from the grant ledger by
`agent/policy/governance.mjs policyInForce()`. **Ask that, never `DEFAULT_POLICY`, when the
question is "what may happen now".** A grant may never name a §19 category, a path outside
the two eligible ones, a never-automatic field (`tier`, `role`, `supports`, `last_verified`,
`verification_note`, `requires_verification`, `reference_gap` and five more), a risk above
`low`, `production`, or no expiry — and every one of those refusals runs again on every READ,
so a line written around `recordGrant` is not honoured either. `agent/policy/` is itself on
the never-automatic path list, so **no grant can widen the rules that admitted it**.
`docs/LIMITED-AUTONOMY.md`.

**`agent/autonomy/` is the runner, and a grant replaces exactly two gates.**
`agent/implement/preflight.mjs`'s `approved` and `approval_attributable`, and nothing else;
the other eight must pass unchanged. The cycle is seven steps — a real isolated branch, the
exact-match apply, the four validators, the browser suite where it is required, the full
trace, a `--no-ff` merge into the WORKING branch only if every mandatory condition holds on
the MEASURED facts, and retained rollback information. The default writes nothing: `run`
without `--execute` rehearses. **Its first real run refused all fourteen proposals in the
store, each by four independent gates**, and no autonomous change has ever merged anything.
`docs/LIMITED-AUTONOMY.md` §6 and §7.

- **The autonomy layer's action ledger is git-ignored, and the COMMIT is the durable record.**
  `agent/autonomy/actions/actions.jsonl` holds one line per attempt — merged, reverted and
  refused alike — with the branch, the base commit and the per-file pre-change hashes. It is
  per-machine run state, so a fresh clone and a CI runner have none, and that is not the same
  fact as no autonomous action having been taken. What survives a clone is the commit an
  autonomous change made, whose message names the grant, the person who wrote it, the base
  commit and the exact restore command. **The grant ledger is the opposite and is TRACKED**:
  an authorization has to be attributable.
