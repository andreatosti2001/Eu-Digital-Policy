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
