# agent/schemas

The inter-agent contracts. Nineteen machine-readable schemas, a validator that
enforces them, and a gate no agent can hand a record through without passing.
Zero dependencies, no build step, nothing wired into the website.

Six agents speak them. The **Source Scout** (`agent/scout/`) emits
`SourceCandidate`, `DataGap`, `AgentObservation` and `AgentRun`; the **Legal
Verifier** (`agent/verifier/`) emits `VerificationRecord`; the **verification
integrator** (`agent/integrate/`) emits `ClaimEvidence`, `DataProposal`,
`DataGap` and `ApprovalRequest`; the **Regulatory Change Detector**
(`agent/detector/`) emits `RegulatoryChange`, `ImpactAssessment` and `DataGap`;
the **Data Depth Agent** (`agent/depth/`) emits `KnowledgeGap`; the **gap
router** (`agent/proposals/data/`) emits `DataProposal`, `ApprovalRequest` and
`DataGap`; the **Knowledge Architect** (`agent/architect/`) emits
`ArchitectureProposal` and `ApprovalRequest`; the **Editorial Agent**
(`agent/proposals/editorial/`) emits `EditorialProposal`, `ApprovalRequest` and
`AgentObservation`; and the **UX/UI Auditor** (`agent/ux/`) emits `UXProposal`
and `ApprovalRequest`. All of them go through `gateway.mjs` and are stored via
`agent/scout/store.mjs` — in `agent/records/`, except the Editorial Agent's,
which go to `agent/proposals/editorial/drafts/` because SESSION 14 said to draft
there. The remaining contracts have not yet been exercised by
a real agent. See `docs/SOURCE-SCOUT.md`, `docs/LEGAL-VERIFIER.md`,
`docs/VERIFICATION-INTEGRATION.md`, `docs/CHANGE-DETECTOR.md`,
`docs/REGULATORY-IMPACT-MAPPING.md`, `docs/DATA-DEPTH.md`,
`docs/GAP-PROPOSALS.md`, `docs/KNOWLEDGE-ARCHITECTURE.md`,
`docs/EDITORIAL-AGENT.md` and `docs/UX-AUDIT.md`.

**`agent/ux/` is the first producer of two evidence kinds.**
`repository_file` — a file in this repository quoted at a line — and
`measurement` — something this run counted, over a named set of files. Both have
been in `EVIDENCE_KINDS` since SESSION 03 and neither had ever been emitted. The
distinction between them is not cosmetic: "no page links to this one" is not a
string in any file, and filing it as a quoted extract behind a real `file:line`
would be a fabricated quote with a checkable-looking locator on it.

`DataProposal` is the fifteenth, added in SESSION 08. Why the fourteen had no
home for a proposed change to `data/*.json`, and what was considered and
rejected instead, is in `docs/VERIFICATION-INTEGRATION.md`.

`RegulatoryChange` is the sixteenth, added in SESSION 09 — and it is **not**
`ChangeRecord`, which means a change made to this repository rather than one in
the world. The two refuse each other's fields by name. `docs/CHANGE-DETECTOR.md`
§1 sets out the collision and what it would take to resolve it differently.

`ImpactAssessment` is the seventeenth, added in SESSION 10. It says what a
confirmed `RegulatoryChange` reaches inside this website, and it is a record of
its own rather than fields on the detection because the two are about different
subjects, go stale on different clocks, and only one of them decides what may be
done without a human. `docs/REGULATORY-IMPACT-MAPPING.md` §9 has the reasoning.

`KnowledgeGap` is the eighteenth, added in SESSION 11 — and it is **not**
`DataGap`. `DataGap` is about evidence: a value that exists and is unsupported.
`KnowledgeGap` is about representation: a concept the model has no place for. It
refuses `what_is_missing` by name and points at the other contract, and it
carries `recommended_data_location`, which is the field that makes the
difference. `docs/DATA-DEPTH.md` §7 has the reasoning.

`DocumentSnapshot` is the nineteenth, added on 5 Dec 2026 by Track M automation
S1 — after the sessions below, each of which added none. It records one
retrieval from the Publications Office as it happened, and nothing about what
the text says; it refuses a cut body, any status but 200, and «unchanged» with
no previous snapshot to compare with. Its producer is the **Cellar connector**
(`agent/cellar/`), which also emits `DataGap` and `AgentRun`.
`docs/CELLAR-CONNECTOR.md` §7 has the reasoning.

**SESSION 12 added no nineteenth.** It needed a way to say "this taxonomy term
appears necessary, and I am proposing it rather than creating it", and that
burden is `DataProposal`'s burden already — find the existing one first, keep
the id, never merge automatically. So it is a sixth `DATA_OPERATION_KINDS`
value, `create_taxonomy_term`, with four rules of its own: the dataset must be
`data/taxonomy.json`, the record kind `taxonomy_term`, the dimension must be one
the file actually carries, and the class is **forced** to `human_only` rather
than checked. `docs/GAP-PROPOSALS.md` §4 has the reasoning.

**SESSION 13 added no nineteenth either**, twice over. Agent 6, the Knowledge
Architect, emits `ArchitectureProposal` — which has existed since SESSION 04 and
whose burden (modules affected, invariants touched, dependency impact, the three
red-tier booleans, a migration, a rollback plan) is exactly the burden a change
to the information model carries. `docs/KNOWLEDGE-ARCHITECTURE.md` §3 has the
reasoning.

**SESSIONS 14 and 15 added no nineteenth either, and added three FIELDS
instead.** Agent 7, the Editorial Agent (`agent/proposals/editorial/`), emits
`EditorialProposal` — which has existed since SESSION 03 and had been produced
by nothing. What it gained is `proposal_kind`, `editorial_state` and
`staleness`, plus `caveats_preserved` and a `home` on each prose location, and
each is a field rather than a convention because a rule cannot be written
against a convention: only a `factual_update` may carry a drafted replacement,
only a `contradicted` finding may be corrected, and a `factual_update` that
cannot name the claim record its sentence hangs on has orphaned it.
`docs/AGENT-CONTRACTS.md`'s closing section and `docs/EDITORIAL-AGENT.md` §6
have the reasoning.

**SESSIONS 16 and 17 added no nineteenth either, and added five FIELDS.** Agent
8, the UX/UI Auditor (`agent/ux/`), emits `UXProposal` — which has existed since
SESSION 03 and had been produced by nothing, in exactly the position
`EditorialProposal` was in before SESSION 14. What it gained is `proposal_kind`,
`finding_class`, `severity`, `affected_journey` and `success_criterion`, plus
the six SESSION 17 fields that make a proposal testable, and each is a field
because a rule had to be written against it: a `finding` never drafts a value,
an `enhancement` is never `critical` or `high`, a `critical` finding must stand
on something quoted, and a success criterion may not restate the change.

It also gained two FORBIDDEN fields, and both are about invented numbers:
`priority`, because the backlog position is derived and a stored one is a second
home for an ordering; and `users_affected`, because this project has no
analytics, no telemetry and no user research, so a number there could only be
made up. `docs/AGENT-CONTRACTS.md`'s closing section and `docs/UX-AUDIT.md` §3
have the reasoning.

It also added `identity.mjs`, which is
not a contract: it derives a record's `id_field` value from the record's own
content — kind, the full sorted entity set, subject — replacing the per-run
counter every agent used. There is deliberately **no id store**; the id is
recomputable by anyone holding the record, with nothing to load.
`docs/AGENT-CONTRACTS.md` "The id, and why it is derived rather than counted"
has the measurement that made it a prerequisite.

```
node agent/schemas/cli.mjs list                  # the nineteen
node agent/schemas/cli.mjs show DataGap          # one contract, field by field
node agent/schemas/cli.mjs check                 # every contract is satisfiable
node agent/schemas/cli.mjs validate record.json  # gate a record; exits 1 if invalid
node agent/schemas/cli.mjs export ClaimEvidence  # JSON Schema, derived on demand
node --test agent/schemas/selftest.mjs           # the suite
```

The design, the four epistemic states, the autonomy classes and the reasoning
behind every forbidden field are in **`docs/AGENT-CONTRACTS.md`**. Read that
first, and `docs/AI-SAFE-BOUNDARIES.md` before it.
