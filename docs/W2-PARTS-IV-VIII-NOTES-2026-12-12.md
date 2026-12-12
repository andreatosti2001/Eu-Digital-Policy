# W2, the writing of Parts IV and VIII — the reading notes of 12 Dec 2026

**Lifecycle:** closed · **Authority:** canonical · **Home of:** Parts IV and VIII's first layer and section openings as they stood before W2, word for word; the claims each first-layer sentence rests on; the measure of `docs/WRITING-STYLE.md` §2 re-run; the three questions of the comprehension test for each Part; the session's draft, and the measure after · **Closed by:** «Final checkpoint of W2, the writing of Parts IV and VIII» · **Catalogue:** `docs/README.md`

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

## 7 · The draft (W2.3), shown to the author

Written by the session on 12 Dec 2026 from the claims of §2 and §4, held to R1–R10 of `docs/WRITING-STYLE.md` as amended (§8, «W1.5:
the verdict on R1–R10»). **It is not in `index.html` or `data/brief.json`**, and no `EditorialProposal` carries it; what reaches the page is
only what the author edits and approves, in a row of §8 (W2.4). **Not rewritten**: both titles, eyebrows and chips; Part IV's fourth
bullet (`part-4.li4`, under 30 words, no article as subject) and the opening of «What enforcement has actually established»
(`part-4.p5`, which already opens with the case: a date, two firms, two fines); Part VIII's third bullet (`part-8.li3`, the author's
synthesis, kept word for word under R9) and the opening of «The two tracks» (`part-8.p3`, «The package split immediately.»); everything
after the opening of each section, and the CRITIQUE boxes.

### 7.1 Part IV, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-4.p1` dek | Rules set in advance for designated gatekeepers, what the Apple and Meta decisions established, the 2026 review, and the case against | not registered, as now (a dek); «in advance» is `clm-dma-ex-ante`'s «ex ante» |
| `part-4.li1` | The Digital Markets Act works in advance: a firm designated as a `[gatekeeper]` must comply with its obligations within six months, with no need to show an anticompetitive effect. | `clm-dma-ex-ante`, as now; «six months» is the claim's, corrected on 17 Nov 2026 (F-18), which the bullet did not carry; `[gatekeeper]` is a glossary marker, `<button class="gloss" data-term="gatekeeper">` (R3) |
| `part-4.li2` | The April 2025 decision against Apple set the standard: gatekeepers must actively enable businesses to steer users to offers outside the platform, not merely refrain from obstruction. | `clm-apple-proactive-enablement`, as now, and `clm-dma-art-5-prohibitions` (5(4): businesses free to communicate and promote offers to end users) added; «Apple/Meta decisions» becomes «the decision against Apple», as the claim says |
| `part-4.li3` | In July 2026 the General Court upheld Apple's designation, but left untested its duty to give other firms' products access to the features its own services have (Art. 6(7)). | `clm-gc-apple-designation-upheld`, as now (its note: the Art. 6(7) plea failed on admissibility, para 47), and `clm-dma-art-6-obligations` added for what Article 6(7) requires |
| `part-4.li4` | *unchanged* | `clm-dma-review-enforce-not-expand` |
| `part-4.p2` | In April 2025 the Commission fined Apple EUR 500 million because it did not let businesses tell users, free of charge, about offers outside the platform. Apple has appealed. The law behind the fine, the Digital Markets Act (DMA, Regulation (EU) 2022/1925), is the rulebook's cleanest conceptual break. Traditional competition law under Article 102 TFEU is ex post: prove dominance, prove abuse, prove effects, litigate for a decade. The DMA discards all of that. Once a firm is designated a gatekeeper, it must comply with a list of prohibitions and obligations within six months of a service being listed in the decision. There is no requirement to demonstrate anticompetitive effect in the individual case. | `data-claim` gains `clm-apple-dma-fine` and `clm-dma-art-5-prohibitions` beside `clm-dma-ex-ante` and `clm-dma-commission-exclusive`; `data-record` gains `enf-apple-ec-2025` (`appeal:pending`, T-438/25); «the rulebook's cleanest conceptual break» and the Article 102 sentence unregistered, as now (§7.3) |
| `part-4.p3`, opening | A firm is presumed to be a gatekeeper when it passes numerical thresholds (Article 3). It must provide a core platform service and have substantial EU turnover or market capitalisation, … *(the rest unchanged, from «at least 45 million monthly active end users»)* | the same two claims as now; replaces «Article 3 designates gatekeepers by quantitative presumption: an undertaking providing a core platform service with substantial EU turnover or market capitalisation,» — the list of thresholds and «sustained over three financial years» keep their order, so the sentence can be read as the claim can |
| `part-4.p9`, opening | In its 2026 review, the Commission chose to enforce the DMA as it stands rather than widen it. The law required the review by 3 May 2026 (Article 53). *(the rest unchanged, from «The Commission’s report»)* | `clm-dma-review-enforce-not-expand`, as now; replaces «Article 53 required a review by 3 May 2026.» |

### 7.2 Part VIII, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-8.p1` dek | Two tracks with different fates, the regulators' pushback, the Council's path to a mandate, and what the Omnibus reveals | not registered, as now (a dek); «the Council stall» becomes «the Council's path to a mandate» (`clm-data-omnibus-council-mandate`, carried by `part-8.p4`) |
| `part-8.li1` | The Digital Omnibus, the Commission's package of changes to the AI Act, the GDPR and other digital laws, is an official concession that the rulebook itself needs structural repair. | `clm-omnibus-is-a-concession`, as now, with `clm-ai-omnibus-in-force` («amending the AI Act») and `clm-omnibus-four-gdpr-reforms` added for what the package changes; «November 2025» moves to `part-8.p2` |
| `part-8.li2` | The AI Omnibus is in force. The Data Omnibus, with the GDPR changes, is still a proposal: the Council has agreed its negotiating mandate, Parliament has no position. | `clm-ai-omnibus-in-force`, `clm-data-omnibus-council-mandate`, `clm-data-omnibus-parliament-stage`, as now; `clm-omnibus-four-gdpr-reforms` («None is law») added; `clm-data-omnibus-stalled` removed, because the bullet no longer says «after successive Presidency texts had failed to win one» (it stays carried by `part-8.p4`) |
| `part-8.li3` | *unchanged* | no claim, `data-prose="prose:synthesis"` (§7.3) |
| `part-8.p2` | On 19 November 2025 the Commission proposed, among other changes, to move cookie consent into the EU's data-protection law and to give AI model training an explicit legal basis there. Neither change is law: the Council agreed its negotiating mandate on 21 October 2026, and as at 28 October 2026 Parliament had no position. Both belong to the Digital Omnibus, whose importance lies less in its content than in what it concedes. What it concedes is that the rulebook the Union spent six years building is so burdensome and internally inconsistent that it needs structural repair before it has finished arriving. | `data-claim` gains `clm-omnibus-four-gdpr-reforms` (Art. 88a, Art. 88c, «None is law»), `clm-data-omnibus-council-mandate` and `clm-data-omnibus-parliament-stage` beside `clm-omnibus-is-a-concession`; `data-record` gains `tl-data-omnibus-2025-11-19-proposal`; `data-prose="prose:synthesis"` kept; «the most significant development in this field since the GDPR» dropped (§7.3) |
| `part-8.p4`, opening | The EU’s data-protection bodies, the `[EDPB]` and the `[EDPS]`, supported simplification in general but objected to the core of the Data Omnibus. They adopted Joint Opinion 1/2026 on the AI Omnibus and Joint Opinion 2/2026 on the Data Omnibus. In the second they were unambiguous. In their view, the personal-data definition change goes far beyond a targeted modification and would significantly narrow the concept. They also held that the Article 41a implementing-act power should not be entrusted to the Commission, and that Article 88c is unnecessary, because existing EDPB opinion already confirmed that legitimate interest can serve as a basis for AI development. *(the rest unchanged, from «The Council’s response has moved in both directions.»)* | the same eight claims as now; `[EDPB]` and `[EDPS]` are glossary markers; replaces the first two sentences, of 19 and 68 words |

### 7.3 What the draft takes out, and what it keeps (R10)

- **For the author to decide — statements no claim and no record states:**
  - **Part IV, kept:** «the rulebook's cleanest conceptual break» and «Traditional competition law under Article 102 TFEU is ex post: prove
    dominance, prove abuse, prove effects, litigate for a decade» (`part-4.p2`). The draft keeps both, word for word, because they carry
    the Part's argument (R9) and the second is what explains «ex ante» by contrast; dropping them drops them as they are.
  - **Part VIII, dropped:** «It is the most significant development in this field since the GDPR» (`part-8.p2`), a ranking no claim
    states — the same kind of statement as Part V's «the world's first», which the author dropped (§8, «W1.4: the draft of Part V
    applied»). Restoring it restores it as it was.
  - **Part VIII, kept:** the third bullet (`part-8.li3`), the author's synthesis with no claim, said again in the CRITIQUE box.
- **Corrected towards the claim:** `part-4.li2` said «the Apple/Meta April 2025 decisions»; its claim is about the Apple decision, and
  the draft says so. The approved test question Q3 still says «decisions» (§6).
- **Kept, each caveat of the passages rewritten:** the six months after listing and «no requirement to demonstrate anticompetitive effect
  in the individual case» (`part-4.li1`, `part-4.p2`); Apple's appeal, now said in the first layer (`enf-apple-ec-2025`, pending), where it
  was said only in `part-4.p5`; the gatekeeper test is a *presumption* (`part-4.p3`); the General Court's judgment left Article 6(7)'s
  substance *untested* (`part-4.li3`); the review's choice is set against the demand it refused (`part-4.p9`, `part-4.li4` unchanged);
  the Omnibus as a *concession* stays the Part's reading, said of the Omnibus and not of the Commission (`part-8.li1`, `part-8.p2`);
  «still a proposal», «Neither change is law» and the Council's mandate as a negotiating mandate, not adoption (`part-8.li2`, `part-8.p2`);
  Parliament's stage carries its date, «as at 28 October 2026», in `part-8.p2`, where the bullet had none; the regulators' three positions
  stay theirs («In their view», «They also held»).
- **Taken out of the first layer, kept in the body:** that compliance «cannot be averaged across business terms» (`part-4.li2`; in
  `part-4.p6`); the date of the Council's mandate and «after successive Presidency texts had failed to win one» (`part-8.li2`; in
  `part-8.p4`); «in Coreper» (in `part-8.p4`).
- **Made less specific:** `part-8.p2` says «an explicit legal basis» for AI model training where `clm-omnibus-four-gdpr-reforms` says «an
  explicit legitimate-interest basis»; `part-8.p3`, unchanged, keeps the precise words. If the author prefers the precise term in the first
  layer, it is «an explicit legitimate-interest basis there».
- **No scale was given to any number** (R6): no claim of either Part compares EUR 500 million, 45 million users or the six months with
  anything.
- **Found, not changed:** the chip «7 gatekeepers designated» (`part-4.span2`) has no date, its claim is dated 14 October 2026, and the
  record of the AWS and Azure designation (`tl-dma-2026-11-01-designation`) is still `scheduled` on 12 Dec 2026; `part-8.p3`'s «It
  remains before the Council» stands beside a Council that has agreed its mandate and a Parliament that has not voted. Both are Track M's
  or the author's, not a rewrite's.

### 7.4 The rules, checked against the draft

| Rule | Part IV | Part VIII |
|---|---|---|
| R1 · a case first | yes: the Apple fine; the first sentence names no article, no acronym and no category of the law (its one abbreviation is the currency, «EUR») | yes: cookie consent and AI training; the first sentence names no article and no category, and no abbreviation but «EU» and «AI» (as Part V's, which names «AI») |
| R2 · bullets under 30 words, article last | yes: 29 · 27 · 29 · 19; the one article, «(Art. 6(7))», is last | yes: 29 · 28 · 21 |
| R3 · a term explained, or a marker placed | **in part**: a marker on «gatekeeper»; «ex ante» rendered as «in advance» from `clm-dma-ex-ante`'s own definition; «DMA» spelled out; **not explained** (no glossary entry, no defining claim): General Court, designation, Article 102 TFEU, ex post | **in part**: markers on EDPB and EDPS (layer 2); the GDPR rendered as «the EU's data-protection law» where it opens the paragraph; **not explained**: Digital Omnibus beyond «package of changes», AI Omnibus, Data Omnibus, GDPR in the bullets, negotiating mandate |
| R4 · layer 1 none over 30; layers 1–2 average ≤ 20, none over 40 | **in part**: layer 1 none over 30; the Part averages 24.7; `part-4.p4` (83, 50, 42) and `part-4.p8` (54, 82) not drafted | **in part**: layer 1 none over 30 (`part-8.p2`'s first sentence is 30); the Part averages 25.5; `part-8.p3` (66) and `part-8.p4` (46, 42) not drafted |
| R5 · lists of more than four as lists | **no**: `part-4.p3`'s ten core platform service categories stay in their parenthesis — a `<ul>` would cost a key per item, each `pending_translation` in three locales (R5 as amended) | yes: no parenthesis of the draft holds more than four commas; `part-8.p4`'s three positions became three sentences |
| R6 · no invented scale | yes | yes |
| R7 · rules in words, articles in brackets | yes, in layer 1 and the openings drafted: «Article 3» and «Article 53» are no longer subjects; `part-4.p4` and `part-4.p6` still open sentences with articles (not drafted) | yes |
| R8 · method after substance | not applicable | not applicable |
| R9 · the voice | the author's to judge: «cleanest conceptual break», «litigate for a decade», «The DMA discards all of that.» kept | the author's to judge: the concession, «before it has finished arriving» and the third bullet kept |
| R10 · nothing a claim asserts changes | yes, by §7.3, with the two unregistered statements kept and one dropped, each for the author | yes, by §7.3 |

### 7.5 The measure of §5, on the draft

On a copy of the repository with the draft applied, outside it (the session's scratch directory; not kept):

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part IV, before | 44 | 25.4 | 13 (30%) | 6 | 1558 · 7 |
| Part IV, the draft | 49 | 24.7 | 12 (24%) | 5 | 1655 · 7 |
| Part IV's first layer, before | 9 | 19.3 | 1 | 0 | 174 words |
| Part IV's first layer, the draft | 12 | 19.9 | 0 | 0 | 239 words |
| Part VIII, before | 24 | 28.3 | 11 (46%) | 5 | 887 · 4 |
| Part VIII, the draft | 29 | 25.5 | 9 (31%) | 3 | 951 · 4 |
| Part VIII's first layer, before | 7 | 21.7 | 2 | 1 | 152 words |
| Part VIII's first layer, the draft | 9 | 22.0 | 0 | 0 | 198 words |

**Both Parts are longer**: Part IV by 97 words, Part VIII by 64, because each first paragraph now opens with a case before the structure,
and Part IV's first layer now states the appeal and the six months. Part IV's first layer averages about what it did (19.3 → 19.9), with
its one sentence over 30 gone. `tools/evidence-audit.mjs --as-of 2026-12-12` on that copy: 0 errors, 11
warnings, its report byte-identical to the baseline's. **Nothing here says the draft is clearer** (§8, «Block W: the comprehension test's
readers»).

## 8 · After W2.4: applied and measured (W2.5)

**Applied on 12 Dec 2026** as drafted (§8, «W2.4: the drafts of Parts IV and VIII applied»): §7.1 and §7.2 word for word in `index.html`,
«the rulebook's cleanest conceptual break» and the Article 102 sentence kept, «the most significant development in this field since the
GDPR» dropped; the deks in `data/brief.json`; `part-4.p1`, `li1`, `li2`, `li3`, `p2`, `p3`, `p9` and `part-8.p1`, `li1`, `li2`, `p2`, `p4`
withdrawn from `i18n/{it,fr,es}.json` (eleven from es, where `part-4.p2` was already `superseded` since F-18) and declared `superseded`, so
the three editions show the English for those strings, marked; the editions regenerated; the reading times unchanged (7 and 4 minutes).
The test A8 of `tools/selftest.mjs` gives the twelve Italian keys a placeholder in its scratch copy, beside Part V's eight (§8, «W2.4: the
test A8 and the twelve withdrawn Italian keys of Parts IV and VIII»).

**Measured on the page as applied**, by the method of §5 — the figures of §7.5:

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part IV, before → after | 44 → 49 | 25.4 → 24.7 | 13 (30%) → 12 (24%) | 6 → 5 | 1558 → 1655 · 7 |
| Part VIII, before → after | 24 → 29 | 28.3 → 25.5 | 11 (46%) → 9 (31%) | 5 → 3 | 887 → 951 · 4 |
| The whole brief, before → after | 391 → 401 | 20.9 → 20.8 | 69 (18%) → 66 (16%) | 26 → 23 | |

**Every Part, after W2** (the same method; the CRITIQUE and MECHANICS boxes, tables and captions are not counted, so Parts VI and VII,
whose substance is mostly in boxes and tables, show few sentences):

| Part | Sentences | Words per sentence | Over 30 | Over 40 | Rewritten |
|---|---:|---:|---:|---:|---|
| I · the architecture | 46 | 18.6 | 5 (11%) | 2 | no |
| II · GDPR | 42 | 20.5 | 7 (17%) | 2 | no |
| III · DSA | 38 | 18.8 | 5 (13%) | 1 | no |
| IV · DMA | 49 | 24.7 | 12 (24%) | 5 | W2 |
| V · AI Act | 58 | 21.4 | 13 (22%) | 2 | W1 |
| VI · Data Act | 15 | 18.8 | 1 (7%) | 1 | no |
| VII · the cyber layer | 11 | 20.9 | 1 (9%) | 1 | no |
| VIII · Digital Omnibus | 29 | 25.5 | 9 (31%) | 3 | W2 |
| IX · synthesis | 21 | 18.4 | 2 (10%) | 1 | no |
| X · innovation | 27 | 16.7 | 1 (4%) | 1 | no |
| XI · assessment | 23 | 21.1 | 4 (17%) | 1 | no |
| Annex B · method | 42 | 21.1 | 6 (14%) | 3 | no |

**The three Parts rewritten are still the three densest**, because W1 and W2 rewrote the first layer and the section openings and left
the bodies; their remaining long sentences are in paragraphs no session drafted (`part-4.p4`, `part-4.p8`, `part-8.p3`, `part-8.p4`, and
Part V's `part-5.p3` to `p9`). R4's average of 20 for layers 1 and 2 is met by none of the three.

**What W2 does not establish.** That the new first layers are easier to understand: no reader has read either version, and §6's
questions wait for readers. That the rules suit every Part: three Parts have now been tried, the three densest. That the rewritten Parts
are shorter: Part IV is 97 words longer and Part VIII 64, with shorter sentences. That any statement of Parts IV or VIII is true: nothing
was re-read from a legal text, and the claims say what was checked and when — two of the states the first layers now carry
(Parliament's stage, dated 28 October 2026; Apple's appeal, read on 27 September 2026) are live and are re-verified by Track M, not here.

## 9 · What these notes do not establish

That any sentence of §1 or §3 is true: the claims say what was checked and when, and nothing was re-read here. That the first layers are
hard to understand: §5 measures length, and the comprehension test is the measure, not yet taken. That §1.1 and §3.1 are exactly what a
reader sees in every edition: they are the English; the Italian, French and Spanish editions translate the same keys. That the count
of seven gatekeepers, or Parliament's stage on the Data Omnibus, is still current on 12 Dec 2026: neither was read here.
