# Schema evolution — what a change to a dataset's shape is called, and what it costs

**Lifecycle:** active · **Authority:** normative · **Home of:** what "structural change" and "bump" mean for `$schema_version`, and the reasoning; the check is `tools/data-contract.mjs` · **Catalogue:** `docs/README.md`

Written on 5 December 2026 by the P2 schema-evolution session (branch `claude/hopeful-lovelace-yuvwz4`, from `main` `f95b142`), with
Kleppmann, *Designing Data-Intensive Applications*, ch. 4, as the method. **Its authority is `normative` for §4** — how a change to a
dataset's shape is made and what version it costs — by the author's §8 row of 5 Dec 2026 (`docs/ROADMAP-v2.md`, «The schema-evolution
session, two questions»); where `tools/data-contract.mjs` implements §4, the code governs, and that sentence is part of the rule. The rule
that a structural change bumps `$schema_version` stays `docs/DATA-GOVERNANCE.md` §4's, as it has been since 1 Sep 2026; this document says
what the two words in it mean. The other sections describe and explain, and are `reference`: where they disagree with the code or the
data, the code or the data governs. Taking §4's authority away is the author's, by a §8 row (`docs/DOCUMENTATION-ARCHITECTURE.md` §2).

---

## 1 · What was found

**`$schema_version` carried no information.** Every one of the ten files in `data/` said `"1.0.0"` on 5 Dec 2026, as on 27 Aug 2026.
Nothing checked it, nothing read it except `datasets.html`, which shows it to readers beside each downloadable file. Over those
fourteen weeks the shapes changed many times, and some of the changes could not be survived by a reader written for the shape before
(§7). The rule "a structural change bumps `$schema_version`" was never applied once.

**Nothing checked a field's type or presence outside `data/sources.json`.** `tools/validate.mjs` resolved references and enforced a set of
named invariants; `tools/source-contract.mjs` closed one dataset. A record that lost a field every record had, or whose string became a
number, or whose status became a term of the wrong vocabulary (a term of *any* dimension resolved), passed. The repository had met this
once already: `fine_eur` held a string and three sums concatenated (`docs/DATA-READINESS.md` F-A5); the repair was a rule for that one field.

**Readers hard-coded terms the vocabulary lacks.** `agent/health/knowledge.mjs` excluded "argument" claims by a hand-written list naming
`claim-type:prediction`; the vocabulary's word is `forecast`. No forecast claim exists, so no figure moved — the first one would have been
counted by the health monitor as a fact. `js/pyramid.js` listed an actor term that never existed in `data/`.

**The i18n overlays were checked against each other, not against `data/`.** All three key on the same entity ids, which
`tools/i18n-audit.mjs` compared — so a renamed timeline event would have left all three translations aligned with each other and attached
to nothing.

**`js/data.js` said it shape-checked datasets.** It does not: its readers are tolerant (`arr()` turns a missing list into an empty one), so a
vanished field renders as absence.

## 2 · Who reads `data/`, and why compatibility is judged from the reader's side

The repository never holds two shapes of a dataset at once: a commit's `data/` is wholly migrated, and every writer is a person or a
session editing the file (limited autonomy may write the fields its grant names on `data/sources.json`, §6). So the classic producer-side
question — can new code read records an old writer left behind? — has no old records to ask about. The side that lags is the **reader**:

| Reader | Why it can be on an older version than the data | Evidence |
|---|---|---|
| The site's modules in a reader's browser | `js/*.js` is served with `cache-control: max-age=600`; `data/*.json` is fetched with `cache: 'no-cache'`. For up to ten minutes after a deploy, **old code reads new data** — DDIA's forward compatibility. | `js/data.js` `load()`; the Pages headers, `docs/DEPLOYMENT.md` |
| Anyone who downloaded a file | `datasets.html`: "Every file can be opened and downloaded as it is", CC BY 4.0, with the file's `$schema_version` shown beside it. A reuser's code is never updated with ours. | `js/datasets-page.js` `fileCard()` |
| The generated pages | `instruments/*/index.html` are written from `data/` by `tools/seo.mjs`; a data change needs a regeneration, and `tools/seo-audit.mjs` fails a stale one. | `docs/SEO-OPERATIONS.md` |
| Tools and agents in this repository | Updated in the same commit, so they never lag — but they are where a field is relied on, which is what a breaking change has to find. | `tools/`, `agent/`; which page loads which dataset is `docs/CURRENT-ARCHITECTURE.md` §5 |

The site's own readers are tolerant (unknown fields ignored, missing lists defaulted), so an **added** field is safe for all four. A field
**removed**, a type **added** to a field, or a field **no longer on every record** is not.

## 3 · The version

Each dataset's `$schema_version` is `MAJOR.MINOR.PATCH` and **equals the version its shape was accepted at** in `tools/data-contract.json`.
`tools/validate.mjs` fails a file whose version differs.

| A change to the accepted shape | For a reader | Version |
|---|---|---|
| a field added (optional, or on every record) | compatible — a reader that does not know it ignores it | next **minor** |
| a type removed from a field; a field now on every record; an enum confined to one dimension | compatible — the reader's cases only shrink | next **minor** |
| an optional field removed | compatible — every reader already handled its absence | next **minor** |
| the first value in a field that had only ever been `null` | compatible — `null` is "not researched" (`docs/DATA-GOVERNANCE.md` §2), and recording the researched value is the field's designed life; no reader was written for a type it never had | next **minor** |
| a type added to a field (`string` → `string\|object`; `null` admitted into a list) | **breaking** | next **major** |
| a field every record carried, removed or no longer on every record | **breaking** | next **major** |
| an enum field's dimension lost or changed | **breaking** — a reader that switches on its terms meets one it does not know | next **major** |
| a dataset removed | **breaking** for every reader of it | — |

**No new version** is needed for a change to the data that stays inside the accepted shape: a new record, a corrected value, a new term in
an existing dimension, an optional field added to or dropped from one record, `null` where `null` was admitted. That is nearly every change
this repository makes, and none of them is blocked (`tools/selftest.mjs` SE6). **PATCH is not used.**

**What the version cannot see** is a change of *meaning* with no change of shape: a field that keeps its type while what it asserts changes
(`timeline.events[].status` from a schedule to an outcome; `supersedes`, which reads like a reference and holds a sentence —
`agent/detector/fields.mjs` names both). That is a semantic change. It has no version; it has a review, and the review is a person's (§4).

## 4 · How to make a change

1. **Change the data, then run `node tools/validate.mjs`.** If nothing in it reads `DATA-CONTRACT`, the change is inside the shape and you are done.
2. **If it names a field the shape does not have, a type it does not admit, or a required field missing** — and that is what you meant —
   run `node tools/data-contract.mjs diff <dataset>`. It lists every change to the shape, marks each `compatible` or `BREAKING`, and for a
   breaking one names the files in `js/`, `tools/`, `agent/` and `.control-room/` that mention the field (a text search: it over-reports, and says so).
3. **For a breaking change, read those readers before accepting.** Each must handle the new shape. Two orders are possible:
   - **expand, then contract** (DDIA's rolling upgrade): first ship readers that accept both shapes, then, in a later deploy, change the
     data. Nothing ever breaks, including the ten-minute window.
   - **one commit**: readers and data together. Correct after the window; for up to 600 s a browser holding the old modules reads the new
     data. State that in the commit when you choose it. For a field a page renders as text, the cost is a blank or a stray "undefined";
     for one a module branches on, it can be an exception in that view.
4. **`node tools/data-contract.mjs accept <dataset>`** writes the new shape and its version into `tools/data-contract.json` and prints the line
   to set in `data/<dataset>.json`. It **never writes `data/`**: set `"$schema_version"` by hand, one line, so the diff shows it.
   `accept` only widens the shape; `accept <dataset> --exact` records it exactly as the data has it (to narrow it deliberately).
   Either way it also widens by `ADMITTED` in `tools/data-contract.mjs`: the forms a decision keeps accepted that today's records happen
   not to use (the v1 bare source id and string exemption, a reference without `for`; `tools/selftest.mjs` Y1, SE11). A new decision of
   that kind is a new entry there, naming the decision.
5. **Migrate every record in the same commit.** There is no lazy migration here, because there is no store: the file is the dataset.
6. **Regenerate** what is generated from the data (`docs/SEO-OPERATIONS.md`), and run the four validators and `node --test tools/selftest.mjs`.

**Ids are never renamed** (`AGENTS.md`; `data/taxonomy.json` most of all). A rename is a removal and an addition of a reference target, and
the readers that hold the old id — another dataset, an overlay key, a literal in a module — are what `validate.mjs` §3, `i18n-audit.mjs` §5
and the term-literal scan now find.

**A record no person has read** (7 Dec 2026; `docs/ROADMAP-v2.md` §8, «Track M automation S8: T1, the provenance field»). A
relationship in `data/instruments.json` `relationships[]` (class A1), or a rule, provision or claim on which the maintenance pipeline set
`requires_verification: true` (classes A0, A2), may carry `machine_record`: `{ "class": "A0" | "A1" | "A2", "recorded_at": "<YYYY-MM-DD of
the run>", "change_id": "<rchg-…>", "verification_id": "<…>" | null }`, every value copied from the run, none read from a legal text. It is
written only by the pipeline, under a grant. A relationship carrying it has `last_verified: null` and `requires_verification: true`, and is
the only kind whose `last_verified` may be null; without it a date is required, as before. No machine writes `last_verified` or
`attestation`, and none removes `requires_verification`. A person who reads the record adds `last_verified` in a commit of their own;
`machine_record` stays. Whether a record was read is derived from `last_verified`, its review deadline from `recorded_at`: neither is
stored. The field is added by steps 1–6 above; `accept` is run by a person.

*(7 Dec 2026, the same session: «or claim» is reached by no grant — `data/claims.json` stays on `NEVER_AUTOMATIC_PATHS`
(`docs/ROADMAP-v2.md` §8, «Track M automation S8: T4, the grants»), so an A0 alert that reaches a claim is held for a person. Until the
first machine record (S9 for A0 and A2, S10 for A1) the paragraph is enforced by nothing: the data contract still requires
`relationships[].last_verified` as a string and `tools/map-audit.mjs` M-09 still refuses a null, by T1's row.)*

*(7 Dec 2026, Track M automation S9: `docs/ROADMAP-v2.md` §8, «Track M automation S9: the data contract for `machine_record`, A0
and A2». **Expand, then contract.** The reader is built: `tools/machine-record.mjs`, run by `validate.mjs` §5c, checks the field's shape
wherever it appears — A0 or A2 on a rule or a provision, `requires_verification` true beside it; refused on a claim, an instrument and,
until S10, a relationship. The contract is **not** accepted: it still refuses the field, so `data/` is byte-identical. The acceptance — 2.1.0
for A0 and A2, the tool's own classification of an optional field added, not MAJOR (T1's MAJOR is A1's null-dated edge) — and the two
`$schema_version` lines land in the same commit as the first machine record, in the session that switches A0 on (steps 3 and 5).)*

*(7 Dec 2026, Track M automation S10: `docs/ROADMAP-v2.md` §8, «Track M automation S10: the contract for an edge with
`machine_record`». **Expand, then contract, for A1.** `tools/machine-record.mjs` now admits `machine_record` of class A1 on a
relationship, and only with `last_verified: null` and `requires_verification: true` beside it; `tools/map-audit.mjs` M-09 admits that
null on such an edge and on no other. The contract is **not** accepted: it still refuses the field and the null, so `data/` is
byte-identical. The acceptance — MAJOR, `instruments` 2.0.0 → 3.0.0, since a reader written for a string `last_verified` would receive
null — and the `$schema_version` line land in the commit of the first A1 record. **Measured, not changed:** the paragraph above says
`machine_record` stays once a person adds `last_verified`; the reader, like S9's `requires_verification` rule for A0 and A2, refuses a
dated edge that still carries it. Which of the two a person's reading leaves is F-S9-1's question (a person's signal under a machine
record), left open by the S10 prompt.)*

## 5 · Where a version is kept, and where one was deliberately not added

| Format | Version | Reader on an unknown version | Status |
|---|---|---|---|
| `data/*.json` | `$schema_version`, semver, per file | the site does not read it; external reusers see it on `datasets.html` | **made meaningful on 5 Dec 2026**, checked by `validate.mjs` |
| the nineteen agent contracts (`agent/schemas/`) | `contract_version`, an integer literal on every record | refused: `agent/schemas/validate.mjs` "is not 1, which is the version this code knows how to check" | unchanged. Records are git-ignored run artifacts and regenerable, so a bump costs nothing that must survive (`docs/AGENT-CONTRACTS.md`) |
| `agent/implement/decisions/decisions.jsonl` | `ledger_version` per line, now 2 | a version-1 line is refused by the release gate | unchanged — the one migration this repository has done, done fail-closed |
| `agent/improve/cycles/cycles.jsonl` | `ledger_version` per line | reported as malformed, never read as current | unchanged |
| `agent/policy/governance/grants.jsonl` | `ledger_version` per line, written as 1 | **not checked on read** (`readGrantLedger()`): a later version's line would be read as version 1 | identified, not changed — §8 |
| `agent/scout/digests/*.json` | `$schema_version: 1` | written only; no reader branches on it | **fields added, none removed, version unchanged** (15 Dec 2026: `candidates[].reliability`, `candidates[].draft_record`, `totals.reliability`, `totals.drafts`, `reliability_not_checked`; `docs/AGENT-RUNBOOK.md` §5) |
| `i18n/*.json`, `i18n/review/*.json`, `img/og/manifest.json`, `docs/v2-design/*.json` | none | — | **none added**: each has one writer and its readers in the same commit, and none is offered for download as data |

No version was added anywhere else. A version earns its place where a reader can be older than the data — that is `data/` (§2) and the
ledgers, which outlive the code that wrote them — and nowhere a version would only be a second thing to keep current.

## 6 · Automated writers

- **Limited autonomy** may write the fields its grant names on `data/sources.json`. Every one of them is either in the accepted shape
  (`url`, `url_status`) or one `tools/source-contract.mjs` refuses by name (`ABSENT_BY_DESIGN`), so an autonomous write can never add a
  field that passes unexplained — `tools/selftest.mjs` SE9 holds that. Its `path_allowlist` (`data/sources.json`, `docs/`) does not reach
  `tools/data-contract.json`, so no grant can accept a shape.
- **`validate.mjs` stands between an automated write and the site twice:** the limited-autonomy runner runs the validators against the
  recorded baseline at its step 3 (`agent/autonomy/cycle.mjs`, `docs/LIMITED-AUTONOMY.md`), and `.github/workflows/pages.yml` runs
  `validate.mjs` before every deploy. A shape change nobody accepted fails both by name.
- **An agent never runs `accept`.** Accepting a shape is a decision about the information model: a compatible one is a reviewed change
  (Class C, `docs/AUTONOMY-POLICY.md`), a breaking one is the author's — it is the `ArchitectureProposal`'s burden (modules affected,
  migration, rollback), not a `DataProposal`'s.

## 7 · The versions of 5 Dec 2026, and how they were reached

Before this date no version had ever been recorded, so the shape each file had when `1.0.0` was declared was read from git (the file's
first commit, `1f5330e`, 27 Aug 2026) and compared with the shape on 5 Dec 2026 by the same `classify()` the check uses — net change, not
every step:

| Dataset | Since 27 Aug 2026 | Version |
|---|---|---|
| `applicability` | `rules[].sources[]` and `rules[].exemptions[]`: string → object (the v2 references); 38 compatible additions (attestation, `condition_provisions`, `threshold_basis`, …) | **2.0.0** |
| `brief` | `meta` and its six fields removed (30 Sep 2026, on the author's instruction) | **2.0.0** |
| `instruments` | `amends`, `amended_by`, `repeals` removed (16 Nov 2026, edges moved to `relationships`); `legal_basis` and five `dna` fields made nullable; `relationships[].sources[]` string → object; 33 compatible | **2.0.0** |
| `claims`, `enforcement`, `sources`, `taxonomy`, `timeline` | additions only (e.g. `derivation`, `attributed_to`; `record_type`, `fine_eur_basis`; `reproduces`; `basis`; `introduced_by`, `status`) | **1.1.0** |
| `glossary`, `institutions` | no structural change | **1.0.0** |

Reproduce: `node tools/data-contract.mjs diff --from 1f5330e` — the shape of each file at that commit (read with `git show`, against
that commit's taxonomy) classified against the working tree. A full clone is needed (`git fetch --unshallow`).

## 8 · What this does not establish

- **Meaning.** A change that keeps the shape and changes what a field asserts passes every check here (§3).
- **Inference is from the data.** The accepted shape is what the records *had*, not what anyone intended. A field present on every record
  is recorded as required even if that is a coincidence of today's data; an enum is inferred only where every value is a term of one
  dimension. Where a decision says otherwise and a check enforces it, `ADMITTED` carries it — the first acceptance, inferred from data
  using only v2 forms, refused the v1 forms Y1 keeps, and the suite caught it. Decisions no check enforces are not known to it.
- **The term-literal scan reads quoted strings.** A term built by concatenation (`'claim-type:' + kind`) is invisible to it; a quoted string
  that looks like a term and is not one must be listed in `NOT_TERMS` with what it is.
- **`readersOf()` is a text search.** It names files that mention a field's name; it cannot tell a read from a comment, and a field read
  through a computed key is missed.
- **Not changed, identified:** `readGrantLedger()` ignores `ledger_version` (§5); `docs/v2-design/applicability-rule.schema.json` — a
  design document marked PROPOSED that nothing loads — lacks `requires_verification`, which four rules carry, and nothing compares it with
  the data or with `validate.mjs`; `tools/validate.mjs` §3 still resolves `amends`, `amended_by`, `repeals` and `proposes_to_amend` on
  instruments, keys deleted on 16 Nov 2026 that `tools/map-audit.mjs` M-15 now refuses — harmless, dead.
- **The ten-minute window is measured from headers, not observed.** Nothing here has watched a browser hold an old module across a deploy.
