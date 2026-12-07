# The snapshot store

**Lifecycle:** active · **Authority:** reference · **Points to:** the code of the snapshot store, `agent/snapshots/`, and the two hooks it gives the Cellar connector · **Catalogue:** `docs/README.md`

Built on 5 Dec 2026 by **Track M automation S2** (`docs/prompts/v2-track-m-automation-s2.md`; `docs/ROADMAP-v2.md` §8, «The scope of the
Track M automation session S2»), on `claude/fervent-darwin-rgib65`, from `main` `2eff22d`. It is the second of the six sessions
`docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §F proposes. **The author approved this session, not the architecture**: S3–S6, the evidence
branch, scheduling and every tier of that document's §E.2 still await review. Where this document and the code disagree, the code governs.

**The one sentence.** Until this session a `DocumentSnapshot` recorded the length and SHA-256 of what Cellar returned and kept nothing
else, so `previous_sha256` was null on every one (`docs/CELLAR-CONNECTOR.md` §10); `agent/snapshots/` keeps the bytes in a local,
content-addressed, append-only store, fills `previous_sha256` and `structure` from it, and compares each check with the one before it —
bytes, then the normalised text of the whole body, then the normalised text of each Article. **It reads no text for its meaning.** It
strips, counts and hashes markup; nothing it returns says what an Article says, and nothing it writes reaches `data/`.

---

## 1 · Running it

```
node agent/snapshots/cli.mjs acquire --mock --all                 # the scripted responder (default); store agent/records/snapshots-mock/
node agent/snapshots/cli.mjs acquire --live --celex 32016R0679    # live; store agent/records/snapshots/
node agent/snapshots/cli.mjs verify --twice                       # objects, chains, indexes, runs — twice, and the two outcomes compared
node agent/snapshots/cli.mjs history --celex 32016R0679           # every line, as written
node agent/snapshots/cli.mjs diff --celex 32016R0679              # the last check against the one before it, per lane, format and query
node agent/snapshots/cli.mjs void --run <run_id> --reason "…"     # set a run aside by a later line; nothing is deleted
node --test agent/snapshots/selftest.mjs                          # the suite; no network
```

`--root DIR` chooses another store. `verify`, `history` and `diff` read the live store unless `--mock` or `--root` says otherwise. Both
default stores are inside `agent/records/`, which `.gitignore` already excludes: **nothing in a store is committed, and nothing is pushed**
— pushing the store to an evidence branch is S5's, behind a guard, and behind the reuse terms of §8. *(6 Dec 2026, Track M automation S5: the guard is written, `agent/maintenance/schedule/evidence-guard.mjs`; the job that would push is disabled in the workflow's code, because the author left the five points of §8 undecided (`docs/ROADMAP-v2.md` §8, «Track M automation S5: the five reuse points …»). Nothing has been pushed. `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`.)*

**`acquire` also writes the run's contract records to `agent/records/<trace_id>.jsonl`**, as `agent/cellar/cli.mjs` does without
`--dry`. A working tree holding any record there refutes the governance anchor P-07 (`node agent/proposals/governance/cli.mjs check`:
«proposals reachable by id … in a fresh clone», expected 0), and with it three tests of `agent/proposals/governance/selftest.mjs` —
measured in this session after the live probe, and gone once the four record files were moved out. The store's own directory,
`agent/records/snapshots/`, is not counted. A fresh clone and CI hold no records, so neither is affected; a session that runs `acquire`
and then the battery should move its record files out first.

## 2 · The modules

| Module | What it does |
|---|---|
| `store.mjs` | The store (§3). **The only module here that writes**, and only under its root |
| `extract.mjs` | The two article extractors and the normalisation (§4) |
| `diff.mjs` | One check against the one before it (§5). A plain object, not a contract |
| `record.mjs` | `SnapshotHistory`, the four hooks the Cellar agent is handed; `acquire`, one run that leaves a history; `diffOfLine`; `voidRun` |
| `verify.mjs` | The four walks of §6, from the bytes up |
| `cli.mjs` | The command line of §1 |
| `fixtures.mjs` | A scripted world whose documents a test changes between runs: `.invalid` hosts, placeholder bodies, CELEX of the year 0000 |
| `selftest.mjs` | The suite (§9) |

And outside `agent/snapshots/`, the minimum §7 names in `agent/cellar/`.

## 3 · The store

The layout is the architecture's §D, under one root:

```
objects/<aa>/<sha256>.<ext>.gz               the bytes, gzip'd (node:zlib), written once; ext xhtml, html or csv
works/<celex>/<lang>/history.jsonl           one line per manifestation checked
works/<celex>/<lang>/articles/<sha256>.json  derived: the article index of one object (§4)
works/<celex>/sparql/history.jsonl           one line per SPARQL answer checked
runs/<run_id>.json                           the run: what was asked, every outcome, every gap
```

`<celex>` is the contract's `celexKey` (lower case, a corrigendum's `(01)` as `.01`), so no path holds a parenthesis; `<lang>` is the
language the manifestation was asked in. A check line holds the run and trace ids, the snapshot id, CELEX, kind, language, format, query id
and the template's hash, the final address, `retrieved_at`, length, `sha256`, `previous_sha256`, `structure`, the SPARQL row count, the
object and index paths, `simulated`, and `prev_line_sha256`. **The rows themselves are not in the line**: they are regenerated from the
object, which is their one home. Two differences from §D's sketch, both for one home per fact: that, and a run record listing the CELEX
asked about rather than the watchlist, which is derived on every run and never saved (`docs/CELLAR-CONNECTOR.md` §3).

**Three properties, each tested:**

1. **Content-addressed.** An object's name is the SHA-256 of its uncompressed bytes. An object already present is never rewritten, and a read
   whose bytes do not hash to the name throws. Two CELEX whose SPARQL answers are byte-identical share one object.
2. **Append-only, hash-chained.** `prev_line_sha256` is the SHA-256 of the line before it as written (null for the first). A line is
   never edited or removed. **A run found wrong is voided** by a later line in every history it touched — `{line_type: 'void', run_id,
   voids_run_id, reason, at}` — and by a run record of its own; the lookups skip a voided run's lines from then on (§C.5).
3. **Idempotent.** A line carries its `run_id`. The run record is written once and last, so its presence is what makes a run complete: a
   re-run with a recorded `run_id` writes nothing, and a line already written for the same run and snapshot is not written twice.

**A failed retrieval moves nothing.** A refused, failed or cut request writes no object and no history line. The run record lists it as a
gap with the last SHA-256 the history holds for it, under `last_known_sha256`, and `last_known_is_current: false` (§C.5). The next
successful check's `previous_sha256` is the last success, never the failure.

**Simulated and live do not mix.** Every line carries `simulated`, and the previous check is looked for only among lines as simulated as
the current one; the CLI keeps the two in different stores as well.

## 4 · The extractors

`extract.mjs`, version `articles-v1`. Two paths and only two (the architecture's §A.1 and G13):

| `structure` | When | Article keys |
|---|---|---|
| `eli` | XHTML with elements whose `id` is `art_<x>` with no dot in `<x>` (the ELI subdivisions; `art_N.tit_N` is a title inside one) | the id, `art_1` |
| `legacy` | no `art_` id, an English manifestation, and paragraphs holding nothing but `Article N` running 1, 2, 3 … with no gap, repeat or suffix | `legacy:1` |
| `unparsed` | anything else — a block that never closes, an Article inside another, a repeated id, a heading that is not a plain number, a gap in the sequence, a language other than English on the legacy path, or no marker at all | **none** |

**An `unparsed` text declares no Article**: its `articles` is empty and its `reason` says why (S2.2). An Article key is a position in the
markup — the markup's own id, or the number in a heading — never an article number asserted as a legal fact. On the legacy path each Article
runs from its heading to the next; **the last runs to the end of the body**, and so holds whatever follows it (the index's `note` says so).

**The normalisation**, in order: the body only; comments, `<script>` and `<style>` removed; every tag one space; the five XML entities,
`&nbsp;` and numeric references decoded (any other named entity left as written); Unicode NFC; whitespace collapsed; trimmed. A
re-rendering that moves attributes, classes, line breaks or wrappers leaves the text as it was; a changed word does not.

**The article index** is a derived file — `{object_sha256, format, language, extractor, structure, reason, note, text_sha256, text_length,
articles: [{article, sha256, length}]}` — without the texts, which are regenerated from the object. It is the one form a duplicate may take
here (`docs/DATA-GOVERNANCE.md` §5): **regenerated from the bytes by `verify` and refused on drift**, and `putIndex` throws when an index
already saved differs from the one it would write.

## 5 · The diff

Against the previous check of the same CELEX, language and format, or of the same query: a plain object, **not a contract** — the extension
of `RegulatoryChange.source_snapshot` was deferred to S3 by the author (§8, «Track M automation S2: the `RegulatoryChange.source_snapshot`
extension»). It is derived on every call from the objects and never stored.

| `comparison` | Meaning |
|---|---|
| `no_previous` | Nothing to compare with; `bytes_changed` **null**, never false |
| `identical` | The same bytes |
| `metadata_only` | The bytes moved and the normalised text of the whole body did not: **a new rendering, not a change in the law** |
| `text_changed` | The text moved; `article_changes` lists `{article, change: added \| removed \| text_changed, before_sha256, after_sha256}` |
| `text_changed_outside_articles` | The text moved and no Article's did — a recital, an annex, a heading, a footnote. **Never folded into `metadata_only`** |
| `text_changed_not_located` | The text moved and the Articles cannot be compared (either side `unparsed`, or two different paths); `article_changes` **null**: not located is not «none» |
| `rows_changed` | A SPARQL answer whose rows, as a set, differ; `rows_added`, `rows_removed`. A reordered answer is `metadata_only` |

Comparing the whole body first is what keeps `metadata_only` honest: comparing Articles alone would have called a changed recital or
annex a re-rendering. The prompt's rule «only the bytes changed is `metadata_only`» is applied to the whole normalised text.

## 6 · `verify`

`verifyStore(store)` reads only, from the bytes up: (1) every object's name recomputed; (2) every chain re-walked — each line's
`prev_line_sha256`, its object present and named by its hash, its directory its CELEX and lane, its run recorded or voided; (3) every index
regenerated from its object and compared as a string; (4) every outcome a run record lists found as a line of that run in the history it
names — which is what catches the **last** line removed, which no chain can see. A run whose lines exist without a run record (a run
that stopped part-way) fails until a later line voids it.

The result carries its errors sorted, `store_digest` — every object, history, index and run record by name and hash — and a `digest` of
the whole result. `verify --twice` runs it twice and compares the two digests (the exit criterion of the architecture's §F).

## 7 · What changed in `agent/cellar/`

The minimum S2.4 needs, and nothing else:

- `CellarAgent` takes an optional `history`. With one, `previous_sha256` is the `sha256` of the previous check in it (null where it holds
  none) and `structure` is the extractor's, and each snapshot's bytes and each gap are handed to it after the record is emitted. **Without one
  the agent is S1's**: both fields null, nothing kept — S1's twenty tests pass unchanged, and one test here holds it.
- The `previous_sha256` unresolved entry is written only when there is no previous; its text now says why (no history given, or none held).
- `ask()` returns the raw answer's bytes beside the parsed rows, for the object; they are not put in the record.

The contract `DocumentSnapshot` is unchanged in shape. Two of its field descriptions said «Null until S2 …»; they now say when the field is
null, with a dated comment keeping the old words. Outside both directories, by the author's rule on false texts: five strings that said
«This repository stores no document bodies» (`agent/detector/detector.mjs`, `materiality.mjs` and `snapshots.mjs`,
`agent/schemas/contracts/regulatory-change.mjs`, `agent/schemas/fixtures.mjs`) now say «This detector reads no stored document body» —
text only, with a dated comment — and dated notes were added to `docs/CHANGE-DETECTOR.md` §5 and `agent/detector/snapshots.mjs`: the store holds none of the documents the detector compares,
and the detector does not read it (S3).

## 8 · The reuse terms, read — and what they do not settle

The architecture's §D left this to be read before the first push: «the reuse terms under which Official Journal texts may be stored in a
public repository licensed CC BY 4.0». Read on 5 Dec 2026 (UTC) from this session's container. Each page answers with per-request tokens
(a monitoring id, a form token), so two fetches never hash alike; the visible text of two fetches a few minutes apart was identical. The
hashes are of the fetch named. The quotations below are the pages' text with the markup removed and whitespace collapsed, checked
against those bytes.

| Page | Fetched | HTTP, bytes | SHA-256 |
|---|---|---|---|
| EUR-Lex, legal notice — `https://eur-lex.europa.eu/content/legal-notice/legal-notice.html` | 23:14:13Z | 200, 135 306 | `b85128be543f7db3c17836b492ee384c2d842e22d0d154b3d45b360a08444081` |
| Publications Office, copyright notice — `https://op.europa.eu/en/web/about-us/legal-notices/publications-office-of-the-european-union-copyright` | 23:14:14Z | 200, 383 316 | `99aee67545465c93e49f161ff7c1e14b237dec13d083e7e7b373e1e429f2062a` |

**What the EUR-Lex notice says**, under «Copyright notice», verbatim: «The Commission’s document reuse policy is based on Decision
2011/833/EU. Unless otherwise specified, you can re-use the legal documents published in EUR-Lex for commercial or non-commercial
purposes.» — «Some documents, like the International Accounting Standards, may be subject to special conditions of use; these are
mentioned in the respective Official Journal/document.» — «EUR-Lex metadata is dedicated to the public domain in accordance with the
Creative Commons CC0 1.0 Universal Public Domain Dedication deed.» It also licenses «the editorial content of this website, the summaries
of EU legislation and the consolidated texts» under CC BY 4.0.

**What the Publications Office notice says**, verbatim: «If you would like to reuse specific content available on the websites EUR-Lex,
European Data, EU Tenders or CORDIS, please consult their respective copyright notices in the links provided. If you need further
information regarding copyright issues, including the conditions under which the content of the CELLAR, and of the EU Vocabularies may be
re-used, please contact us at op-copyright@publications.europa.eu».

**What neither settles — and so what blocks S5's push until the author decides:**

1. **The store's bytes come from Cellar, not from EUR-Lex.** The EUR-Lex statement covers «the legal documents published in EUR-Lex»; the
   Publications Office's notice names no published condition for Cellar's content and sends the reader to an address instead. Whether a
   manifestation served by Cellar is covered by the EUR-Lex statement is **not established by a published text read here**.
2. **«Unless otherwise specified».** Special conditions are «mentioned in the respective Official Journal/document»; the store does not
   read a document for them, so it cannot say that a stored document carries none.
3. **Decision 2011/833/EU** is the basis the notice names. It was not read in this session.
4. **Whether a SPARQL answer is «EUR-Lex metadata»** in the notice's sense is not established.
5. **The repository's own licence.** Whether storing these texts in a public repository licensed CC BY 4.0 needs a statement that they are
   not under that licence is the author's question, and the licence is red-tier (`docs/AI-SAFE-BOUNDARIES.md` §3).

*Note, 7 Dec 2026 (Track M automation S9b; §8, «Track M automation S9b: point 4, for the shadow ledger»): the author decided that the
**shadow ledger's** metadata — CELEX numbers, relation names, counts, classes, ids, read from SPARQL answers but holding no answer line and
no text byte (measured) — may live in the public repository. This is the author's decision, not a reading of the notice; point 4 for the
SPARQL answers themselves, and points 1, 2, 3 and 5, stay undecided. Since S9b a live run's `regulatory-store` artifact is kept 1 day
(§8, «… the shadow step … and the store artifact»).*

Until a §8 row decides these, **no byte of a stored text leaves the git-ignored store**; nothing in S2 pushes, and S5 inherits this as its
entry condition. None of this is legal advice to anyone, and none of it is a reading of what Decision 2011/833/EU provides.

## 9 · The suite

`node --test agent/snapshots/selftest.mjs` — 19 tests, no network; every retrieval through the real `HttpTransport` and the real Cellar
agent of S1, with the scripted world in place of the socket; every store a temporary directory. A re-rendering with the same text per
Article is `metadata_only`, on both paths; a changed Article located, an added and a removed one; a changed recital
`text_changed_outside_articles`; seven ways a text is `unparsed` and claims no Article; the ELI path ignoring `art_N.tit_N`, and the
normalisation; an unparsed text edited is `text_changed_not_located`; `verify` twice with the same digest, and a forged object failing it
with a different `store_digest`; a line edited, removed in the middle, or removed at the end, each failing; extractor drift — an edited
index, a drifted extractor, and `putIndex` refusing; a re-run with the same `run_id` writing not one path; a 503 and a cut body writing no
object and not moving the history, the last hash carried and not current; `previous_sha256` from the history and null with none, every
record valid, and a live history never taking a simulated previous; bytes that do not hash to their snapshot refused before anything is written; the agent without a history as S1 built it; SPARQL reordered and a row
added; a void, appended and skipped; an incomplete run failing until voided; `data/` byte-identical and every file in the store accounted
for by a write; no write call outside `store.mjs`; the fixtures on `.invalid` hosts, with placeholder text, no legal text and no date.

Three mutations were tried while it was written — a change outside the Articles folded into `metadata_only`, the legacy sequence check
dropped, the run-record cross-check dropped — and each failed it. The `store_digest` was added after the live probe showed that the
outcome digest alone was the same for two different stores of the same counts; the suite now holds the difference.

It is in `AGENT_SUITES` (`agent/implement/checks.mjs`; R6 now asserts 28) and in the list in `AGENTS.md`. **It is not in
`.github/workflows/qa.yml`**, for the reason `docs/CELLAR-CONNECTOR.md` §8 gives for S1's: `.github/` is outside this session's scope.

## 10 · The live probe, 5 Dec 2026 — reported, not asserted

From this session's container, through its egress proxy, into the local store `agent/records/snapshots/`; nothing of it was committed except
these lines.

Two runs of `node agent/snapshots/cli.mjs acquire --live --celex 32016R0679`, the manifestation retrieved at 23:12:45Z and 23:14:31Z (UTC),
1 minute 46 seconds apart — «a few minutes», at the short end. **All three answers were byte-identical across the two runs**: the
manifestation, 806 864 B, `962539af03738bf552319ff4ce42d69e5f95a576307c4dfed7bf87e81b646b9d` — the hash `docs/CELLAR-CONNECTOR.md` §9
records for 22:38 the same day; `relations-v1`, `3b2cb9c0…`; `corrigenda-eng-v1`, `959ee21c…`. The second run's `previous_sha256` was
filled from the first, and every `diff` was `identical`. Since the bytes did not move, the normalised text was not compared: the probe did
not exercise `metadata_only` on a live document, and whether Cellar re-renders a manifestation between two requests is not known from it.
The extractor found `eli`, 99 Article blocks, in that manifestation — a count of markup, as §A.1's.

`verify --twice` on that store: `VERIFIED`, 3 objects, 2 histories, 6 lines, 1 index, 2 runs; `store_digest`
`f45f05d2b253e0cb6da679b867d07fcd813d349395dda21c84ca21a31a5ea59a` and the same outcome digest both times. **No refusal occurred.**

## 11 · What this does not establish

- **What any text says.** The extractors separate markup; an Article key is a position, and a changed hash says that the normalised text
  differs, never what it now says or whether it matters.
- **That a `metadata_only` is harmless in every case.** It says the normalised text did not move. A change carried only by markup the
  normalisation removes — an attribute, a class, an image — is invisible to it by design.
- **That `identical` means unchanged law.** It means the endpoint returned the same bytes for the same request. An act that amends this one
  without the endpoint saying so is not in these bytes (the architecture's §H).
- **That the legacy path cuts Articles where a reader would.** It cuts at headings; the last Article holds the rest of the body.
- **That the store is durable.** It is a local, git-ignored directory; a fresh container has none. Durability is S5's. *(6 Dec 2026, Track M automation S5: still not durable — `record` is disabled until the reuse points are decided; `docs/REGULATORY-MAINTENANCE-WORKFLOW.md` §3.)*
- **That the reuse terms permit pushing it** (§8).
- **That a working tree after `acquire` passes the governance check**: it does not, while the run's records stay in `agent/records/` (§1).

## 12 · Left for the author, named and not done

1. **The five open points of §8**, before S5 pushes anything. *(6 Dec 2026, Track M automation S5: left undecided by the author; S5 pushes nothing, and they are now the condition for enabling `record`, `docs/REGULATORY-MAINTENANCE-WORKFLOW.md` §3, §10.)*
2. **`qa.yml`**: whether CI runs this suite, as for S1's (`docs/CELLAR-CONNECTOR.md` §11).
3. **The `RegulatoryChange.source_snapshot` extension**: deferred to S3 (§8 of the roadmap), with the diff of §5 as its input.
   *(6 Dec 2026: approved in S3 with `comparison` as a fourth field; §8, «Track M automation S3: the
   `RegulatoryChange.source_snapshot` extension». The store is now read by the maintenance engine, `docs/MAINTENANCE-ENGINE.md`.)*
4. Unchanged and not this session's: the three `celexOf`; the orchestrator's capability register not naming `cellar-connector` (S3)
   *(6 Dec 2026: named in S3, `dispatchable: false`)*;
   `agent/schemas/cli.mjs` printing `FOURTEEN CONTRACTS`.
