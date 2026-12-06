# The Cellar connector

**Lifecycle:** active · **Authority:** reference · **Points to:** the code of the Cellar connector, `agent/cellar/`, and the contract `DocumentSnapshot` · **Catalogue:** `docs/README.md`

Built on 5 Dec 2026 by **Track M automation S1** (`docs/prompts/v2-track-m-automation-s1.md`; `docs/ROADMAP-v2.md` §8, «The scope of the
Track M automation session S1»), on `claude/keen-shannon-oa7mrx`, from `main` `3902155`. It is the first session of the six that
`docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §F proposes. **The author approved this session, not the architecture**: S2–S6, the evidence
branch, scheduling and every tier of that document's §E.2 still await review. Where this document and the code disagree, the code governs.

**The one sentence.** Until this session no tool in the repository had asked the Publications Office anything (§A.2 of the architecture,
G1); `agent/cellar/` retrieves a CELEX's manifestation from Cellar and asks the two SPARQL queries `docs/RULE-MAINTENANCE.md` §2 records,
and records each answer as a `DocumentSnapshot` — the length and SHA-256 of what came back, from where, by which chain — or, where the
retrieval was refused, failed, cut or found nothing, as a `DataGap`. **It reads no text.** Nothing in it parses an Article, a date or a
status, so nothing it writes can state what a law says.

---

## 1 · Running it

```
node agent/cellar/cli.mjs --watchlist                       # the derived watchlist and its findings; asks nothing
node agent/cellar/cli.mjs --mock --all --dry                # the scripted responder, every CELEX (the default mode)
node agent/cellar/cli.mjs --live --celex 32016R0679 --dry   # one CELEX, live, nothing stored
node agent/cellar/cli.mjs --live --all                      # every CELEX, live; records to agent/records/
node --test agent/cellar/selftest.mjs                       # the suite; no network
```

`--mock` is the default: a run that asks the Publications Office something is asked for in as many words. `--celex` may be repeated; a
CELEX that is not on the watchlist is refused, because the watchlist is the only source of one. Without `--dry`, records go to
`agent/records/<trace_id>.jsonl` and the trace to `agent/observability/runs/`, both git-ignored. **No bytes of any document are kept**:
their length and SHA-256 are. Keeping them, and the history a `previous_sha256` would be read from, is S2's.
*(5 Dec 2026, a dated note: S2 built it — `agent/snapshots/`, `docs/SNAPSHOT-STORE.md`. This command still keeps no bytes;
`node agent/snapshots/cli.mjs acquire` runs the same agent handed a history, and keeps them in a git-ignored store.)*

## 2 · The modules

| Module | What it does |
|---|---|
| `watchlist.mjs` | Derives the CELEX to ask about from `data/`, on every run, and never saves it (§3) |
| `resolve.mjs` | CELEX → the manifestation Cellar serves: the order of formats and languages, the 300 list, the encoding of a corrigendum (§4) |
| `sparql.mjs` | The two recorded queries as versioned templates; GET with `query`, `Accept: text/csv`; an RFC 4180 parser (§5) |
| `acquire.mjs` | The agent: for each CELEX the manifestation and both queries, each a `DocumentSnapshot` or a `DataGap`; then an `AgentRun`. Spans `cellar.watchlist`, `cellar.retrieve`, `cellar.sparql` |
| `cli.mjs` | The command line of §1 |
| `fixtures.mjs` | A scripted Publications Office on `.invalid` hosts: placeholder bodies, CELEX of the year 0000, no legal text and no date of anything |
| `selftest.mjs` | The suite (§8) |

And outside `agent/cellar/`: the transport's options (§6) and the contract (§7).

## 3 · The watchlist

`instruments[].celex` ∪ `celexOf(url)` of every tier-1 source an applicability rule cites in `sources[]` or `attestation.read[]`
(the architecture's §C.4, step 1). `celexOf` is imported from `tools/attestation-audit.mjs`; the other two (`agent/integrate/match.mjs`,
`agent/scout/schedule/digest.mjs`) stay as they are, and no fourth is written (§A.3, point 3). A CELEX that does not have the expected form
(`CELEX_PATTERN` in the contract: digits and capitals, a corrigendum's number in parentheses) is reported and never put into an address or a
query.

**A disagreement is reported, not resolved.** The derivation compares each instrument's CELEX with the CELEX its own tier-1 sources yield
and reports, without choosing: an instrument whose sources all yield another CELEX (`instrument_celex_not_in_its_sources`); an instrument
with no CELEX whose source yields one (`instrument_without_celex_cites_celex` — never taken as the instrument's: the source may be an act
that amends it); a rule-cited tier-1 source whose URL yields none (`tier1_source_without_celex`).

**Measured on 5 Dec 2026** (`main` `3902155`): 42 CELEX — 38 carried by instruments, 4 only by rules' sources — and two findings, both
`instrument_without_celex_cites_celex`: `ecommerce-directive` (its tier-1 source `src-eurlex-dsa` yields 32022R2065) and `nis1`
(`src-eurlex-nis2`, 32022L2555). Both are for a person; nothing here decides whether either instrument should carry a CELEX of its own.

## 4 · The resolver

The address scheme and the headers are those `docs/RULE-MAINTENANCE.md` §1 records. In order:

1. `https://publications.europa.eu/resource/celex/<CELEX>`, `Accept: application/xhtml+xml`, `Accept-Language: eng`. Every request
   carries a language: Cellar answers 400 without one.
2. A 404 to XHTML → the same in `text/html` (measured for 32002L0058, the architecture's §A.1).
3. A redirect is followed only on `publications.europa.eu`; its `http://` target is fetched over `https://` explicitly, and the snapshot's
   `redirects` records the Location as sent and `upgraded_to_https: true`.
4. A 300 is read: the list's `DOC_1` is followed, the recorded practice (`docs/COVERAGE-READING-2026-12-04.md`,
   `docs/V2C-03-05-READING.md`), recorded as a step `{status: 300, location}` in `redirects`; the other manifestations listed are named in the
   snapshot's `epistemic.unresolved`, not retrieved. **A list without `DOC_1` is a `DataGap`**: which manifestation is the document is a
   person's choice.
5. A corrigendum's parentheses are percent-encoded (`32022L2555R%2804%29`).
6. **A corrigendum** (a CELEX ending `R(nn)`) is asked in English, then Italian, then French — the author's decision (§8, «The corrigenda
   without an English expression»). Only a 404 moves to the next language; the language obtained is the snapshot's `language` and its
   `request.accept_language`, and an inference says why. One that answers in none of the three is a `DataGap`. **Any other act is asked in
   English only.**

Every other outcome — a 400, a 5xx after three attempts, a refusal by the egress proxy, a redirect off the host, a cut body — is a failure of
that request and ends the CELEX as a `DataGap(retrieval_blocked)`: asking another language or format would hide it.

## 5 · The SPARQL client

The endpoint `https://publications.europa.eu/webapi/rdf/sparql`, GET with the form field `query`, `Accept: text/csv`, one CELEX per call,
the CELEX checked against `CELEX_PATTERN` before it enters the text. **Two queries, and only two**: each template is the text of
`docs/RULE-MAINTENANCE.md` §2 with its example CELEX replaced by `{{CELEX}}`, and the suite holds the two equal byte for byte.

| `query_id` | Recorded in | `query_sha256` (of the template) |
|---|---|---|
| `relations-v1` | §2, «The query, as a text a person copies and runs» (amends, repeals, corrects) | `982e380426363955166919cce89a26febad423bde886e32f34796ff0632f5f35` |
| `corrigenda-eng-v1` | §2, «Which corrigenda have an English expression» | `dc7ec390e3025e506f867058aea4b314f18e7832858e87124071ba35b72f1165` |

**Not added:** a query for the languages of every expression of a corrigendum, and one for the acts «based on» an act. Both were run by a
person (`docs/TRACK-M-EIDAS2-READING.md` §3, which names `cdm:resource_legal_based_on_resource_legal`) but no text of either is recorded,
and no property was read from the CDM ontology in this session. A query nobody recorded is a query nobody has checked; adding them is for a
later session that reads the ontology and records the text.

## 6 · The transport's options

`agent/scout/transport.mjs` `get(url, options)`, **extended by options only**: with none it behaves as before, and the Scout's suites pass
unchanged. `accept` and `accept_language`; `allowed_hosts` (a request or a redirect off the list is refused, `blocked_by: 'allowlist'`,
never sent); `upgrade_http` (an `http://` target fetched over `https://` and recorded — closes G2's «by accident»); `refuse_truncated` (a
body cut at `max_bytes` is `ok: false`); `read_300` (a 300 returns its body as `choices_body` and stays `ok: false`); `attempts` (retries with
backoff on a timeout, a 429 or a 5xx only; a 4xx is an answer). Every result carries `redirects` and `attempts`. A `request` hook in the
constructor replaces the socket with a scripted responder, and a transport built with one is `simulated`.

**G3 is closed for the Cellar connector, not for the Scout.** Without `refuse_truncated` a cut body is still `ok: true` with
`truncated: true`, as it was. Making refusal the default changes what the Scout records for a page over 2 MiB, and that is the author's to
decide. The connector's own cap is 32 MiB (the largest manifestation the readings record is 1 718 632 B, `docs/V2C-17-19-READING.md`); a body
past it is refused, never cut.

## 7 · `DocumentSnapshot`, the nineteenth contract

`agent/schemas/contracts/document-snapshot.mjs`, kind `record`, with its fixture in `agent/schemas/fixtures.mjs` and its row in the
registry. The shape is the architecture's §C.3. Its rules: `truncated: true` is refused; `http_status` other than 200 is refused; with
`previous_sha256` null, a statement in the epistemic block that the document is unchanged is refused (null is «nothing to compare with»);
`unchanged`, `changed`, `bytes_changed`, `article_changes`, `last_verified`, `attestation`, `body` and `text` are forbidden fields, each with
the reason; the snapshot's bytes are bound to its evidence (a `retrieved_document` at `manifestation_uri` with the same SHA-256); a
manifestation in Italian or French is refused unless its CELEX is a corrigendum; the id is derived from the SHA-256, the CELEX, the language
or query and the format, and checked against them. `celex` and `manifestation_uri` are typed `factual`, so each carries an `epistemic.fact`
entry citing its evidence: the `data/` record the CELEX was derived from, and the retrieval.

**Where it differs from §C.3 — accepted by the author** (§8, «Track M automation S1: the four differences of `DocumentSnapshot` from §C.3»):

1. **The id's CELEX is written in the id's alphabet.** `F.id` admits lower case, digits and `._:/-` only, so `32022L2555R(04)` is
   `32022l2555r.04` in `snap-<sha12>-<celex>-<language>-<format>`. The record's `celex` field keeps the CELEX as it is.
2. **A SPARQL snapshot's id carries its `query_id` where a manifestation's carries its language**
   (`snap-<sha12>-<celex>-relations-v1-sparql-csv`), and its `language` is null: a query has no language, and two queries about one CELEX
   must not share an id.
3. **`simulated` is the envelope's field**, which every contract already carries; §C.3 lists it as if it were the snapshot's own.
4. **`rows` holds the parsed rows, and the raw answer is not stored.** §C.3 has the raw answer as «an object in the store»; there is no
   store until S2, so S1 keeps its hash and length and nothing else.

## 8 · The suite

`node --test agent/cellar/selftest.mjs` — 20 tests, no network, every retrieval through the real `HttpTransport` with the scripted
responder in place of the socket: the 303 chain and the explicit upgrade; a 300 resolved to `DOC_1`, and one without `DOC_1` refused;
404 XHTML → HTML; a 400 neither retried nor asked again, and no request without `Accept-Language`; a cut body a gap; an off-host redirect
refused and the other host never asked; the corrigendum `eng` 404 → `ita` → `fra` with its parentheses encoded, and one answering in none a
gap; retries on 503, 429 and timeouts and never on a 4xx; the two templates equal to the recorded texts; the CSV parser; the watchlist
equal to an independent derivation from the real `data/`, and a disagreement reported; `data/` byte-identical after a full run over the
whole watchlist; no write API in any module; every record valid, simulated and on `.invalid` hosts; the three span names; content-derived
ids stable across runs; the contract's refusals; and the transport unchanged without options. Three mutations were tried while it was
written — the parentheses unencoded, truncation accepted, the upgrade dropped — and each failed it.

It is in `AGENT_SUITES` (`agent/implement/checks.mjs`; R6 now asserts 27) and in the list in `AGENTS.md`. **It is not in
`.github/workflows/qa.yml`**: `.github/` was outside this session's scope, and adding it there is proposed to the author.

## 9 · The live probe, 5 Dec 2026 — reported, not asserted

From this session's container, through its egress proxy, on 5 Dec 2026 (UTC). Nothing of it was committed except these lines.

**`node agent/cellar/cli.mjs --live --celex 32016R0679 --dry`:** the manifestation — 303 to
`http://publications.europa.eu/resource/cellar/3e485e15-11bd-11e6-ba9a-01aa75ed71a1.0006.03/DOC_1`, fetched over `https://`, HTTP 200,
`eng` XHTML, 806 864 B, SHA-256 `962539af03738bf552319ff4ce42d69e5f95a576307c4dfed7bf87e81b646b9d`. The length is the one the architecture's
§A.1 measured the same day; its hash was not recorded there, so nothing is compared. `relations-v1`: HTTP 200, 141 B, three rows;
`corrigenda-eng-v1`: HTTP 200, 74 B, three rows.

**The relations query for `32016R0679`, against what `docs/RULE-MAINTENANCE.md` §2 records for 4 Nov 2026.** The answer of 5 Dec 2026
(22:38 UTC): `corrects 32016R0679R(01) 2016-11-22`, `corrects 32016R0679R(02) 2018-05-23`, `corrects 32016R0679R(03) 2021-03-04`, and
no `amends` or `repeals` row. §2 records for 4 Nov 2026 the same three corrigenda with the same dates and no amending or repealing act. **This
is a report of two answers, not a finding that nothing changed**: the query asks only for these three relations, and an answer is what the
endpoint held at that moment. The corrigenda query answered `R(01)` 0, `R(02)` 1, `R(03)` 0 English expressions.

**`--live --all --dry`** over the 42 CELEX (the same day, after the probe above; one request a second, nothing stored): **126
snapshots, 0 gaps** — for each CELEX its manifestation and the answers of both queries, every one HTTP 200. Manifestations: 38 English
XHTML, 4 English HTML (`32002D0676`, `32002L0058`, `52025PC0837`, `52026PC0502` — no XHTML served); five answered 300 and their `DOC_1`
was followed (`52023PC0366`, `52023PC0367`, `52025PC0837`, `52026PC0016`, `52026PC0502`, all proposals); the largest body was
1 718 632 B, the length `docs/V2C-17-19-READING.md` records for a `DOC_1`. **No CELEX on the watchlist is a corrigendum**, so the
Italian and French order of §4 has met only the scripted responder, not the live service. The 126 hashes were not kept: a dry run keeps
nothing, and the history that would make them comparable is S2's.

## 10 · What this does not establish

- **What any text says.** No byte of any retrieved document was read by this connector or by this session; the counts are of bytes and
  rows.
- **That anything is unchanged.** `previous_sha256` is null on every snapshot until S2 keeps a history. *(5 Dec 2026, a dated note:
  S2 keeps one — `docs/SNAPSHOT-STORE.md`. A snapshot taken through `agent/snapshots/` carries the previous check's SHA-256 where the
  history holds one; through this command, still null. Equal hashes say the same bytes came back, not that the law is unchanged:
  `docs/SNAPSHOT-STORE.md` §11.)*
- **That the watchlist is complete.** It is what `data/` cites; an act nobody recorded is not on it, and an amending act SPARQL names is
  reported in rows, not added to it.
- **That the two queries ask everything P-09 asks.** Entry into force, the languages of every expression and proposals to amend are not
  among them (§5).
- **That Cellar answers from GitHub Actions.** Measured here from one container; the scheduled run is S5's. *(6 Dec 2026, Track M automation S5: the workflow is written and has never run on GitHub; its first real dispatch is S6's, `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`.)* *(6 Dec 2026, Track M automation S6: measured — it does; run `47700321870` retrieved the same 42 CELEX as this session's container, 126 of 126 checks with the same SHA-256. `docs/MAINTENANCE-FIRST-RUN-2026-12-06.md` §2.)*
- **That the resolver's choice of `DOC_1` is right for every act.** It is the recorded practice for a 300; an act whose body is not
  `DOC_1` would be recorded as its `DOC_1`. The snapshot says a 300 was followed and names what else was listed.

## 11 · Left for the author, named and not done

1. **`qa.yml`**: whether CI runs `agent/cellar/selftest.mjs` (§8).
2. **G3 for the Scout**: whether `refuse_truncated` becomes the transport's default (§6).
3. ~~The four differences from §C.3~~ — accepted (§7).
4. **The two watchlist findings** (§3): whether `ecommerce-directive` and `nis1` should carry a CELEX of their own.
5. Not this session's, and unchanged: the three `celexOf` (§A.3); the orchestrator's capability register does not yet name
   `cellar-connector`, so nothing routes to it (S3) *(6 Dec 2026, Track M automation S3: it names it now — role Scout,
   `dispatchable: false`, because no stage of the ten workflow types names it; `docs/MAINTENANCE-ENGINE.md` §5)*; `agent/schemas/cli.mjs` still prints `FOURTEEN CONTRACTS`, the drift
   `docs/GOVERNANCE-PROPOSALS.md` measures on purpose.
