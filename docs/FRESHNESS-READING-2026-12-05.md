# The data-freshness session — the reading notes and the report of 5 Dec 2026

**Lifecycle:** active · **Authority:** canonical · **Home of:** what the data-freshness session (P1) of 5 Dec 2026 read, changed, and left open · **Catalogue:** `docs/README.md`

**Session:** the author's prompt «SESSIONE 2 — P1: Data Freshness, Provenance e verifica delle fonti» (5 Dec 2026), on
`claude/laughing-cray-hf3q77`, from `main` `301ea6e`. Scope and the four decisions: `docs/ROADMAP-v2.md` §8, «The scope of the
data-freshness session» and «The data-freshness session, four questions». **Read on 5 Dec 2026**, in this environment: the
Publications Office's Cellar by CELEX (`Accept: application/xhtml+xml`, `Accept-Language: eng`, text extracted by stripping the markup,
SHA-256 of each response), its SPARQL endpoint with the two queries of `docs/RULE-MAINTENANCE.md` §2 and a third for the languages of
each corrigendum, the Commission's press corner documents and search API (`/presscorner/api/documents?reference=…`,
`/presscorner/api/search?text=…`), the DMA website's news list and Gatekeepers Portal. **Not reachable:** the Council's and the
Parliament's press pages and the Dutch AP (HTTP 403); CURIA (a script challenge, no content). Nothing here is from model knowledge;
what was not read is said not to have been read.

## 1. Inventory, before and after

Computed with `riskClass()` and `freshnessState()` of `js/evidence-model.js` over every record, as of 2026-12-05 (the same functions
`tools/freshness.mjs` and `tools/evidence-audit.mjs` call).

| Dataset | Before: stale · review-due | After: stale · review-due | Changed by |
|---|---|---|---|
| claims | 10 · 22 | 10 · 22 | — (none re-read, §6) |
| enforcement | 8 · 10 | 4 · 10 | the four preliminary findings re-read |
| timeline | 11 · 14 | 0 · 5 | twenty events re-read |
| instruments | 3 · 12 | 3 · 12 | — (statuses are Track M's, §6) |

`freshness` staleness prompts: 9 → 6. Gone: the three «events that have passed» (the DMA cloud designation period, the two AI Act
events of 2 Dec 2026), the enforcement interval prompt now counts 8 records instead of 11, the provisional-enforcement prompt 15
instead of 19. **Still there**, because nothing re-read them: claims past interval (29), enforcement past interval (8), instruments past
interval (7), timeline past interval (16, medium and low risk records last read on 27 Aug 2026), provisional enforcement (15), and
the newest enforcement decision on record (21 Aug 2026, 106 days) — which is true: §5 lists Commission actions since then that no
record holds.

**One derived class moved and is not a lowered risk.** The two AI Act events of 2 Dec 2026 became `occurred` (the author's decision);
`riskClass('event')` places a passed, occurred event at medium, so critical events count 8 → 6. Nothing in the rules changed.

## 2. Records changed, and the primary source of each

All twenty timeline records: `last_verified` 2026-12-05 and a dated sentence appended to `verification_note`, saying what was read and
its hash. Nothing else changed unless the column says so.

| Record | Primary source read (SHA-256 prefix) | Beyond the date and the note |
|---|---|---|
| `tl-ai-act-2026-12-02-application` | Reg. (EU) 2026/1744, Art. 1(7), (40)(a) (`9d754652`); SPARQL | `status` → `occurred` (decision 1) |
| `tl-ai-act-2026-12-02-transition-end` | Reg. (EU) 2026/1744, Art. 1(39)(b) | `status` → `occurred` (decision 1) |
| `tl-ai-act-2027-12-02-application`, `…-2028-08-02-…` | Reg. (EU) 2026/1744, Art. 1(40)(b) | — |
| `tl-ai-act-2030-08-02-application` | Reg. (EU) 2026/1744, Art. 1(39)(a) | — |
| `tl-pld-2026-12-09-application` | Dir. (EU) 2024/2853, Arts 2(1), 21 (`5f20d9d3`); corrigendum R(01) (`c962c86c`) | — |
| `tl-pld-2026-12-09-transposition` | Dir. (EU) 2024/2853, Art. 22(1) | — |
| `tl-eidas2-2026-12-24-compliance-deadline` | Reg. (EU) 2024/1183, Art. 5a(1) (`1e0f838b`); Impl. Regs 2024/2977 (`e6823fd6`), 2024/2981 (`e45c7c80`), 2026/1731 (`716f17c9`); SPARQL | note names N1 as open (decision 3) |
| `tl-eidas2-2027-12-24-compliance-deadline` | Reg. (EU) 2024/1183, Art. 5f(2) | note names N1 |
| `tl-data-act-2027-01-12-application` | Reg. (EU) 2023/2854, Art. 29(1)–(2) (`1085b7fa`, identical to 18 Nov) | — |
| `tl-data-act-2027-09-12-application` | Reg. (EU) 2023/2854, Art. 50 | — |
| `tl-cra-2027-12-11-application` | Reg. (EU) 2024/2847, Art. 71(2) (`fe0cca4a`); Reg. (EU) 2025/327 Art. 104 | — |
| `tl-gdpr-procedural-2027-04-02-application` | Reg. (EU) 2025/2518, Arts 12, 36, 37(2) (`4d44c822`) | — |
| `tl-ehds-2027-03-26-…`, `…-2029-…`, `…-2031-…` | Reg. (EU) 2025/327, Art. 105 (`bf331ac4`) | — |
| `tl-dma-2027-01-01-compliance-deadline`, `…-2027-07-01-…` | IP/26/1634 (`42d8f461`) | — |
| `tl-dma-2026-11-01-designation` | Reg. (EU) 2022/1925, Art. 17(1) (`d6af21a4`); IP/25/2717 (`8f49651e`); IP/26/1444 (`3dec465b`); press corner search; Gatekeepers Portal | `obligation` rewritten, `src-eurlex-dma` added (decision 2); stays `scheduled` |
| `tl-dma-2027-05-01-market-investigation` | Reg. (EU) 2022/1925, Art. 19(3); IP/25/2717 | `obligation` rewritten, `src-eurlex-dma` added (decision 2) |

Enforcement, `last_verified` 2026-12-05 and a dated note: `enf-tiktok-ec-2026-addictive` (IP/26/312, `044b2d87` — the February
release, which the earlier note said had not been re-read), `enf-tiktok-ec-2026-minors` (IP/26/1679, `b9a90846`; the Art. 28
question named, decision 4), `enf-meta-ec-2026-under13` (IP/26/920, `1d53f828`), `enf-meta-ec-2026-addictive` (IP/26/1579,
`7563036e`). All four are still preliminary: full-text searches of the press corner («TikTok» from 1 Feb, «Meta» from 20 Apr, to
4 Dec 2026) hold no decision or closure on them.

Generated: nine instrument pages and `sitemap.xml`, by `node tools/_footer.mjs` (their «last verified» dates and the two DMA strings).

## 3. Classification of what was found

| Class | Records |
|---|---|
| **Information actually superseded** | `tl-ai-act-2026-12-02-application`, `tl-ai-act-2026-12-02-transition-end`: the dates passed and the status still said `scheduled` (now `occurred`). The DMA cloud phrase «a target, not a legal deadline» / «not a deadline in the Regulation»: the periods are in DMA Arts 17(1) and 19(3) (now cited). |
| **Still valid, re-confirmed** | the other eighteen timeline events and the four preliminary findings. |
| **Contradictory record** | `enf-tiktok-ec-2026-minors`: legal basis Arts 34, 35, while IP/26/1679 describes the Art. 28(1) obligation (named in the note, not changed). |
| **Insufficient source / open question of law** | N1: whether Impl. Reg. (EU) 2026/1731 moves the Art. 5a(1) period of eIDAS2; its text says nothing on it (to Session 25). The DMA cloud investigation is placed under Art. 19 by its described object, not by a named Article. |
| **Source not reachable from here** | CURIA (appeal states: 13 enforcement records), the Council (the seven Data Omnibus claims), the Dutch AP (the two Uber records and claims). |
| **Freshness false positive** | none in the strict sense. A passed event whose outcome is still pending is, after a re-read, indistinguishable to `freshness` from one whose outcome is recorded: `tl-dma-2026-11-01-designation` now reports no prompt although no designation is published (§7). |

**Corrigenda, measured rather than assumed.** Earlier notes recorded the corrigenda without an English expression as «not read, content
unknown». The SPARQL query for each corrigendum's languages, run today, shows each of them exists in one to nine other languages only,
so none changes the English text read here: AI Act R(01)–R(04); Reg. 2026/1744 R(01) (German); PLD R(02) (Dutch), R(03) (Swedish);
Data Act R(02)–R(07); eIDAS2 R(01), R(03)–R(07); Impl. Reg. 2024/2977 R(01) (Irish); CRA R(03), R(05)–R(08); EHDS R(01)–R(03). That
is what a single-language corrigendum is; what each corrects in its own language was not read.

## 4. Integrity checks (5 Dec 2026, after the change)

Independent script over `data/`: no duplicate ID in any dataset; no dangling reference (timeline → sources, claims, instrument;
enforcement → sources, claims, events; claims → sources, enforcement records, instruments); no `last_verified` in the future; no
future event marked `occurred`; one past event still `scheduled` (`tl-dma-2026-11-01-designation`, deliberately); one claim with no
`last_verified` at all (`clm-ep-privacy-defender`, low risk, so permanently «stale»); ten sources no record cites (rendered in the
bibliography). `tools/evidence-audit.mjs --as-of 2026-12-10` adds `STATUS_PREDATES_MILESTONE instruments/pld` — the PLD milestone
of 9 Dec 2026, Track M's.

**Source URLs** (229 with a URL, fetched once each, then the rate-limited ones again slowly): 185 HTTP 200; 16 EUR-Lex URLs 202 (its
asynchronous queue — the same CELEX texts answered from Cellar); 13 HTTP 403 (bot blocking: CURIA, the Parliament, publishers); after
a slow retry 3 still 429 (`src-ec-tiktok-minors-2026`, `src-ec-dsa-data-access-2025`, `src-ec-dsa-data-access-portal`) and 2 timed out
(`src-ec-nis2-lfn-2024`, `src-papakonstantinou-dehert`); 1 answered 406 (`src-euronews-magyar-2026`). **No URL returned 404.** No `url_status` was changed: one fetch from one network is not evidence
that a link is dead or live for a reader.

## 5. Changes in the law or in enforcement not reflected in the data (named, not added — decision 4)

- Commission DSA actions after the newest enforcement decision on record: IP/26/2223 (21 Oct, Booking.com proceedings opened),
  IP/26/2361 (6 Nov, TikTok «rabbit hole» preliminary findings), IP/26/2463 (17 Nov, Temu, illegal products), IP/26/2616 (30 Nov, Meta
  commitments made binding), IP/26/2670 (3 Dec, Meta, scam advertisements). Earlier, IP/26/1276 (9 Jun, interim measures on Meta,
  WhatsApp) appears in the search and was not checked against the records.
- No designation of AWS or Azure published by 4 Dec 2026, though the Art. 17(1) period ended in November.
- Impl. Reg. (EU) 2026/1731 (in force 11 Aug 2026) recorded nowhere as a relationship (R-11, «left» on 4 Nov 2026).

## 6. Still stale or review due, and why

**High and critical, 43 records** — none could be closed here with a reading that covers what makes them volatile:

- Enforcement, 13: `enf-uber-ap-2026`, `enf-uber-ap-2024` (AP 403); `enf-meta-dpc-2023-transfers`, `enf-tiktok-dpc-2025-transfers`,
  `enf-x-ec-2025`, `enf-temu-ec-2026`, `enf-aliexpress-ec-2026`, `enf-apple-ec-2025`, `enf-meta-ec-2025`, `enf-apple-gc-2026-designation`,
  `enf-supervisory-fee-gc-2025`, `enf-google-ec-2025-adtech`, `enf-google-ec-2026-dma` — their volatile field is the appeal or the
  payment, and CURIA could not be read.
- Claims, 19: the X claims (5), `clm-gc-supervisory-fee-annulled`, `clm-meta-pay-or-consent`, `clm-meta-ad-choice-2026`,
  `clm-dma-alongside-102`, `clm-google-dma-largest-total`, the two Uber claims — high because linked to records under appeal (above);
  the seven Data Omnibus claims — Council and Parliament stages, Council 403.
- Instruments, 11: `data-act`, `pld`, `cloud-ai-development-act` (stale), `nis2`, `cer`, `cra`, `data-omnibus`, `digital-networks-act`,
  `psd3`, `psr` (review due) — statuses at milestones are Track M's and v2 Session 25's (25.2), out of scope by the scope row. The press
  corner holds no release since mid-October on PSD3/PSR, the Data Omnibus, the DNA or the Cloud and AI Development Act; the Council's
  pages could not be read, so that is no evidence that nothing happened.

**Medium and low, 25 records** (12 claims, 1 enforcement, 5 timeline, 5 instruments, plus `clm-ep-privacy-defender`): not re-read;
listed by `tools/freshness.mjs` and `tools/evidence-audit.mjs`.

## 7. Checks run (5 Dec 2026, on the branch)

| Check | Result |
|---|---|
| `node tools/validate.mjs` | exit 0 · 0 errors · 7 warnings, identical to the baseline |
| `node tools/i18n-audit.mjs` · `design-qa.mjs` | exit 0, output identical to the baseline |
| `node tools/seo-audit.mjs` | exit 1 after the data change (stale generated pages), exit 0 after `node tools/_footer.mjs`, identical to the baseline |
| `node tools/freshness.mjs` | exit 0 · 0 defects · 6 prompts (9 before) |
| `node tools/evidence-audit.mjs` | exit 0 · 0 errors · 11 warnings, identical in kind and number |
| `node tools/docs-check.mjs` | 0 errors · 4 warnings, the same 4 as on `HEAD` without this file (28 warnings were counted earlier on the shallow clone; the clone was unshallowed during the session) |
| `node tools/commit-evidence.mjs origin/main HEAD` | every commit complies |
| `node --test tools/selftest.mjs` | 201 · 0 fail |
| the 25 agent suites and `.control-room/` | 1308 tests · 0 fail · 1 skipped (`.control-room/`). `agent/proposals/governance` failed 5 on the shallow clone and passed 46/46 after `git fetch --unshallow`: it reads the real history |
| `node --test tools/docs-check-selftest.mjs` · `node agent/schemas/cli.mjs check` | 31 · 0 fail · 18 of 18 contracts satisfiable |
| `node agent/browser/cli.mjs --require-browser` (the pages served locally, in Chromium) | 408 pass · 0 fail · 2 undecidable (one in accessibility, one on the home page) |
| `node agent/implement/cli.mjs check --as-of 2026-12-05` | verdict pass, exit 0 |

**Not run:** the adversarial gate, `agent/release` dispatch, any deploy. `freshness` exit 0
is not evidence of currency; neither is anything above.

## 8. Residual risks

1. **A re-read closes the «event passed» prompt whether or not the outcome is known.** `tl-dma-2026-11-01-designation` is `scheduled`,
   past, and fresh for seven days; then it returns as critical. The site still shows it as «passed, outcome not recorded».
2. **`pld` on 9 Dec 2026**: `status:transposition-pending` will predate its milestone; the transposition state per Member State is not
   recorded anywhere. **`eidas2` on 24 Dec 2026**: the wallet deadline passes with N1 open.
3. **The enforcement set is behind** by at least five Commission actions (§5), and thirteen records' appeal states have not been read
   since 23 Oct 2026 at best.
4. **SPARQL metadata lags publication** by an unmeasured interval: an act published in the last days before 5 Dec 2026 may be missing
   from every «no amending act» above.
5. **The press corner search is a full-text search** whose ranking is not documented; an absence there was cross-checked against the
   DMA website and portal for the designation, and against nothing else for the DSA records.
