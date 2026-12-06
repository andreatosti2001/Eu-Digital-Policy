# Agent contracts

**Lifecycle:** active · **Authority:** normative · **Home of:** the nineteen contracts · **Catalogue:** `docs/README.md`

The interface between the agents this project has not built yet.

Nothing here is wired into the website. `agent/schemas/` is a development
subsystem: it adds no dependency, changes no page, and `tools/design-qa.mjs`
does not see it because that script reads only the root-level HTML, `css/` and
`js/`.

```
node agent/schemas/cli.mjs list
node agent/schemas/cli.mjs show EditorialProposal
node --test agent/schemas/selftest.mjs
```

---

## Where this sits in the governance layer

Read `docs/PROJECT-CONTEXT.md`, `docs/CURRENT-ARCHITECTURE.md` and
`docs/AI-SAFE-BOUNDARIES.md` first; this document assumes them, and
`docs/OBSERVABILITY.md` alongside it, because the two layers are halves of one
thing.

**Observability records what happened. Contracts constrain what may be said.**
A trace can tell you that the Scout ran, called four tools and handed something
to the Verifier. It cannot tell you whether what it handed over distinguished a
retrieved fact from a plausible-sounding inference — because a trace records the
shape of an operation, not the epistemic status of its content. That is what
these contracts are for.

This layer is **green tier** under `docs/AI-SAFE-BOUNDARIES.md` §1: new tooling
and test scaffolding, additive, changing nothing the site asserts. It stays
inside the red-tier prohibition on architectural replacement — no framework, no
build step, no bundler, no dependency — which is also why no JSON Schema
validator is installed. See *Why not JSON Schema* below.

---

## Why this exists in this repository specifically

The site's argument is that a legal claim should carry its evidence, that a
grade should be derived rather than stored, and that a record should say what it
cannot support.

An agent handing another agent a record is the moment where that discipline is
easiest to lose. The receiving agent gets a blob. It cannot see which part was
read off a document, which part was concluded, which part is somebody's reading
of a provision, and which part is still open — unless the record was required to
say. And once the distinction is gone, it does not come back: three handoffs
later an interpretation is being rendered as law on a page a reader may act on.

So every contract here separates four states, and the validator makes them
separate rather than trusting an agent to:

| State | What it means | What the contract demands |
|---|---|---|
| **fact** | read from a source | at least one evidence reference that can bear it |
| **inference** | concluded from evidence | what it was concluded from, and by what method |
| **interpretation** | a reading of the material | whose reading it is, what it rests on, whether it is contested |
| **unresolved** | the record cannot support it | what is missing, which kind of absence, whether it blocks |

An empty `unresolved` array is not an omission; it is a claim that there is
nothing open, made explicitly so somebody can disagree with it.

---

## The nineteen

| Contract | Kind | Answers |
|---|---|---|
| `SourceCandidate` | finding | a document an agent found and has not verified |
| `VerificationRecord` | record | one statement, checked against one retrieved document, with a verdict |
| `ClaimEvidence` | link | how one source bears on one claim — the `supports` qualifier |
| `ChangeRecord` | record | a change actually made to this repository |
| `DataGap` | finding | something the corpus cannot support, named rather than filled |
| `ArchitectureProposal` | proposal | a change to how the system is built |
| `EditorialProposal` | proposal | a change to what the brief says, typed by what it is — a factual update, an analytical update or an editorial recommendation — of which only the first may carry a drafted replacement |
| `UXProposal` | proposal | a **finding** about how the site presents itself, or a **testable proposal** to change it — of which only the second carries a hypothesis and the tests that would prove it, and neither carries a drafted value |
| `ImplementationProposal` | proposal | a change to the code |
| `QAResult` | result | what the checks actually said, against their baseline |
| `ApprovalRequest` | request | an agent asking a human to decide |
| `AgentObservation` | observation | a structured claim about the world, in handoff-safe form |
| `AgentRun` | run | an agent's own account of one execution |
| `WebsiteChange` | record | a change that reaches a reader, with its audit chain |
| `DataProposal` | proposal | a proposed factual modification to a record in `data/*.json` |
| `RegulatoryChange` | finding | a detected divergence between what the datasets assert and what a document says |
| `ImpactAssessment` | finding | what one confirmed change reaches inside this website, split into the half a machine may act on and the half it may not |
| `KnowledgeGap` | finding | a concept the structured representation cannot express, with what in the corpus leans on it and where the fact would live |
| `DocumentSnapshot` | record | one retrieval from the Publications Office as it happened — address, headers or versioned query, redirects, final location, length and SHA-256 of the complete body — never a reading of the text, never «unchanged», never a cut body |

410 top-level fields — 1,360 counting every nested one — 101 forbidden fields
with their reasons, and 144 contract-specific cross-field rules, on top of the
generic identity, shape, epistemic, evidence and governance checks in
`validate.mjs`. Counted from `CONTRACT_LIST` rather than tallied by hand, so it
is reproducible: sum `Object.keys(c.fields).length` for the first figure and
`walkShape` for the second. *The figure this paragraph carried before SESSION 08
was 306 / 47 / 73, and it had been stale since SESSION 07 added nine fields and
six rules to `VerificationRecord` without updating it. SESSION 10 recomputed it
the same way rather than incrementing the previous figure, and SESSION 11 did
the same again.* *5 Dec 2026, Track M automation S1, recomputed the same way:
**451 top-level fields — 1,479 nested — 113 forbidden fields and 177 rules
across the nineteen.** The eighteen alone now give 425 / 1,402 / 105 / 169, so
the figure above had gone stale again before `DocumentSnapshot` was added; it is
kept as it was written.* *5 Dec 2026, Track M automation S3, recomputed the same
way after `RegulatoryChange.source_snapshot` gained four fields and three rules
(the extension the author approved with `comparison`, `docs/ROADMAP-v2.md` §8,
«Track M automation S3: the `RegulatoryChange.source_snapshot` extension»):
**451 top-level fields — 1,487 nested — 113 forbidden fields and 180 rules.** The
S1 figure above was right for its tree and is kept as written.* *6 Dec 2026, Track
M automation S4, recomputed the same way after `DataProposal` gained the operation
kind `create_relationship` and four rules for it (`docs/ROADMAP-v2.md` §8, «Track
M automation S4: the operation kind of a machine-composed edge»): **451 top-level
fields — 1,487 nested — 113 forbidden fields and 184 rules.** The S3 figure above
was right for its tree and is kept as written.*

**Amended in SESSION 05**, when the first real agent met them. `SourceCandidate`
gained `authority_class`, `duplicate_candidate_ids` and `confidence`; `DataGap`
gained the gap kind `retrieval_blocked`. Each change came with its tests in the
same commit, which is the rule these contracts set for themselves. What forced
each one is in `docs/SOURCE-SCOUT.md`.

**Amended again in SESSION 07**, when the Legal Verifier met them:
`VerificationRecord` gained nine fields, six cross-field rules and four
forbidden entries, and `conflict` was added to the verdict vocabulary. What
forced each one is in `docs/LEGAL-VERIFIER.md`.

**And extended by one in SESSION 09.** `RegulatoryChange` is the sixteenth, and
it exists because of a naming collision worth reading in full: SESSION 09's
brief specified `ChangeRecord` as the change detector's output, and that
contract already means **a change made to this repository** — a file list, a
branch, a commit. A regulation entering into force is none of those. The two are
now mutually un-confusable: each names the other's distinguishing fields in its
`forbidden` block with the reason, and a test asserts they share no field
outside the envelope. Full reasoning in `docs/CHANGE-DETECTOR.md` §1.

**And extended by one in SESSION 10.** `ImpactAssessment` is the seventeenth. It
answers what a confirmed `RegulatoryChange` reaches inside this website, and it
is a record of its own rather than fields on the detection for three reasons:
the two are about different subjects (the world, and this repository); they go
stale on different clocks (the impact of a change moves whenever the *site*
moves, and detections are never edited); and this is the record that says what
may be done without a human, which has to be arguable and supersedable on its
own terms. It references the detection by `change_id` and restates none of it —
`change_kind`, `old_value`, `new_value`, `materiality` and `affected_pages` are
forbidden by name — and a test asserts the two share no field outside the
envelope but `change_id` and `autonomy_class`. Full reasoning in
`docs/REGULATORY-IMPACT-MAPPING.md` §9.

**And extended by one in SESSION 11.** `KnowledgeGap` is the eighteenth, and it
is the pair with `DataGap` that is easiest to confuse. `DataGap` is about
**evidence** — a value on a record that exists and is unsupported, closed by
finding the publication. `KnowledgeGap` is about **representation** — a concept
the model has no place for at all, closed by a decision about where the fact
would live and then by the verification work that fills it. It carries
`recommended_data_location` and `DataGap` does not, because naming the home is
half the answer; and it forbids `what_is_missing` by name with a pointer to the
other contract, so an agent reaching for the wrong one is told which it wanted.

Three of its rules carry SESSION 11's brief into the shape rather than trusting
the agent that writes it: a record whose evidence carries no `dataset_record` is
refused (*a gap with nothing in the corpus leaning on it is a wish, not a
finding* — this is "do not reward quantity", enforced); `autonomy_class` may
never be `autonomous`, because closing a knowledge gap means writing a legal
fact; and a gap whose recommended home does not exist in the schema is forced to
`human_only`, because structural change is never Class B. Full reasoning in
`docs/DATA-DEPTH.md` §7.

**And extended by one in SESSION 08.** `DataProposal` is the fifteenth contract.
The four proposal contracts covered architecture, prose, interface and code; a
proposed change to `data/*.json` — attaching evidence to a claim, creating a
source record for a document that was read — had no home, and filing one as an
`ImplementationProposal` would have recorded a change to what the site says
about EU law as a change to a script. **This is a Class C change to the contract
layer and it is flagged as one.** The reasoning, and what was considered and
rejected, is in `docs/VERIFICATION-INTEGRATION.md`.

**And widened by one operation kind in SESSION 12.** `DataProposal` gained
`create_taxonomy_term`, and no nineteenth contract was added. SESSION 12's brief
requires that a needed taxonomy term be *proposed* and never silently created,
and there was no way to say it: `amend_field` would have filed a change to the
enum authority in the same shape as a corrected date. A new contract would have
been worse — the burden a term carries **is** `DataProposal`'s burden (find the
existing one first, keep the id, never merge automatically), and a second
contract would have been a second set of rules about the same thing. Four rules
carry the instruction instead: the dataset must be `data/taxonomy.json`, the
record kind `taxonomy_term`, the dimension must be one the file actually carries
(read from the file, not listed in the contract), and `autonomy_class` is
**forced** to `human_only` rather than checked against what the proposing agent
claimed. Reasoning: `docs/GAP-PROPOSALS.md` §4.

**And by one more on 6 Dec 2026, in Track M automation S4.** `create_relationship`:
a new edge in `data/instruments.json` `relationships[]`, composed by
`agent/maintenance/plan.mjs` from a relation the naming check confirmed. Four
rules, on the SESSION 12 pattern: the dataset must be `data/instruments.json`, the
record kind `relationship`, `autonomy_class` is **forced** to `human_only`, and the
change is substantive. No twentieth contract. Reasoning:
`docs/MAINTENANCE-PIPELINE.md` §1.

`CONTRACT_SCHEMA_VERSION` was **not** bumped, following the precedent SESSION 05
and SESSION 07 both set and recorded: the constant is global across every
contract, and bumping it would invalidate every fixture and every stored record
in the repository. Adding a contract invalidates nothing that already exists —
no record names `DataProposal` unless something wrote one — so the case for
bumping is weaker here than it was for either earlier amendment.

### The envelope

Every record, without exception:

```
contract · contract_version · agent · created_at
affected_entities · evidence · epistemic · trace_ref · simulated
```

`contract` is on the record itself so a record is **self-describing**: whoever
receives it can validate it without being told what it is. That is what makes
"no agent may bypass these contracts" checkable rather than aspirational — an
unrecognised contract name is refused, not skipped.

### The id, and why it is derived rather than counted

Every contract names one `id_field` — `gap_id`, `candidate_id`,
`verification_id`, `change_id` and the rest — and `F.id` fixes its shape:
`^[a-z0-9][a-z0-9._:/-]{2,119}$`, because ids travel through filenames, URLs
and log lines.

Until SESSION 13 every agent minted one from a per-run counter,
`prefix-NNN`. Two runs over an unchanged corpus did reproduce the same ids,
which is why it survived seven sessions — but the number is a **queue
position**, not an identity. Measured against the real corpus: removing one
unrelated instrument from `data/` renumbered **37 of the 55** depth findings
that were otherwise untouched, because every id after the deleted one shifted
by the number of findings that vanished before it. Nothing downstream could
tell "this is the finding I saw last week" from "this is the finding that
happens to be fourteenth this time" — and a knowledge graph is a structure of
stable nodes.

`agent/schemas/identity.mjs` derives the id from what the record **is**: its
kind, the full sorted set of entities it is about, its subject, and where
those three are genuinely not enough, a named discriminator. The entity set
is the whole set — the corpus contains two `missing_instrument_relationship`
findings that share `ai-act` as a first entity and differ in the second, so
the first-entity shorthand merges two nodes into one. `field` and `note` are
excluded: they are the finding's *description* of a record rather than which
record it is, and rewording a note must not mint a new node.

**There is no id store, and there must never be one.** A table mapping an old
id to a new one is the second home this architecture exists to prevent. The
id is recomputed from content every time, by anyone, in any process, with
nothing to load — the same rule the site's own data follows. `IdMinter` is
not that store: it never supplies an id and is never consulted before minting
one; it remembers, for the length of a single run, which content produced
which id, so two *different* findings landing on one id fail loudly instead
of quietly becoming one node. Delete it and every id is unchanged.

The same reasoning applies to the observability layer's cross-trace
`handoff_id` (`agent/observability/chain.mjs`), for a concrete reason: the
default `ho-<span_id>-<n>` counts within one span, and two downstream agents
reading one upstream trace each attach with a fresh counter, so both minted
`ho-<same span>-1` and one trace carried two different edges under one id.

It does **not** apply to `trace_id` and `span_id`, which are a separate and
already-correct W3C-Trace-Context-shaped system in
`agent/observability/ids.mjs`. Those name an execution, not a finding, and
two runs of the same analysis are two executions.

### The twelve, on every substantive proposal

`proposal_id · agent · created_at · affected_entities · reason · evidence ·
confidence · risk · autonomy_class · proposed_change · validation_requirements ·
rollback_plan`

Four of them come from the envelope; the suite asserts all twelve are present
and required on each of the five `*Proposal` contracts, however they got there.

The four proposals are the substantive ones. A `SourceCandidate` is a finding, a
`QAResult` is a measurement, an `ApprovalRequest` points at proposals rather than
being one — none of them proposes a change, and giving them a `rollback_plan`
would be ceremony rather than governance.

---

## Autonomy is checked, not declared

`autonomy_class` maps one-to-one onto the tiers in `docs/AI-SAFE-BOUNDARIES.md`:

| Class | Tier | Meaning |
|---|---|---|
| `autonomous` | green | the agent may act; the validators must pass afterwards |
| `review_required` | amber | the agent may prepare it; a human approves before it lands |
| `human_only` | red | the agent may propose only; a human authors the change |

The validator does not take the declaration at face value. It reads what the
record actually touches and refuses a class that is too low:

- any affected entity of a **legal-record kind** — instrument, provision, claim,
  source, enforcement action, timeline event, institution, competence,
  applicability rule, taxonomy term, brief part, prose — cannot be `autonomous`,
  because getting one wrong makes the site state something false;
- any affected entity whose path or field hits a **red target** —
  `js/format.js`, `js/pipeline.js`, `tools/_footer.mjs`, `claim_type`, a licence,
  the non-affiliation or no-legal-advice text, the README's known limitations —
  must be `human_only`;
- a **blocking** unresolved question forbids `autonomous` outright;
- an irreversible rollback plan forbids anything but `human_only`;
- a proposal touching `data/`, `js/`, `css/`, `i18n/`, `tools/` or any `.html`
  must name **all four validators** in its `validation_requirements`. AGENTS.md
  states that as a rule for humans; here it is a check.

---

## What the contracts refuse to hold

47 forbidden fields, each answered with the actual objection rather than
"unknown field". Three groups, and each is one of this repository's rules stated
as a schema:

**Derived facts.** `AgentRun` refuses `duration_ms`, `latency_ms`,
`total_tokens`, `total_cost_usd`, `span_count` and `degraded`; `ClaimEvidence`
refuses `grade`, `evidence_grade` and `tier`. All of them are computed at read
time — by `query.mjs` from the trace, by `js/format.js` from the corpus. A stored
copy is the second copy the whole architecture exists to prevent.

**Second homes.** `WebsiteChange` refuses `files`, because the file list lives on
the `ChangeRecord` it references. `ClaimEvidence` refuses `claim_type`, because
it lives in `data/claims.json` and is the highest-leverage field in the
repository. `AgentRun` refuses `trace_id`, which lives in `trace_ref` with the
span it belongs to.

**Substitutes.** `DataGap` refuses `substitute`, `best_guess`, `assumed_value`,
`plausible_value`, `likely_answer` and `default_value`. There is no field for a
plausible stand-in, because closing a gap with one is prohibited outright
(§0.2), and a schema that offers a slot for it is an invitation. An absence has
no default: `null` and `unknown` are states, not fallbacks.

Two more worth naming: `AgentObservation` refuses `message`, `level` and `log` —
an observation is not a log line, and there is no severity ladder here, only risk
and confidence — and `ApprovalRequest` refuses `auto_approve`, `self_approved`
and `assumed_granted`, with a rule that also refuses a decision whose
`decided_by` is the agent that requested it.

---

## `null`, `unknown`, and no rule at all

The distinction the datasets already keep is enforced field by field. A spec may
be `nullable`, `unknownable`, both or neither, and they are not the same
permission:

- a field set to `"unknown"` **must** have an `epistemic.unresolved` entry with
  `absence_kind: unknown_not_determinable`. Researched-and-not-publicly-
  determinable is a finding, and it is recorded as one;
- an unresolved entry claiming `null_not_researched` for a field that carries a
  value is refused — `null` means nobody looked;
- an unresolved entry claiming `unknown_not_determinable` for a field that is not
  `"unknown"` is refused;
- `no_rule_matched` is a third `absence_kind`, and `DataGap` refuses to record a
  `no_rule_matched` gap under any other. Where no applicability rule fires the
  answer is NOT DETERMINED, never "probably not".

---

## Evidence, and what it can carry

Every evidence reference states its `kind`, and `absent` is one of them. A record
that has nothing says so in its own body — the asterisk discipline of the running
text, applied to machine records — and an `absent` entry must be accompanied by
an open question.

**And extended by one on 5 Dec 2026, by Track M automation S1.** `DocumentSnapshot`
is the nineteenth, kind `record`: what one request to the Publications Office
returned — the address, the headers or the versioned SPARQL query, the redirects,
the final location, the length and SHA-256 of the complete body. It reads nothing
and asserts nothing about what a text says. It refuses a cut body, any status but
200, and «unchanged» stated with no previous snapshot to compare with; it forbids
`last_verified` and `attestation`, which are a person's, and it binds its bytes to
its evidence. Its producer is `agent/cellar/`; the reasoning, and four differences
from the proposed shape put to the author, are in `docs/CELLAR-CONNECTOR.md` §7.

The `supports` vocabulary is read from `data/taxonomy.json` rather than copied,
so a provenance judgment an agent makes is reconcilable with the bibliography
instead of needing a translation table. And `supports:context` behaves the way
the data model says it does: **a fact whose every cited source is `context` is
refused**, in `VerificationRecord`, in `ClaimEvidence`, and in the generic check
that applies to all of them. Context informs a claim without establishing it,
and is not a citation.

---

## The gate

`agent/schemas/gateway.mjs` is the only sanctioned way to pass a contract record
to anything else. `emit` validates and throws; `receive` validates and throws;
`handoff` validates every record in the set before any of them moves, because a
handoff is exactly where an invalid record would otherwise become somebody
else's problem. Neither has a flag that skips the check.

An agent that writes a record straight to a file has defeated nothing: the
receiving agent calls `receive`, and the record dies at that boundary rather
than three agents later in a website change nobody can explain.

**What reaches the trace is a pointer, not a copy** — the record's id, its
contract name, and a sha256 of its canonical form. Copying the body into the
trace would make the trace a second home for every fact the record carries. The
hash is what makes the pointer checkable: a record edited after it was emitted
no longer matches the trace that says what was handed over.

The single exception is an `ApprovalRequest`, which also emits the observability
layer's own `approval` event carrying the id and the state and nothing else.
That is still a pointer, and it is what puts a pending approval in front of a
human in the viewer. A pending approval nobody can see is the failure the
observability layer was built to prevent.

---

## Why not JSON Schema

The contracts are written as **data** — plain objects in `.mjs` modules, in this
repository's own field vocabulary — and JSON Schema is an **export**, derived on
demand by `node agent/schemas/cli.mjs export`. Three reasons, in order of weight:

1. **Validating JSON Schema needs a validator**, and a dependency is a red-tier
   prohibition. Writing the interpreter instead cost about 150 lines.
2. **JSON Schema cannot express most of what these contracts are for.** That a
   factual field must cite evidence capable of bearing it; that `"unknown"` is
   not `null`; that an autonomy class must match what the record touches; that a
   verdict of `confirmed` needs direct support. The export says so in its own
   `description`: passing it is necessary and not sufficient.
3. **A committed `.schema.json` would be a second home** for every field
   definition, and the first time somebody edited one and not the other, the two
   would disagree about what a contract is. The suite asserts no such file
   exists in the tree.

The `.mjs` modules stay machine-readable — every field carries its own `doc`,
kind, nullability and epistemic class, and `cli.mjs show` and the JSON Schema
export both read the same objects the validator does.

---

## Fixtures

One worked example per contract, in `fixtures.mjs`, used by the suite to assert
that each contract is satisfiable and by an agent author as a model of a
filled-in epistemic block.

**Every fixture is marked `simulated: true`, every URL is on `example.invalid`,
and `validate()` refuses a simulated record unless the caller explicitly asks for
one.** The observability layer took the same position for the same reason: under
§0.1, fixture data that reads as research would be a worse defect than having no
fixtures. The suite asserts the markers rather than trusting them — including
that no fixture cites a resolvable host.

---

## Files

```
agent/schemas/types.mjs         vocabularies; re-exports the trace vocabulary,
                                reads the site's from data/taxonomy.json
agent/schemas/fields.mjs        the field DSL and its interpreter
agent/schemas/common.mjs        the envelope, the evidence ref, the epistemic block,
                                the twelve proposal fields
agent/schemas/define.mjs        defineContract / defineProposal
agent/schemas/contracts/*.mjs   the nineteen, one per file
agent/schemas/registry.mjs      the registry a record's `contract` field resolves against
agent/schemas/validate.mjs      the gate: identity, shape, epistemic, governance
agent/schemas/gateway.mjs       emit / receive / handoff, and the trace pointer
agent/schemas/identity.mjs      a record's id, derived from its own content. No store.
agent/schemas/export.mjs        JSON Schema, derived on demand
agent/schemas/fixtures.mjs      one simulated example per contract
agent/schemas/cli.mjs           list · show · validate · export · fixture · check
agent/schemas/selftest.mjs      the suite
```

## Checks

```
node --test agent/schemas/selftest.mjs     # the suite
node agent/schemas/cli.mjs check           # every contract satisfiable by its fixture
node agent/schemas/cli.mjs validate <file> # exits 1 on an invalid record
```

The four validators in `tools/` are untouched by this layer, and their output is
unchanged from the `docs/CURRENT-ARCHITECTURE.md` §12 baseline.

## Known limitations

1. ~~**No agent implements these contracts**, because no agent exists.~~
   **Overtaken by events.** Four agents now do — the Source Scout (SESSION 05),
   the Legal Verifier (SESSION 07), the verification integrator (SESSION 08) and
   the Regulatory Change Detector (SESSION 09) — and each one found the shape the
   contracts were missing, exactly as this note predicted. Every amendment above
   came from a real agent meeting them. **Seven now do**, with the Data Depth
   Agent (SESSION 11), the gap router (SESSION 12) and the Knowledge Architect
   (SESSION 13); the last two added no contract, which is the more useful
   result — the burden they carry was already somebody's.
2. **The epistemic requirement is enforced on top-level fields only.** An
   epistemic annotation deeper inside a record — on an evidence reference's own
   title, say — describes that evidence rather than what the record asserts, and
   requiring a block entry for every one would bury the entries that matter. It
   is a judgment about legibility, and it is the check most likely to need
   revisiting.
3. **Only a handful of fields across the nineteen contracts are typed `factual`**, and few more are
   `inference` or `interpretation`; the rest are structural. That is
   correct — most fields are bookkeeping — but it means the epistemic machinery
   is exercised by a small number of fields, and a contract author adding a
   factual field has to remember to type it as one. The suite checks that every
   field declares a class, not that the class is right.
4. **The red-target list is matched as substrings** against an entity's path,
   field or id. It will catch `js/format.js:TIER_GRADE`; it will not catch a
   red-tier change described only in prose in the `reason` field.
5. **Cross-record references are checked only within a batch.** `validateBatch`
   reports what it cannot resolve rather than failing it, because the referenced
   record may legitimately live elsewhere — but nothing yet holds the store that
   would let it resolve.
6. ~~**Nothing stores contract records.**~~ **Closed in SESSION 05.** They live in
   `agent/records/<trace_id>.jsonl` — append-only, git-ignored, written through
   `agent/scout/store.mjs`, which validates on the way in and throws rather than
   accept an invalid one. It is deliberately not `data/`, which is the legal
   record and which nothing reaches without a human.
7. **The governance check keys off `affected_entities`**, which the contracts
   define as "what this record is about". For a record that only *reads* the
   things it names, those are not the same thing, and the check cannot tell them
   apart — so a read-only `AgentRun` records no affected entities in order to
   claim the autonomy it actually has. The distinction between "about" and
   "changes" is not in the contract, and probably should be.
8. **`AgentObservation` and the tracer's `observe()` overlap.** The contract is the
   handoff-safe form and carries the epistemic block the trace record does not;
   an agent emitting both writes the summary twice. Whether the trace record
   should become a pointer too is unresolved.


---

## SESSION 14 — three fields on `EditorialProposal`, and why each is a field

The contract has existed since SESSION 03 and was produced by nothing until
`agent/proposals/editorial/` (Agent 7). Building the agent added three fields rather than a
nineteenth contract: the burden `EditorialProposal` already carried — every prose location,
every claim affected, both homes of the string, a disposition for every locale key, and the
red-tier `changes_what_a_claim_asserts` flag — is exactly the burden a change to the brief
carries, and adding a contract because a new agent exists would be the second home this
architecture exists to prevent.

| field | what it holds | why it could not be a convention |
|---|---|---|
| `proposal_kind` | `factual_update` · `analytical_update` · `editorial_recommendation` | "Only a factual update may be drafted" is the whole permission this agent has. Without the field it lives in an agent's head and no rule can be written against it |
| `editorial_state` | `fact` · `interpretation` · `critique` · `unresolved` · `not_attributed` | It is a statement about a **sentence**, and no record in `data/` describes one — `claims.json` types propositions. It is what makes "an argument is never corrected because a factual input moved" checkable rather than trusted |
| `staleness` | `contradicted` (with the sentence quoted) or `possibly_stale` | Certain contradiction and possible staleness are different claims, and the rules refuse to let the weaker one produce an edit |

`caveats_preserved` and `prose_locations[].home` were added beside them: the first so a rule
can refuse a substitution that drops a hedge the record itself lists, the second so a location
says which of the three homes of an English string it is.

**Seven rules follow, and they are the session's discipline rather than the agent's.** Nothing
but a `factual_update` may carry a non-null `proposed`; an `analytical_update` and an
`editorial_recommendation` are `human_only`; a `factual_update` may not sit over an argument,
over unresolved evidence, or over prose carrying no claim record; it must name the claim record
the sentence hangs on; it must quote what it corrects; and a `possibly_stale` finding may never
carry a replacement. `docs/EDITORIAL-AGENT.md` §6 has the reasoning behind each.

**`editorial_state` is not a second home for `claims.json`'s `type`.** It is derived at read
time from the claim behind the sentence and the grade `js/format.js` computes for it — and
where the block carries no claim, the answer is `not_attributed`, which no claim record could
ever express.


---

## SESSIONS 16 and 17 — five fields on `UXProposal`, and the two forbidden ones

The same situation as SESSION 14, one contract along. `UXProposal` has existed since
SESSION 03 and was produced by nothing until `agent/ux/` (Agent 8). Building it added five
fields rather than a nineteenth contract: the burden the contract already carried — pages,
components, tokens, the two red-tier booleans, a four-part accessibility block, a motion
note, four validators and a rollback — is exactly the burden a change to the interface
carries.

What it could not hold was the difference between **a finding** and **a proposal**, whose
journey a defect sits on, how bad it is, and how anyone would know it had been fixed.

| field | what it holds | why it could not be a convention |
|---|---|---|
| `proposal_kind` | `finding` · `testable_proposal` | "A finding never drafts a value" is the whole of SESSION 16's brief — the agent observes and proposes and does not redesign the site. Without the field, no rule can be written against it |
| `finding_class` | the session's seven kinds, of which `enhancement` is the one that is not a defect | It is what makes "an opportunity never outranks a defect" enforceable rather than a habit, and the backlog stops being a ranking without it |
| `severity` | `critical` · `high` · `medium` · `low`, **derived** by `agent/ux/severity.mjs` and never assigned | A backlog ordered by a number an agent chose by feel is a backlog ordered by nothing. The field is typed `inference`, so a record carrying one must also carry the steps that produced it |
| `affected_journey` | the journey, its pages, and why the defect sits on it | A defect attached to a file says where the code is; a defect attached to a journey says who is affected. The journeys are parsed out of `js/shell.js`'s own nav model rather than written down twice |
| `success_criterion` | how anyone would know it had been fixed, stated so it could fail | A rule refuses one that repeats `proposed_change.summary` word for word: a criterion that restates the change says nothing about whether the change worked |

SESSION 17 added the testable half on the same contract — `hypothesis`, `success_metrics`,
`regression_risks`, `accessibility_checks`, `browser_tests` and `tokens_used` — under
`proposal_kind: "testable_proposal"`. A `finding` carries none of them, a
`testable_proposal` must carry all of them, and both rules are enforced, so a query cannot
confuse the two.

**Ten rules follow.** A finding drafts no value, adds no token and carries none of the
testable half; an enhancement is never `critical` or `high`; `critical` requires a `fact`
entry, because the worst class of finding here says a reader may be misled and that claim
may not rest on an inference; a success criterion may not repeat the change;
`screen_reader_checked: true` requires a note saying which one, because README limitation 7
is that none has ever been run; a testable proposal missing a metric, a regression risk, an
accessibility check, a browser test or a hypothesis is refused; and a proposal adding a
design token must carry an open question saying what the existing system could not hold.
`docs/UX-AUDIT.md` §3 and §8 have the reasoning behind each.

**Two forbidden fields are new, and both are about invented numbers.**

`priority` — the backlog position is derived at read time from severity, the journey's
stake and how much the finding is standing on. A stored position is a second home for an
ordering, and the two disagree the moment anything is re-run.

`users_affected` — this project has no analytics, no telemetry and no user research. A
number there could only be invented, and an invented number is the most persuasive kind of
fabrication available to an agent auditing an interface.

**`severity` is not a second home for `risk`.** They are different axes: severity is how bad
the defect is for a reader, risk is what it costs if the *finding* is wrong. Blending them
produces a number that is neither, and the suite asserts no record copies one into the
other.
