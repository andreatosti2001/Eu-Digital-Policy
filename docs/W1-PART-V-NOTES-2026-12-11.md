# W1, the writing pilot on Part V — the reading notes of 11 Dec 2026

**Lifecycle:** closed · **Authority:** canonical · **Home of:** Part V's first layer and section openings as they stood before W1, word for word; the claims each first-layer sentence rests on; the measure of `docs/WRITING-STYLE.md` §2 re-run; the three questions of the comprehension test; the session's draft · **Closed by:** «Final checkpoint of W1, the writing pilot on Part V» · **Catalogue:** `docs/README.md`

**Session:** W1 (`docs/prompts/w-1-part-v-pilot.md`), on `claude/eager-dijkstra-4r5qss`, from `main` `48cd44b`; its decisions are the §8
rows of 11 Dec 2026 in `docs/ROADMAP-v2.md` from «The scope of W1, the writing pilot on Part V» on. **Nothing here was read from a legal
text.** What a sentence rests on is read from `data/claims.json`, `data/timeline.json` and the `data-claim`, `data-record` and
`data-prose` attributes of `index.html` at `48cd44b`. These notes are the «before» of a comprehension test that has not been run (§8,
«Block W: the comprehension test's readers»): once W1.4 changes the text, this is the one place outside git where the old first layer can
be read as a reader read it.

## 1 · The first layer of Part V, word for word

`docs/WRITING-STYLE.md` §1 names four things: the title, the dek, the «Essential thread» box and the first paragraph. The part head also
holds the eyebrow and three chips, which §1 does not name; they are kept here because a reader sees them first. The title and the dek
have a second home, `data/brief.json` `parts[4]` (`title`, `dek`), identical to the markup at `48cd44b`.

### 1.1 As a reader reads it

- **Eyebrow** (`part-5.span1`): Part V · 7 min · 0 mechanics · 2 critique
- **Title** (`part-5.h21`): AI Act: the risk pyramid, the compute threshold, and the delay
- **Dek** (`part-5.p1`): Four tiers · Chapter V and general-purpose AI · the compute-threshold argument · the AI Omnibus and what actually moved
- **Chips** (`part-5.span2`, `part-5.span3`, `part-5.span4`): 10^25 FLOP systemic-risk line · High-risk tier → Dec 2027 / Aug 2028 · 4 risk tiers
- **Essential thread · read this first** (`part-5.span5`):
  - (`part-5.li1`) Four risk tiers: unacceptable (banned), high-risk (Chapter III obligations), transparency-risk (Art. 50), minimal (no obligations of its own — most AI in use today; the Art. 4 AI-literacy duty applies across all tiers).
  - (`part-5.li2`) A separate GPAI regime (Chapter V) layers on top: Art. 53 duties for every GPAI provider; the Art. 51 10^25 FLOP presumption triggers the heavier Art. 55 systemic-risk duties.
  - (`part-5.li3`) The compute threshold is the most-criticised number in EU law: an administrable but gameable proxy for risk.
  - (`part-5.li4`) The AI Omnibus (in force 27 July 2026) delayed the high-risk tier by sixteen months for Annex III stand-alone systems and twelve for Annex I embedded ones, but left prohibitions, GPAI duties and transparency close to the original schedule.
- **First paragraph** (`part-5.p2`): Regulation (EU) 2024/1689 entered into force on 1 August 2024 as the world's first comprehensive horizontal AI law. It is, structurally, product-safety legislation: conformity assessment, technical documentation, notified bodies, CE marking, post-market monitoring. That choice determines both its strengths and the specific way it is currently failing to arrive on schedule.

### 1.2 The markup, as in `index.html` at `48cd44b`

Three excerpts, each a byte-for-byte substring of the file (checked when these notes were written); between the first and the second the
file has a blank line, between the second and the third `<div class="part-body reveal-group">`.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">V</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-5.span1">Part V · 7 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">2</span> critique</span>
<h2 data-i18n="part-5.h21">AI Act: the risk pyramid, the compute threshold, and the delay</h2>
<p class="part-dek" data-i18n="part-5.p1">Four tiers · Chapter V and general-purpose AI · the compute-threshold argument · the AI Omnibus and what actually moved</p>
<div class="statrow"><span class="chip" data-i18n="part-5.span2">10^25 FLOP systemic-risk line</span><span class="chip" data-i18n="part-5.span3">High-risk tier → Dec 2027 / Aug 2028</span><span class="chip" data-i18n="part-5.span4">4 risk tiers</span></div>
</div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-5.span5">Essential thread · read this first</span><ul><li data-i18n="part-5.li1" data-claim="clm-ai-act-art-5-prohibitions clm-ai-act-art-50-transparency clm-ai-act-not-all-ai clm-ai-omnibus-art-4-literacy">Four risk tiers: unacceptable (banned), high-risk (Chapter III obligations), transparency-risk (Art. 50), minimal (no obligations of its own — most AI in use today; the Art. 4 AI-literacy duty applies across all tiers).</li><li data-i18n="part-5.li2" data-claim="clm-ai-act-art-53-duties clm-ai-act-art-51-presumption">A separate GPAI regime (Chapter V) layers on top: Art. 53 duties for every GPAI provider; the Art. 51 10^25 FLOP presumption triggers the heavier Art. 55 systemic-risk duties.</li><li data-i18n="part-5.li3" data-claim="clm-flop-threshold" data-prose="prose:critique">The compute threshold is the most-criticised number in EU law: an administrable but gameable proxy for risk.</li><li data-i18n="part-5.li4" data-claim="clm-ai-act-delay-scope">The AI Omnibus (in force 27 July 2026) delayed the high-risk tier by sixteen months for Annex III stand-alone systems and twelve for Annex I embedded ones, but left prohibitions, GPAI duties and transparency close to the original schedule.</li></ul></aside>
```

```html
<p data-i18n="part-5.p2" data-claim="clm-ai-act-product-safety" data-prose="prose:synthesis">Regulation (EU) 2024/1689 entered into force on 1 August 2024 as the world's first comprehensive horizontal AI law. It is, structurally, product-safety legislation: conformity assessment, technical documentation, notified bodies, CE marking, post-market monitoring. That choice determines both its strengths and the specific way it is currently failing to arrive on schedule.</p>
```

### 1.3 The section openings, as they stand

W1.3 drafts «the openings of the sections» as well (the prompt's «aperture delle sezioni»): each of Part V's three `h3` sections and the
paragraph that opens it, kept here whole because a rewritten opening replaces its whole `data-i18n` string. In «The four tiers» the figure
and its caption (`part-5.figcaption1`) stand between the heading and the first paragraph of prose, `part-5.p3`.

```html
<h3 data-i18n="part-5.h31" id="the-four-tiers">The four tiers</h3>
```

```html
<p data-i18n="part-5.p3" data-claim="clm-ai-act-art-5-prohibitions" data-record="tl-ai-act-2025-02-02-application"><b>Unacceptable risk (Article 5)</b>, applicable since 2 February 2025, covers manipulative or deceptive techniques materially distorting behaviour; exploitation of vulnerabilities based on age, disability or socio-economic situation; social scoring leading to detrimental treatment in unrelated contexts; individual criminal-risk prediction based solely on profiling; untargeted scraping of facial images for facial recognition databases; emotion inference in workplaces and educational institutions; biometric categorisation inferring sensitive attributes; and real-time remote biometric identification in publicly accessible spaces for law enforcement, subject to narrow exceptions.</p>
```

```html
<h3 data-i18n="part-5.h32" id="chapter-v-general-purpose-ai-and-the-arg">Chapter V: general-purpose AI, and the argument about compute</h3>
```

```html
<p data-i18n="part-5.p7" data-claim="clm-ai-act-gpai-definition clm-gpai-guidelines-10-23 clm-ai-act-art-53-duties">Chapter V (Articles 51-56) is a separate regime layered on top, and it is where the frontier-model questions live. Article 3(63) defines a <button class="gloss" data-term="gpai">GPAI</button> model as one trained on broad data, displaying significant generality, capable of competently performing a wide range of distinct tasks and integrable into downstream systems. The Commission’s July 2025 guidelines add an indicative criterion of more than 10^23 training <button class="gloss" data-term="flop">FLOP</button>. Every <button class="gloss" data-term="gpai">GPAI</button> provider owes Article 53: Annex XI technical documentation; an Annex XII information pack for downstream providers; a policy to comply with Union copyright law; and a sufficiently detailed public summary of training content. Article 53(2) partially exempts models released under a genuinely free and open-source licence, but the exemption does not apply at all to systemic-risk models.</p>
```

```html
<h3 data-i18n="part-5.h33" id="timeline-enforcement-and-the-delay-that-">Timeline, enforcement, and the delay that actually happened</h3>
```

```html
<p data-i18n="part-5.p9" data-claim="clm-ai-omnibus-legislative-path clm-ai-omnibus-april-trilogue clm-ai-omnibus-in-force clm-ai-act-delay-scope clm-ai-omnibus-art-4-literacy" data-record="tl-ai-act-2025-02-02-application tl-ai-act-2025-08-02-application tl-ai-act-2026-08-02-application tl-ai-act-2026-12-02-application tl-ai-act-2027-12-02-application tl-ai-act-2028-08-02-application" data-prose="prose:synthesis">The staggered application: prohibitions and AI-literacy obligations from 2 February 2025; <button class="gloss" data-term="gpai">GPAI</button> obligations and governance structures from 2 August 2025; the general date of application from 2 August 2026; Annex I embedded systems originally from 2 August 2027. Then the schedule slipped. The AI Omnibus, proposed 19 November 2025, split from the wider Digital Omnibus precisely because the August 2026 deadlines were approaching. Parliament adopted its mandate on 26 March 2026 by 569 votes to 45; the Council its general approach on 13 March. The second political trilogue on 28 April 2026 broke up after roughly twelve hours without agreement. The sticking point was how the AI Act interlocks with existing sectoral product-safety law; on the delay itself, all three institutions had already converged. Agreement followed on 7 May, Parliament approved on 16 June, the Council gave final approval on 29 June, and the regulation entered into force on 27 July 2026, six days before the deadline it was amending. The delay is real, partial, and unequal across the tier. Prohibitions, <button class="gloss" data-term="gpai">GPAI</button> duties and transparency all remain on or near the original track. Within the high-risk tier the two routes moved by different amounts: Annex III stand-alone systems went from 2 August 2026 to 2 December 2027, sixteen months; Annex I product-embedded systems went from 2 August 2027 to 2 August 2028, twelve. The Omnibus also added two new Article 5 prohibitions applying from 2 December 2026 and rewrote the Article 4 AI-literacy duty from an obligation to ensure a sufficient level into one to take measures supporting it. The same instrument therefore delayed, expanded and softened the Act at once.</p>
```

## 2 · What each sentence of the first layer rests on

«Carried» means the element's `data-claim` or `data-record` names it; «not registered» means nothing the element carries states that
part of the sentence. Where a claim or record elsewhere in the Part or in `data/` states it, it is named as **not attached** — a finding
for W1.3, not a registration. Types are the claims' `type`; nothing in this table was checked against a legal text.

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-5.h21` title | AI Act: the risk pyramid, the compute threshold, and the delay | not registered | a heading; `tools/evidence-audit.mjs` counts no heading as a substantive passage |
| `part-5.p1` dek | Four tiers · Chapter V and general-purpose AI · … | not registered | a list of the sections, not a statement |
| `part-5.span2` chip | 10^25 FLOP systemic-risk line | not registered | stated by `clm-ai-act-art-51-presumption` (law), not attached |
| `part-5.span3` chip | High-risk tier → Dec 2027 / Aug 2028 | not registered | stated by the records `tl-ai-act-2027-12-02-application` and `tl-ai-act-2028-08-02-application`, not attached |
| `part-5.span4` chip | 4 risk tiers | not registered | — |
| `part-5.li1` | unacceptable (banned) | `clm-ai-act-art-5-prohibitions` (law) | carried |
| | high-risk (Chapter III obligations) | not registered | the records `tl-ai-act-2027-12-02-application` and `tl-ai-act-2028-08-02-application` state «subject to the Chapter III obligations», not attached |
| | transparency-risk (Art. 50) | `clm-ai-act-art-50-transparency` (law) | carried |
| | minimal (no obligations of its own — most AI in use today …) | `clm-ai-act-not-all-ai` (attributed) | carried; **the claim is the Commission's position**, and the bullet states it without attribution |
| | the Art. 4 AI-literacy duty applies across all tiers | `clm-ai-omnibus-art-4-literacy` (law) | carried |
| `part-5.li2` | A separate GPAI regime (Chapter V) layers on top: Art. 53 duties for every GPAI provider | `clm-ai-act-art-53-duties` (law) | carried |
| | the Art. 51 10^25 FLOP presumption … | `clm-ai-act-art-51-presumption` (law) | carried |
| | … triggers the heavier Art. 55 systemic-risk duties | not registered | no claim states Article 55's duties; `clm-gpai-code-voluntary` (carried by `part-5.p8`) names Article 55 only as what the Code covers |
| `part-5.li3` | The compute threshold is the most-criticised number in EU law: an administrable but gameable proxy for risk. | `clm-flop-threshold` (critique), `data-prose="prose:critique"` | carried; «most-criticised number in EU law» and «gameable» are not in the claim's statement, whose source for the critique is `src-brief-original` |
| `part-5.li4` | The AI Omnibus … delayed the high-risk tier by sixteen months for Annex III stand-alone systems and twelve for Annex I embedded ones, but left prohibitions, GPAI duties and transparency close to the original schedule. | `clm-ai-act-delay-scope` (law) | carried; its note: «The month counts are the site's arithmetic on those dates» |
| | (in force 27 July 2026) | not registered here | stated by `clm-ai-omnibus-in-force` (law), carried by `part-5.p9`, not by `part-5.li4` |
| `part-5.p2` | Regulation (EU) 2024/1689 entered into force on 1 August 2024 | not registered here | stated by the record `tl-ai-act-2024-08-01-entry-into-force` (`status` occurred), not in `part-5.p2`'s `data-record` |
| | as the world's first comprehensive horizontal AI law | **not registered** | no claim and no record states it |
| | It is, structurally, product-safety legislation: conformity assessment, technical documentation, notified bodies, CE marking, post-market monitoring. | `clm-ai-act-product-safety` (interpretation), `data-prose="prose:synthesis"` | carried; sources `src-eurlex-ai-act` partial, `src-brief-original` direct |
| | That choice determines both its strengths and the specific way it is currently failing to arrive on schedule. | `clm-ai-act-product-safety` (interpretation) | carried; the claim says «is failing», the prose «is currently failing» |

**What a rewrite inherits from this table.** Four statements of the first layer rest on nothing the element carries: the Article 55
duties, «the world's first comprehensive horizontal AI law», the entry into force on 1 August 2024 and the chips. A draft that keeps
one of them keeps it as unregistered as it is now, or attaches the record that states it; a draft cannot attach a claim that does not
exist, and «the world's first» has none (`docs/AI-SAFE-BOUNDARIES.md` §0.2).

## 3 · The measure of `docs/WRITING-STYLE.md` §2, re-run on 11 Dec 2026

The method of §2, reconstructed because W0's script was not kept: the `section` elements of class `part` or `annex` in `index.html`;
every `<p>` and `<li>` in them, tags removed, entities decoded, white space collapsed; those of more than four words kept; split after a
full stop followed by white space and a capital; words counted at white space. The dek is a `<p>` and is counted as a sentence, as in §2.

| At `48cd44b` | Sentences | Words per sentence | Over 30 words | Over 40 words |
|---|---:|---:|---:|---:|
| Part V, all of it | 47 | 24.6 | 16 (34%) | 2 |
| Part V, the first layer (dek, four bullets, `part-5.p2`) | 8 | 23.6 | 2 (`part-5.li1` 33, `part-5.li4` 39) | 0 |
| The whole brief | 380 | 21.3 | 72 (19%) | 26 |

Part V's figures are those of 8 Dec 2026 exactly. The whole brief's are not (375 sentences and 21.6 on 8 Dec): the difference is not
explained, and is either the reconstruction or a change to another Part since; nothing in W1 rests on it. **Reading time**
(`node tools/reading-time.mjs`): Part V, 1597 words, 7 minutes; every stored copy matches the derivation.

The sentences of Part V over 30 words, by element: `part-5.li1` 33 · `part-5.li4` 39 · `part-5.p3` 81 · `part-5.p4` 37, 33, 43, 33 ·
`part-5.p5` 40 · `part-5.p7` 35 · `part-5.p8` 35, 35, 31 · `part-5.p9` 38, 36, 40, 36. Against R4: the first layer has two sentences
over 30, where R4 allows none; layers 1 and 2 average 24.6, where R4 asks 20 or fewer; two are over 40, `part-5.p3` (81) and `part-5.p4`
(43). The two CRITIQUE boxes are `div` elements and the figure's caption a `figcaption`: the method counts none of them, as on 8 Dec.

## 4 · The three questions of the comprehension test (W1.2)

Written by the session from the first layer of §1 and approved by the author on 11 Dec 2026 (§8, «W1.2: the three questions of the
comprehension test»). Asked of both groups, the same words, with no time limit and no help (`docs/WRITING-STYLE.md` §4, step 2). Each
answer rests on one claim of Part V that the first layer carries; the scoring rule says what counts as right, so that the person who
runs the test does not decide it after reading the answers.

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it does | Does the AI Act set rules for every AI system? Where do most AI systems in use today fall? | No. Most fall in the lowest tier, minimal risk, which carries no obligations of its own; only the AI-literacy duty applies to all. | `clm-ai-act-not-all-ai` (attributed: the Commission's position) | says that most AI faces no obligations specific to its tier |
| Q2 · whom it affects | Which general-purpose AI models carry the heaviest duties, and how does the law tell which ones they are? | Models presumed to have systemic risk, picked out by the compute used to train them (over 10^25 FLOP). | `clm-ai-act-art-51-presumption` (law) | names training compute; the figure is not required |
| Q3 · a date or a consequence | The AI Omnibus delayed the AI Act. What was delayed, and what was not? | The high-risk obligations: by sixteen months for Annex III systems and twelve for Annex I systems built into products. Prohibitions, GPAI duties and transparency stayed close to the original dates. | `clm-ai-act-delay-scope` (law) | says that the high-risk tier moved, and that at least one of the bans, the GPAI duties or transparency did not |

**The test is not run** (§8, «Block W: the comprehension test's readers»: not decided). The «before» group reads §1.1 of these notes,
without the body of the Part.

## 6 · The draft (W1.3), shown to the author

Written by the session on 11 Dec 2026 from the claims of §2, held to R1–R10 of `docs/WRITING-STYLE.md` (§8, «Block W: who drafts the
rewrites»). **It is not in `index.html` or `data/brief.json`**, and no `EditorialProposal` carries it; what reaches the page is only what
the author edits and approves, in a row of §8 (W1.4). Not rewritten: the title (`part-5.h21`), the eyebrow and the chips, the third
bullet (`part-5.li3`, the author's critique, kept word for word under R9), and everything after the opening of each section.

### 6.1 The text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-5.p1` dek | Four tiers of risk, a separate regime for general-purpose models, and a delay that moved only part of the Act | not registered, as now (a dek); the three nouns are `part-5.li1`, `part-5.li2` and `part-5.li4` |
| `part-5.li1` | The Act sorts AI into four risk tiers: banned, high-risk, transparency and minimal. Minimal has no duties of its own; a duty to support AI literacy covers all tiers. | the same four claims as now: `clm-ai-act-art-5-prohibitions`, `clm-ai-act-art-50-transparency`, `clm-ai-act-not-all-ai`, `clm-ai-omnibus-art-4-literacy`; «high-risk» unregistered, as now |
| `part-5.li2` | General-purpose models have duties of their own; those trained above 10^25 FLOP are presumed to carry systemic risk and owe more (Arts 51, 53, 55). | `clm-ai-act-art-53-duties`, `clm-ai-act-art-51-presumption`; «owe more» (Article 55) unregistered, as now |
| `part-5.li3` | *unchanged* | `clm-flop-threshold` |
| `part-5.li4` | The AI Omnibus delayed the high-risk duties: by sixteen months for stand-alone systems, twelve for those built into products. Bans, general-purpose duties and transparency stayed near schedule. | `clm-ai-act-delay-scope`; «(in force 27 July 2026)» dropped here, kept in `part-5.p9` |
| `part-5.p2` | In the Commission’s view, most AI in use today, such as spam filters and AI in video games, faces no obligations of its own under the AI Act. Some uses are banned outright, such as social scoring that leads to detrimental treatment. In between, some systems must tell people they are dealing with an AI, and those classed as high-risk carry the heaviest duties. Structurally, the Act is product-safety law: conformity assessment, technical documentation, notified bodies, CE marking, post-market monitoring. That choice determines both its strengths and the specific way it is currently failing to arrive on schedule. It entered into force on 1 August 2024 as Regulation (EU) 2024/1689. | `data-claim` gains `clm-ai-act-not-all-ai`, `clm-ai-act-art-5-prohibitions` and `clm-ai-act-art-50-transparency` beside `clm-ai-act-product-safety`; `data-record` gains `tl-ai-act-2024-08-01-entry-into-force`; «the heaviest duties» unregistered |
| `part-5.p3`, opening | **Unacceptable risk (Article 5)** means a ban. The original list has applied since 2 February 2025, and two more prohibitions apply from 2 December 2026. The original list covers … *(the rest unchanged, from «manipulative or deceptive techniques»)* | `clm-ai-act-art-5-prohibitions`, whose note names the two added points; `data-record` gains `tl-ai-act-2026-12-02-application` |
| `part-5.p7`, opening | General-purpose AI models have a regime of their own, layered on top of the four tiers (Chapter V, Articles 51-56). It is where the questions about the most capable models live. *(the rest unchanged, from «Article 3(63) defines»)* | the same three claims as now; replaces «Chapter V (Articles 51-56) is a separate regime layered on top, and it is where the frontier-model questions live.» |
| `part-5.p9`, opening | The Act applies in stages, not all at once. The bans and the AI-literacy duty came first, on 2 February 2025. The duties for general-purpose models and the governance bodies followed on 2 August 2025. The general date of application was 2 August 2026, and systems built into products were due on 2 August 2027. *(the rest unchanged, from «Then the schedule slipped.»)* | the same claims and records as now (`tl-ai-act-2025-02-02-application`, `tl-ai-act-2025-08-02-application`, `tl-ai-act-2026-08-02-application`) |

### 6.2 What the draft takes out, and what it keeps (R10)

- **Taken out, for the author to decide:** «as the world's first comprehensive horizontal AI law» (`part-5.p2`). It is the only
  statement of the first layer that no claim and no record states (§2). The draft drops it rather than keep it unregistered; restoring it
  restores it as it was.
- **Kept, each caveat of the passages rewritten:** minimal risk has «no obligations of its own», not none, and the AI-literacy duty
  covers every tier (`part-5.li1`, `part-5.p2`); the literacy duty is to *support* literacy, as the AI Omnibus rewrote it; the 10^25 FLOP
  line is a *presumption* (`part-5.li2`); the bans, GPAI duties and transparency stayed *near* the schedule, not on it (`part-5.li4`); the
  Act is product-safety law *structurally* (`part-5.p2`); the 2027 date for embedded systems was the *original* one («were due»,
  `part-5.p9`); the exceptions to real-time biometric identification (`part-5.p3`, unchanged). The third bullet, the critique, is
  unchanged.
- **Made explicit:** the minimal-risk sentence is the Commission's position (`clm-ai-act-not-all-ai` is typed `attributed`); the first
  layer now says so, where `part-5.li1` stated it without attribution. Entry into force (1 August 2024, `part-5.p2`) and application in
  stages (`part-5.p9`) now sit in separate sentences.
- **Added that the old text did not say:** `part-5.p3` now says the two prohibitions of 2 December 2026 apply, which `part-5.p9` already
  said and the claim's note records; the old opening listed only the original eight as if complete.
- **No scale was given to 10^25 FLOP** (R6): no claim of Part V compares it with anything.

### 6.3 The rules, checked against the draft

| Rule | Met? | Where it is not |
|---|---|---|
| R1 · a case first | yes | the first sentence of `part-5.p2` names spam filters and video games, no article and no category |
| R2 · bullets under 30 words, article last | yes | 29 · 25 · 17 · 27 words |
| R3 · a term explained where layer 1 first uses it | **no** | FLOP, systemic risk, AI Omnibus, conformity assessment, notified bodies, CE marking, post-market monitoring: no claim defines them in a dozen words; the glossary has FLOP, conformity assessment and GPAI with systemic risk, whose markers in the prose are the author's to place |
| R4 · layer 1 none over 30; layers 1–2 average ≤ 20, none over 40 | **in part** | layer 1 none over 30; Part V averages 21.4; `part-5.p3`'s list (74 words) and `part-5.p4` (43, not drafted) are over 40 |
| R5 · lists of more than four as lists | **no** | `part-5.p3` (the prohibitions) and `part-5.p4` (Annex III's areas) keep their lists in a sentence: a `<ul>` would add a key per item, each `pending_translation` in three locales |
| R6 · no invented scale | yes | — |
| R7 · rules in words, articles in brackets | yes, in layer 1 | the bodies of `part-5.p4`, `part-5.p7` and `part-5.p8` still open sentences with articles; they are layer 2 and were not drafted |
| R8 · method after substance | not applicable | no method note in Part V |
| R9 · the voice | the author's to judge | the critique bullet, «Then the schedule slipped.» and the two CRITIQUE boxes are unchanged |
| R10 · nothing a claim asserts changes | yes, by §6.2 | — |

### 6.4 The measure of §3, on the draft

On a copy of `index.html` with the draft applied, outside the repository (the session's scratch directory; not kept):

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part V, before | 47 | 24.6 | 16 (34%) | 2 | 1597 · 7 |
| Part V, the draft | 58 | 21.4 | 13 (22%) | 2 | 1688 · 7 |
| First layer, before | 8 | 23.6 | 2 | 0 | 189 words |
| First layer, the draft | 13 | 17.5 | 0 | 0 | 228 words |

**The draft's sentences are shorter, and the Part is longer**: 91 more words, the first layer 39 more, because `part-5.p2` now states
the tiers its first sentence opens with. `tools/evidence-audit.mjs --as-of 2026-12-11` on that copy: 0 errors, no passage unclassified.
**Nothing here says the draft is clearer** (§8, «Block W: the comprehension test's readers»).

## 7 · After W1.4: applied, measured, and the author's verdict (W1.5)

**Applied on 12 Dec 2026** as drafted (§8, «W1.4: the draft of Part V applied»): §6.1 word for word in `index.html`, «the world's first»
dropped; the dek in `data/brief.json`; `part-5.p1`, `li1`, `li2`, `li4`, `p2`, `p3`, `p7` and `p9` withdrawn from `i18n/{it,fr,es}.json` and
declared `superseded`, so the three editions show the English for those strings, marked; the editions regenerated. The test A8 of
`tools/selftest.mjs` gives those Italian keys a placeholder in its scratch copy, as it did for F-18 (§8, «W1.4: the test A8 …»).

**Measured on the page as applied**, by the method of §3: Part V 58 sentences, 21.4 words per sentence, 13 over 30 (22%), 2 over 40; 1688
words, 7 minutes — the figures of §6.4. The whole brief: 391 sentences, 20.9, 69 over 30 (18%), 26 over 40 (380, 21.3, 72 and 26 before).

**The author's verdict** (§8, the four rows «W1.5» of 12 Dec 2026): R1–R10 kept, with **R3** (explain from the glossary or place its
marker), **R5** (a list may stay in its sentence where a `<ul>` costs a key per item) and **R10** (an unregistered first-layer statement
goes to the author) amended; `docs/WRITING-STYLE.md` **binding**; later rewrites drafted by a session and edited by the author; **block W
continues with W2**, on Parts IV and VIII (`docs/prompts/w-2-parts-iv-viii.md`).

**What W1 does not establish.** That the new first layer is easier to understand: no reader has read either version, and §4's questions
wait for readers. That the rules suit the other Parts: one Part was tried. That Part V is shorter: it is longer by 91 words, with shorter
sentences. That any statement of Part V is true: nothing was re-read from a legal text, and the claims say what was checked and when.

## 5 · What these notes do not establish

That any sentence of §1 is true: the claims say what was checked and when, and nothing was re-read here. That the first layer is hard
to understand: §3 measures length, and §4 is the measure, not yet taken. That §1.1 is exactly what a reader sees in every edition: it is
the English; the Italian, French and Spanish editions translate the same keys.
