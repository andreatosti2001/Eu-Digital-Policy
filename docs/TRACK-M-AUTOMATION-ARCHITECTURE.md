# TRACK M AUTOMATION — the architecture of an automated regulatory maintenance pipeline, proposed

**Lifecycle:** active · **Authority:** canonical · **Home of:** the proposed architecture of Track M automation and its six sessions, awaiting the author's review · **Catalogue:** `docs/README.md`

**Status: A PROPOSAL. NOTHING IN IT IS BUILT, SCHEDULED, GRANTED OR DECIDED.** *(5 Dec 2026, later the same day: S1 alone was
approved and built — the Cellar connector, `agent/cellar/`, and the contract `DocumentSnapshot` (`docs/CELLAR-CONNECTOR.md`; §8, «The
scope of the Track M automation session S1»). The rest of this document — S2–S6, the evidence branch, scheduling, every tier of §E.2 —
is still a proposal awaiting the author's review. G1 is closed, G2 is closed for the connector, G3 is closed for the connector and not
for the Scout, and G14 is implemented in the resolver.)* *(5 Dec 2026, later still: S2 alone was approved and built — the snapshot
store and the diff, `agent/snapshots/` (`docs/SNAPSHOT-STORE.md`; §8, «The scope of the Track M automation session S2»), in a local,
git-ignored store; nothing pushed. The `RegulatoryChange.source_snapshot` extension of §C.3 was deferred to S3 by the author. S3–S6, the
evidence branch, scheduling and every tier of §E.2 are still a proposal. G13 is handled by the extractors' two paths and `unparsed`; G5 is closed for Cellar's documents in a local store that is not durable (S5)
and that the detector does not yet read (S3).)* *(6 Dec 2026, Track M automation S5: the workflow and the evidence guard are written (`docs/REGULATORY-MAINTENANCE-WORKFLOW.md`); the store is still not durable — `record` is disabled in code while the reuse points of `docs/SNAPSHOT-STORE.md` §8 are undecided, and no schedule exists, SA-0 not adopted; §8, the S5 rows.)* Written on 5 Dec 2026 in the Track M automation audit
(«Session 0»), on `claude/eu-digital-policy-audit-quw1f8`, from `main` `e29d117` (#152 merged), at the author's request (`docs/ROADMAP-v2.md`
§8, «The scope of the Track M automation audit (Session 0)» and «The Track M automation audit, the author's two answers»). It changes no
policy, no permission, no dataset and no published page. Every sentence below that names a policy change names it as a change **to be
decided by the author**; until a §8 row says otherwise, every policy cited here governs as written.

**What it is the home of:** the audit of what exists, the target architecture, the snapshot strategy, the governance changes it would need,
and the order of six sessions S1–S6. **What it is not the home of:** the order of the work across the project
(`docs/SESSION-ARCHITECTURE.md`, which does not yet place this programme — §E.3, item 1); any rule; the first session's instructions
(`docs/prompts/v2-track-m-automation-s1.md`).

**The one sentence.** The repository has most of a regulatory maintenance pipeline, and the missing part is the one that touches the law:
**no tool in `agent/` or `tools/` has ever fetched an Official Journal text or asked the Publications Office's SPARQL endpoint anything**.
Every such reading was made by a person, in a session, and its SHA-256 written into prose (`docs/TRACK-M-EIDAS2-READING.md` §2–3,
`docs/FRESHNESS-READING-2026-12-05.md`). Downstream of that, the detection, impact mapping, proposals, gates, implementer and release gate
exist and are tested, but their document side has only met fixtures, and nothing chains or schedules them.

**What the author added after the audit** (§8, «The Track M automation audit, the author's two answers»): the system must **modify the
texts in the repository's files when something changes** — not stop at a report or a description of a change. §C is written to that
requirement: the pipeline's output is a branch on which the affected files are already changed, regenerated and validated, with the
evidence named in the commit; what remains a person's is the decision the absolute prohibitions reserve (§E).

---

## A · What exists, and its actual operational status

### A.1 Measured in this session (5 Dec 2026, a full clone, `main` `e29d117`)

| Request (patterns from `docs/RULE-MAINTENANCE.md` §1–2) | Answer |
|---|---|
| Cellar `resource/celex/32016R0679`, `Accept: application/xhtml+xml`, `Accept-Language: eng` | 303 to `http://…/cellar/3e485e15-11bd-11e6-ba9a-01aa75ed71a1.0006.03/DOC_1`, then 200, 806 864 bytes; 99 `eli-subdivision` blocks with `id="art_N"` |
| Cellar `resource/celex/32024R1689`, the same headers | 200, 1 262 391 bytes; 113 `id="art_N"` blocks |
| Cellar `resource/celex/32002L0058`, XHTML | **404**; as `text/html`, 200, 59 451 bytes, **no `art_N` ids** |
| SPARQL endpoint, `ASK {}` by GET | 200 |
| The Scout's six registered endpoints, one GET each | 200 for five; 301 for EDPS. No proxy refusal |

The bodies were kept in the session's scratchpad only. **No legal text was read for this document, and nothing here states what any text
says.** The counts of `art_N` blocks are counts of markup.

### A.2 Component by component

The classification the audit was asked for: **R** implemented and run against real data · **F** implemented, tested only with fixtures ·
**N** implemented, not integrated · **D** documented, not implemented · **—** not implemented.

| Component | What it actually does | Input → output | Real data | Downstream | Scheduled | Status |
|---|---|---|---|---|---|---|
| Source Scout `agent/scout/` | One-level crawl of six news or home pages; relevance by string match on `data/instruments.json` names | registry → `SourceCandidate`, `DataGap` | **yes, news pages** (digest of 30 Nov 2026: 22 attempts, 12 candidates; EUR-Lex 202, EDPS 403) | none: records leave the runner as a 90-day artifact | weekly, `.github/workflows/source-scout.yml` | **R** for discovery, **N** downstream; **never asks Cellar** |
| Legal Verifier `agent/verifier/` | Sentence decomposition; English status and date signal phrases; six verdicts | `SourceCandidate` → `VerificationRecord` | no; `--records` exists, no workflow calls it | detector, integrate (tests only) | no | **F**, **N** |
| Verification integration `agent/integrate/` | Matches verifications to claims and sources; stale, conflicting, unsupported | `VerificationRecord` → `ClaimEvidence`, `DataProposal`, `DataGap`, `ApprovalRequest` | real corpus, fixture verifications | nothing applies its proposals | no | **F**, **N** |
| Change Detector `agent/detector/` | Transition table, materiality, the derived dependency graph, nine surfaces | `VerificationRecord` + `data/` → `RegulatoryChange`, `ImpactAssessment` | document side: fixtures | orchestrator, in simulation | no | **F**; a «previous snapshot» is an earlier record's checksum in git-ignored `agent/records/` (`agent/detector/snapshots.mjs`), so on a CI runner `bytes_changed` can only be `null` |
| Gap router `agent/proposals/data/` | Routes knowledge gaps | `KnowledgeGap` → `DataProposal`, `ApprovalRequest`, `DataGap` | real corpus | implementer, through the ledger | no | tested on the real corpus; **does not consume `RegulatoryChange`** |
| Master Orchestrator `agent/orchestrator/` | Ten workflow types, `LEGAL_CHANGE` among them; journal; eight checks | entry contract → end state | no | **no dispatcher wired** (`orchestrator.mjs`, «the dispatcher») | no | simulation only; V-3, I-1, I-2 open (`docs/FIRST-END-TO-END-AUDIT.md`) |
| Implementer `agent/implement/` | Ten gates; an edit applied only where its quoted `current` occurs exactly once; checks; `ChangeRecord` | any proposal contract + a granted decision → an edit | **once**: the ledger's one human, signed decision (6 Nov 2026, a `docs/` change) | the release gate | no | **R**, once |
| Autonomy runner `agent/autonomy/` | A grant stands in for two of the ten gates; six gates, seven steps; merge into the working branch only | proposal + grant → a merge | temporary repositories in its suite; no committed record of a real `--execute` | release gate C7 `grant_based` | no | **N**; reaches `url` and `url_status` in `data/sources.json` and `docs/` (`node agent/improve/cli.mjs reach`); six granted fields name nothing a record carries; **the grant expires on 9 Mar 2027** |
| Release gate `agent/release/` | C1–C10 before Pages deploys | commit + artifact → deploy or refuse | yes, every deploy | — | on push to `main` | **R** |
| `tools/freshness.mjs` | `RULE_STALE` after `RULE_INTERVAL` (90 days); no network | `data/` → prompts | n/a | CI «Content stale» warnings | on push | **R**; cannot see the law |
| `tools/trigger-audit.mjs` T-12 | `LAW_CHANGED_SINCE_VERIFIED` from amendment edges **already recorded** | `data/` → warning | n/a | evidence-audit | on push | **R**; blind to an amendment nobody recorded (`docs/RULE-MAINTENANCE.md` §2) |
| The manual Track M process P-08…P-13 | A person fetches by CELEX, queries SPARQL, records hashes in prose, attests | — | **yes: the only path that has read Official Journal text** | `attestation`, A-1…A-8 | by the law's calendar | human |
| A Cellar or SPARQL connector | — | — | — | — | — | **—**: no module requests `publications.europa.eu`; `tools/selftest.mjs` only tests `celexOf` on such strings. *5 Dec 2026: built by S1, `agent/cellar/` — **R** for retrieval (one live run over the 42 CELEX, `docs/CELLAR-CONNECTOR.md` §9), **N** downstream: nothing consumes a `DocumentSnapshot` yet, and nothing schedules it* |
| A persistent document store; an article-level diff | — | — | — | — | — | **D** as absent (`docs/CHANGE-DETECTOR.md` §5), **—** in code |
| Production operating mode `agent/production/` | Readiness, the daily cycle, separations | facts → a verdict | — | — | register commands on push | refuses activation (`docs/PRODUCTION-OPERATING-MODE.md`: fourteen of twenty on SESSION 30's tree). **Not re-measured here**: `readiness` ran past two minutes and was stopped |

### A.3 Contradictions found, and what was done with each

1. `docs/SOURCE-SCOUT.md` said «all five registered endpoints»; the registry has six. **Corrected by a dated note** in that document.
2. `docs/LEGAL-VERIFIER.md`, `docs/CHANGE-DETECTOR.md` and `docs/VERIFICATION-INTEGRATION.md` gave the egress refusal as the reason the
   Verifier has never read a real document. The operative reason is that nothing feeds it live input. **Corrected by a dated note** in
   each, on the author's instruction to modify the texts when something changes.
3. **Three `celexOf` functions** with different results: `tools/attestation-audit.mjs` (CELEX URLs and ELI, converted), `agent/integrate/match.mjs`
   (one to three type letters, no ELI), `agent/scout/schedule/digest.mjs` (one or two, no ELI). A second implementation of a derivation
   (`docs/AUTONOMY-POLICY.md`, prohibition 13). **Not consolidated**: two of the three are under `tools/` and `agent/`, whose changes are
   Class C, and the choice of which one governs is the author's. S1 imports the first and adds no fourth.
4. *Withdrawn.* The chat report of this audit called the `docs/HANDOVER.md` header's «Last updated: 4 December 2026» a discrepancy, because
   three entries of 5 Dec stand above it. It is not: each of those entries is an out-of-sequence session that says «the header above not
   rewritten». The finding was wrong and is recorded here so that nobody acts on it.

---

## B · The critical gaps

| # | Gap | Where |
|---|---|---|
| G1 | No Cellar or SPARQL client. P-09's query is a text a person copies; «no answer is kept» | `docs/RULE-MAINTENANCE.md` §2; the whole tree |
| G2 | The transport cannot ask Cellar properly: a fixed `Accept`, no `Accept-Language` (Cellar answers 400 without it, `docs/RULE-MAINTENANCE.md` §1), GET only, any non-200 a failure (a 300 is unreadable), the `http://` target of Cellar's 303 reached on port 443 by accident rather than by an upgrade the record states | `agent/scout/transport.mjs`, `get()` and `#once()` |
| G3 | **A truncated body returns `ok: true` with the SHA-256 of the partial bytes.** In a document history that reads as «the document changed». The cap is 2 MiB; the AI Act's XHTML measured 1.26 MB | `agent/scout/transport.mjs`, `DEFAULT_LIMITS.max_bytes` and the `truncated` field |
| G4 | Nothing chains Scout → Verifier → Detector → integration outside the suites | `.github/workflows/qa.yml` runs suites; `source-scout.yml` stops at the digest |
| G5 | No persistent document history, so no detection can carry a real previous checksum | `agent/detector/snapshots.mjs` |
| G6 | Candidates are built for instruments and timeline events only; `ENFORCEMENT_UPDATED`, `RELATIONSHIP_CHANGED`, `SOURCE_REPLACED` unreachable | `docs/CHANGE-DETECTOR.md` §9, item 3 |
| G7 | Nothing maps a changed **Article** to the rules, provisions and claims that cite it; the locator parser exists (A-4) and the impact map does not use it | `tools/attestation-audit.mjs`; `agent/detector/impact.mjs` |
| G8 | An amendment, corrigendum or implementing act nobody recorded raises no prompt | `tools/trigger-audit.mjs` T-12 |
| G9 | Nothing turns a `RegulatoryChange` or an `ImpactAssessment` into a `DataProposal`, and nothing turns a proposal into **changed files** without a person writing them | `agent/proposals/data/` consumes `KnowledgeGap` only; `docs/VERIFICATION-INTEGRATION.md` §14, item 7 |
| G10 | No orchestrator dispatcher; three high findings of SESSION 24 open | `agent/orchestrator/`; `docs/FIRST-END-TO-END-AUDIT.md` V-3, I-1, I-2 |
| G11 | The grant reaches two fields and `docs/`, and expires on 9 Mar 2027 | `agent/policy/governance.mjs` `GRANTABLE_FIELDS`; `agent/policy/governance/grants.jsonl` |
| G12 | No record of a machine check apart from the human attestation: `last_verified` and `attestation` are the only closure of a rule, and both are a person's | `docs/ATTESTATION-FORM.md` §2; `NEVER_AUTOMATIC_FIELDS` |
| G13 | Older acts have no XHTML and no article ids; article extraction needs a second, weaker path | §A.1, `32002L0058` |
| G14 | Corrigenda without an English expression: 53 answered 404 in English on 18 Nov 2026 (`docs/RULES-MAINTENANCE-B-READING.md`); the author decided they are read in Italian, then French (§8, «The corrigenda without an English expression»). An English-only fetch would silently miss them | the decision; no code |

---

## C · The target architecture

### C.1 The principle

**One workflow, three new modules, one new contract, and the existing agents attached through the orchestrator's `LEGAL_CHANGE` seam.**
No new agent role: acquisition is the Scout's role, comparison the Detector's (`docs/AGENT-ROLES.md`, to be confirmed by the author,
§E.3). **The pipeline ends in changed files**, not in a report: for every confirmed change it writes the edit into `data/`, regenerates
what depends on it, rewrites the generated monitoring document, runs every check, and opens a pull request whose diff *is* the change.

```
SCHEDULE              .github/workflows/regulatory-maintenance.yml                       NEW  (S5)
  │  watchlist derived from data/ on every run, never stored
  ▼
DISCOVERY+RETRIEVAL   agent/cellar/     CELEX → manifestation; SPARQL relations          NEW  (S1)     job acquire: network, read-only
  ▼
SNAPSHOTS             agent/snapshots/  content-addressed store; article extraction; diff NEW  (S2)     job record: writes evidence/cellar only
  ▼
CHANGE DETECTION      agent/detector/   + a snapshot and SPARQL input                     EXTEND (S3)
INDEPENDENT CHECK     agent/verifier/   reads the amending act's own text                 EXTEND (S3)
IMPACT                agent/detector/impact.mjs + Article → rule, provision, claim        EXTEND (S3)
  │  orchestrator LEGAL_CHANGE with real dispatchers — built, not activated
  ▼
APPLY TO FILES        agent/maintenance/  proposal → agent/implement/apply.mjs → _footer  NEW+REUSE (S4)
                      → generated docs/REGULATORY-MONITOR.md → validators, suites, browser
GOVERNANCE            agent/policy + agent/autonomy, unchanged unless the author decides  REUSE
PUBLICATION           pull request → a person merges → pages.yml and the release gate     REUSE
```

### C.2 What the pipeline writes, file by file

The author's requirement, made concrete. «Class today» is `docs/AUTONOMY-POLICY.md` as it stands; nothing here changes it.

| File | What the pipeline writes into it | Class today | What a person still does |
|---|---|---|---|
| the `evidence/cellar` branch | every retrieval: bytes, history line, article index, SPARQL answer | outside the working tree (§E.2, SA-0) | authorizes the action once |
| `docs/REGULATORY-MONITOR.md` | **generated**: per watched CELEX, the last check, its SHA-256, the relations found, what changed since the last human reading of each rule, every retrieval that failed | Class A content; a new generated file needs the author's row in `docs/DOCUMENTATION-ARCHITECTURE.md` §4 | nothing per run |
| `data/sources.json` `url_status`, `url` | after retrieval and reading, under the grant in force | automatic under `gov-5c5d9d87d8ca4478` until 9 Mar 2027 | merges the pull request |
| `data/instruments.json` `relationships[]` | a new `rel-kind:amends` / `rel-kind:repeals` edge for an act SPARQL relates and the corpus does not record (G8), with `sources[]` to the act read and a `verification_note` composed from snapshot ids (`agent/proposals/data/annotate.mjs`'s method) | **C, red tier** (a legal fact) | decides: a signed decision, then merges |
| `data/timeline.json` | the entry-into-force or application event of that act, with the date read from its text and from SPARQL, both cited; a disagreement between the two is not written, it is a `DataGap` | **C, red tier** | as above |
| `data/sources.json` (new record) | the source record of a document **retrieved** by the pipeline | **red tier** (`docs/AI-SAFE-BOUNDARIES.md` §3: «retrieved and read») | decides whether the machine's retrieval and article extraction count as «read» — today they do not |
| a record whose cited Article changed | `requires_verification: true` and a composed note naming the Article, the two snapshots and their hashes — **the move toward uncertainty**, which no prohibition forbids | C | merges; then re-reads the rule (P-08) |
| `applicability.rules[]` `last_verified`, `attestation` | **nothing** | never automatic | the reading and the attestation |
| the generated pages (`sitemap.xml`, `instruments/<id>/`) | `node tools/_footer.mjs` after any `data/` change (P-12) | follows the change | — |
| the commit | `Evidence:` naming the snapshot ids, manifestation URIs and SHA-256 (P-13); `Proposal:` and `Proposal-SHA256:`; `Approval:` once decided | — | — |

**Two pull requests per decided change, because the release gate requires it.** C7 refuses a commit that declares a `Proposal` unless a
granted, signed, human decision **precedes it in history** (`agent/release/README.md`). A person cannot sign before seeing the diff, and a
diff signed after the commit fails C7. So:

1. **Preview pull request** — `maintenance/<run_id>`: the files already changed, regenerated and checked; the commit declares the
   `Proposal`, so that if it were merged by mistake the gate would refuse to deploy it. The reviewer reads the real diff.
2. The reviewer signs with `node agent/implement/cli.mjs decide` (the key never leaves the reviewer's machine; §C.6).
3. **Applied pull request** — `maintenance/<run_id>-decided`, cut fresh from `main`: the ledger commit first, then the **same operations**
   re-applied (the proposal's SHA-256 is compared, not trusted) with the `Approval:` trailer. The preview is closed. No force-push anywhere.

Under a grant (`url`, `url_status` today) step 2 does not exist: the commit is `autonomy:` with `Grant(s):`, which C7 already accepts as
`grant_based` (`agent/release/gate.mjs`). **Merging to `main` stays a person's act in every case** (Class D).

### C.3 The one new contract, and the extension

**`DocumentSnapshot`** — S1, the nineteenth contract, kind `record`:

```
snapshot_id        "snap-<sha12>-<celex>-<lang>-<format>"
kind               "manifestation" | "sparql"
celex              fact — from data/instruments.json `celex` or celexOf(source.url); never typed
language           as sent: "eng", or "ita"/"fra" for a corrigendum with no English expression (G14)
format             "xhtml" | "html" | "sparql-csv"
request            { url, method, accept, accept_language, query_id?, query_sha256? }
redirects          [{ status, location, upgraded_to_https? }]
manifestation_uri  fact — the final location
retrieved_at       ISO, from the run's clock, passed in
http_status, content_type, byte_length, sha256
truncated          contract rule: true ⇒ refused (the retrieval becomes a DataGap)
previous_sha256    null until S2; null is never «unchanged»
structure          "eli" | "legacy" | "unparsed" | null (S2)
rows               (sparql) the parsed rows; the raw answer is an object in the store
simulated          from the transport
```

**`RegulatoryChange.source_snapshot`** — S2–S3: `previous_snapshot_id`, `current_snapshot_id`, and
`article_changes: [{ article, change: added | removed | text_changed, before_sha256, after_sha256 }]`. **The article index** is not a
contract: a derived file on the evidence branch, regenerated from the bytes by CI and refused on drift — the one form a duplicate may take
here (`docs/DATA-GOVERNANCE.md` §5). Whether `AgentObservation` fits «checked, nothing moved» is for S3 to establish before using it.

### C.4 One run, in order

1. **Watchlist**, derived on every run: `instruments[].celex` ∪ `celexOf(url)` of the tier-1 sources `applicability.rules[]` cites. A
   disagreement between the two is reported, not resolved.
2. **Per CELEX**: SPARQL — amends, repeals, corrects, based on, languages of each expression (the query texts recorded in
   `docs/RULE-MAINTENANCE.md` §2 and `docs/TRACK-M-EIDAS2-READING.md` §3); the English manifestation; each related act not yet held; a
   corrigendum in English, else Italian, else French.
3. **Store**: content-addressed objects, appended history lines.
4. **Diff** against the previous snapshot of the same CELEX and language: bytes, then normalised article text. Bytes alone moving is
   `metadata_only` — a re-rendering is not a change in the law.
5. **Delta** of SPARQL relations against `instruments.relationships` and `timeline.json` (closes G8).
6. **Detect** (`RegulatoryChange`), through the existing transition table, unchanged.
7. **Check independently**: the Verifier confirms in the amending act's own text that it names the act SPARQL says it amends. Metadata and
   text are two channels; `LEGAL_CHANGE` forbids the detector to verify its own detection, and that holds.
8. **Impact** (`ImpactAssessment`) plus Article → rule → provision → claim → page.
9. **Apply to files** on the preview branch (§C.2); regenerate; rewrite `docs/REGULATORY-MONITOR.md`; run every check.
10. **Open** the preview pull request. Failed checks are in its body; the branch is not deleted, so a person sees why.

### C.5 Failure, retry, idempotency, rollback

- **Retry** per request: three attempts with backoff on a timeout, 429 or 5xx only; a 4xx is final. One second between requests.
- **A failure is never a finding of no change.** A refused, failed or truncated retrieval is a `DataGap(retrieval_blocked)`, carries the
  previous SHA-256 forward, and leaves `bytes_changed: null`. It is listed in the monitoring document and the item stays open.
- **Partial runs are valid**; each CELEX is independent.
- **Idempotent**: objects are content-addressed; a history line carries `run_id`, and a re-run with a recorded `run_id` writes nothing;
  operations are a function of (change, `data/` commit), so the same run proposes the same diff; one `concurrency` group, no cancellation.
- **Rollback**: the evidence branch is append-only, so a bad run is voided by a later line naming its `run_id`, never deleted; an unmerged
  pull request is a change that never happened; a merged one is reverted by its own commit, and `agent/implement/apply.mjs` keeps the base
  commit and per-file hashes.

### C.6 Security and credentials

| Job | Network | Token | Writes |
|---|---|---|---|
| `acquire` | `publications.europa.eu` only, by a host allowlist in code; a redirect off it is refused | `contents: read`, `persist-credentials: false` | runner temp |
| `assess` | none | read | artifacts |
| `record` | github.com | `contents: write` | `evidence/cellar` only; a guard checks paths and that no existing object or line changed |
| `propose` | github.com | `contents: write`, `pull-requests: write` | `maintenance/*` branches and pull requests; **never `main`** |

No secret is needed: Cellar and SPARQL are public. **The reviewers' Ed25519 private keys are never in CI**, so no job can produce a human
decision; C5 and C7 already refuse an agent decider. The fork guard and the binding of inputs to environment variables are copied from
`source-scout.yml`. Untrusted XHTML is read by a bounded tokenizer: no evaluation, no DOM library, no dependency.

### C.7 Observability and scheduling

Spans `cellar.acquire`, `snapshot.diff`, `detector.detect`, `detector.impact`, `maintenance.apply` on the existing tracer; an `AgentRun`
per job; traces and records as 90-day artifacts; a job summary; `::warning title=Regulatory change::`; two health metrics — days since the
last complete acquisition, open retrieval gaps. **Weekly**, off the hour, not Monday (the Scout's), plus `workflow_dispatch`; **observe
only** by default, the `propose` job switched on by a repository variable only the owner can set, recorded in §8.

### C.8 A language model — assessed apart, not proposed

Deterministic code is enough for retrieval, relations, dates, the article diff and citation mapping. It is not enough to say whether a
changed Article changes what a rule should say, or what a judgment means — and those are the readings the absolute prohibitions reserve to a
person. A model could at most write an advisory note in a preview pull request, every sentence anchored to a quoted span that a check finds
in the snapshot. That needs an external service and a stored credential; it is outside S1–S6 unless the author decides otherwise. **The
scheduled runtime is the repository's Node.js agents in GitHub Actions, not an interactive session.**

---

## D · Persistence and snapshots

| Option | Durable | Immutable | Size and clone cost | Security | Upkeep |
|---|---|---|---|---|---|
| files on `main` | yes | by review only | every clone, `main`'s history | a pull request per snapshot | high |
| **a dedicated branch `evidence/cellar`** | yes | append-only by guard; a ruleset forbidding force-push and deletion (an owner setting) | a separate ref | one job writes it; outside the Pages artifact | low — `scout/digest-*` is the precedent |
| Actions artifacts | ≤ 90 days | deletable | none in git | fine | **kept for traces and records only** |
| release assets | until deleted | weak | outside git | release write | more machinery |
| a database or external service | — | — | — | a new credential and a backend | **not justified** |

**Proposed: the dedicated branch for evidence, artifacts for run traces, nothing on `main`.** The branch is the one home of the retrieval
facts; no checksum is copied into `data/sources.json`, and the six granted fields that name nothing (§A.2) stay empty.

```
objects/<aa>/<sha256>.<ext>.gz              the bytes, written once (node:zlib)
works/<celex>/<lang>/history.jsonl          one line per check, hash-chained (prev_line_sha256)
works/<celex>/<lang>/articles/<sha256>.json derived; regenerated and checked for drift
works/<celex>/sparql/history.jsonl          query_id, query_sha256, object, rows
runs/<run_id>.json                          the watchlist, the outcomes, the gaps
```

CI recomputes every object's name from its bytes and re-walks every chain. **Size, estimated and not measured:** on the order of a hundred
manifestations of 0.06–1.3 MB, so tens of MB uncompressed; growth only on change. **Not established, and to be read before the first push
(S2):** the reuse terms under which Official Journal texts may be stored in a public repository licensed CC BY 4.0.

*5 Dec 2026, a dated note (Track M automation S2): the reuse terms were read and are quoted, with addresses and SHA-256, in
`docs/SNAPSHOT-STORE.md` §8, with five points they do not settle — among them that the Publications Office publishes no condition for
Cellar's content and names an address instead. **They block the first push until the author decides.** Two differences of the store from
the layout above, both for one home per fact: a SPARQL history line carries the row count and the object, not the rows, which are
regenerated from the object; a run record carries the CELEX asked about, not the watchlist, which `docs/CELLAR-CONNECTOR.md` §3 derives on
every run and never saves.*

---

## E · Governance and autonomy

### E.1 Machine check and human attestation, kept apart

| Act | Machine check | Human attestation or authorship |
|---|---|---|
| fetch, hash, store | yes | — |
| SPARQL relations and dates | yes, as an observation | — |
| «the cited Articles' text is identical to the snapshot of the last attestation, and no relation is new» | **yes — the new artefact** | whether it may close `RULE_STALE` (SA-2) |
| an amendment touches a cited Article | detection and impact; `requires_verification` set | what it means for the rule |
| a date or a relation read from the primary text and its metadata | **written into the files** on a preview branch | the decision (red tier) |
| `last_verified`, `attestation.read` | never | always |

### E.2 A Standing Authorization, in four tiers

- **SA-0 · monitoring and acquisition.** Scheduled retrieval, the append-only evidence branch, the generated monitoring document, preview
  pull requests. No field of `data/` is written. Needs one §8 row naming the action.
- **SA-1 · deterministic source metadata.** `url_status` and `url` after retrieval and reading: already granted until 9 Mar 2027. The
  renewal is the author's (Track M, `docs/SESSION-ARCHITECTURE.md` §3).
- **SA-2 · a machine-confirmed «no change».** A **separate** field (for instance `machine_check: { of, snapshot_ids, articles_sha256 }`),
  never `last_verified`; `RULE_STALE` redefined to need a machine check within one interval **and** a human reading within a longer one. The
  intervals are the author's; none is proposed. Designed in S4, adopted, if at all, after S6.
- **SA-3 · factual updates — dates, relations, new implementing acts.** Written into the files by the pipeline (§C.2), **decided by a
  person**. Making them merge without a decision would mean amending `docs/AI-SAFE-BOUNDARIES.md` §0 and §3, which the repository treats as
  absolute. **Not proposed.**
  *(6 Dec 2026: the author has since stated a goal beyond this tier — a bounded «mode 2», three classes, earned by measurement and
  reviewed after publication; §8, «Track M automation: the goal of a reliable «mode 2»», and §E.4 below. The goal is recorded, not
  adopted: SA-3 as written above stays not proposed, and no text of §E.3 is amended.)*

### E.3 Every text that would need an explicit amendment (none is amended here)

*(7 Dec 2026, Track M automation S8: items 5, 6 and 7 are amended for mode 2 only, each by its own §8 row — «… T5, the publishing
exception», «… T3, the categories», «… T4, the grants»; items 5's SA-0 and SA-2 points, 8 and 9 are **not amended** (SA-0 and SA-2
not adopted). Item 6's «§19–§20» is the SESSION 23 protocol's numbering: the document's text is its §5. Every other item stands as
written. `docs/MODE-2-DESIGN.md` §11 lists each text with its row.)*

1. `docs/SESSION-ARCHITECTURE.md` — the place of this programme (a track of its own, or inside Track M).
2. `docs/ROADMAP-v2.md` §8 — one row per decision, in the author's words.
3. `docs/RULE-MAINTENANCE.md` §2 («no tool … runs it», «no answer is kept») and §8 («anything about automating a step»).
4. `docs/PHASE-4-SETUP.md` §3 — «a fetch is a network act», no machine check.
5. `docs/AUTONOMY-POLICY.md` — a CI write outside the working tree; for SA-2, that prohibitions 2 and 3 concern `last_verified`.
6. `docs/AUTONOMY-AUTHORIZATION-POLICY.md` §19–§20 and `agent/policy/categories.mjs` — categories such as `document_acquisition`,
   `machine_check_record`, `uncertainty_flag`.
7. `docs/LIMITED-AUTONOMY.md`, `agent/policy/governance.mjs` (`AUTOMATIC_ELIGIBLE_PATHS`, `GRANTABLE_FIELDS`) and the grant ledger —
   `agent/policy/` is on the never-automatic list, so a person writes it.
8. `docs/ATTESTATION-FORM.md`, `tools/attestation-audit.mjs` A-2, A-3 — coupling for a machine-check field (SA-2).
9. `docs/CONTENT-FRESHNESS-POLICY.md` §4–§5, `tools/freshness.mjs` and its pins in `tools/selftest.mjs` — SA-2 only.
10. `docs/SCHEMA-EVOLUTION.md` §4 (normative) — any field added to `data/`.
11. `docs/AGENT-CONTRACTS.md` and `agent/schemas/` — `DocumentSnapshot`; the `RegulatoryChange` extension.
12. `docs/AGENT-ROLES.md` — acquisition in the Scout's role.
13. `docs/DATA-GOVERNANCE.md` §5 — the evidence branch as a home; the three `celexOf`.
14. `docs/SOURCE-POLICY.md`, `tools/source-contract.mjs` — whether the six `ABSENT_BY_DESIGN` fields stay absent (proposed: yes; derive).
15. `docs/DOCUMENTATION-ARCHITECTURE.md` §4 — `docs/REGULATORY-MONITOR.md` as a generated file.
16. `docs/PRODUCTION-OPERATING-MODE.md`, `agent/production/readiness.mjs` — the cycle's stages and facts.
17. `docs/ORCHESTRATOR.md` §12 — activating dispatchers.
18. `docs/DEPLOYMENT.md`, `agent/release/` C8 — commits attributed to the pipeline.
19. `AGENTS.md`, `docs/CURRENT-ARCHITECTURE.md` §12, `agent/implement/selftest.mjs` R6 — the suite list, mechanically.
20. The reading of «no third-party requests»: proposed as a rule about the **published site** (`tools/thirdparty.mjs`), so a fetch from CI
    is outside it. The author confirms or refuses that reading.

### E.4 «Mode 2», the author's goal — a design to be measured, not adopted (added 6 Dec 2026)

The author's goal (§8, «Track M automation: the goal of a reliable «mode 2»»): what the pipeline finds reaches the site without a prior
human decision. This section is the design the session proposed for it, the input of S7; nothing here is in force, and every text it
would change is listed at the end and amended, if at all, by its own §8 row.

**The principle: an asymmetry the rules already draw.** Adding uncertainty is safe to publish — an alert that an act a rule cites has a
new amendment says nothing false, at worst it says too much. Removing uncertainty or asserting a new fact is the risk: clearing
`requires_verification` is prohibition 2, dating a reading nobody made is prohibition 3. So the first thing mode 2 publishes is an alert,
not a relation.

**The classes.**

| Class | What | Mode 2 |
|---|---|---|
| **A0** alert | an amendment reaches a rule, provision or claim (§C.2, the Article impact): a visible notice on the page and `requires_verification: true` on what it reaches | first: it only adds uncertainty |
| **A1** relation between documents | an amends/repeals edge confirmed by the SPARQL metadata **and** by the amending act's text naming the act inside an Article (`agent/verifier/naming.mjs` `confirmed`) | after measurement: a fact about documents, not about what they mean |
| **A2** corrigendum | a corrigendum with an English expression (`corrigenda-eng-v1`) | as an A0 alert, never as a change to a text |
| **B** dates | entry into force, application | no: staged application needs a reading |
| **C** meaning | obligations, applicability rules, claims, legal status | never: it is interpretation |

**What makes it reliable.**

1. **Two independent channels agree**, or nothing is published and the change stays a pull request (mode 1).
2. **Stable over time**: the same result in N consecutive runs before publication, against lagging or flapping metadata. N is the author's.
3. **Add-only**: mode 2 never deletes or renames an edge and never changes a status. «No relation found» is not «none exists», so an
   absence never causes an action.
4. **Bounded damage**: a cap of automatic changes per run, above which everything goes to a person; only `relationships[]` of
   `data/instruments.json` and the alert fields; a switch only the owner holds.
5. **Halt on anomaly**: too many detections in one run, a source that changes shape, a check that fails — the pipeline stops and says so.
6. **Automatic revert**: a later run that contradicts a published relation (its row gone, the text changed) reverts it and reports it.
7. **Provenance shown to the reader**: every machine record says on the site that it was recorded automatically, when, from which source,
   and that no person has read it yet. `last_verified` and `attestation` are never written; a separate provenance field carries it.
8. **Review after, not before**: a queue with a deadline; until a person reads a record, its label stays; past the deadline the notice
   grows more prominent; a record never becomes «verified» by itself.
9. **A machine identity of its own**: the reviewers' keys never enter CI; the pipeline signs with its own key and a distinct trailer; the
   release gate accepts it only for the admitted classes, paths and fields; the ledger keeps machine decisions apart from human ones.

**Earned by measurement.** A **shadow mode** first: for a period the pipeline records what it would have published and publishes nothing,
and each choice is compared with the person's decision on the matching pull request. **Promotion criteria written before, by the author**
— a minimum number of real cases, zero false positives in A1, no case it would have published that the person refused — per class: A0,
then A1. Historical replay (the concordance of §F.1) and fault injection on top.

**The sessions it would take**, each run only when the author approves it: **S7** the design document and the shadow mode, the promotion
criteria asked of the author; **S8** the texts below, each behind its own checkpoint; **S9** A0 switched on; **S10** A1 switched on, only
if the shadow mode met the criteria.

**The texts it would need amended** (named, not amended; *7 Dec 2026: amended by Track M automation S8, each by its own §8 row,
the exception last — see `docs/MODE-2-DESIGN.md` §11; the frontend is S9's; «`tools/validate.mjs` refuses» below is the data contract
and `tools/map-audit.mjs` M-09, and T1's row moves their enforcement to the first machine record*): `docs/AI-SAFE-BOUNDARIES.md` §0 and §3 (a narrow, named exception for A0–A2);
the release gate, `agent/release/` C5, C7 and C8 (a machine decision path); `docs/SCHEMA-EVOLUTION.md` §4 and the validators (a provenance
field apart from `last_verified`; today `tools/validate.mjs` refuses an edge whose `last_verified` is null, and must keep doing so for
records without that provenance); `agent/policy/` and `docs/AUTONOMY-AUTHORIZATION-POLICY.md` (categories and grants); `docs/AUTONOMY-POLICY.md`;
the frontend (the label and the notice — a visible session, with browser QA); and, with them, items 5–9 of §E.3.

**Its honest limit.** Mode 2 makes what it publishes reliable, not what it watches complete: an act that changes another without the
relation in the metadata is still missed (§H). What a rule means stays a person's in every class.

---

## F · Six sessions

*(6 Dec 2026: the author's goal of a «mode 2» names four more, S7–S10, after these six — §E.4; none is approved.)*
*(7 Dec 2026, Track M automation S7: S7 approved and run — the design is `docs/MODE-2-DESIGN.md`, the shadow mode
`agent/maintenance/schedule/shadow.mjs`, the promotion criteria the author's (§8, 7 Dec 2026); S8–S10 not approved. No text of §E.3 or
§E.4 amended.)*

| | Objective | Reuses | Creates | Depends on | Tests | Exit | Out of scope |
|---|---|---|---|---|---|---|---|
| **S1** Cellar connector | retrieve by CELEX, ask the recorded SPARQL queries, emit `DocumentSnapshot` | `agent/scout/transport.mjs` (options only), `store.mjs`, observability, `tools/attestation-audit.mjs` `celexOf` | `agent/cellar/`, the contract, `docs/CELLAR-CONNECTOR.md` | — | 303, 300, 404 → html, 400 without language, truncation → gap, off-host redirect refused, CSV parsing, the watchlist derived from the real `data/`, `data/` byte-identical | `docs/prompts/v2-track-m-automation-s1.md` | persistence, diffs, files, schedule |
| **S2** snapshots and diff | the append-only store, the two extractors, normalised article text, the diff | S1 | `agent/snapshots/` | S1 | a re-rendering is `metadata_only`; a legacy text claims no article it did not parse; a forged object or line fails; extractor drift fails | the store verified twice, reproducibly; the reuse terms read | pushing to GitHub, detection |
| **S3** maintenance engine | detection from snapshots and SPARQL; the independent check; Article-level impact; `LEGAL_CHANGE` dispatchers **not activated**; V-3, I-1, I-2 fixed or bounded | detector, verifier, impact, orchestrator | `agent/orchestrator/dispatchers.mjs` *(6 Dec 2026: written at `agent/orchestrator/legal-change-dispatchers.mjs` instead — `production_dispatcher_wired` measures this path by its existence and the §8 row of 6 Nov 2026 keeps it uncreated; §8, «Track M automation S3: where the `LEGAL_CHANGE` dispatchers live»)* | S2 | an unrecorded amendment found; a corrigendum `CORRECTED`; an implementing act by «based on»; an earlier date unclassified; a conflict set aside | the concordance of §F.1 reported | files, schedule |
| **S4** apply and autonomy | `agent/maintenance/`: change → operations → **files changed** on a branch via `apply.mjs`, `_footer.mjs`, the monitoring document, every check; the two pull requests of §C.2 against `gate.mjs`; SA-0/SA-2 texts **drafted** for the author | implementer, `annotate.mjs`, release gate | `agent/maintenance/`, `docs/REGULATORY-MONITOR.md` *(6 Dec 2026: the monitoring document's generator and its §4 row, and no committed file while the store is local — §8, «Track M automation S4: the monitoring document»; the two pull requests are commits in a temporary clone, none opened; `docs/MAINTENANCE-PIPELINE.md`)* | S3 | every operation routes `human_only` today; the preview commit is refused by C7, the decided one passes; a test-only grant in a temporary directory admits the machine-check field and refuses `last_verified` | **a checkpoint before any change to `agent/policy/`** | activation |
| **S5** scheduled execution | `regulatory-maintenance.yml`, four jobs; the evidence-branch guard; observe-only by default | `source-scout.yml`'s split and guard | the workflow, its guard *(6 Dec 2026, Track M automation S5: written — `.github/workflows/regulatory-maintenance.yml`, `agent/maintenance/schedule/`; `record` `if: false` in the code while the reuse points are undecided; `propose` dry even when switched on, holding `contents: read`; `workflow_dispatch` only, SA-0 not adopted; neither the owner's ruleset nor the variable set, and each recorded as not set; `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`)* | S2 (observe-only), S4 (propose) | the workflow checked as `agent/release/cli.mjs workflows` checks `pages.yml`; the guard's own suite; a mock dispatch | the owner's ruleset and variable recorded | retiring the Scout's cron |
| **S6** end to end | one real observe-only run; fault injection; replay; noise measured; readiness facts | everything | a report *(6 Dec 2026, Track M automation S6: written — `docs/MAINTENANCE-FIRST-RUN-2026-12-06.md`; the first real dispatch run `47700321870`, `mode: live`, every switched-on stage passing; five end-to-end fault and replay tests in `agent/maintenance/schedule/selftest.mjs`; the measurements §E.4 asks for, no criterion proposed; nothing switched on)* | S5 | §F.1 | every stage ran for real once; every failure is a gap; nothing reached `main` without a person | activation |

### F.1 The concordance test — accuracy measured against the human record

A relation and an event the corpus already records, read by a person (for instance an `rel-kind:amends` edge with its source and its
timeline event), are **removed from a temporary copy of `data/`**; the pipeline runs against that copy; **its changed files are compared
with what the person wrote**. Every difference is a finding — the pipeline's or the record's — and none is resolved by the test. The
SPARQL answers recorded in `docs/TRACK-M-EIDAS2-READING.md` §3 and `docs/FRESHNESS-READING-2026-12-05.md` are compared the same way, as a
*report*: the world may have moved since they were recorded.

## G · The order

```
S1 ──► S2 ──► S3 ──► S4 ──┐
        │                 ▼
        └──(observe only)─► S5 ──► S6
```

Track M pre-empts all six. The February 2027 rules round (lapses on 16, 17 and 22 Feb 2027, `node tools/freshness.mjs --as-of`) stays a
human session; S1–S3 could give it a machine pre-reading if done in time, and nothing here is scheduled against that date. The grant
expires on 9 Mar 2027 whatever this programme does.

## H · Risks

**Technical.** Re-rendered manifestations (handled by the article diff, measured in S6); older texts without structure (G13); SPARQL
metadata that lags or is incomplete — «no relation found» is not «none exists»; the orchestrator's open findings; the evidence branch
written by the same person who reviews it (the chain and the ruleset mitigate, nothing removes it); one reviewer for everything, so
approval fatigue; growth of the branch.

**Legal.** **«No change detected» read as «no change»** — the maintenance form of «no rule ≠ no obligation»; every machine check states
what it compared and what it did not. Corrigenda in other languages only (G14). Entry into force against application, and staged
application. Consolidated versions taken for the Official Journal text: the project cites the Journal, and a consolidated version is at
most a comparison aid, by the author's decision. Judgments, which are readings and stay a person's. An act that changes another without the
«amends» relation in the metadata. A record written by the pipeline taken for one a person verified — which is why `last_verified` and
`attestation` are never written by it. The reuse terms of stored texts (§D).

## I · The first session

`docs/prompts/v2-track-m-automation-s1.md`, written in this session and not yet run.

## What this document does not establish

- **That any of it is right.** It is a proposal measured against the tree of `e29d117` and a handful of requests on one day.
- **That Cellar or SPARQL will answer** from GitHub Actions; that was not measured here.
- **What any legal text says.** No text was read.
- **That any tier of §E.2 will be granted.** Each is the author's, by a §8 row.
