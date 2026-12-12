# W3, the writing of Parts I, II and III — the reading notes of 12 Dec 2026

**Lifecycle:** closed · **Authority:** canonical · **Home of:** Parts I, II and III's first layer and section openings as they stood before W3, word for word; the claims each first-layer sentence rests on; the measure of `docs/WRITING-STYLE.md` §2 re-run; the three questions of the comprehension test for each Part; the session's draft, and the measure after · **Closed by:** «Final checkpoint of W3, the writing of Parts I, II and III» · **Catalogue:** `docs/README.md`

**Session:** W3 (`docs/prompts/w-3-parts-i-iii.md`), on `claude/vibrant-newton-gsu1uy`, from `main` `943479f`; its decisions are the §8
rows of 12 Dec 2026 in `docs/ROADMAP-v2.md` from «The scope of W3, the writing of Parts I, II and III» on. **Nothing here was read from a
legal text.** What a sentence rests on is read from `data/claims.json`, `data/enforcement.json`, `data/glossary.json`,
`data/institutions.json` and the `data-claim`, `data-record` and `data-prose` attributes of `index.html` at `943479f`. These notes are the
«before» of a comprehension test that has not been run (§8, «Block W: the comprehension test's readers»): once W3.4 changes the text, this
is the one place outside git where the old first layers can be read as a reader read them.

The method is W2's (`docs/W2-PARTS-IV-VIII-NOTES-2026-12-12.md` §1–§5). «Carried» means the element's `data-claim` or `data-record` names
it; «not registered» means nothing the element carries states that part of the sentence; a claim elsewhere that states it is named as
**not attached** — a finding for W3.3, not a registration. Types are the claims' `type`; nothing in these tables was checked against a
legal text. A bullet's length is counted whole, as R2 counts it; a sentence's, as R4 and §4 count it.

## 1 · Part I (the architecture)

The title and the dek have a second home, `data/brief.json` `parts[0]` (`title`, `dek`), identical to the markup at `943479f`.

### 1.1 As a reader reads it

- **Eyebrow** (`part-1.span1`): Part I · 6 min · 1 mechanics · 1 critique
- **Title** (`part-1.h21`): The architecture: how Europe decided to regulate software
- **Dek** (`part-1.p1`): Legal basis and what it forces · the GDPR template replicated · four design choices · the structural critique
- **Chips** (`part-1.span2`, `part-1.span3`, `part-1.span4`): Legal basis: Art. 114 TFEU · 5 recurring slots · 4 design choices
- **Essential thread · read this first** (`part-1.span5`):
  - (`part-1.li1`) Almost the entire digital rulebook rests on Article 114 TFEU, the internal-market harmonisation power, rather than on a competence over speech, safety or morality. That choice shapes the form of every instrument.
  - (`part-1.li2`) Every instrument reuses the same five-slot GDPR template: regulated actor, protected party, risk logic, supervisor, penalty ceiling.
  - (`part-1.li3`) Four design choices recur across the rulebook: risk-based tiering, turnover-based penalties, extraterritorial reach and co-regulation through codes. Almost every criticism in this brief traces back to one of them.
  - (`part-1.li4`) The central criticism: a capacity-ambition gap between broad obligations and thin enforcement resources.
- **First paragraph** (`part-1.p2`): This Part sets out the grammar the individual instruments share. Every act in the EU digital rulebook is built from the same handful of moves, and a reader who recognises them can predict most of the detail. The same holds for criticism: nearly every serious objection to the rulebook targets one of these moves rather than a drafting choice inside a single regulation.

### 1.2 The markup, as in `index.html` at `943479f`

Three excerpts, each a byte-for-byte substring of the file (checked when these notes were written); between the first and the second the
file has a newline, between the second and the third a newline and `<div class="part-body reveal-group">`.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">I</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-1.span1">Part I · 6 min · <span data-count="mech">1</span> mechanics · <span data-count="crit">1</span> critique</span>
<h2 data-i18n="part-1.h21">The architecture: how Europe decided to regulate software</h2>
<p class="part-dek" data-i18n="part-1.p1">Legal basis and what it forces · the GDPR template replicated · four design choices · the structural critique</p>
<div class="statrow"><span class="chip" data-i18n="part-1.span2">Legal basis: Art. 114 TFEU</span><span class="chip" data-i18n="part-1.span3">5 recurring slots</span><span class="chip" data-i18n="part-1.span4">4 design choices</span></div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-1.span5">Essential thread · read this first</span><ul><li data-i18n="part-1.li1" data-claim="clm-art-114-shapes-everything" data-prose="prose:synthesis">Almost the entire digital rulebook rests on Article 114 TFEU, the internal-market harmonisation power, rather than on a competence over speech, safety or morality. That choice shapes the form of every instrument.</li><li data-i18n="part-1.li2" data-claim="clm-gdpr-template-replicated">Every instrument reuses the same five-slot GDPR template: regulated actor, protected party, risk logic, supervisor, penalty ceiling.</li><li data-i18n="part-1.li3" data-prose="prose:synthesis">Four design choices recur across the rulebook: risk-based tiering, turnover-based penalties, extraterritorial reach and co-regulation through codes. Almost every criticism in this brief traces back to one of them.</li><li data-i18n="part-1.li4" data-claim="clm-capacity-ambition-gap" data-prose="prose:critique">The central criticism: a capacity-ambition gap between broad obligations and thin enforcement resources.</li></ul></aside>
```

```html
<p data-i18n="part-1.p2" data-prose="prose:synthesis">This Part sets out the grammar the individual instruments share. Every act in the EU digital rulebook is built from the same handful of moves, and a reader who recognises them can predict most of the detail. The same holds for criticism: nearly every serious objection to the rulebook targets one of these moves rather than a drafting choice inside a single regulation.</p>
```

### 1.3 The section openings, as they stand

Part I's three `h3` sections and the paragraph that opens each, kept whole, because a rewritten opening replaces its whole `data-i18n`
string. The MECHANICS and CRITIQUE boxes (`part-1.h41`, `part-1.h42`) and «Terms in this Part» (`part-1.span7`) are layer 3.

```html
<h3 data-i18n="part-1.h31" id="the-internal-market-legal-basis-and-what">The internal-market legal basis and what it forces</h3>
```

```html
<p data-i18n="part-1.p3" data-claim="clm-art-114-shapes-everything clm-gdpr-legal-basis-art-16">The EU has no general competence to legislate on speech, safety or morality. What it has is Article 114 TFEU, the power to harmonise national rules that fragment the internal market. Almost the entire digital rulebook is built on that basis. The principal exception is the GDPR itself, which rests on Article 16 TFEU, the Union’s data-protection competence. The legal basis shapes the substance. It explains why the DSA is framed as a Single Market for Digital Services regulation rather than a content law, why the AI Act is structured as product-safety legislation with conformity assessment and CE marking rather than as a fundamental-rights charter, and why almost everything comes as a Regulation (directly applicable, no transposition) rather than a Directive. The DSA’s own selling point is that it replaces twenty-seven national regimes with one framework, which is a single-market claim before it is a safety claim.</p>
```

```html
<h3 data-i18n="part-1.h32" id="the-gdpr-template-replicated">The GDPR template, replicated</h3>
```

```html
<p data-i18n="part-1.p5" data-claim="clm-gdpr-template-replicated">Scholars have described what followed the GDPR as act-ification and GDPR mimesis: a rapid series of instruments, each reproducing the same institutional shape. Papakonstantinou and De Hert identified the pattern early. A specialised vocabulary, a set of principles, case-specific rights and a supervisory apparatus recur across the DGA, DSA, DMA and AI regulation. In practice every instrument in this brief fills the same five slots:</p>
```

```html
<h3 data-i18n="part-1.h33" id="four-design-choices-that-generate-almost">Four design choices that generate almost every criticism</h3>
```

```html
<p data-i18n="part-1.p6" data-claim="clm-dsa-vlop-threshold clm-dma-designation clm-ai-act-art-51-presumption clm-flop-threshold" data-prose="prose:synthesis"><b>Risk-based tiering.</b> Rather than uniform rules, obligations scale with size or danger: the DSA's graduated pyramid from intermediary to <button class="gloss" data-term="vlop">VLOP</button>, the AI Act's prohibited / high-risk / transparency-risk / minimal-risk ladder, the DMA's binary designated-or-not switch. Tiering is proportionate in principle and produces cliff edges in practice. The 45-million-user <button class="gloss" data-term="vlop">VLOP</button> threshold, the 10,000-business-user DMA presumption and the 10^25 <button class="gloss" data-term="flop">FLOP</button> systemic-risk presumption are all administrable numbers standing in for unadministrable concepts, and each has already produced litigation or gaming.</p>
```

### 1.4 What each sentence of Part I's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-1.h21` title | The architecture: how Europe decided to regulate software | not registered | a heading; `tools/evidence-audit.mjs` counts no heading as a substantive passage |
| `part-1.p1` dek | Legal basis and what it forces · the GDPR template replicated · four design choices · the structural critique | not registered | a list of the sections and the boxes, not a statement |
| `part-1.span2` chip | Legal basis: Art. 114 TFEU | not registered | stated by `clm-art-114-shapes-everything` (interpretation), not attached; the claim says «almost the entire» rulebook, and the GDPR rests on Article 16 (`clm-gdpr-legal-basis-art-16`, carried by `part-1.p3`); the chip has neither qualification |
| `part-1.span3` chip | 5 recurring slots | not registered | the five rows of the comparison table (`data-rows` of `part-1.figcaption1`'s figure), which is generated from `data/instruments.json`; no claim states five |
| `part-1.span4` chip | 4 design choices | not registered | the four bold labels of `part-1.p6` to `part-1.p9`, the author's synthesis; no claim states four |
| `part-1.li1` | Almost the entire digital rulebook rests on Article 114 TFEU, the internal-market harmonisation power, rather than on a competence over speech, safety or morality. | `clm-art-114-shapes-everything` (interpretation), `data-prose="prose:synthesis"` | carried; the claim's note: the DSA, DMA, Data Act, NIS2, CER, DORA and CRA cite Article 114 alone, the AI Act Articles 16 and 114, the GDPR Article 16 only — so «almost» is the caveat that keeps the GDPR out |
| | That choice shapes the form of every instrument. | the same | carried; the claim's «that choice shapes each instrument's form», which its note calls «the author's reading» |
| `part-1.li2` | Every instrument reuses the same five-slot GDPR template: regulated actor, protected party, risk logic, supervisor, penalty ceiling. | `clm-gdpr-template-replicated` (interpretation) | carried in part: the claim says the instruments **following** the GDPR reproduce its shape, described as «a specialised vocabulary, principles, case-specific rights and a supervisory apparatus»; **the five slots are not in the claim** — they are the rows of the table, the site's own frame (`part-1.p5`: «In practice every instrument in this brief fills the same five slots») |
| `part-1.li3` | Four design choices recur across the rulebook: risk-based tiering, turnover-based penalties, extraterritorial reach and co-regulation through codes. | **no claim**; `data-prose="prose:synthesis"` | the author's synthesis; each choice is the subject of a body paragraph that carries claims for its instances (`part-1.p6` to `p9`: `clm-dsa-vlop-threshold`, `clm-gdpr-art-83-two-tiers`, `clm-gdpr-art-3-2-reach`, `clm-vagueness-is-delegation` and others), none attached here |
| | Almost every criticism in this brief traces back to one of them. | **no claim** | the author's synthesis (R10: to the author) |
| `part-1.li4` | The central criticism: a capacity-ambition gap between broad obligations and thin enforcement resources. | `clm-capacity-ambition-gap` (critique), `data-prose="prose:critique"` | carried; the claim adds where the obligations sit — «a single Commission directorate» or «twenty-seven national authorities of radically unequal resource» — and its note: the staffing figures are not verified, and «a few hundred staff» was replaced in the prose on 22 Oct 2026 |
| `part-1.p2` | This Part sets out the grammar the individual instruments share. | **not registered**; `data-prose="prose:synthesis"` | a signpost, not a statement about the law |
| | Every act in the EU digital rulebook is built from the same handful of moves, and a reader who recognises them can predict most of the detail. | **not registered** | the author's synthesis; `clm-gdpr-template-replicated` is the nearest claim and is not attached (R10: to the author) |
| | The same holds for criticism: nearly every serious objection to the rulebook targets one of these moves rather than a drafting choice inside a single regulation. | **not registered** | the author's synthesis, said again in `part-1.li3` (R10: to the author) |

**What a rewrite inherits from this table.** Part I's first layer is the author's synthesis almost throughout: two of four bullets and
the whole first paragraph carry no claim, and are classified `prose:synthesis`, which `tools/evidence-audit.mjs` accepts. A draft that
keeps them keeps them as they are; it cannot attach a claim that states them, because none does. The second bullet's five slots are the
table's, not its claim's.

## 2 · Part II (GDPR)

The title and the dek have a second home, `data/brief.json` `parts[1]` (`title`, `dek`), identical to the markup at `943479f`.

### 2.1 As a reader reads it

- **Eyebrow** (`part-2.span1`): Part II · 7 min · 0 mechanics · 2 critique
- **Title** (`part-2.h21`): GDPR: the gravitational centre, and its enforcement gap
- **Dek** (`part-2.p1`): What it requires · compliance reality · the one-stop-shop problem · announced vs collected · the competitiveness critique
- **Chips** (`part-2.span2`, `part-2.span3`, `part-2.span4`): €7.1bn reported to Jan 2026 (DLA Piper) · ~57% via Ireland · ~€20m collected of €4bn+ levied (DPC)
- **Essential thread · read this first** (`part-2.span5`):
  - (`part-2.li1`) The operative core is compact: Art. 5 principles, Art. 6 lawful bases, Art. 22 automated-decision protection, Art. 35 DPIAs.
  - (`part-2.li2`) The one-stop-shop (Art. 56) concentrated cross-border enforcement in Ireland: roughly 57% of all fine value, and 8 of the 10 largest fines still standing.
  - (`part-2.li3`) Announced ≠ collected: the DPC has collected on the order of €20m against more than €4bn levied, and according to Alliance Risk, as reported in the press, roughly 40% of announced fine value is annulled or contested.
  - (`part-2.li4`) The competitiveness critique holds that the GDPR has been "interpreted into a law of everything". It supplies the intellectual case for the Digital Omnibus (Part VIII).
- **First paragraph** (`part-2.p2`): Regulation (EU) 2016/679 is the oldest instrument here, and the one every other instrument either builds on, carves an exception from, or has to be reconciled with. Judging whether anything else in the rulebook will work requires understanding how the GDPR has been enforced, and where that enforcement has fallen short.

### 2.2 The markup, as in `index.html` at `943479f`

The same three excerpts as §1.2, each a byte-for-byte substring of the file.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">II</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-2.span1">Part II · 7 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">2</span> critique</span>
<h2 data-i18n="part-2.h21">GDPR: the gravitational centre, and its enforcement gap</h2>
<p class="part-dek" data-i18n="part-2.p1">What it requires · compliance reality · the one-stop-shop problem · announced vs collected · the competitiveness critique</p>
<div class="statrow"><span class="chip" data-i18n="part-2.span2">€7.1bn reported to Jan 2026 (DLA Piper)</span><span class="chip" data-i18n="part-2.span3">~57% via Ireland</span><span class="chip" data-i18n="part-2.span4">~€20m collected of €4bn+ levied (DPC)</span></div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-2.span5">Essential thread · read this first</span><ul><li data-i18n="part-2.li1" data-claim="clm-gdpr-art-5-principles clm-gdpr-art-6-lawful-bases clm-gdpr-data-subject-rights clm-gdpr-chapter-iv-duties">The operative core is compact: Art. 5 principles, Art. 6 lawful bases, Art. 22 automated-decision protection, Art. 35 DPIAs.</li><li data-i18n="part-2.li2" data-claim="clm-one-stop-shop clm-dpc-share-of-fines clm-dpc-top-ten-fines clm-ap-uber-2026 clm-ap-uber-2024">The one-stop-shop (Art. 56) concentrated cross-border enforcement in Ireland: roughly 57% of all fine value, and 8 of the 10 largest fines still standing.</li><li data-i18n="part-2.li3" data-claim="clm-alliance-risk-contested-share clm-dpc-collected clm-announced-vs-collected">Announced ≠ collected: the DPC has collected on the order of €20m against more than €4bn levied, and according to Alliance Risk, as reported in the press, roughly 40% of announced fine value is annulled or contested.</li><li data-i18n="part-2.li4" data-claim="clm-icle-law-of-everything" data-prose="prose:synthesis">The competitiveness critique holds that the GDPR has been "interpreted into a law of everything". It supplies the intellectual case for the Digital Omnibus (Part VIII).</li></ul></aside>
```

```html
<p data-i18n="part-2.p2" data-claim="clm-gdpr-gravitational-centre" data-prose="prose:synthesis">Regulation (EU) 2016/679 is the oldest instrument here, and the one every other instrument either builds on, carves an exception from, or has to be reconciled with. Judging whether anything else in the rulebook will work requires understanding how the GDPR has been enforced, and where that enforcement has fallen short.</p>
```

### 2.3 The section openings, as they stand

Part II's three `h3` sections and the paragraph that opens each, kept whole. The box «The number nobody quotes» (`part-2.h41`) and the
CRITIQUE box (`part-2.h42`) are layer 3.

```html
<h3 data-i18n="part-2.h31" id="what-it-actually-requires">What it actually requires</h3>
```

```html
<p data-i18n="part-2.p3" data-claim="clm-gdpr-art-5-principles clm-gdpr-art-6-lawful-bases clm-gdpr-art-9-special-categories clm-gdpr-data-subject-rights clm-gdpr-chapter-iv-duties clm-gdpr-chapter-v-transfers clm-gdpr-art-83-two-tiers">The operative core is compact. Article 5 sets six processing principles plus accountability: lawfulness, fairness and transparency; purpose limitation; data minimisation; accuracy; storage limitation; integrity and confidentiality. Article 6 provides the exhaustive list of lawful bases (consent, contract, legal obligation, vital interests, public task, legitimate interests), and Article 9 prohibits processing of special categories absent a narrow derogation. Articles 12–22 create the data-subject rights: information, access, rectification, erasure, restriction, portability, objection, and the Article 22 protection against solely automated decisions with legal or similarly significant effects. Chapter IV sets the compliance duties: Article 25 data protection by design and by default, Article 30 records of processing, Articles 33–34 breach notification, Article 35 data protection impact assessments, Articles 37–39 the DPO. Chapter V governs international transfers. Article 83 sets the two-tier penalty ceilings.</p>
```

```html
<h3 data-i18n="part-2.h32" id="the-compliance-reality">The compliance reality</h3>
```

```html
<p data-i18n="part-2.p5" data-claim="clm-breach-notifications-per-day clm-four-categories-94pct clm-edpb-cef-2026-transparency">For most organisations GDPR compliance resolves into four durable artefacts: a processing inventory that is actually maintained, a defensible lawful-basis analysis per processing purpose, a rights-request workflow that meets the one-month deadline, and a breach-response process capable of a 72-hour notification decision. The enforcement data shows where organisations fail. Analysis of the CMS Enforcement Tracker corpus finds three violation categories account for roughly 94% of all fine value. Transparency failures under Articles 12–14 are prominent enough that the EDPB made them the subject of a 2026 coordinated enforcement action across twenty-five authorities. Regulators are now processing an average of 443 breach notifications per day, a 22% year-on-year increase. The volume of cases is growing faster than the capacity to handle it.</p>
```

```html
<h3 data-i18n="part-2.h33" id="the-enforcement-pathology-one-stop-shop-">Enforcement: the one-stop-shop, and the gap between announced and collected</h3>
```

```html
<p data-i18n="part-2.p6" data-claim="clm-gdpr-total-fines clm-one-stop-shop clm-dpc-share-of-fines clm-spain-most-decisions clm-dpc-cumulative-fines clm-dpc-top-ten-fines clm-ap-uber-2026 clm-ap-uber-2024">Article 56 gives the supervisory authority of the controller’s main establishment the lead role in cross-border cases, with Article 60 cooperation and Article 65 EDPB dispute resolution behind it. Because Meta, Google, Apple, Microsoft, TikTok and LinkedIn all placed their European headquarters in Dublin, this made one national regulator the lead authority for most of the global platform economy. The figures are clear. DLA Piper’s January 2026 survey counts EUR 7.1 billion in GDPR fines reported from 25 May 2018 to 10 January 2026. That is fines announced, not fines upheld or collected, and trackers that count differently give other totals. The Irish DPC alone accounts for about EUR 4.04 billion of DLA Piper’s total, roughly 57% of all fine value, and for eight of the ten largest fines still standing; the other two are the Dutch authority’s, both against Uber. Spain, by contrast, leads by number of decisions, with over a thousand.</p>
```

### 2.4 What each sentence of Part II's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-2.h21` title | GDPR: the gravitational centre, and its enforcement gap | not registered | a heading |
| `part-2.p1` dek | What it requires · compliance reality · the one-stop-shop problem · announced vs collected · the competitiveness critique | not registered | a list of the sections and the boxes |
| `part-2.span2` chip | €7.1bn reported to Jan 2026 (DLA Piper) | not registered | stated by `clm-gdpr-total-fines` (fact: «fines reported», to 10 January 2026), not attached |
| `part-2.span3` chip | ~57% via Ireland | not registered | stated by `clm-dpc-share-of-fines` (derived: the site's arithmetic, 4.04 / 7.1), not attached; its note: «the figure is only as good as the denominator» |
| `part-2.span4` chip | ~€20m collected of €4bn+ levied (DPC) | not registered | stated by `clm-dpc-collected` (fact), not attached |
| `part-2.li1` | The operative core is compact: Art. 5 principles, Art. 6 lawful bases, Art. 22 automated-decision protection, Art. 35 DPIAs. | `clm-gdpr-art-5-principles`, `clm-gdpr-art-6-lawful-bases`, `clm-gdpr-data-subject-rights`, `clm-gdpr-chapter-iv-duties` (law) | carried; «compact» is the author's word. Four article numbers lead their items, where R2 and R7 put an article last, in parentheses |
| `part-2.li2` | The one-stop-shop (Art. 56) concentrated cross-border enforcement in Ireland: | `clm-one-stop-shop` (law) | carried for the mechanism; that it **concentrated** enforcement in Ireland is the body's inference from where the platforms placed their European headquarters (`part-2.p6`), which no claim states |
| | roughly 57% of all fine value, | `clm-dpc-share-of-fines` (derived) | carried; the share of DLA Piper's **announced** total (`part-2.p6`: «That is fines announced, not fines upheld or collected»), a caveat the bullet does not carry |
| | and 8 of the 10 largest fines still standing. | `clm-dpc-top-ten-fines` (fact), `clm-ap-uber-2026`, `clm-ap-uber-2024` (fact) | carried; the ranking is the site's count, every reference partial; with the annulled Amazon fine counted it would be seven of ten |
| `part-2.li3` | Announced ≠ collected: | `clm-announced-vs-collected` (interpretation) | carried; one of the distinctions R10 names |
| | the DPC has collected on the order of €20m against more than €4bn levied, | `clm-dpc-collected` (fact) | carried; the claim also gives the reason, «because fines generally do not become payable until confirmed by a court», which the bullet does not |
| | and according to Alliance Risk, as reported in the press, roughly 40% of announced fine value is annulled or contested. | `clm-alliance-risk-contested-share` (attributed) | carried; **a reference gap is set**: Alliance Risk's own publication has not been located, and on 21 Oct 2026 the figure was kept «only where Alliance Risk is named (the Part II box and the Part II thread)» — this bullet is one of the two |
| `part-2.li4` | The competitiveness critique holds that the GDPR has been "interpreted into a law of everything". | `clm-icle-law-of-everything` (attributed), `data-prose="prose:synthesis"` | carried; the claim is the International Center for Law & Economics', «borrowing Nadezhda Purtova's phrase»; the bullet names neither, and its quotation marks open at «interpreted», where the claim quotes only «law of everything»; the CRITIQUE box `part-2.h42` names ICLE as the voice of «the competitiveness critique» |
| | It supplies the intellectual case for the Digital Omnibus (Part VIII). | **not in the statement** | the box says it too («it supplies the intellectual case for the Digital Omnibus»); the claim's note records that ICLE's text is its comments on the Omnibus (13 March 2026); that it **supplies the case** is the author's reading (R10: to the author) |
| `part-2.p2` | Regulation (EU) 2016/679 is the oldest instrument here, | **not registered** | no claim and no record states it. By the year in their numbers it holds of the sixteen `scope:core` instruments of `data/instruments.json` (2016 is the earliest), not of the data as a whole: the ePrivacy Directive (2002/58/EC, `scope:adjacent`), the e-Commerce Directive (2000/31/EC, `scope:referenced`, which Part III cites as «the 2000 e-Commerce Directive») and eIDAS (`32014R0910`, `scope:referenced`) are older. Which «here» the sentence means is not said (R10: to the author) |
| | and the one every other instrument either builds on, carves an exception from, or has to be reconciled with. | `clm-gdpr-gravitational-centre` (interpretation), `data-prose="prose:synthesis"` | carried, word for word; its note: «An authorial framing rather than a factual claim» |
| | Judging whether anything else in the rulebook will work requires understanding how the GDPR has been enforced, and where that enforcement has fallen short. | not registered | the author's framing of the Part; no claim to attach |

**What a rewrite inherits from this table.** One statement of the first paragraph rests on nothing, and holds of the data only if «here»
means the core instruments: «the oldest instrument here». The third bullet is the Part's one sentence over 30 words (37), and it carries two facts with their caveats —
the DPC's figures and Alliance Risk's, as reported in the press — of which the second has a reference gap and is placed in the thread by a
decision of 21 Oct 2026. The fourth bullet's quotation is wider than its claim's. The first and second bullets lead with article numbers.

## 3 · Part III (DSA)

The title and the dek have a second home, `data/brief.json` `parts[2]` (`title`, `dek`), identical to the markup at `943479f`.

### 3.1 As a reader reads it

- **Eyebrow** (`part-3.span1`): Part III · 7 min · 0 mechanics · 2 critique
- **Title** (`part-3.h21`): DSA: the platform constitution and its enforcement problem
- **Dek** (`part-3.p1`): The four-tier pyramid · Articles 16, 34-35 and 40 · the enforcement record · four serious objections
- **Chips** (`part-3.span2`, `part-3.span3`, `part-3.span4`): 45m users = VLOP · €120m first DSA fine (X) · €550m largest so far (AliExpress)
- **Essential thread · read this first** (`part-3.span5`):
  - (`part-3.li1`) Obligations stack in four tiers, from all intermediaries up to VLOPs/VLOSEs (45m+ monthly EU users).
  - (`part-3.li2`) Art. 16(3) notice-and-action creates an asymmetric incentive toward over-removal: knowledge triggers liability, over-removal does not.
  - (`part-3.li3`) Art. 34–35 systemic-risk assessment is the DSA’s most consequential and most contested provision. Its open texture is deliberate.
  - (`part-3.li4`) Art. 40 researcher data access is underperforming in practice: a documented playbook of available refusals.
  - (`part-3.li5`) Enforcement escalated fast in 2025–26: X (€120m), Temu (€200m), AliExpress (€550m, largest DSA fine to date), TikTok/Meta preliminary findings on addictive design.
- **First paragraph** (`part-3.p2`): Regulation (EU) 2022/2065 replaced the liability core of the 2000 e-Commerce Directive with a graduated due-diligence regime. It is the instrument that most clearly shows what the EU rulebook is trying to do: govern the design of systems rather than adjudicate individual pieces of content. It is also the one under the heaviest political fire.

### 3.2 The markup, as in `index.html` at `943479f`

The same three excerpts as §1.2, each a byte-for-byte substring of the file.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">III</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-3.span1">Part III · 7 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">2</span> critique</span>
<h2 data-i18n="part-3.h21">DSA: the platform constitution and its enforcement problem</h2>
<p class="part-dek" data-i18n="part-3.p1">The four-tier pyramid · Articles 16, 34-35 and 40 · the enforcement record · four serious objections</p>
<div class="statrow"><span class="chip" data-i18n="part-3.span2">45m users = VLOP</span><span class="chip" data-i18n="part-3.span3">€120m first DSA fine (X)</span><span class="chip" data-i18n="part-3.span4">€550m largest so far (AliExpress)</span></div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-3.span5">Essential thread · read this first</span><ul><li data-i18n="part-3.li1" data-claim="clm-dsa-four-tiers clm-dsa-vlop-threshold">Obligations stack in four tiers, from all intermediaries up to VLOPs/VLOSEs (45m+ monthly EU users).</li><li data-i18n="part-3.li2" data-claim="clm-art-16-over-removal-incentive" data-prose="prose:critique">Art. 16(3) notice-and-action creates an asymmetric incentive toward over-removal: knowledge triggers liability, over-removal does not.</li><li data-i18n="part-3.li3" data-claim="clm-art-34-open-concept">Art. 34–35 systemic-risk assessment is the DSA’s most consequential and most contested provision. Its open texture is deliberate.</li><li data-i18n="part-3.li4" data-claim="clm-art-40-underperforming" data-prose="prose:critique">Art. 40 researcher data access is underperforming in practice: a documented playbook of available refusals.</li><li data-i18n="part-3.li5" data-claim="clm-dsa-enforcement-escalation">Enforcement escalated fast in 2025–26: X (€120m), Temu (€200m), AliExpress (€550m, largest DSA fine to date), TikTok/Meta preliminary findings on addictive design.</li></ul></aside>
```

```html
<p data-i18n="part-3.p2" data-claim="clm-dsa-replaced-ecd-liability" data-prose="prose:synthesis">Regulation (EU) 2022/2065 replaced the liability core of the 2000 e-Commerce Directive with a graduated due-diligence regime. It is the instrument that most clearly shows what the EU rulebook is trying to do: govern the design of systems rather than adjudicate individual pieces of content. It is also the one under the heaviest political fire.</p>
```

### 3.3 The section openings, as they stand

Part III's three `h3` sections. The first opens with `part-3.p3`; the second with an `h4` and `part-3.p4` — the section has three `h4`
subsections, one per provision, and the opening is the first; the third, «The enforcement record, in order», opens with a table whose
caption (`part-3.figcaption2`) is layer 3, so it has no opening paragraph to draft. The CRITIQUE boxes (`part-3.h44`, `part-3.h45`) are
layer 3.

```html
<h3 data-i18n="part-3.h31" id="the-pyramid-who-owes-what">The pyramid: who owes what</h3>
```

```html
<p data-i18n="part-3.p3" data-claim="clm-dsa-four-tiers clm-dsa-commission-vlop-only">The DSA stacks obligations cumulatively across four tiers. Every tier inherits the tier below it.</p>
```

```html
<h3 data-i18n="part-3.h32" id="the-three-provisions-that-carry-the-regi">The three provisions that carry the regime</h3>
```

```html
<h4 data-i18n="part-3.h41">Article 16: notice and action, and the manufacture of knowledge</h4><p data-i18n="part-3.p4" data-claim="clm-art-16-over-removal-incentive" data-prose="prose:critique">Article 16 requires hosting providers to operate electronic notice mechanisms facilitating sufficiently precise and adequately substantiated notices. Its critical paragraph is 16(3): a compliant notice gives rise to actual knowledge or awareness for the purposes of the Article 6 liability exemption where it allows a diligent provider to identify the illegality without a detailed legal examination. This is the hinge on which platform liability now turns. It also creates the structural incentive that critics of the DSA emphasise most. Because knowledge triggers liability exposure and over-removal carries no equivalent penalty, the rational response to a borderline notice is removal. The DSA’s counterweights (statements of reasons, internal appeals, out-of-court settlement) are procedural rather than substantive. Article 14(4) does require providers to act diligently, objectively and proportionately, with due regard to users’ fundamental rights, which gives over-removal a legal cost in principle.</p>
```

```html
<h3 data-i18n="part-3.h33" id="the-enforcement-record-in-order">The enforcement record, in order</h3>
```


### 3.4 What each sentence of Part III's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-3.h21` title | DSA: the platform constitution and its enforcement problem | not registered | a heading |
| `part-3.p1` dek | The four-tier pyramid · Articles 16, 34-35 and 40 · the enforcement record · four serious objections | not registered | a list of the sections and the boxes. **«four serious objections» is stale**: the CRITIQUE box it names is headed «Three serious objections» (`part-3.h45`) and lists three, since commit `213d522` of 21 Oct 2026 («Phase 1.8: Part III objection 3 removed — no practitioner analysis exists to cite»), which changed the box and not the dek, in either home |
| `part-3.span2` chip | 45m users = VLOP | not registered | stated by `clm-dsa-vlop-threshold` (law: «45 million average monthly active recipients»), not attached |
| `part-3.span3` chip | €120m first DSA fine (X) | not registered | stated by `clm-x-fine` (fact: «the Commission describes it as the first non-compliance decision under the DSA»), not attached |
| `part-3.span4` chip | €550m largest so far (AliExpress) | not registered | stated by `clm-aliexpress-fine` (fact; the ranking recomputed from the DSA enforcement records on every run), not attached |
| `part-3.li1` | Obligations stack in four tiers, from all intermediaries up to VLOPs/VLOSEs (45m+ monthly EU users). | `clm-dsa-four-tiers`, `clm-dsa-vlop-threshold` (law) | carried. VLOP and VLOSE have glossary entries, and no marker here |
| `part-3.li2` | Art. 16(3) notice-and-action creates an asymmetric incentive toward over-removal: | `clm-art-16-over-removal-incentive` (critique), `data-prose="prose:critique"` | carried; the article is the bullet's subject |
| | knowledge triggers liability, over-removal does not. | the same | carried **in a stronger form than the claim**: since 26 Sep 2026 (audit T-15) the claim says over-removal «carries no **equivalent** liability», because Article 14(4)'s duty to act diligently, objectively and proportionately «gives it a legal cost only in principle»; the bullet's «over-removal does not» drops «equivalent». `part-3.p4` carries the qualification |
| `part-3.li3` | Art. 34–35 systemic-risk assessment is the DSA’s most consequential and most contested provision. | `clm-art-34-open-concept` (critique) | carried for the provision; **«most consequential and most contested» is not in the claim's statement** — the glossary's entry `gl-dsa-art-34` says it with «arguably», and `part-3.p6` says «most consequential and most criticised»; the claim's note: «requires verification — the AlgorithmWatch research has not been identified» (R10: to the author) |
| | Its open texture is deliberate. | the same | carried: «deliberately open-textured» |
| `part-3.li4` | Art. 40 researcher data access is underperforming in practice: a documented playbook of available refusals. | `clm-art-40-underperforming` (critique), `data-prose="prose:critique"` | carried; the claim adds «grounded in the purpose limitation»; its note: the decision against X confirms obstruction of researcher access as a ground, the «playbook» characterisation is the author's |
| `part-3.li5` | Enforcement escalated fast in 2025–26: X (€120m), Temu (€200m), AliExpress (€550m, largest DSA fine to date), TikTok/Meta preliminary findings on addictive design. | `clm-dsa-enforcement-escalation` (interpretation) | carried; the claim says «escalated», not «fast»; AliExpress and its ranking are `clm-aliexpress-fine`'s, not attached here |
| `part-3.p2` | Regulation (EU) 2022/2065 replaced the liability core of the 2000 e-Commerce Directive with a graduated due-diligence regime. | `clm-dsa-replaced-ecd-liability` (law) | carried: Article 89 deletes Articles 12 to 15 of Directive 2000/31/EC; «a graduated due-diligence regime» is the Part's description of what replaced them |
| | It is the instrument that most clearly shows what the EU rulebook is trying to do: govern the design of systems rather than adjudicate individual pieces of content. | **not registered**; `data-prose="prose:synthesis"` | no claim states it (R10: to the author) |
| | It is also the one under the heaviest political fire. | **not registered** | no claim states the ranking; the CRITIQUE box's first objection (`part-3.h45`) records the political fire, not that it is the heaviest (R10: to the author) |

**What a rewrite inherits from this table.** The dek states a count the Part no longer carries (four objections, where the box has
three). The second bullet is stronger than its claim. Two statements of the first paragraph and half of the third bullet rest on no claim.
Three bullets open with an article number. The first paragraph opens with the Regulation's number, where R1 asks for a case.

## 4 · The measure of `docs/WRITING-STYLE.md` §2, re-run on 12 Dec 2026

By the method of W1's notes §3 (the `section` elements of class `part` or `annex`; every `<p>` and `<li>`, tags removed, entities
decoded, white space collapsed; those of more than four words kept; split after a full stop followed by white space and a capital; words
counted at white space; the dek counted as a sentence), by a scratch script that is not kept.

| At `943479f` | Sentences | Words per sentence | Over 30 words | Over 40 words |
|---|---:|---:|---:|---:|
| Part I, all of it | 46 | 18.6 | 5 (11%) | 2 |
| Part I, the first layer (dek, four bullets, `part-1.p2`) | 10 | 17.3 | 0 | 0 |
| Part II, all of it | 42 | 20.5 | 7 (17%) | 2 |
| Part II, the first layer (dek, four bullets, `part-2.p2`) | 8 | 21.9 | 1 (`part-2.li3` 37) | 0 |
| Part III, all of it | 38 | 18.8 | 5 (13%) | 1 |
| Part III, the first layer (dek, five bullets, `part-3.p2`) | 10 | 15.7 | 0 | 0 |
| The whole brief | 401 | 20.8 | 66 (16%) | 23 |

Every figure is the prompt's of 12 Dec 2026, and the whole brief's are those of W2's notes §8. Part IV measures 24.6 on this run where W2's
notes say 24.7; the other figures agree, and nothing in W3 rests on it. **Reading time** (`node tools/reading-time.mjs`): Part I 1284
words, 6 minutes; Part II 1495, 7; Part III 1699, 7; every stored copy matches the derivation. The first layers are 173, 175 and 157 words.

The sentences over 30 words, by element. **Part I**: `part-1.p3` 57 · `part-1.p4` 33 · `part-1.p6` 34, 31 · `part-1.p8` 43. **Part II**:
`part-2.li3` 37 · `part-2.p3` 31, 34 · `part-2.p4` 35 · `part-2.p5` 42 · `part-2.p6` 40 · `part-2.p7` 46. **Part III**: `part-3.p4` 39 ·
`part-3.p5` 39, 37 · `part-3.p6` 53 · `part-3.p8` 34. The CRITIQUE and MECHANICS boxes are `div` elements and are not counted, as in W1
and W2; Part III's tier table and enforcement table are `td` cells, and are not counted either.

**Against the rules, before any draft:**

- **R4 · sentence length.** Part I and Part III's first layers have no sentence over 30; Part II's has one (`part-2.li3`, 37). Layers 1 and
  2 average 18.6, 20.5 and 18.8, where R4 asks 20 or fewer: Part II is half a word over. Five sentences are over 40, where R4 allows none:
  `part-1.p3` (57) and `part-1.p8` (43), `part-2.p5` (42) and `part-2.p7` (46), `part-3.p6` (53). Of the five, only `part-2.p5`'s opens its
  section; the other four are inside paragraphs that no opening draft reaches.
- **R2 · bullets under 30 words, an article only last and in parentheses.** By length: `part-1.li1` 32 and `part-2.li3` 37 are over;
  `part-1.li3` is 29. By article: `part-1.li1` names Article 114 inside the sentence; `part-2.li1` leads four items with «Art. 5», «Art.
  6», «Art. 22», «Art. 35»; `part-2.li2` puts «(Art. 56)» in the middle; `part-3.li2`, `li3` and `li4` open with the article.
- **R1 · a case first.** None of the three first paragraphs opens with a case: Part I opens with a signpost («This Part sets out the
  grammar…»), Parts II and III with a Regulation's number. The mechanical check of R1 (no article, acronym or category in the first
  sentence) passes Part I's and fails Parts II's and III's, which open on «Regulation (EU)».
- **R7 · rules in words, articles in brackets.** In layer 1: the three Part III bullets above and Part III's dek («Articles 16, 34-35 and
  40»). In the openings of layer 2: `part-2.p6` («Article 56 gives…») and `part-3.p4` («Article 16 requires…»). `part-2.p3`'s opening
  sentence («The operative core is compact.») names no article; its second does.
- **R5 · lists of more than four as lists.** `part-2.p3`'s Article 6 parenthesis holds five commas (the six lawful bases); it is inside
  the paragraph, not its opening sentence.

**The terms layer 1 uses, against the glossary (R3).** `data/glossary.json` has an entry, and so a marker (`data-term`), for **VLOP** and
**VLOSE** (`part-3.li1`), **DPIA** (`part-2.li1`), the **one-stop-shop** (`part-2.li2`) and **DSA Art. 34** (`part-3.li3`, the systemic
risk assessment obligation); none of them carries a marker in layer 1. It has none for: TFEU, Article 114, internal-market harmonisation,
GDPR, regulated actor, protected party, risk logic, penalty ceiling, risk-based tiering, turnover-based penalties, extraterritorial reach,
co-regulation, capacity-ambition gap (Part I); lawful bases, DPC, Alliance Risk, Digital Omnibus (Part II); intermediaries,
notice-and-action, over-removal, open texture, preliminary findings, e-Commerce Directive, due-diligence regime (Part III). Under R3 as
amended, such a term is explained from a claim that defines it or stays unexplained and is reported. Several of Part I's are defined by
the body paragraph that opens with them (`part-1.p6` to `part-1.p9`), from claims that state instances: tiering by «obligations scale with
size or danger», penalties by «percentage-of-global-revenue ceilings» (`clm-gdpr-art-83-two-tiers`), reach by «conduct directed at the
Union irrespective of the provider's establishment» (`clm-data-act-art-1-3-f-cloud`, `clm-ai-act-art-2-1-c-output`,
`clm-gdpr-art-3-2-reach`), co-regulation by «the operative detail arriving later through Commission guidelines, delegated acts, codes of
practice and harmonised standards» (`clm-vagueness-is-delegation`). The DPC's full name is in `data/institutions.json` («Data Protection
Commission (Ireland)»).

**What the measure says W3 has to do.** Less than in W1 and W2: no Part's first layer is long by R4 except one bullet, and two of three
Parts average under 20. The work is R1 in all three first paragraphs, R2 and R7 in seven bullets and one dek, R4 in one bullet and one
section opening, R3 throughout, and the stale count in Part III's dek. **No Part has nothing to correct**, so none is reported to the
author as needing no rewrite; how little each draft changes is §6's to show.

## 5 · The three questions of the comprehension test (W3.2)

Written by the session from the first layers of §1.1, §2.1 and §3.1 and approved by the author on 12 Dec 2026 (§8, «W3.2: the three
questions of the comprehension test for Parts I, II and III»). Asked of both groups, the same words, with no time limit and no help
(`docs/WRITING-STYLE.md` §4, step 2). Each answer rests on one claim the Part's first layer carries; the scoring rule says what counts as
right, so that the person who runs the test does not decide it after reading the answers.

**Part I (the architecture)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it does | On what power does almost all of the EU's digital rulebook rest, and on what kind of power does it not rest? | The EU's power to harmonise national rules for the internal market (Article 114 TFEU), not a power over speech, safety or morality. | `clm-art-114-shapes-everything` (interpretation) | says the internal (single) market, or harmonising national rules; the article number is not required |
| Q2 · what they share | What do the rulebook's instruments have in common, according to this Part? | They reproduce the GDPR's institutional shape: the same template. | `clm-gdpr-template-replicated` (interpretation) | says they copy the GDPR's structure, template or shape |
| Q3 · a consequence | What is the central criticism of the rulebook, according to this Part? | A gap between broad obligations and thin enforcement resources (the capacity-ambition gap). | `clm-capacity-ambition-gap` (critique) | says the obligations are broad and the resources to enforce them thin |

Part I's first layer names no group the architecture affects, so its Q2 asks what the instruments share instead of «whom it affects»
(`docs/WRITING-STYLE.md` §4, step 1). Q2's answer rests on the claim's «institutional shape», not on the five slots of `part-1.li2`, which
the claim does not state (§1.4).

**Part II (GDPR)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it does | Name two things at the core of what the GDPR requires or protects. | Any two of: principles for processing; lawful bases; protection against solely automated decisions; impact assessments. | `clm-gdpr-art-5-principles`, `clm-gdpr-art-6-lawful-bases`, `clm-gdpr-data-subject-rights`, `clm-gdpr-chapter-iv-duties` (law) | names two of the four; article numbers are not required |
| Q2 · where enforcement sits | Through which country's regulator does most of the value of GDPR fines pass? | Ireland's: roughly 57% of all fine value. | `clm-dpc-share-of-fines` (derived) | says Ireland |
| Q3 · a consequence | Have the large GDPR fines announced so far mostly been paid? | No: Ireland's DPC has collected on the order of EUR 20 million of more than EUR 4 billion levied. | `clm-dpc-collected` (fact) | says no, or that only a small fraction has been collected |

Q2's answer is the site's arithmetic over an announced total (`clm-dpc-share-of-fines`: «only as good as the denominator»); the question
asks about the share, not about the figure.

**Part III (DSA)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it does, and to whom | How does the DSA decide which obligations a service has? | In tiers that stack: every intermediary has the basic ones, each tier above adds more, up to the very large platforms and search engines (45 million or more monthly EU users). | `clm-dsa-four-tiers`, `clm-dsa-vlop-threshold` (law) | says obligations grow by tier, type or size of service, with the largest owing most; numbers are not required |
| Q2 · a critique | Why, according to critics, does the DSA push platforms to remove too much? | A compliant notice exposes them to liability, while over-removal carries no equivalent liability. | `clm-art-16-over-removal-incentive` (critique) | says a notice creates liability and removing too much does not, or that removal is the safe choice |
| Q3 · a consequence | Which company has received the largest fine under the DSA so far? | AliExpress, EUR 550 million (July 2026). | `clm-aliexpress-fine` (fact; the ranking recomputed from the DSA enforcement records) | says AliExpress; the amount is not required |

Q3's claim states what `part-3.li5` says («AliExpress (€550m, largest DSA fine to date)») and was not attached to it (§3.4); on the
author's approval it is attached in W3.4 as a registration only, with the text and its key unchanged. Q3's answer is a live ranking:
whoever runs the test checks it against `tools/evidence-audit.mjs`'s ranking block first.

**The test is not run** (§8, «Block W: the comprehension test's readers»: not decided). The «before» groups read §1.1, §2.1 and §3.1 of
these notes, without the body of the Part.

## 6 · The draft (W3.3), shown to the author

Written by the session on 12 Dec 2026 from the claims of §1.4, §2.4 and §3.4, held to R1–R10 of `docs/WRITING-STYLE.md` as amended (§8,
«W1.5: the verdict on R1–R10»), **only where §4 found something to correct**. **It is not in `index.html` or `data/brief.json`**, and no
`EditorialProposal` carries it; what reaches the page is only what the author edits and approves, in a row of §8 (W3.4). Three edits are
marked **optional**: each corrects R3 or R2 only, and each costs a translation key in three locales like any other.

**Not rewritten**: the three titles, eyebrows and chips; the deks of Parts I and II; `part-1.li2`, `part-1.li4`, `part-2.li4`, `part-3.li5`
(its text; its registration changes, below); the openings of Part I's three sections (`part-1.p3` opens with its point and no article as
subject, `part-1.p5` with an attributed term that its own sentence explains, `part-1.p6` with the first of the four choices its heading
announces), of Part II's first section (`part-2.p3`, whose opening sentence names no article) and of Part III's first (`part-3.p3`, «The DSA
stacks obligations cumulatively across four tiers.»); everything after the opening of each section, and the boxes.

### 6.1 Part I, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-1.li1` | Almost the entire rulebook rests on the EU’s power to harmonise the internal market, not on powers over speech, safety or morality. That shapes every instrument (Art. 114 TFEU). | `clm-art-114-shapes-everything`, as now; «Article 114 TFEU, the internal-market harmonisation power» becomes the power in words and the article last; «almost» kept; 32 → 29 words |
| `part-1.li3` | Four design choices recur: tiered obligations, turnover-based fines, reach beyond the EU, and detail left to codes. Almost every criticism in this brief traces back to one of them. | no claim, `data-prose="prose:synthesis"`, as now; the four labels in words from the paragraphs that open with them (`part-1.p6` «obligations scale with size or danger», `part-1.p7` «percentage-of-global-revenue ceilings», `part-1.p8` «irrespective of the provider's establishment», `part-1.p9` «codes of practice»); the second sentence word for word (§6.4) |
| `part-1.p2` | A company outside the EU that sells cloud software to customers in the Union must comply with the EU’s Data Act. A provider abroad is caught by the AI Act when its AI system’s output is used in the Union. Reaching firms wherever they are established is one of a handful of moves that recur across the rulebook. Every act in it is built from the same moves, and a reader who recognises them can predict most of the detail. This Part sets out that grammar. The same holds for criticism: nearly every serious objection to the rulebook targets one of these moves rather than a drafting choice inside a single regulation. | `data-claim` gains `clm-data-act-art-1-3-f-cloud` («irrespective of their place of establishment, that provide such services to customers in the Union»; its note: the prose's «non-EEA SaaS providers with EU customers» is an instance of it) and `clm-ai-act-art-2-1-c-output` («established or located in a third country where the output produced by the AI system is used in the Union»); `data-prose="prose:synthesis"` kept; the last sentence unchanged; «grammar» and «the same handful of moves» kept |

### 6.2 Part II, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-2.li1` | The GDPR’s core is compact: six principles, six grounds that make processing lawful, protection from solely automated decisions, and impact assessments before high-risk processing (Arts 5, 6, 22, 35). | the same four claims as now: «six principles» (`clm-gdpr-art-5-principles`), «lawful only where at least one of six bases applies» (`clm-gdpr-art-6-lawful-bases`), Article 22 (`clm-gdpr-data-subject-rights`), Article 35 (`clm-gdpr-chapter-iv-duties`); «before high-risk processing» is the glossary's definition of a DPIA (`gl-dpia`, «mandatory before high-risk processing begins», R3); the articles last |
| `part-2.li2` **optional** | The `[one-stop-shop]` concentrated cross-border enforcement in Ireland: roughly 57% of all fine value, and 8 of the 10 largest fines still standing (Art. 56). | the same five claims as now; `[one-stop-shop]` is a glossary marker, `<button class="gloss" data-term="one-stop-shop">` (R3); «(Art. 56)» moves to the end (R2) |
| `part-2.li3` | Announced ≠ collected: Ireland’s regulator has collected on the order of €20m of more than €4bn levied. According to Alliance Risk, as reported in the press, roughly 40% of announced fine value is annulled or contested. | the same three claims as now; «the DPC» becomes «Ireland’s regulator» (`data/institutions.json`: «Data Protection Commission (Ireland)»), so no unexplained acronym is left in the thread; one sentence of 37 words becomes two of 17 and 19; **R2 is still not met** — the bullet is 36 words (§6.4) |
| `part-2.p2` | Ireland’s data-protection regulator has levied more than EUR 4 billion in fines and collected on the order of EUR 20 million. Fines generally do not become payable until a court confirms them. The law behind those fines is the General Data Protection Regulation (GDPR, Regulation (EU) 2016/679). Every other instrument in the rulebook either builds on it, carves an exception from it, or has to be reconciled with it. Judging whether anything else in the rulebook will work requires understanding how the GDPR has been enforced, and where that enforcement has fallen short. | `data-claim` gains `clm-dpc-collected` (the two figures and «because fines generally do not become payable until confirmed by a court», in its statement) and `clm-dpc-cumulative-fines` (the DPC's total is «GDPR fine value») beside `clm-gdpr-gravitational-centre`; `data-prose="prose:synthesis"` kept; **«the oldest instrument here» dropped** (§6.4); the last sentence unchanged |
| `part-2.p5`, opening | For most organisations, GDPR compliance comes down to four durable artefacts. They are a processing inventory that is actually maintained, a defensible lawful-basis analysis for each processing purpose, a rights-request workflow that meets the one-month deadline, and a breach-response process capable of a 72-hour notification decision. *(the rest unchanged, from «The enforcement data shows»)* | the same three claims as now, none of which states the four artefacts (§6.4); one sentence of 42 words becomes two of 11 and 35 (R4: none over 40); the list stays in its sentence, where a `<ul>` would cost a key per item (R5 as amended) |
| `part-2.p6`, opening | Under the one-stop-shop (Article 56), the supervisory authority of the controller’s main establishment takes the lead in cross-border cases, with cooperation (Article 60) and dispute resolution by the EDPB (Article 65) behind it. *(the rest unchanged, from «Because Meta, Google»)* | the same eight claims as now; `clm-one-stop-shop`'s statement with the articles in brackets (R7); replaces «Article 56 gives the supervisory authority of the controller’s main establishment the lead role in cross-border cases, with Article 60 cooperation and Article 65 EDPB dispute resolution behind it.» |

### 6.3 Part III, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-3.p1` dek | The four-tier pyramid · notice-and-action, systemic risk and researcher access · the enforcement record · three serious objections | not registered, as now (a dek); «Articles 16, 34-35 and 40» becomes the three provisions in words, from the three `h4` headings (`part-3.h41` to `h43`, R7); **«four serious objections» becomes «three»**, as the box it names has been headed since 21 Oct 2026 (`part-3.h45`, §3.4); the dek in both homes |
| `part-3.li1` **optional** | Obligations stack in four tiers, from all intermediaries up to `[VLOPs]`/`[VLOSEs]` (45m+ monthly EU users). | the same two claims as now; `[VLOPs]` and `[VLOSEs]` are glossary markers, `data-term="vlop"` and `"vlose"` (R3); the words unchanged |
| `part-3.li2` | A compliant notice of illegal content exposes a hosting provider to liability; removing too much carries no equivalent liability. The incentive is to over-remove (Art. 16(3)). | `clm-art-16-over-removal-incentive`, as now, `data-prose="prose:critique"` kept; **«over-removal does not» becomes «carries no equivalent liability», the claim's words since audit T-15** (§6.4); «of illegal content» from `part-3.p4`, which carries the same claim («identify the illegality»); the article last |
| `part-3.li3` | The largest platforms and search engines must assess and reduce the `[systemic risks]` they create: a deliberately open duty, the DSA’s most consequential and most contested provision (Arts 34–35). | `clm-art-34-open-concept`, as now, with `clm-dsa-art-34-risk-assessment` («very large online platforms and search engines … identify, analyse and assess systemic risks») and `clm-dsa-art-35-mitigation` («mitigation measures») added; `[systemic risks]` is a glossary marker, `data-term="dsa-art-34"` (R3); «most consequential and most contested» kept word for word (§6.4); the articles last |
| `part-3.li4` | Researcher access to platform data is underperforming in practice: a documented playbook of available refusals (Art. 40). | `clm-art-40-underperforming`, as now; the article last |
| `part-3.li5` | *text unchanged* | `clm-aliexpress-fine` added to `data-claim` beside `clm-dsa-enforcement-escalation` (§8, «W3.2»): a registration only; the key keeps its translations |
| `part-3.p2` | In December 2025 the Commission fined X EUR 120 million for deceptive design in its paid blue checkmark, a non-functional ad repository and obstruction of researchers’ access to data. It called this the first non-compliance decision under the Digital Services Act (DSA, Regulation (EU) 2022/2065); X has appealed. The DSA replaced the liability core of the 2000 e-Commerce Directive with a graduated due-diligence regime. It is the instrument that most clearly shows what the EU rulebook is trying to do: govern the design of systems rather than adjudicate individual pieces of content. It is also the one under the heaviest political fire. | `data-claim` gains `clm-x-fine` (amount, date, the three grounds, «the Commission describes it as the first non-compliance decision under the DSA») beside `clm-dsa-replaced-ecd-liability`; `data-record` gains `enf-x-ec-2025` (`appeal:pending`, T-114/26, T-120/26, T-121/26, the Court's register read on 27 Sep 2026); `data-prose="prose:synthesis"` kept; the last three sentences unchanged but for «The DSA» for «Regulation (EU) 2022/2065» (§6.4) |
| `part-3.p4`, opening | Hosting providers must operate electronic notice mechanisms that facilitate sufficiently precise and adequately substantiated notices (Article 16). The critical paragraph is 16(3): *(the rest unchanged, from «a compliant notice gives rise to actual knowledge»)* | `clm-art-16-over-removal-incentive`, as now; replaces «Article 16 requires hosting providers to operate electronic notice mechanisms facilitating sufficiently precise and adequately substantiated notices. Its critical paragraph is 16(3):» (R7) |

### 6.4 What the draft takes out, and what it keeps (R10)

- **For the author to decide — statements no claim and no record states:**
  - **Part I, kept:** the second sentence of `part-1.li3` («Almost every criticism in this brief traces back to one of them») and the
    synthesis of `part-1.p2` («a handful of moves», «a reader who recognises them can predict most of the detail», the criticism sentence),
    word for word or nearly, because they are the Part's argument (R9).
  - **Part II, dropped:** «the oldest instrument here» (`part-2.p2`), a ranking no claim states, which holds of the core instruments but not
    of the data as a whole (§2.4). Restoring it restores it as it was.
  - **Part II, kept:** the four artefacts of `part-2.p5`, with «the one-month deadline» and «a 72-hour notification decision» — two
    time limits that no claim in the paragraph states; the draft splits the sentence and changes no word of the list but «per» → «for each».
    They are a finding for the evidence work, not for a rewrite.
  - **Part III, kept:** «most consequential and most contested» (`part-3.li3`), which no claim states and the glossary says with
    «arguably»; «It is the instrument that most clearly shows what the EU rulebook is trying to do» and «the heaviest political fire»
    (`part-3.p2`). If the author prefers the glossary's hedge, `part-3.li3` reads «…a deliberately open duty, arguably the DSA’s most
    consequential and most contested provision (Arts 34–35)» (30 words, one over R2).
- **Corrected towards the claim or the record:** `part-3.li2` said «over-removal does not» trigger liability; its claim, qualified on 26 Sep
  2026, says «no equivalent liability», and the draft says so. `part-3.p1` said «four serious objections»; the box has three.
- **Added to the first layer, from claims or records that were not attached:** the DPC's reason for the gap — fines are not payable until a
  court confirms them (`part-2.p2`, `clm-dpc-collected`'s statement); X's fine, its three grounds and its appeal (`part-3.p2`, `clm-x-fine`,
  `enf-x-ec-2025`); the Data Act's and the AI Act's reach (`part-1.p2`); what Articles 34 and 35 require (`part-3.li3`).
- **Kept, each caveat of the passages rewritten:** «almost» the entire rulebook (`part-1.li1`); «Almost every criticism» (`part-1.li3`);
  «on the order of», «more than», «According to Alliance Risk, as reported in the press» and «annulled **or contested**» (`part-2.li3`), with
  Alliance Risk still in the thread, where the decision of 21 Oct 2026 placed it; «generally» (`part-2.p2`); «For most organisations»
  (`part-2.p5`); «no equivalent liability» (`part-3.li2`); «deliberately» (`part-3.li3`); «It called this the first» — the Commission's
  description, not the site's — and «X has appealed» (`part-3.p2`); «in practice» (`part-3.li4`). `prose:critique` and `prose:synthesis`
  stay on every element that had one.
- **Made less specific:** `part-1.li3`'s «detail left to codes» for «co-regulation through codes»: the draft drops «co-regulation», the
  idea that industry writes part of the rules; `part-1.p9` keeps it. `part-1.p2`'s «cloud software» is an instance of the Data Act's «data
  processing services», as the claim's note calls the body's «SaaS». `part-1.li1` drops «digital» from «the entire digital rulebook»
  («the rulebook» throughout the brief).
- **Not met, and why:** `part-2.li3` stays over R2's 30 words (36): it carries two facts, each with its caveat, and the Alliance Risk
  figure is in the thread by the decision of 21 Oct 2026. Moving that figure to the box alone would bring the bullet to 17 words, and is
  the author's to decide, not a rewrite's.
- **No scale was given to any number** (R6): no claim of the three Parts compares EUR 4 billion, EUR 120 million or 45 million users with
  anything.
- **Found, not changed:** `part-1.li2`'s five slots are the table's, not its claim's (§1.4); `part-2.li2` gives the 57% without the
  «announced» caveat `part-2.p6` attaches to it; `part-2.li4`'s quotation marks open at «interpreted», where the claim quotes «law of
  everything», and the bullet names neither ICLE nor Purtova (the box names ICLE); `part-2.p3`'s Article 6 parenthesis holds five commas
  (R5); `part-1.p3` (57), `part-1.p8` (43), `part-2.p7` (46) and `part-3.p6` (53) are over 40 words, inside paragraphs no opening reaches.

### 6.5 The rules, checked against the draft

| Rule | Part I | Part II | Part III |
|---|---|---|---|
| R1 · a case first | yes: a company outside the EU selling cloud software; the first sentence names no article and no category, its abbreviation «EU», and «the EU’s Data Act» as the law it falls under | yes: Ireland's regulator, its fines and what it collected; the first sentence names no article, no acronym («EUR» is the currency) and no category | yes: X's fine; the first sentence names no article and no category, and no abbreviation but the currency |
| R2 · bullets under 30 words, article last | yes: 29 · 17 · 29 · 13; «(Art. 114 TFEU)» last | **in part**: 29 · 24 · **36** · 26; every article last | yes: 15 · 26 · 29 · 17 · 22; every article last |
| R3 · a term explained, or a marker placed | **in part**: Article 114 rendered as «the EU’s power to harmonise the internal market»; the four choices in words; **not explained** (no glossary entry, no defining claim): TFEU, internal market, GDPR, regulated actor, protected party, risk logic, penalty ceiling, capacity-ambition gap, Data Act, AI Act | **in part**: GDPR spelled out in the first paragraph; DPIA from the glossary's definition; the DPC as «Ireland’s regulator»; a marker on one-stop-shop (optional); **not explained**: lawful (bases), Alliance Risk, Digital Omnibus, GDPR in the thread | **in part**: markers on VLOPs and VLOSEs (optional) and on systemic risks; notice-and-action, open texture and Arts 34–35 in words; DSA spelled out in the first paragraph; **not explained**: intermediaries, preliminary findings, e-Commerce Directive, due-diligence regime, DSA in the thread |
| R4 · layer 1 none over 30; layers 1–2 average ≤ 20, none over 40 | **in part**: layer 1 none over 30; the Part averages 18.4; `part-1.p3` (57) and `part-1.p8` (43) not drafted | **in part**: layer 1 none over 30; the Part averages 19.6, under 20 for the first time; `part-2.p7` (46) not drafted | **in part**: layer 1 none over 30; the Part averages 19.6; `part-3.p6` (53) not drafted |
| R5 · lists of more than four as lists | yes | **no**: `part-2.p5`'s four artefacts stay in their sentence (four items, R5 as amended); `part-2.p3`'s parenthesis not drafted | yes |
| R6 · no invented scale | yes | yes | yes |
| R7 · rules in words, articles in brackets | yes | yes, in layer 1 and the openings drafted; `part-2.p3`'s second sentence and the rest of the paragraph still open with articles (not drafted) | yes, in the dek, the bullets and `part-3.p4`'s opening; `part-3.p5` and `p7` still open with articles (not drafted) |
| R8 · method after substance | not applicable | not applicable | not applicable |
| R9 · the voice | the author's to judge: «grammar», «a handful of moves», «a capacity-ambition gap» kept | the author's to judge: «Announced ≠ collected», «the gravitational centre» (title) kept | the author's to judge: «the heaviest political fire», «a documented playbook of available refusals» kept |
| R10 · nothing a claim asserts changes | yes, by §6.4 | yes, by §6.4, with one unregistered statement dropped | yes, by §6.4, with one bullet brought back to its claim |

### 6.6 The measure of §4, on the draft

On a copy of the repository with the draft applied, outside it (a scratch worktree; not kept), the optional edits included; none of
them changes a word count:

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part I, before | 46 | 18.6 | 5 (11%) | 2 | 1284 · 6 |
| Part I, the draft | 49 | 18.4 | 5 (10%) | 2 | 1330 · 6 |
| Part I's first layer, before → the draft | 10 → 13 | 17.3 → 16.8 | 0 → 0 | 0 → 0 | 173 → 219 words |
| Part II, before | 42 | 20.5 | 7 (17%) | 2 | 1495 · 7 |
| Part II, the draft | 47 | 19.6 | 7 (15%) | 1 | 1554 · 7 |
| Part II's first layer, before → the draft | 8 → 12 | 21.9 → 18.8 | 1 → 0 | 0 → 0 | 175 → 226 words |
| Part III, before | 38 | 18.8 | 5 (13%) | 1 | 1699 · 7 |
| Part III, the draft | 40 | 19.6 | 5 (13%) | 1 | 1772 · **8** |
| Part III's first layer, before → the draft | 10 → 12 | 15.7 → 19.1 | 0 → 0 | 0 → 0 | 157 → 229 words |
| The whole brief | 401 → 411 | 20.8 → 20.7 | 66 → 66 | 23 → 22 | |

**All three Parts are longer**: Part I by 46 words, Part II by 59, Part III by 73, because each first paragraph now opens with a case
before the structure. **Part III's reading time goes from 7 to 8 minutes** (1772 words at 230 a minute is 7.7): `node tools/reading-time.mjs
--write` sets every copy, including the numeral in the eyebrow `part-3.span1` in it, fr and es, which is not a translation and is not
declared superseded, but whose recorded Italian review reads as stale until the author records it again. Part III's first layer is
longer per sentence than before (15.7 → 19.1), because its bullets now say in words what an article number said. Part II's average
falls under R4's 20. On that copy, with the reading times written and the footer regenerated: `tools/evidence-audit.mjs --as-of 2026-12-12`
0 errors, 11 warnings, the only line changed being the prose coverage (one passage, `part-1.p2`, registered where it was classified: 147
registered, 22 classified, 0 unclassified); `validate` 0 errors; `design-qa`, `i18n-audit`, `seo-audit` 0 · 0. **Nothing here says the draft
is clearer** (§8, «Block W: the comprehension test's readers»).

## 7 · After W3.4: applied and measured (W3.5)

**Applied on 12 Dec 2026** as drafted, the optional edits included (§8, «W3.4: the drafts of Parts I, II and III applied»): §6.1, §6.2 and
§6.3 word for word in `index.html`, «the oldest instrument here» dropped, «most consequential and most contested» kept without «arguably»;
Part III's dek in `data/brief.json`; `part-1.li1`, `li3`, `p2`, `part-2.li1`, `li2`, `li3`, `p2`, `p5`, `p6` and `part-3.p1`, `li1`, `li2`,
`li3`, `li4`, `p2`, `p4` withdrawn from `i18n/{it,fr,es}.json` and declared `superseded` (36 keys in it and fr, 44 in es), so the three
editions show the English for those strings, marked; `clm-aliexpress-fine` attached to `part-3.li5`; the reading times derived again — Part
III from 7 to 8 minutes, in the eyebrow `part-3.span1` of every edition too; the editions regenerated. The tests A7 and A8 of
`tools/selftest.mjs` give the withdrawn Italian keys a placeholder in their scratch copies (§8, «W3.4: the tests A7 and A8 and the sixteen
withdrawn Italian keys of Parts I, II and III»).

**Measured on the page as applied**, by the method of §4 — the figures of §6.6:

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part I, before → after | 46 → 49 | 18.6 → 18.4 | 5 (11%) → 5 (10%) | 2 → 2 | 1284 → 1330 · 6 |
| Part II, before → after | 42 → 47 | 20.5 → 19.6 | 7 (17%) → 7 (15%) | 2 → 1 | 1495 → 1554 · 7 |
| Part III, before → after | 38 → 40 | 18.8 → 19.6 | 5 (13%) → 5 (13%) | 1 → 1 | 1699 → 1772 · 7 → 8 |
| The whole brief, before → after | 401 → 411 | 20.8 → 20.7 | 66 (16%) → 66 (16%) | 23 → 22 | |

**Every Part, after W3** (the same method; the boxes, tables and captions are not counted, so Parts VI and VII, whose substance is mostly in
boxes and tables, show few sentences). Parts V and X measure 21.3 and 16.6 on this run where W2's notes §8 say 21.4 and 16.7, as Part IV's
24.6 against 24.7 (§4): the reconstruction rounds a tenth differently, and nothing rests on it.

| Part | Sentences | Words per sentence | Over 30 | Over 40 | Rewritten |
|---|---:|---:|---:|---:|---|
| I · the architecture | 49 | 18.4 | 5 (10%) | 2 | W3 |
| II · GDPR | 47 | 19.6 | 7 (15%) | 1 | W3 |
| III · DSA | 40 | 19.6 | 5 (13%) | 1 | W3 |
| IV · DMA | 49 | 24.6 | 12 (24%) | 5 | W2 |
| V · AI Act | 58 | 21.3 | 13 (22%) | 2 | W1 |
| VI · Data Act | 15 | 18.8 | 1 (7%) | 1 | no |
| VII · the cyber layer | 11 | 20.9 | 1 (9%) | 1 | no |
| VIII · Digital Omnibus | 29 | 25.5 | 9 (31%) | 3 | W2 |
| IX · synthesis | 21 | 18.4 | 2 (10%) | 1 | no |
| X · innovation | 27 | 16.6 | 1 (4%) | 1 | no |
| XI · assessment | 23 | 21.1 | 4 (17%) | 1 | no |
| Annex B · method | 42 | 21.1 | 6 (14%) | 3 | no |

**What W3 did that W1 and W2 did not.** It found less to correct, and corrected it in more places: sixteen keys over three Parts, against
eight for one Part (W1) and twelve for two (W2), because the work was R1, R2, R3 and R7 — a case first, articles last, terms in words —
which touches most bullets without shortening them. Two Parts now average under R4's 20 (I and II, with III at 19.6), none of them a Part
W1 or W2 rewrote. It found two statements no longer true of the page they sit on — the dek's «four serious objections» and a bullet stronger
than its claim — and both were corrected towards the record. It lengthened every Part (46, 59 and 73 words) and moved one reading time.

**The sessions after W3** (the estimate «redone from the results of W1–W3», the prompt's W3.5; decided in §8, «W3.5: the sessions after
W3, and W4's prompt»): six units remain — Parts VI, VII, IX, X, XI and Annex B — at 16.6 to 21.1 words a sentence, all lighter than the
six rewritten. **About two more sessions**: W4 on Parts VII, IX and X (`docs/prompts/w-4-parts-vii-ix-x.md`); W5 on Part VI, after Track
M's `data-act` session (12 Jan 2027), Part XI and Annex B, which is the author's own text (rewritten on 24 Oct 2026, in Italian first) and
so a rewrite the author may prefer to make or to leave. Five W sessions in all, the top of `docs/POST-V2.md`'s «da tre a cinque»,
as W2.5 estimated. The cost to read alongside it: 36 Italian and French strings and 44 Spanish now show the English, and none can be
reviewed until it is translated.

**What W3 does not establish.** That the new first layers are easier to understand: no reader has read either version, and §5's questions
wait for readers. That a case first suits a Part about architecture: Part I's case (a company outside the EU) illustrates one of four
design choices, not the legal basis the Part leads with, and the author chose it from a draft that offered no other. That any statement of
Parts I, II or III is true: nothing was re-read from a legal text, and the claims say what was checked and when — two of the states the first
layers now carry (X's appeal, read in the Court's register on 27 Sep 2026; AliExpress's fine as the largest, recomputed from the records)
are live and are Track M's to re-verify, not this session's.

## 8 · What these notes do not establish

That any sentence of §1, §2 or §3 is true: the claims say what was checked and when, and nothing was re-read here. That the first layers
were hard to understand: §4 measures length, and the comprehension test is the measure, not yet taken. That §1.1, §2.1 and §3.1 are exactly
what a reader sees in every edition: they are the English; the Italian, French and Spanish editions translate the same keys. That the
glossary's definitions placed as markers are right: they are the glossary's, read and not checked here.
