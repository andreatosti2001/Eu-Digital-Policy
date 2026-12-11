# The coverage reading, second session — the reading notes of 11 Dec 2026

**Lifecycle:** active · **Authority:** canonical · **Home of:** the texts read on 11 Dec 2026 for Track M's `pld` milestone (T.1) and for the second coverage reading · **Catalogue:** `docs/README.md`

**Session:** the coverage reading, second session (`docs/prompts/v2-coverage-reading-2.md`); the decisions are the §8 rows of 11 Dec 2026 in `docs/ROADMAP-v2.md`. **Read on 11 Dec 2026**, in this environment, from the Publications Office's Cellar by CELEX with `Accept-Language: eng`, text extracted by stripping the markup; SPARQL on `https://publications.europa.eu/webapi/rdf/sparql`, answers as CSV. These notes record what was read; what `data/` says is decided by the author in §8.

## 1. T.1 — `pld`, the milestone of 9 Dec 2026

| Document | Retrieval | Bytes | SHA-256 |
|---|---|---|---|
| Directive (EU) 2024/2853 | `celex/32024L2853`, `application/xhtml+xml` (HTTP 200) | 223 057 | `5f20d9d33eb307683419f481f0e661e1be9d2daf186780a65c20d7690bf940b5` — the same bytes as read on 5 Dec 2026 |
| Corrigendum `32024L2853R(01)` | `celex/32024L2853R%2801%29`, `application/xhtml+xml` (HTTP 200; `text/html` 404) | 4 051 | `c962c86ce4f15d82a0157b6c01ca758519ebbf33bf11d9359241f8fad8e06541` — the same as on 5 Dec 2026 |
| Corrigenda `R(02)`, `R(03)` | `celex/32024L2853R%2802%29`, `…R%2803%29`, `application/xhtml+xml` and `text/html` | — | **HTTP 404 in both**: no English expression is served; **not read** |
| SPARQL `relations-v1` (the connector's, `agent/cellar/sparql.mjs`) for `32024L2853` | HTTP 200, CSV | 141 | `6fa19ca8e12dce6c64368d03b4be55a4b3eabe817004417144e0f89311fb456e` |
| SPARQL `corrigenda-eng-v1` for `32024L2853` | HTTP 200, CSV | 74 | `ebb709dec1e1b81b0e0bd9a17778724dc3987480a8a167aa89c63258e6417c54` |
| SPARQL: works whose CELEX begins `72024L2853` (notified national measures) | HTTP 200, CSV | 906 | `ef92a28c6222f5d22a0bb2fb008d38d3b2b9acc50b7ef09ae4b180c7184c9021` |

The hashes are of the answers as received. The first two query texts are the connector's templates with `32024L2853` put in (`instantiate`); the third is given below.

**What the texts carry:**

- Art. 22(1): «Member States shall bring into force the laws, regulations and administrative provisions necessary to comply with this Directive by 9 December 2026. They shall immediately inform the Commission thereof.»
- Art. 21: «Directive 85/374/EEC is repealed with effect from 9 December 2026. However, it shall continue to apply with regard to products placed on the market or put into service before that date.»
- Art. 2(1), as printed: «after 9 December 2026»; R(01) corrects it to «after 8 December 2026» (read 5 Dec 2026, same bytes today).
- `relations-v1`: no `amends` or `repeals` row; three `corrects` rows — `32024L2853R(01)` 2026-05-07, `R(02)` 2026-09-29, `R(03)` 2026-11-11.
- `corrigenda-eng-v1`: English expressions R(01) 1, R(02) 0, R(03) 0.
- National measures: 35 works from 10 Member States — DEU 1, DNK 1, FIN 5, HRV 1, HUN 7, ITA 1, LTU 8, NLD 2, SVK 1, SWE 8; none from the other 17. Query: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> SELECT DISTINCT ?celex WHERE { ?w cdm:resource_legal_id_celex ?celex . FILTER(STRSTARTS(STR(?celex), "72024L2853")) } ORDER BY ?celex`. **A notified measure is not complete transposition, and an absence is not lateness**: the list was not read further (no measure's text, no notification date).

**Not read for T.1:** any Commission letter of formal notice, reasoned opinion or referral for this Directive (none was looked for in a source this environment can reach); the national measures' texts; R(02) and R(03).

## 2. R.4 — the glossary (C.3)

| Document | Retrieval | Bytes | SHA-256 |
|---|---|---|---|
| Regulation (EU) 2024/1689 | `celex/32024R1689`, `application/xhtml+xml` (HTTP 200) | 1 262 391 | `8f0b656302f9864cc87e040c371f209a9d65ae1a6cecc25ca5eb737e872d721a` — the same bytes as on 4 Dec 2026 |
| Regulation (EU) 2026/1744 | `celex/32026R1744`, `application/xhtml+xml` (HTTP 200) | 351 287 | `9d754652b867722807e4219c85912ce354233e58a1b4eb8c7752b4d1922993db` — the same as on 4 Dec 2026 |
| Regulation (EU) No 1025/2012, OJ L 316, 14.11.2012 | `celex/32012R1025`, `application/xhtml+xml` (HTTP 200) | 256 045 | `7be8bf25947aa940f6b186eff6b4fa28bf1143a3b9fe7e0a9137dc37c7c6d883` |
| TFEU Art. 290, OJ C 202, 7.6.2016, p. 172 | `celex/12016E290`, `application/xhtml+xml` (HTTP 200) | 3 135 | `eed4ea56317d44e748d39900fca93dee7ac06f6377f5ddbd671ce4c76e76cac8` |
| Regulation (EU) 2016/679 | `celex/32016R0679`, `application/xhtml+xml` (HTTP 200) | 806 864 | `962539af03738bf552319ff4ce42d69e5f95a576307c4dfed7bf87e81b646b9d` |
| Regulation (EU) 2018/1725 | `celex/32018R1725`, `application/xhtml+xml` (HTTP 200) | 585 020 | `b5549d255f867febc0eb44419436fe67f140101ad48ca1c143ace15eda6dad83` |
| SPARQL `relations-v1`, `32024R1689` | HTTP 200, CSV | — | `3f487603e4c4ef0ba9a49dda54072a7bd60d9b9b2e45c6f8fe3b86f05b8c661d` — amends: `32026R1744` only; 4 corrigenda |
| SPARQL `relations-v1`, `32012R1025` | HTTP 200, CSV | — | `5738f4ee8c08cfc773f6b3b0ca1a089dec3d3dd1b6bb17abdbe862ca9dd8ad2a` — 12 amending acts, 1 corrigendum |
| SPARQL `relations-v1`, `32016R0679` | HTTP 200, CSV | — | `3b2cb9c05be04dc4885c0799b10b53db7c3561960a4215e6ecbcdddb2c1370f1` — no amending act; 3 corrigenda |
| SPARQL `relations-v1`, `32018R1725` | HTTP 200, CSV | — | `1d5ce07687ae2c7d1fc9d4f6d525746191326378c3a2b94c7343faee2aaba9dd` — no amending act; 3 corrigenda |

`12016E/TXT` (the whole consolidated TFEU) answered 404; `12012E290` (the 2012 consolidation) answered 200 and was not used.

**What the texts carry, as used by the seven entries** (`docs/ROADMAP-v2.md` §8, «R.4, the glossary (C.3): the seven definitions»):

- 2024/1689 Art. 3(20) «‘conformity assessment’ means the process of demonstrating whether the requirements set out in Chapter III, Section 2 relating to a high-risk AI system have been fulfilled»; 3(21) the conformity assessment body; 3(27) «‘harmonised standard’ means a harmonised standard as defined in Article 2(1), point (c), of Regulation (EU) No 1025/2012»; 3(65) «‘systemic risk’ means a risk that is specific to the high-impact capabilities of general-purpose AI models, having a significant impact on the Union market …, that can be propagated at scale across the value chain»; Art. 6(1)–(3); Art. 51(1)–(3) (51(2): «greater than 10^25»).
- 2026/1744 Art. 1 point (4) amends Art. 3 only in point (14) and inserts (14a), (14b); point (8) inserts Art. 6(1a)–(1c); Art. 51 appears only in the amended Art. 97 (the delegation).
- 1025/2012 Art. 2(1) and (1)(c). The twelve amending acts (`32013L0029`, `32013L0053`, `32014L0028`, `…L0029`, `…L0031`–`…L0034`, `32014L0068`, `32015L1535`, `32022R2480`, `32023R0988`) were each retrieved (HTTP 200) and searched for references to 1025/2012: those that name Art. 2 cite its definitions; none amends Art. 2(1)(c). **The consolidated text of 1025/2012 was not read.**
- TFEU Art. 290(1)–(3).
- 2016/679 Art. 68(1)–(5). 2018/1725 Art. 52(1)–(3).

**Not read for R.4:** the Irish law establishing the Data Protection Commission (not on Cellar; DPC not written); any source for «ex ante» (no defined legal term; not written); Annexes I, III and XIII of 2024/1689 (cited by name in the entries, not read).

## 3. R.6 — what 4 Dec 2026 did not read

| Document | Retrieval | Bytes | SHA-256 |
|---|---|---|---|
| Corrigenda `32024R1689R(01)`–`R(04)` | `celex/32024R1689R%28NN%29`, `application/xhtml+xml` and `text/html` | — | **HTTP 404 for all eight requests**: no English expression; **not read** |
| SPARQL `corrigenda-eng-v1`, `32024R1689` | HTTP 200, CSV | 94 | `4f2765c603131ed3f092566a0d3cee429572843a6dc342ce82a6bf17069be662` — R(01) 2025-10-09, R(02) 2025-12-19, R(03) 2026-03-27, R(04) 2026-05-04 (dates from `relations-v1`, §2); English expressions 0, 0, 0, 0 |
| Directive 2009/136/EC, OJ L 337, 18.12.2009 | `celex/32009L0136`, `application/xhtml+xml` (HTTP 200; `text/html` 404) | 282 015 | `e27ca3dd1909b4c84f090d70404a299cee980c27009c8047ec5cba52306e2e67` |
| Directive 2002/58/EC, consolidated text of 19.12.2009 | `celex/02002L0058-20091219`, `application/xhtml+xml` (HTTP 200; `text/html` 404) | 68 661 | `c2924162f0a6faf98ed18dda78655a2b0ce8c4e80403e1b5db08e76f6915f502` |
| SPARQL `relations-v1`, `32002L0058` | HTTP 200, CSV | 247 | `a15b427fa08a362707b08572d3511e794c83dbd7b9d3fe62e922cae8fc06fa42` |
| SPARQL: works whose CELEX begins `02002L0058` (consolidations) | HTTP 200, CSV | 52 | `f271a3e7b8fe51b9b3c00e1bd0faaf052ef4a8db2ff517c72978932aee13c48f` — `02002L0058-20060503`, `02002L0058-20091219` |
| SPARQL: every property of the work `52026PC0502` (exact CELEX) | HTTP 200, CSV, 80 rows | 10 950 | `8f6553c769bd449aa33dae7d0d56599125127d6d9a6bf9b1cb2d3bf16e97fcbc` |
| SPARQL: its date, procedure and English title | HTTP 200, CSV | 243 | `e3f16e05b25a8efade293199e7e19760b08f2d03b4c43197e71690cb31be832b` |

**What the texts carry:**

- 2009/136/EC: title «… amending Directive 2002/22/EC …, Directive 2002/58/EC …»; Art. 2 «Directive 2002/58/EC … is hereby amended as follows»; Art. 4(1) «Member States shall adopt and publish by 25 May 2011 the laws, regulations and administrative provisions necessary to comply with this Directive»; Art. 5 entry into force on the day following publication. Only these Articles and the opening of Art. 2 were read; the amendments one by one were not.
- The consolidated 2002/58/EC (a documentation tool, «no legal effect», as its header says): Art. 5(1) as consolidated; Art. 17(1) «Before 31 October 2003 Member States shall bring into force the provisions necessary to comply with this Directive».
- `relations-v1` for 32002L0058: amends `32006L0024` (2006-03-15) and `32009L0136` (2009-11-25); corrects R(01) 2011-04-08, R(02) 2014-10-04, R(03) 2017-06-08, R(04) 2023-11-15. **What became of Directive 2006/24/EC was not read here.**
- COM(2026) 502: `resource_legal_type` PC; `resource_legal_date_dispatch` and `work_date_document` 2026-06-03; procedure `2026/0138/COD`; based on the TFEU; responsible service CNECT; English title «Proposal for a REGULATION OF THE EUROPEAN PARLIAMENT AND OF THE COUNCIL establishing a framework of measures for strengthening Europe’s cloud and AI ecosystem (Cloud and AI Development Act)». 4 Dec's query filtered on `STRSTARTS(STR(?celex), "52026PC05")` and returned no rows; the exact typed literal answers. Why the two differ was not established.

**Not read for R.6:** the four corrigenda of 2024/1689 (no English expression); the amendments of 2009/136/EC one by one; Directive 2006/24/EC; the corrigenda of 2002/58/EC; any Council or Parliament position on COM(2026) 502.
