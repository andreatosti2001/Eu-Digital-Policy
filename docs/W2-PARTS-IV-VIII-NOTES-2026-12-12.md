# W2, the writing of Parts IV and VIII — the reading notes of 12 Dec 2026

**Lifecycle:** active · **Authority:** canonical · **Home of:** Parts IV and VIII's first layer and section openings as they stood before W2, word for word; the claims each first-layer sentence rests on; the measure of `docs/WRITING-STYLE.md` §2 re-run; the three questions of the comprehension test for each Part; the session's draft · **Catalogue:** `docs/README.md`

**Session:** W2 (`docs/prompts/w-2-parts-iv-viii.md`), on `claude/relaxed-bell-k6bcby`, from `main` `da692df`; its decisions are the §8
rows of 12 Dec 2026 in `docs/ROADMAP-v2.md` from «The scope of W2, the writing of Parts IV and VIII» on. **Nothing here was read from a
legal text.** What a sentence rests on is read from `data/claims.json`, `data/timeline.json`, `data/enforcement.json` and the
`data-claim`, `data-record` and `data-prose` attributes of `index.html` at `da692df`. These notes are the «before» of a comprehension test
that has not been run (§8, «Block W: the comprehension test's readers»): once W2.4 changes the text, this is the one place outside git
where the old first layers can be read as a reader read them.

## 1 · The first layer of Part IV (DMA), word for word

`docs/WRITING-STYLE.md` §1 names four things: the title, the dek, the «Essential thread» box and the first paragraph. The part head also
holds the eyebrow and three chips, which §1 does not name; they are kept here because a reader sees them first. The title and the dek
have a second home, `data/brief.json` `parts[3]` (`title`, `dek`), identical to the markup at `da692df`.

### 1.1 As a reader reads it

- **Eyebrow** (`part-4.span1`): Part IV · 7 min · 0 mechanics · 1 critique
- **Title** (`part-4.h21`): DMA: ex ante competition law, and the limits of proceduralism
- **Dek** (`part-4.p1`): Designation and Articles 5-7 · what the Apple and Meta decisions established · the 2026 review · the case against
- **Chips** (`part-4.span2`, `part-4.span3`, `part-4.span4`): 7 gatekeepers designated · €890m Google (2026), the largest; €500m / €200m first fines · Art. 5, 6, 7 = the substance
- **Essential thread · read this first** (`part-4.span5`):
  - (`part-4.li1`) Ex ante regulation, not ex post competition law: designate the firm, obligations apply without proving anticompetitive effect.
  - (`part-4.li2`) The Apple/Meta April 2025 decisions set the standard as proactive enablement rather than mere non-obstruction, and establish that compliance cannot be averaged across business terms.
  - (`part-4.li3`) The 8 July 2026 General Court judgment upheld Apple's designation but left the substance of Art. 6(7) interoperability untested.
  - (`part-4.li4`) The 2026 review chose to enforce existing scope rather than expand it, despite demand to cover AI and cloud.
- **First paragraph** (`part-4.p2`): Regulation (EU) 2022/1925 is the rulebook's cleanest conceptual break. Traditional competition law under Article 102 TFEU is ex post: prove dominance, prove abuse, prove effects, litigate for a decade. The DMA discards all of that. Designate the firm, and a list of prohibitions and obligations must be complied with within six months after the core platform service is listed in the designation decision, with no requirement to demonstrate anticompetitive effect in the individual case.

### 1.2 The markup, as in `index.html` at `da692df`

Three excerpts, each a byte-for-byte substring of the file (checked when these notes were written); between the first and the second the
file has a newline, between the second and the third a newline and `<div class="part-body reveal-group">`.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">IV</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-4.span1">Part IV · 7 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">1</span> critique</span>
<h2 data-i18n="part-4.h21">DMA: ex ante competition law, and the limits of proceduralism</h2>
<p class="part-dek" data-i18n="part-4.p1">Designation and Articles 5-7 · what the Apple and Meta decisions established · the 2026 review · the case against</p>
<div class="statrow"><span class="chip" data-i18n="part-4.span2">7 gatekeepers designated</span><span class="chip" data-i18n="part-4.span3">€890m Google (2026), the largest; €500m / €200m first fines</span><span class="chip" data-i18n="part-4.span4">Art. 5, 6, 7 = the substance</span></div>
</div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-4.span5">Essential thread · read this first</span><ul><li data-i18n="part-4.li1" data-claim="clm-dma-ex-ante">Ex ante regulation, not ex post competition law: designate the firm, obligations apply without proving anticompetitive effect.</li><li data-i18n="part-4.li2" data-claim="clm-apple-proactive-enablement" data-prose="prose:synthesis">The Apple/Meta April 2025 decisions set the standard as proactive enablement rather than mere non-obstruction, and establish that compliance cannot be averaged across business terms.</li><li data-i18n="part-4.li3" data-claim="clm-gc-apple-designation-upheld">The 8 July 2026 General Court judgment upheld Apple's designation but left the substance of Art. 6(7) interoperability untested.</li><li data-i18n="part-4.li4" data-claim="clm-dma-review-enforce-not-expand">The 2026 review chose to enforce existing scope rather than expand it, despite demand to cover AI and cloud.</li></ul></aside>
```

```html
<p data-i18n="part-4.p2" data-claim="clm-dma-ex-ante clm-dma-commission-exclusive">Regulation (EU) 2022/1925 is the rulebook's cleanest conceptual break. Traditional competition law under Article 102 TFEU is ex post: prove dominance, prove abuse, prove effects, litigate for a decade. The DMA discards all of that. Designate the firm, and a list of prohibitions and obligations must be complied with within six months after the core platform service is listed in the designation decision, with no requirement to demonstrate anticompetitive effect in the individual case.</p>
```

### 1.3 The section openings, as they stand

W2.3 drafts «the openings of the sections» as well: each of Part IV's three `h3` sections and the paragraph that opens it, kept here whole
because a rewritten opening replaces its whole `data-i18n` string. The CRITIQUE box (`part-4.div1`) is layer 3 and is not an opening.

```html
<h3 data-i18n="part-4.h31" id="designation-and-the-obligation-set">Designation and the obligation set</h3>
```

```html
<p data-i18n="part-4.p3" data-claim="clm-dma-designation clm-seven-gatekeepers">Article 3 designates gatekeepers by quantitative presumption: an undertaking providing a core platform service with substantial EU turnover or market capitalisation, at least 45 million monthly active end users and 10,000 yearly active business users in the Union, sustained over three financial years. The core platform service categories in Article 2 (intermediation, search, social networking, video sharing, communications, operating systems, browsers, virtual assistants, cloud, advertising) define the scope. As at 14 October 2026 seven undertakings are designated, for 23 core platform services: Alphabet, Amazon, Apple, Booking, ByteDance, Meta and Microsoft.</p>
```

```html
<h3 data-i18n="part-4.h32" id="what-enforcement-has-actually-establishe">What enforcement has actually established</h3>
```

```html
<p data-i18n="part-4.p5" data-claim="clm-meta-pay-or-consent clm-apple-proactive-enablement clm-google-dma-fine-2026 clm-google-dma-search-fine clm-google-dma-play-fine clm-google-dma-largest-total" data-record="enf-apple-ec-2025 enf-meta-ec-2025 enf-google-ec-2026-dma">On 23 April 2025 the Commission adopted its <a href="instruments/dma/#sec-enforcement">first non-compliance decisions</a>: EUR 500 million against Apple under Article 5(4) and EUR 200 million against Meta under Article 5(2). Both are on appeal. On 23 July 2026 it added two against Google: EUR 460 million for self-preferencing in Google Search under Article 6(5) and EUR 430 million for anti-steering restrictions in Google Play under Article 5(4), with 60 days to comply. Together, EUR 890 million, they are the largest amount imposed under the DMA to date, although each fine alone is smaller than Apple’s; whether Google has appealed is not established. The interpretive content of the Apple decision, published in non-confidential form on 26 May 2025, is nonetheless the most important doctrinal output of the DMA so far. Three principles emerge:</p>
```

```html
<h3 data-i18n="part-4.h33" id="the-2026-review-what-the-commission-chos">The 2026 review: what the Commission chose not to do</h3>
```

```html
<p data-i18n="part-4.p9" data-claim="clm-dma-review-enforce-not-expand">Article 53 required a review by 3 May 2026. The Commission’s report, informed by over 450 consultation contributions, concluded the DMA adds value against the counterfactual of fragmented national rules, imposes no direct obligations on SMEs, and fits coherently with the rest of the digital rulebook. Despite substantial stakeholder demand for more, the review concluded that future work should concentrate on enforcing what exists rather than expanding scope. BEUC, among others, called for extending interoperability to social media, cloud and AI infrastructure. The Commission aims to conclude the AWS and Azure investigations within twelve months of their 18 November 2025 opening, around November 2026, and to report on the sector-wide investigation within eighteen months, around May 2027. These are targets, not legal deadlines.</p>
```

## 2 · What each sentence of Part IV's first layer rests on

«Carried» means the element's `data-claim` or `data-record` names it; «not registered» means nothing the element carries states that
part of the sentence. Where a claim or record elsewhere in the Part or in `data/` states it, it is named as **not attached** — a finding
for W2.3, not a registration. Types are the claims' `type`; nothing in this table was checked against a legal text.

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-4.h21` title | DMA: ex ante competition law, and the limits of proceduralism | not registered | a heading; `tools/evidence-audit.mjs` counts no heading as a substantive passage |
| `part-4.p1` dek | Designation and Articles 5-7 · what the Apple and Meta decisions established · … | not registered | a list of the sections, not a statement |
| `part-4.span2` chip | 7 gatekeepers designated | not registered | stated by `clm-seven-gatekeepers` (fact) **as at 14 October 2026**, not attached; the chip carries no date. The record `tl-dma-2026-11-01-designation` (AWS and Azure, month precision) is still `scheduled` on 12 Dec 2026: whether the count still holds is not established here, and is Track M's `dma` session's to read (1 Jan 2027) |
| `part-4.span3` chip | €890m Google (2026), the largest; €500m / €200m first fines | not registered | stated by `clm-google-dma-largest-total` (derived: the site's comparison over its own records), `clm-apple-dma-fine` and `clm-meta-dma-fine` (fact), not attached |
| `part-4.span4` chip | Art. 5, 6, 7 = the substance | not registered | `part-4.p4` («The substance sits in three articles») carries `clm-dma-art-5-prohibitions`, `clm-dma-art-6-obligations`, `clm-dma-art-7-interoperability`; not attached |
| `part-4.li1` | Ex ante regulation, not ex post competition law: designate the firm, obligations apply without proving anticompetitive effect. | `clm-dma-ex-ante` (law) | carried; the claim, corrected on 17 Nov 2026 (F-18), says the obligations «must be complied with within six months» after listing — the bullet says «apply» and gives no time. Its note: «no requirement to demonstrate anticompetitive effect» was not re-tested beyond Arts 3(10) and 5(1) |
| `part-4.li2` | The Apple/Meta April 2025 decisions set the standard as proactive enablement rather than mere non-obstruction, | `clm-apple-proactive-enablement` (interpretation), `data-prose="prose:synthesis"` | carried; **the claim says the Apple decision**, and the bullet says «the Apple/Meta decisions»; the claim's note: the three principles come from the non-confidential decision text, «which has not been retrieved» |
| | and establish that compliance cannot be averaged across business terms. | the same | carried; the claim's third principle. Its second, «formal compliance fails where user choices are not genuinely meaningful», is not in the bullet |
| `part-4.li3` | The 8 July 2026 General Court judgment upheld Apple's designation | `clm-gc-apple-designation-upheld` (fact) | carried |
| | but left the substance of Art. 6(7) interoperability untested. | not in the statement | the claim's `verification_note` says it (the Art. 6(7) plea failed on admissibility, para 47), its statement does not |
| `part-4.li4` | The 2026 review chose to enforce existing scope rather than expand it, despite demand to cover AI and cloud. | `clm-dma-review-enforce-not-expand` (fact) | carried; the claim's demand is «to extend interoperability to social media, cloud and AI infrastructure» |
| `part-4.p2` | Regulation (EU) 2022/1925 is the rulebook's cleanest conceptual break. | **not registered** | no claim and no record states «the rulebook's cleanest conceptual break»: a judgement (R10: to the author) |
| | Traditional competition law under Article 102 TFEU is ex post: prove dominance, prove abuse, prove effects, litigate for a decade. | **not registered** | no claim states that Article 102 is ex post, or «litigate for a decade»; `clm-dma-alongside-102` (law, carried by `part-4.div1`) states only that the DMA operates alongside Articles 101 and 102 (R10: to the author) |
| | The DMA discards all of that. | `clm-dma-ex-ante` (law) | carried: the claim's «no requirement to demonstrate anticompetitive effect» |
| | Designate the firm, and a list of prohibitions and obligations must be complied with within six months after the core platform service is listed in the designation decision, with no requirement to demonstrate anticompetitive effect in the individual case. | `clm-dma-ex-ante` (law) | carried, the claim's statement nearly word for word |
| | *(no sentence)* | `clm-dma-commission-exclusive` (law) | attached to `part-4.p2` and stated by none of its sentences; the claim's own note: «The brief's own sentence (part-4.p2) does not state exclusivity» |

**What a rewrite inherits from this table.** Two statements of `part-4.p2` rest on nothing: «the rulebook's cleanest conceptual break»
and «Article 102 TFEU is ex post … litigate for a decade». The second bullet names two decisions where its claim names one. The chips
state three things no element carries, one of them («7 gatekeepers») a count whose claim is dated. A draft that keeps one of these keeps
it as it is now, or attaches what states it; a draft cannot attach a claim that does not exist (`docs/AI-SAFE-BOUNDARIES.md` §0.2).

## 3 · The first layer of Part VIII (Digital Omnibus), word for word

The title and the dek have a second home, `data/brief.json` `parts[7]` (`title`, `dek`), identical to the markup at `da692df`.

### 3.1 As a reader reads it

- **Eyebrow** (`part-8.span1`): Part VIII · 4 min · 0 mechanics · 1 critique
- **Title** (`part-8.h21`): The simplification turn: the Digital Omnibus and what it reveals
- **Dek** (`part-8.p1`): Two tracks · the regulators' pushback · the Council stall · the Omnibus as diagnostic
- **Chips** (`part-8.span2`, `part-8.span3`, `part-8.span4`): AI Omnibus: in force · Data Omnibus: proposal, Council mandate agreed · 4 principal GDPR reforms proposed
- **Essential thread · read this first** (`part-8.span5`):
  - (`part-8.li1`) The November 2025 Digital Omnibus is an official concession that the rulebook itself needs structural repair.
  - (`part-8.li2`) The AI Omnibus passed; the Data Omnibus (GDPR/ePrivacy/Data Act changes) is still a proposal: the Council’s negotiating mandate was agreed in Coreper on 21 October 2026, after successive Presidency texts had failed to win one, and Parliament has no position yet.
  - (`part-8.li3`) Digital-rights and competitiveness critics converge on one point: no institutional mechanism exists to test whether cumulative burden is proportionate to benefit.
- **First paragraph** (`part-8.p2`): On 19 November 2025 the Commission published the Digital Omnibus. It is the most significant development in this field since the GDPR. Its importance lies less in its content than in what it concedes: that the rulebook the Union spent six years building is sufficiently burdensome and internally inconsistent that it requires structural repair before it has finished arriving.

### 3.2 The markup, as in `index.html` at `da692df`

The same three excerpts as §1.2, each a byte-for-byte substring of the file.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">VIII</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-8.span1">Part VIII · 4 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">1</span> critique</span>
<h2 data-i18n="part-8.h21">The simplification turn: the Digital Omnibus and what it reveals</h2>
<p class="part-dek" data-i18n="part-8.p1">Two tracks · the regulators' pushback · the Council stall · the Omnibus as diagnostic</p>
<div class="statrow"><span class="chip" data-i18n="part-8.span2">AI Omnibus: in force</span><span class="chip" data-i18n="part-8.span3">Data Omnibus: proposal, Council mandate agreed</span><span class="chip" data-i18n="part-8.span4">4 principal GDPR reforms proposed</span></div>
</div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-8.span5">Essential thread · read this first</span><ul><li data-i18n="part-8.li1" data-claim="clm-omnibus-is-a-concession" data-prose="prose:synthesis">The November 2025 Digital Omnibus is an official concession that the rulebook itself needs structural repair.</li><li data-i18n="part-8.li2" data-claim="clm-ai-omnibus-in-force clm-data-omnibus-stalled clm-data-omnibus-council-mandate clm-data-omnibus-parliament-stage">The AI Omnibus passed; the Data Omnibus (GDPR/ePrivacy/Data Act changes) is still a proposal: the Council’s negotiating mandate was agreed in Coreper on 21 October 2026, after successive Presidency texts had failed to win one, and Parliament has no position yet.</li><li data-i18n="part-8.li3" data-prose="prose:synthesis">Digital-rights and competitiveness critics converge on one point: no institutional mechanism exists to test whether cumulative burden is proportionate to benefit.</li></ul></aside>
```

```html
<p data-i18n="part-8.p2" data-claim="clm-omnibus-is-a-concession" data-prose="prose:synthesis">On 19 November 2025 the Commission published the Digital Omnibus. It is the most significant development in this field since the GDPR. Its importance lies less in its content than in what it concedes: that the rulebook the Union spent six years building is sufficiently burdensome and internally inconsistent that it requires structural repair before it has finished arriving.</p>
```

### 3.3 The section openings, as they stand

Part VIII's two `h3` sections and the paragraph that opens each, kept whole. `part-8.p4` is the whole of its section's prose: 409 words in
one paragraph. The CRITIQUE box (`part-8.div1`) and «Terms in this Part» (`part-8.span7`) are layer 3.

```html
<h3 data-i18n="part-8.h31" id="the-two-tracks-and-their-very-different-">The two tracks, and their very different fates</h3>
```

```html
<p data-i18n="part-8.p3" data-claim="clm-ai-omnibus-in-force clm-omnibus-four-gdpr-reforms">The package split immediately. The AI Omnibus (COM(2025) 836) was separated because the August 2026 AI Act deadlines were imminent; it entered into force on 27 July 2026. The Data Omnibus (COM(2025) 837), which carries the GDPR, ePrivacy, Data Act, DGA and <button class="gloss" data-term="nis2">NIS2</button> amendments, has not. It remains before the Council. The Commission’s four principal GDPR reforms were: an entity-relative test for personal data in Article 4(1); a new Article 41a empowering the Commission to set, by implementing acts, the means and criteria for determining when pseudonymised data ceases to be personal data; relocation of cookie consent into a new Article 88a GDPR; and a new Article 88c providing an explicit legitimate-interest basis for AI model training.</p>
```

```html
<h3 data-i18n="part-8.h32" id="the-regulators-pushed-back-hard">The regulators pushed back, hard</h3>
```

```html
<p data-i18n="part-8.p4" data-claim="clm-edpb-edps-omnibus-pushback clm-data-omnibus-stalled clm-data-omnibus-council-october clm-data-omnibus-st-13112 clm-data-omnibus-draft-mandate clm-data-omnibus-coreper-21-october clm-data-omnibus-council-mandate clm-data-omnibus-parliament-stage">The EDPB and EDPS adopted Joint Opinion 1/2026 on the AI Omnibus and Joint Opinion 2/2026 on the Data Omnibus. They supported the simplification objectives generally, but on the core of the Data Omnibus (Joint Opinion 2/2026) they were unambiguous: the personal-data definition change goes far beyond a targeted modification and would significantly narrow the concept; the Article 41a implementing-act power should not be entrusted to the Commission; Article 88c is unnecessary because existing EDPB opinion already confirmed legitimate interest can serve as a basis for AI development. The Council’s response has moved in both directions. By May 2026 successive Cypriot Presidency compromise texts had deleted three of the Commission’s four principal GDPR reforms, and in late June the Presidency withdrew its text from COREPER when it lacked a qualified majority. The Irish Presidency’s revised compromise of 3 September 2026 (ST 12535/26, a restricted document published by noyb and since released on the Council’s register) then restored an AI legitimate-interest clause as a new Article 88 bis, without the Commission’s safeguards, including the unconditional right to object. It also moved the treatment of pseudonymised data into a new Article 25a modelled on EDPS v SRB, and returned cookie consent to the ePrivacy Directive. A further revised text was the basis of the Antici Group’s meeting of 25 September (ST 13112/26), and on 2 October the Council’s General Secretariat put a 163-page draft negotiating mandate to Coreper (ST 13886/26, a restricted document obtained by Agence Europe). It was due to be put to a vote in Coreper II on 11 October 2026; according to Agence Europe it was neither discussed nor voted on, after a first postponement on 7 October under pressure from Germany and France. Agence Europe reported on 20 October that a revised version, with stronger protection for trade secrets and a Commission report on the proportionality of SMEs’ obligations, was due before Coreper on 21 October. At that meeting the Permanent Representatives Committee agreed the Council’s mandate for negotiations with the European Parliament, which the General Secretariat circulated on 22 October (ST 14756/26, on the Council’s register). In Parliament the file is still before the joint ITRE–LIBE committee, which received its draft report in June 2026 and amendments in July but has not voted. As at 28 October 2026 the Council has a negotiating mandate, but there is no Parliament position and no trilogue; and none of the proposed GDPR, ePrivacy or Data Act changes is law.</p>
```

## 4 · What each sentence of Part VIII's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-8.h21` title | The simplification turn: the Digital Omnibus and what it reveals | not registered | a heading |
| `part-8.p1` dek | Two tracks · the regulators' pushback · the Council stall · the Omnibus as diagnostic | not registered | a list of the sections; «the Council stall» names the state before 21 October 2026 — the Council has since agreed its mandate (`clm-data-omnibus-council-mandate`), as `part-8.li2` and the third chip say |
| `part-8.span2` chip | AI Omnibus: in force | not registered | stated by `clm-ai-omnibus-in-force` (law), not attached |
| `part-8.span3` chip | Data Omnibus: proposal, Council mandate agreed | not registered | stated by `clm-data-omnibus-council-mandate` (fact), not attached |
| `part-8.span4` chip | 4 principal GDPR reforms proposed | not registered | stated by `clm-omnibus-four-gdpr-reforms` (law), carried by `part-8.p3`, not attached |
| `part-8.li1` | The November 2025 Digital Omnibus is an official concession that the rulebook itself needs structural repair. | `clm-omnibus-is-a-concession` (interpretation), `data-prose="prose:synthesis"` | carried; the claim adds «before it has finished arriving»; its note: «the 'concession' reading is the author's» |
| `part-8.li2` | The AI Omnibus passed; | `clm-ai-omnibus-in-force` (law) | carried |
| | the Data Omnibus (GDPR/ePrivacy/Data Act changes) is still a proposal: | `clm-data-omnibus-council-mandate`, `clm-data-omnibus-parliament-stage` (fact) | carried; the mandate's note: «a negotiating mandate … is not a Council first-reading position and not adoption of the act». `clm-omnibus-four-gdpr-reforms` («None is law») is not attached here |
| | the Council’s negotiating mandate was agreed in Coreper on 21 October 2026, | `clm-data-omnibus-council-mandate` (fact) | carried |
| | after successive Presidency texts had failed to win one, | `clm-data-omnibus-stalled` (fact) | carried: the Cypriot Presidency's withdrawal for lack of a qualified majority; the Irish text's postponement in October is `clm-data-omnibus-council-october`, not attached |
| | and Parliament has no position yet. | `clm-data-omnibus-parliament-stage` (fact) | carried; **the claim is dated** («on 28 October 2026 the procedure stood at 'awaiting committee decision'») and its note says «A live page: re-verify before every publication»; the bullet carries no date |
| `part-8.li3` | Digital-rights and competitiveness critics converge on one point: no institutional mechanism exists to test whether cumulative burden is proportionate to benefit. | **no claim**; `data-prose="prose:synthesis"` | the author's synthesis, said again in the CRITIQUE box («The synthesis», `part-8.div1`, which carries `clm-noyb-omnibus-charter` and `clm-icle-enforcement-architecture`, both attributed); neither claim states the convergence (R10: to the author) |
| `part-8.p2` | On 19 November 2025 the Commission published the Digital Omnibus. | not registered here | stated by the records `tl-ai-omnibus-2025-11-19-proposal` and `tl-data-omnibus-2025-11-19-proposal` (`status` occurred), not attached |
| | It is the most significant development in this field since the GDPR. | **not registered** | no claim and no record states it (R10: to the author) |
| | Its importance lies less in its content than in what it concedes: that the rulebook the Union spent six years building is sufficiently burdensome and internally inconsistent that it requires structural repair before it has finished arriving. | `clm-omnibus-is-a-concession` (interpretation), `data-prose="prose:synthesis"` | carried; «sufficiently burdensome and internally inconsistent» is not in the claim's statement |

**What a rewrite inherits from this table.** Two statements of the first layer rest on no claim: «the most significant development in
this field since the GDPR» (`part-8.p2`, not registered) and the third bullet (`part-8.li3`, declared the author's synthesis, with no
claim). The second bullet states a live procedural state («Parliament has no position yet») without the date its claim carries. The dek's
«the Council stall» describes a state the Part itself says has ended.

## 5 · The measure of `docs/WRITING-STYLE.md` §2, re-run on 12 Dec 2026

By the method of W1's notes §3 (the `section` elements of class `part` or `annex`; every `<p>` and `<li>`, tags removed, entities
decoded, white space collapsed; those of more than four words kept; split after a full stop followed by white space and a capital; words
counted at white space; the dek counted as a sentence), by a scratch script that is not kept.

| At `da692df` | Sentences | Words per sentence | Over 30 words | Over 40 words |
|---|---:|---:|---:|---:|
| Part IV, all of it | 44 | 25.4 | 13 (30%) | 6 |
| Part IV, the first layer (dek, four bullets, `part-4.p2`) | 9 | 19.3 | 1 (`part-4.p2` 39) | 0 |
| Part VIII, all of it | 24 | 28.3 | 11 (46%) | 5 |
| Part VIII, the first layer (dek, three bullets, `part-8.p2`) | 7 | 21.7 | 2 (`part-8.li2` 41, `part-8.p2` 37) | 1 (`part-8.li2`) |
| The whole brief | 391 | 20.9 | 69 (18%) | 26 |

Part IV's figures are the prompt's of 11 Dec 2026 exactly. Part VIII's average is 28.3, as in `docs/WRITING-STYLE.md` §2, where the prompt
says 28.2; the other three figures agree. The whole brief's are those measured after W1.4 (W1's notes §7). **Reading time**
(`node tools/reading-time.mjs`): Part IV 1558 words, 7 minutes; Part VIII 887 words, 4 minutes; every stored copy matches the derivation.

The sentences over 30 words, by element. **Part IV**: `part-4.p2` 39 · `part-4.p3` 43 · `part-4.p4` 83, 50, 42 · `part-4.p5` 38 ·
`part-4.p7` 35, 31 · `part-4.p8` 54, 82, 37 · `part-4.p9` 37, 35. **Part VIII**: `part-8.li2` 41 · `part-8.p2` 37 · `part-8.p3` 66 ·
`part-8.p4` 68, 35, 46, 42, 40, 33, 31, 33. Against R4: Part IV's first layer has one sentence over 30, Part VIII's two, where R4 allows none;
layers 1 and 2 average 25.4 and 28.3, where R4 asks 20 or fewer; six and five are over 40. The CRITIQUE boxes are `div` elements and are
not counted, as in W1.

**The terms layer 1 uses, against the glossary (R3).** `data/glossary.json` has an entry, and so a marker (`data-term`), for
*gatekeeper* (`gatekeeper`) and *core platform service* (`cps`) in Part IV, and for *EDPB*, *EDPS* and *NIS2* in Part VIII (none of
those three is in layer 1). It has none for: DMA, ex ante, ex post, Article 102 TFEU, General Court, interoperability, designation
(Part IV); Digital Omnibus, AI Omnibus, Data Omnibus, GDPR, ePrivacy, Data Act, Coreper, negotiating mandate, Presidency (Part VIII).
Under R3 as amended, such a term is explained from a claim that defines it or stays unexplained and is reported.

## 6 · The three questions of the comprehension test (W2.2)

Written by the session from the first layers of §1 and §3 and approved by the author on 12 Dec 2026 (§8, «W2.2: the three questions of
the comprehension test for Parts IV and VIII»). Asked of both groups, the same words, with no time limit and no help
(`docs/WRITING-STYLE.md` §4, step 2). Each answer rests on one claim the Part's first layer carries; the scoring rule says what counts as
right, so that the person who runs the test does not decide it after reading the answers.

**Part IV (DMA)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it does | How does the DMA differ from ordinary competition law — what does the Commission not have to prove? | That the conduct has an anticompetitive effect: once a firm is designated, the obligations bind it without that proof. | `clm-dma-ex-ante` (law) | says that no proof of an effect on competition is needed once the firm is designated |
| Q2 · whom it affects | Whom do the DMA's obligations bind? | The firms the Commission designates as gatekeepers, for the services listed in the designation decision. | `clm-dma-ex-ante` (law) | says firms designated by the Commission (or «gatekeepers»); naming a company is not required |
| Q3 · a consequence | What did the Commission's April 2025 decisions say about the standard gatekeepers must meet — is it enough not to block rivals? | No: gatekeepers must actively enable, not merely refrain from obstructing. | `clm-apple-proactive-enablement` (interpretation) | says that not blocking is not enough, and that the gatekeeper must actively make it possible |

Q3 says «decisions», as `part-4.li2` does; its claim names the Apple decision alone (§2), and its source for the three principles, the
non-confidential decision text, has not been retrieved. The wording is the author's approved wording and is kept.

**Part VIII (Digital Omnibus)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it does | What is the Digital Omnibus, and what does its publication concede? | A Commission package of November 2025 that amends the digital rules; it concedes that the rulebook needs structural repair. | `clm-omnibus-is-a-concession` (interpretation) | says it changes existing EU digital rules, and that it admits they need repair |
| Q2 · what is law | The Omnibus split in two. Which part is law, and which is still a proposal? | The AI Omnibus is in force; the Data Omnibus is still a proposal. | `clm-ai-omnibus-in-force` (law) | says the AI part is law and the data part is not |
| Q3 · a date or a consequence | What is the Data Omnibus still waiting for before it can become law? | Parliament's position: the Council agreed its negotiating mandate on 21 October 2026, and Parliament has none. | `clm-data-omnibus-parliament-stage` (fact, dated 28 Oct 2026) | says that Parliament has not adopted its position, or that the negotiations between Parliament and Council have not begun |

Part VIII's first layer names no group the Omnibus affects, so its Q2 asks what is law instead of «whom it affects»
(`docs/WRITING-STYLE.md` §4, step 1). Q3's answer is a live state: whoever runs the test checks it against the claim's date first.

**The test is not run** (§8, «Block W: the comprehension test's readers»: not decided). The «before» groups read §1.1 and §3.1 of these
notes, without the body of the Part.

## 7 · What these notes do not establish

That any sentence of §1 or §3 is true: the claims say what was checked and when, and nothing was re-read here. That the first layers are
hard to understand: §5 measures length, and the comprehension test is the measure, not yet taken. That §1.1 and §3.1 are exactly what a
reader sees in every edition: they are the English; the Italian, French and Spanish editions translate the same keys. That the count
of seven gatekeepers, or Parliament's stage on the Data Omnibus, is still current on 12 Dec 2026: neither was read here.
