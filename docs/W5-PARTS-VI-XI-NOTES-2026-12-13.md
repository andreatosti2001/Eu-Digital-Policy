# W5, the writing of Part XI — the reading notes of 13 Dec 2026

**Lifecycle:** closed · **Authority:** canonical · **Home of:** Part XI's first layer and section openings as they stood before W5, word for word; the claims each first-layer sentence rests on; the measure of `docs/WRITING-STYLE.md` §2 re-run; the three questions of the comprehension test for Part XI; the session's draft, and the measure after · **Closed by:** «Final checkpoint of W5, the writing of Part XI» · **Catalogue:** `docs/README.md`

**Session:** W5 (`docs/prompts/w-5-parts-vi-xi-annex-b.md`), on `claude/admiring-wright-ae90cm`, from `main` `1c68f0b`; its decisions are the
§8 rows of 13 Dec 2026 in `docs/ROADMAP-v2.md` from «The scope of W5, the writing of Part XI» on. **Part XI only**: Part VI waits for the
closure of Track M's `data-act` session, and no session rewrites Annex B (§8, «The scope of W5»). **Nothing here was read from a legal
text.** What a sentence rests on is read from `data/claims.json`, `data/enforcement.json`, `data/instruments.json`, `data/glossary.json` and
the `data-claim`, `data-record` and `data-prose` attributes of `index.html` at `1c68f0b`. These notes are the «before» of a comprehension
test that has not been run (§8, «Block W: the comprehension test's readers»): once W5.4 changes the text, this is the one place outside git
where the old first layer can be read as a reader read it.

The method is W4's (`docs/W4-PARTS-VII-IX-X-NOTES-2026-12-12.md` §1–§5). «Carried» means the element's `data-claim` or `data-record` names
it; «not registered» means nothing the element carries states that part of the sentence; a claim or record elsewhere that states it is named
as **not attached**, which is a finding for W5.3 and not a registration. Types are the claims' `type`; nothing in these tables was checked against a
legal text. A bullet's length is counted whole, as R2 counts it; a sentence's, as R4 and §2 count it.

## 1 · Part XI (the assessment)

The title and the dek have a second home, `data/brief.json` `parts[10]` (`title`, `dek`), identical to the markup at `1c68f0b`.

### 1.1 As a reader reads it

- **Eyebrow** (`part-11.span1`): Part XI · 4 min · 0 mechanics · 1 critique · 1 synthesis
- **Title** (`part-11.h21`): Assessment: does the EU do what it claims, and does it restrain the state?
- **Dek** (`part-11.p1`): A scorecard against its own claims · the competence ceiling · the Hungary test · the counterweights
- **Chips** (`part-11.span2`, `part-11.span3`): Art. 4(2) TEU: national security carve-out · 0 infringement actions on the Hungary case
- **Essential thread · read this first** (`part-11.span4`):
  - (`part-11.li1`) Scorecard: strong on norm-setting, moderate on forcing behavioural change, weak on timely and collectible enforcement.
  - (`part-11.li2`) The sharpest finding: this body of law restrains corporate power far more effectively than it restrains state power, because Art. 4(2) TEU keeps national security outside Union competence.
  - (`part-11.li3`) The Hungary case (documented biometric surveillance; no infringement decision in the Commission’s packages as of 21 October 2026) is presented as the decisive test of that asymmetry.
  - (`part-11.li4`) Real counterweights exist: Charter-based CJEU case law on surveillance, Art. 5 prohibitions that bind states too, and an EDPS that has publicly opposed the Commission's own proposals.
- **First paragraph** (`part-11.p2`): Two questions, deliberately kept apart because they have different answers. First: measured against its own stated objectives, is the rulebook working? Second: does this body of law constrain state power over citizens, or build the infrastructure for it?

### 1.2 The markup, as in `index.html` at `1c68f0b`

Three excerpts, each a byte-for-byte substring of the file; between them, only the opening of `<div class="part-body reveal-group">`.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">XI</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-11.span1">Part XI · 4 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">1</span> critique · <span data-count="synth">1</span> synthesis</span>
<h2 data-i18n="part-11.h21">Assessment: does the EU do what it claims, and does it restrain the state?</h2>
<p class="part-dek" data-i18n="part-11.p1">A scorecard against its own claims · the competence ceiling · the Hungary test · the counterweights</p>
<div class="statrow"><span class="chip" data-i18n="part-11.span2">Art. 4(2) TEU: national security carve-out</span><span class="chip" data-i18n="part-11.span3">0 infringement actions on the Hungary case</span></div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-11.span4">Essential thread · read this first</span><ul><li data-i18n="part-11.li1" data-prose="prose:synthesis">Scorecard: strong on norm-setting, moderate on forcing behavioural change, weak on timely and collectible enforcement.</li><li data-i18n="part-11.li2" data-claim="clm-enforcement-asymmetry" data-prose="prose:critique">The sharpest finding: this body of law restrains corporate power far more effectively than it restrains state power, because Art. 4(2) TEU keeps national security outside Union competence.</li><li data-i18n="part-11.li3" data-claim="clm-hungary-no-infringement">The Hungary case (documented biometric surveillance; no infringement decision in the Commission’s packages as of 21 October 2026) is presented as the decisive test of that asymmetry.</li><li data-i18n="part-11.li4" data-claim="clm-edps-supervises-institutions clm-edps-opposes-commission">Real counterweights exist: Charter-based CJEU case law on surveillance, Art. 5 prohibitions that bind states too, and an EDPS that has publicly opposed the Commission's own proposals.</li></ul></aside>
```

```html
<p data-i18n="part-11.p2" data-prose="prose:signpost">Two questions, deliberately kept apart because they have different answers. First: measured against its own stated objectives, is the rulebook working? Second: does this body of law constrain state power over citizens, or build the infrastructure for it?</p>
```

### 1.3 The section openings, as they stand

Part XI's three `h3` sections, each with the paragraph that opens it, kept whole. After the second, a CRITIQUE box («The Hungary test, and
why it matters more than any fine», `part-11.div1`); after the third, a SYNTHESIS box («The assessment, stated plainly», `part-11.div2`).
Both are layer 3, and neither is read here beyond what §1.4 cites.

```html
<h3 data-i18n="part-11.h31" id="part-one-a-scorecard-against-the-eu-s-ow">Part one: a scorecard against the EU's own claims</h3>
```

```html
<p data-i18n="part-11.p3" data-prose="prose:critique">The pattern is consistent. The EU is very good at defining obligations and establishing norms that travel internationally, moderately good at forcing behavioural change in large firms, and poor at timely, final, collectible enforcement. It systematically over-promises on speed and under-resources supervision. That is a real critique, but it concerns execution rather than sincerity: there is no serious evidence that the stated objectives are pretextual.</p>
```

```html
<h3 data-i18n="part-11.h32" id="part-two-the-vertical-question-companies">Part two: the vertical question, companies versus states</h3>
```

```html
<p data-i18n="part-11.p4" data-claim="clm-art-4-2-teu-carve-out clm-ai-act-national-security-exclusion clm-privacy-international-national-security">Here the picture changes sharply. Almost every instrument in this brief regulates private power. The constraints on public power are thinner, and thinnest exactly where the stakes are highest. Article 4(2) TEU reserves national security to the Member States, and the AI Act does not apply to AI systems placed on the market, put into service or used exclusively for military, defence or national security purposes (Art. 2(3)). The Court of Justice has, however, refused to let a national-security purpose take outside EU law national legislation requiring providers to forward communications data to intelligence agencies (Privacy International, C-623/17), which limits how far the carve-out can stretch. CDT’s analysis identifies the specific danger. The AI Act defines law enforcement broadly enough to overlap with national security, so an authority can potentially escape the real-time biometric identification restrictions by invoking national security alone.</p>
```

```html
<h3 data-i18n="part-11.h33" id="the-counterweights-are-real-and-should-n">The counterweights are real, and should not be discounted</h3>
```

```html
<p data-i18n="part-11.p5" data-claim="clm-art-5-binds-states clm-charter-binds-member-states clm-cjeu-digital-rights-ireland clm-cjeu-tele2 clm-cjeu-la-quadrature clm-ep-privacy-defender">The Charter of Fundamental Rights binds Member States when implementing EU law, and the CJEU has repeatedly used it against surveillance measures, most consistently in the data retention line running from Digital Rights Ireland through Tele2 to La Quadrature du Net. The Article 5 prohibitions bind public authorities too: social scoring by government, predictive policing based solely on profiling, and emotion recognition in workplaces and schools are prohibited outright, for states as well as firms. Few comparable jurisdictions have enacted a binding list of this breadth. Independent supervision is structurally entrenched: the EDPS supervises the EU institutions themselves and has publicly opposed the Commission’s own legislative proposals. And, in this brief’s reading, the European Parliament has been among the more consistent institutional defenders of privacy across this period.</p>
```

### 1.4 What each sentence of Part XI's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-11.h21` title | Assessment: does the EU do what it claims, and does it restrain the state? | not registered | a heading; its two questions are `part-11.p2`'s |
| `part-11.p1` dek | A scorecard against its own claims · the competence ceiling · the Hungary test · the counterweights | not registered | a description of the Part, not a statement. **«the competence ceiling» appears nowhere else** in `index.html`, the claims or the glossary; it names what `part-11.li2` and the first chip call Art. 4(2) TEU and the national-security carve-out (R3) |
| `part-11.span2` chip | Art. 4(2) TEU: national security carve-out | not registered (a chip carries no attribute) | what `clm-art-4-2-teu-carve-out` (law) states; an article as the chip's subject (R7) |
| `part-11.span3` chip | 0 infringement actions on the Hungary case | not registered (a chip carries no attribute) | **says more than the claim it restates.** `clm-hungary-no-infringement` (fact; support `partial`) is a dated negative: no infringement **decision** appears in the Commission's monthly packages **from 12 March 2025 to 1 October 2026, checked on 21 October 2026**; the packages carry key decisions only, the register could not be queried, and the note says the negative «cannot be proved by any source and is true only at an instant». The chip gives an undated count of zero, of «actions» rather than decisions. The record `enf-hungary-commission-none` is typed `record-type:inaction` (21 Oct 2026, audit item 11) so that no view counts it as an enforcement record |
| `part-11.li1` | Scorecard: strong on norm-setting, moderate on forcing behavioural change, weak on timely and collectible enforcement. | **no claim**; `data-prose="prose:synthesis"` | the author's synthesis, said again in `part-11.p3` (`prose:critique`, no claim) and in the SYNTHESIS box. **The bullet drops two of `part-11.p3`'s qualifications**: the body is «moderately good at forcing behavioural change **in large firms**», and «poor at timely, **final**, collectible enforcement» (R10: a qualification of a layer-1 statement stays in layer 1). «Final» and «collected» are two of Part IX's three questions (`clm-announced-vs-collected`, not attached) |
| `part-11.li2` | The sharpest finding: | **not registered** | a ranking no claim states (R10: to the author; R9) |
| | this body of law restrains corporate power far more effectively than it restrains state power, | `clm-enforcement-asymmetry` (critique; rests on the brief alone) | carried, in the statement's words; the statement's second half, «on the record available the enforcement asymmetry … is hard to dispute», with the caveat of 21 Oct 2026, is not in the bullet and the bullet does not claim it |
| | because Art. 4(2) TEU keeps national security outside Union competence. | `clm-art-4-2-teu-carve-out` (law), **not attached**; it is one of `clm-enforcement-asymmetry`'s three `premises` | the claim says Art. 4(2) TEU «reserves national security to the Member States: it remains the sole responsibility of each Member State»; **«outside Union competence» goes further**, and `part-11.p4` qualifies it with `clm-privacy-international-national-security`: a national-security purpose does not by itself take national legislation outside EU law, «which limits how far the carve-out can stretch». The causal «because» is the author's, as in the SYNTHESIS box («because Article 4(2) TEU places the most sensitive domain outside Union competence»). The article is inside the sentence, not in parentheses at its end (R2, R7); «Union competence» is not explained (R3) |
| `part-11.li3` | The Hungary case (documented biometric surveillance; | `clm-hungary-biometric-breach` (interpretation), **not attached** | the claim: amendments of March 2025 «extending police use of facial recognition to all infractions» constitute real-time remote biometric identification in breach of the AI Act and the Charter, **according to** four civil-society organisations; its note: «The Hungarian legislation itself has not been retrieved», and the classification is contested (the CRITIQUE box says so). **«Documented» is the bullet's**, and no record here documents the surveillance: what the sources document is the organisations' analysis of the amendments |
| | no infringement decision in the Commission’s packages as of 21 October 2026) | `clm-hungary-no-infringement` (fact; partial) | carried. **«as of 21 October 2026» is the date of the check**, not of the last package: the packages read run to 1 October 2026. «key decisions only» is not said |
| | is presented as the decisive test of that asymmetry. | not registered | the author's («This is the decisive data point», the CRITIQUE box); «is presented» keeps it the brief's reading. The box adds that the test «now has two parts» since the change of government of 2026 — whether the Commission acted, and whether the new government repeals the amendments, which «remained in force». **No claim's statement says this**: it is in the box, in `clm-hungary-no-infringement`'s note and in `enf-hungary-commission-none`'s note. The first layer does not say it |
| `part-11.li4` | Real counterweights exist: | not registered | the third heading's («The counterweights are real») |
| | Charter-based CJEU case law on surveillance, | `clm-charter-binds-member-states`, `clm-cjeu-digital-rights-ireland`, `clm-cjeu-tele2`, `clm-cjeu-la-quadrature` (law), **not attached**; carried by `part-11.p5` | «Charter» and «CJEU» are not explained (R3); no glossary entry for either |
| | Art. 5 prohibitions that bind states too, | `clm-art-5-binds-states` (law), **not attached**; carried by `part-11.p5` | **the bullet does not say which act's Article 5**: the claim's is the AI Act's. An article as the subject of a list item (R2, R7) |
| | and an EDPS that has publicly opposed the Commission's own proposals. | `clm-edps-opposes-commission` (fact), `clm-edps-supervises-institutions` (law) | carried. «EDPS» has a glossary entry, `gl-edps`, and a marker exists (`data-term="edps"`, used in Part VIII); none is placed here (R3) |
| `part-11.p2` | Two questions, deliberately kept apart because they have different answers. First: measured against its own stated objectives, is the rulebook working? Second: does this body of law constrain state power over citizens, or build the infrastructure for it? | **not registered**; `data-prose="prose:signpost"` | a signpost; it opens with the Part's structure, not a case (R1) |

**What a rewrite inherits from this table.** Part XI is the author's assessment, as the prompt expected: one bullet carries no claim, one
first paragraph is a signpost, and the claim the thread turns on (`clm-enforcement-asymmetry`) is a critique resting on the brief itself.
A draft keeps the assessment as it is. What it can correct: a chip that turns a dated not-found into a zero (`part-11.span3`); a bullet that
drops the body's qualifications (`part-11.li1`); a reason given in stronger words than its claim (`part-11.li2`); a description, «documented»,
that no record supports, and a date that is the check's rather than the packages' (`part-11.li3`); an article whose act is not named
(`part-11.li4`); terms not explained; and a first paragraph with no case. The case the Part's claims offer is Hungary's: the amendments of
March 2025 and the organisations' analysis (`clm-hungary-biometric-breach`), and the dated negative (`clm-hungary-no-infringement`), both
carried by the CRITIQUE box, each with its caveat.

## 2 · The measure of `docs/WRITING-STYLE.md` §2, re-run on 13 Dec 2026

By the method of W1's notes §3, as in W4's notes §4 (the `section` elements of class `part` or `annex`; every `<p>` and `<li>`, tags
removed, entities decoded, white space collapsed; those of more than four words kept, and the dek; split after a full stop followed by white
space and a capital; words counted at white space), by a scratch script that is not kept. On `1c68f0b` it reproduces W4's measure after W4.4
to the tenth (the whole brief 418 sentences, 20.7, 66 over 30, 22 over 40; W4's notes §7).

| At `1c68f0b` | Sentences | Words per sentence | Over 30 words | Over 40 words |
|---|---:|---:|---:|---:|
| Part XI, all of it | 23 | 21.1 | 4 (17%) | 1 |
| Part XI, the first layer (dek, four bullets, `part-11.p2`) | 7 | 21.7 | 0 | 0 |
| The whole brief | 418 | 20.7 | 66 (16%) | 22 |

Every figure is the prompt's of 12 Dec 2026. **Reading time** (`node tools/reading-time.mjs`): Part XI 1029 words, 4 minutes; every stored
copy matches the derivation. The measure counts 486 of them; the rest are the two boxes (`div`), which it does not count. The first layer is
152 words. `part-11.p2`'s two questions are one sentence by the method (28 words), because they end in question marks.

The sentences over 30 words, by element: `part-11.p4` 39 · 38; `part-11.p5` **41** · 34.

**Against the rules, before any draft:**

- **R4 · sentence length.** The first layer has no sentence over 30. Layers 1 and 2 average 21.1, where R4 asks 20 or fewer. One sentence
  is over 40, where R4 allows none, and **it opens a section**: `part-11.p5`'s first («The Charter of Fundamental Rights binds Member
  States when implementing EU law, and the CJEU has repeatedly used it…», 41). The two of `part-11.p4` are over 30 and under 40, the
  fourth and fifth sentences of a paragraph that opens «Here the picture changes sharply.»
- **R2 · bullets under 30 words, an article only last and in parentheses.** By length, counted whole: 15 · 28 · 27 · 27; none over. By
  article: `part-11.li2` has «Art. 4(2) TEU» inside its last clause, and `part-11.li4` «Art. 5» as the subject of a list item.
- **R1 · a case first.** The first paragraph opens with the Part's structure («Two questions…»). It passes the mechanical check (no
  article, acronym or category), as Parts IX and X did before W4, and opens with no case.
- **R7 · rules in words, articles in brackets.** In layer 1: `part-11.li2`, `part-11.li4` and the first chip. In the openings of layer 2:
  none of the three sections opens with an article («The pattern is consistent.», «Here the picture changes sharply.», «The Charter of
  Fundamental Rights binds…»); `part-11.p4`'s fourth sentence does («Article 4(2) TEU reserves…»), inside the paragraph.
- **R5 · lists of more than four as lists.** No parenthesis in layers 1–2 holds more than four commas.
- **R6 · a scale from a source.** The one number in layer 1 is the chip's «0», and §1.4 finds it wrong, not unscaled. The box's «hundreds
  of millions of euros» is layer 3.

**The terms layer 1 uses, against the glossary (R3).** `data/glossary.json` has an entry, and so a marker, for **EDPS** (`gl-edps`) only. It
has none for: Art. 4(2) TEU, Union competence, the competence ceiling, national security carve-out, infringement decision or action, the
Commission's packages, biometric surveillance, Charter, CJEU, case law, Art. 5 prohibitions, norm-setting, behavioural change. Under R3 as
amended such a term is explained from a claim that defines it, or stays unexplained and is reported. `clm-art-4-2-teu-carve-out` says what
Art. 4(2) TEU does («reserves national security to the Member States»); `clm-charter-binds-member-states` says whom the Charter binds;
`clm-art-5-binds-states` names three of the AI Act's Article 5 prohibitions; the case-law claims name «the Court of Justice», which «CJEU»
abbreviates; `clm-hungary-no-infringement` says what the packages are («the Commission's monthly infringement packages»).

**What the measure says W5 has to do.** Little to shorten, as the prompt expected: no first-layer sentence is over 30 and no bullet over
R2's length. The work is R1 in the first paragraph; R4 in one section opening (`part-11.p5`, 41); R2 and R7 in two bullets; R3 throughout;
and **five first-layer statements that say other than, or more than, what they rest on** — the chip's «0» (`part-11.span3`), the dropped
qualifications of `part-11.li1`, «outside Union competence» in `part-11.li2`, «documented» and the date in `part-11.li3`, and the unnamed
act of `part-11.li4`. Part XI has something to correct, so it is not reported as needing no rewrite; how little the draft changes is §4's to
show.

## 3 · The three questions of the comprehension test (W5.2)

Written by the session from the first layer of §1.1 and approved by the author on 13 Dec 2026 (§8, «W5.2: the three questions of the
comprehension test for Part XI»), in the words shown to the author. Asked of both groups, the same words, with no time limit and no help
(`docs/WRITING-STYLE.md` §4, step 2). Each answer rests on one claim the Part registers; the scoring rule says what counts as right, so
that the person who runs the test does not decide it after reading the answers.

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it finds | Does EU digital law restrain companies or governments more effectively? | Companies, far more than governments. | `clm-enforcement-asymmetry` (critique) | says companies, or corporate power |
| Q2 · a date that matters | Has the Commission taken an infringement decision against Hungary over its 2025 facial-recognition law? | None appears in its monthly infringement packages up to 1 October 2026. | `clm-hungary-no-infringement` (fact; partial) | says no, or none found |
| Q3 · what still checks the state | Name one check on state power that EU law does provide. | The Court of Justice's rulings under the Charter against surveillance; the AI Act's prohibitions, which bind states too; or the EDPS, which has publicly opposed the Commission's own proposals. | `clm-edps-opposes-commission` (fact); `clm-art-5-binds-states`, `clm-charter-binds-member-states` (law) | names any one of the three |

Part XI names no group a rule affects, so its Q1 asks what it finds, as Part IX's did. Q2's answer is a dated negative, and its scoring
counts «no» as right because that is what the first layer says; it does not make the negative more than the claim's partial support.
**Q3 rests in part on claims the current first layer states without carrying**: `part-11.li4` carries only the two EDPS claims, so a
reader of the current text who names the EDPS is right on what the bullet registers, and one who names the courts or the Article 5
prohibitions is right on what it states (§1.4).

**The test is not run** (§8, «Block W: the comprehension test's readers»: not decided). The «before» group reads §1.1 of these notes,
without the body of the Part.

## 4 · The draft (W5.3), shown to the author

Written by the session on 13 Dec 2026 from the claims and records of §1.4, held to R1–R10 of `docs/WRITING-STYLE.md` as amended (§8,
«W1.5: the verdict on R1–R10»), **only where §2 found something to correct**. **It is not in `index.html` or `data/brief.json`**, and no
`EditorialProposal` carries it; what reaches the page is only what the author edits and approves, in a row of §8 (W5.4). One edit is
marked **optional**: it corrects R3 only, and costs a translation key in three locales and the dek's second home. One is marked
**offered**: the chip is outside what the prompt asks a draft to reach (dek, thread, first paragraph, section openings), and is offered
because it says more than its claim. One sentence of the first paragraph is marked **for the author**: no claim's statement says it.

**Not rewritten**: the title, the eyebrow (its numeral is derived) and the first chip; the openings of the first two sections
(`part-11.p3` «The pattern is consistent.» and `part-11.p4` «Here the picture changes sharply.», each its point, no article); everything
after the opening of each section; the two boxes.

### 4.1 Part XI, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-11.p1` dek **optional** | A scorecard against its own claims · the national-security carve-out · the Hungary test · the counterweights | not registered, as now (a dek); «the competence ceiling», a term used nowhere else, becomes the first chip's «national-security carve-out» (R3); the dek in both homes |
| `part-11.span3` chip **offered** | No infringement decision found on Hungary, to 1 Oct 2026 | no attribute, as now; **«0 infringement actions» becomes the claim's dated negative**: a decision, not found, to the last package read (`clm-hungary-no-infringement`) (§4.2) |
| `part-11.li1` | Scorecard: strong on norm-setting, moderate on forcing behavioural change in large firms, weak on timely, final and collectible enforcement. | no claim, `data-prose="prose:synthesis"` kept; **«in large firms» and «final» come back from `part-11.p3`** (§4.2); 15 → 19 words |
| `part-11.li2` | The sharpest finding: this body of law restrains corporate power far more effectively than state power, because the Treaty leaves national security to each Member State (Art. 4(2) TEU). | `data-claim` gains `clm-art-4-2-teu-carve-out` beside `clm-enforcement-asymmetry`, `data-prose="prose:critique"` kept; **«keeps national security outside Union competence» becomes the claim's «leaves … to each Member State»** («the sole responsibility of each Member State») (§4.2); the article last, in parentheses (R2, R7); «than it restrains state power» → «than state power»; 28 → 29 words |
| `part-11.li3` | The Hungary case (police facial recognition for all infractions; no infringement decision in the Commission’s packages to 1 October 2026) is presented as the decisive test of that asymmetry. | `data-claim` gains `clm-hungary-biometric-breach` beside `clm-hungary-no-infringement`; **«documented biometric surveillance» becomes what the amendments did, in the claim's words, and «as of 21 October 2026» the last package read** (§4.2); «is presented as» kept; 27 → 29 words |
| `part-11.li4` | Real counterweights exist: the Court of Justice’s Charter rulings against surveillance, AI Act prohibitions that bind states too, and an `[EDPS]` that has publicly opposed the Commission’s own proposals. | `data-claim` gains `clm-charter-binds-member-states`, `clm-cjeu-digital-rights-ireland`, `clm-cjeu-tele2`, `clm-cjeu-la-quadrature` and `clm-art-5-binds-states` beside the two EDPS claims; **«Art. 5 prohibitions» names its act** (R2, R7); «CJEU» written out (R3); `[EDPS]` is a glossary marker, `<button class="gloss" data-term="edps">` (R3); «Charter-based … case law on surveillance» → «Charter rulings against surveillance»; 27 → 29 words |
| `part-11.p2` | In March 2025 Hungary’s Parliament extended police use of facial recognition to all infractions. Four civil-society organisations concluded that this breaches the AI Act’s prohibitions and the Charter; the classification is contested. No infringement decision against Hungary on this basis appears in the Commission’s monthly infringement packages to 1 October 2026, read on 21 October 2026; they list key decisions only. *Hungary’s government has since changed, but the amendments remained in force.* Two questions, deliberately kept apart because they have different answers. First: measured against its own stated objectives, is the rulebook working? Second: does this body of law constrain state power over citizens, or build the infrastructure for it? | `data-claim` gains `clm-hungary-biometric-breach` (the amendments; the organisations' conclusion, «according to» kept as «concluded»; the box's «The classification is contested») and `clm-hungary-no-infringement` (the dated negative, its dates and «key decisions only»); `data-prose="prose:signpost"` kept for the two questions, unchanged. *The italic sentence is **for the author***: it is in the CRITIQUE box, in `clm-hungary-no-infringement`'s note and in `enf-hungary-commission-none`'s note, and in no statement (§4.2) |
| `part-11.p5` (opening) | The Charter of Fundamental Rights binds Member States when implementing EU law. The CJEU has repeatedly used it against surveillance measures, most consistently in the data retention line running from Digital Rights Ireland through Tele2 to La Quadrature du Net. *the rest unchanged* | as now; **the one sentence over 40 in Part XI (41), which opens a section, split at its «and»** (R4): 13 and 28 words; no word changed but «, and the» → «. The» |

### 4.2 What the draft takes out, and what it keeps (R10)

- **For the author to decide — statements no claim and no record states:**
  - **Added:** «Hungary’s government has since changed, but the amendments remained in force» (`part-11.p2`). A case about a live
    situation, told without it, would read as if nothing had moved since 2025; the box says it in more detail («the April 2026 election
    ended Viktor Orbán’s government, Péter Magyar took office on 9 May 2026 … The March 2025 amendments nonetheless remained in force»).
    No claim's statement carries it: the date of the government and the amendments' state are in two notes and in the box. Without it,
    `part-11.p2` is 11 words shorter.
  - **Kept:** «The sharpest finding» (`part-11.li2`), «is presented as the decisive test» (`part-11.li3`), «Real counterweights exist»
    (`part-11.li4`), the whole scorecard (`part-11.li1`, the author's synthesis) and the two questions of `part-11.p2`. The causal
    «because» of `part-11.li2` is the author's, as in the SYNTHESIS box; the draft keeps it and changes only what follows it.
- **Corrected towards the claim or the record:** the chip said «0 infringement actions»; its claim is a dated not-found of decisions in
  key-decision packages, with partial support, and the record behind it is typed `inaction` so that nothing counts it — the draft says what
  was found, and to when. `part-11.li1` dropped «in large firms» and «final» from the body it summarises; the draft restores both.
  `part-11.li2` said Art. 4(2) TEU «keeps national security outside Union competence»; the claim says it «remains the sole responsibility of
  each Member State», and `part-11.p4` records a judgment that limits how far it stretches. `part-11.li3` called the surveillance
  «documented», which nothing retrieved here does (the legislation was not retrieved; what is documented is the organisations' analysis),
  and dated the packages by the check; the draft says what the amendments did and to when the packages run. `part-11.li4` named «Art. 5»
  without its act.
- **Added to the first layer, from claims that were not attached:** the amendments, the organisations' conclusion and its contestation, and
  the dated negative with «key decisions only» (`part-11.p2`, `clm-hungary-biometric-breach`, `clm-hungary-no-infringement`); the reason in
  the treaty's words (`part-11.li2`, `clm-art-4-2-teu-carve-out`); the court rulings and the AI Act's prohibitions, now registered on the
  bullet that states them (`part-11.li4`).
- **Kept, each caveat of the passages rewritten:** «is presented as» (`part-11.li3`); «concluded» — the organisations' reading, not the
  site's — and «the classification is contested» (`part-11.p2`); «appears in», «read on 21 October 2026» and «they list key decisions
  only», which keep the negative dated and partial (`part-11.p2`, and «found» in the offered chip); «publicly» (`part-11.li4`);
  «deliberately kept apart» (`part-11.p2`). `prose:synthesis`, `prose:critique` and `prose:signpost` stay on every element that had one.
- **Made less specific:** `part-11.li3`'s «biometric surveillance» becomes «police facial recognition»; the box keeps «real-time remote
  biometric identification». `part-11.p2` says «the AI Act’s prohibitions» where the claim says Article 5, which the box names; it does not
  say «ban on real-time identification», because the prohibition is for law enforcement and the box explains the real-time/post line.
- **Not explained** (R3, reported): Charter (no glossary entry; `clm-charter-binds-member-states` says whom it binds, not what it is), infringement
  decision and packages (said in words, «monthly infringement packages», from the claim), national-security carve-out (the chip's phrase,
  now also the dek's), norm-setting.
- **No scale was given to any number** (R6): the dates are dates.
- **Found, not changed:** the first chip («Art. 4(2) TEU: national security carve-out») names an article as its subject (R7);
  `part-11.p4` holds two sentences of 39 and 38 words and opens its fourth with «Article 4(2) TEU reserves…» (R7); the Privacy
  International limit on the carve-out stays in the body, not in the thread; the record `enf-hungary-commission-none` still says «No
  infringement proceedings opened» in its `action` field, where its claim was reformulated on 21 Oct 2026 as a dated negative of decisions;
  `clm-enforcement-asymmetry` and `clm-hungary-no-infringement` are time-sensitive and say «re-verify before every publication» — Track M's
  and the author's, not a rewrite's.

### 4.3 The rules, checked against the draft

| Rule | Part XI |
|---|---|
| R1 · a case first | yes: Hungary's Parliament and its amendments; the first sentence names no article, no acronym and no category of the law |
| R2 · bullets under 30 words, article last | yes: 19 · 29 · 29 · 29; «(Art. 4(2) TEU)» last; no other article |
| R3 · a term explained, or a marker placed | **in part**: Art. 4(2) TEU said in words, CJEU written out, the AI Act named, a marker on EDPS, the competence ceiling replaced (optional); **not explained**: Charter, national-security carve-out, norm-setting |
| R4 · layer 1 none over 30; layers 1–2 average ≤ 20, none over 40 | **in part**: layer 1 none over 30; none over 40; the Part averages 20.2 |
| R5 · lists of more than four as lists | yes |
| R6 · no invented scale | yes |
| R7 · rules in words, articles in brackets | yes in layer 1 but the first chip (not drafted); `part-11.p4`'s fourth sentence (not drafted) |
| R8 · method after substance | not applicable |
| R9 · the voice | the author's to judge: «The sharpest finding», «the decisive test», «Real counterweights exist», the scorecard and the two questions kept |
| R10 · nothing a claim asserts changes | yes, by §4.2, with one chip, three bullets and one dropped qualification brought back to their claim or body, and one unregistered sentence put to the author |

### 4.4 The measure of §2, on the draft

On a copy of the repository with the draft applied, outside it (a scratch worktree; not kept), the optional, offered and for-the-author
edits included, the reading times written and the footer regenerated:

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part XI, before → the draft | 23 → 28 | 21.1 → 20.2 | 4 (17%) → 3 (11%) | 1 → 0 | 1029 → 1112 · **4 → 5** |
| Part XI's first layer, before → the draft | 7 → 11 | 21.7 → 21.2 | 0 → 0 | 0 → 0 | 152 → 233 words |
| The whole brief | 418 → 423 | 20.7 → 20.7 | 66 → 65 | 22 → 21 | |

**Part XI is 83 words longer**, almost all of it the case in the first paragraph. **Its reading time goes from 4 to 5 minutes** (1112 words
at 230 a minute is 4.8): `node tools/reading-time.mjs --write` sets every copy, including the numeral in the eyebrow `part-11.span1` in
it, fr and es, whose recorded Italian review then reads as stale until the author records it again. Without the sentence for the author,
1101 words (4.8), still 5 minutes. On that copy: `tools/evidence-audit.mjs --as-of 2026-12-13` 0 errors, 11 warnings, the only line changed being
the prose coverage (`part-11.p2` registered where it was classified: 149 registered, 20 classified, 0 unclassified); `validate` 0 errors ·
7 warnings; `design-qa`, `i18n-audit`, `seo-audit` 0 · 0. **Nothing here says the draft is clearer** (§8, «Block W: the comprehension
test's readers»).

**What W5.4 would cost** (`docs/WRITING-STYLE.md` §5), everything included: eight keys withdrawn from `i18n/{it,fr,es}.json` and declared
`superseded` — `part-11.p1`, `span3`, `li1`, `li2`, `li3`, `li4`, `p2`, `p5` — seven without the optional dek, six without the offered chip
too; `part-11.p5` is the Part's longest key (128 words), withdrawn for one punctuation change; the dek in `data/brief.json`; Part XI's
reading time in every copy.

## 5 · After W5.4: applied and measured (W5.5)

**Applied on 13 Dec 2026** as drafted, the optional dek, the offered chip and the sentence for the author included (§8, «W5.4: the draft
of Part XI applied»): §4.1 word for word in `index.html`, with the glossary marker on EDPS; the dek in `data/brief.json`; `part-11.p1`,
`span3`, `li1`, `li2`, `li3`, `li4`, `p2` and `p5` withdrawn from `i18n/{it,fr,es}.json` and declared `superseded` (56 keys in it and fr,
64 in es), so the three editions show the English for those strings, marked; `clm-art-4-2-teu-carve-out` attached to `part-11.li2`,
`clm-hungary-biometric-breach` to `part-11.li3`, the Charter, case-law and Article 5 claims to `part-11.li4`, the two Hungary claims to
`part-11.p2`; the reading time derived again — Part XI from 4 to 5 minutes, in the eyebrow `part-11.span1` of every edition too; the
editions regenerated. The test A8 of `tools/selftest.mjs` gives the withdrawn Italian keys a placeholder in its scratch copy (§8, «W5.4:
the test A8 and the eight withdrawn Italian keys of Part XI»).

**Measured on the page as applied**, by the method of §2 — the figures of §4.4:

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part XI, before → after | 23 → 28 | 21.1 → 20.2 | 4 (17%) → 3 (11%) | 1 → 0 | 1029 → 1112 · 4 → 5 |
| The whole brief, before → after | 418 → 423 | 20.7 → 20.7 | 66 (16%) → 65 (15%) | 22 → 21 | |

**Every Part, after W5** (the same method; the boxes, tables and captions are not counted).

| Part | Sentences | Words per sentence | Over 30 | Over 40 | Rewritten |
|---|---:|---:|---:|---:|---|
| I · the architecture | 49 | 18.4 | 5 (10%) | 2 | W3 |
| II · GDPR | 47 | 19.6 | 7 (15%) | 1 | W3 |
| III · DSA | 40 | 19.6 | 5 (13%) | 1 | W3 |
| IV · DMA | 49 | 24.6 | 12 (24%) | 5 | W2 |
| V · AI Act | 58 | 21.3 | 13 (22%) | 2 | W1 |
| VI · Data Act | 15 | 18.8 | 1 (7%) | 1 | no — waits for Track M's `data-act` session |
| VII · the cyber layer | 14 | 20.9 | 1 (7%) | 1 | W4 |
| VIII · Digital Omnibus | 29 | 25.5 | 9 (31%) | 3 | W2 |
| IX · synthesis | 23 | 18.7 | 2 (9%) | 1 | W4 |
| X · innovation | 29 | 17.1 | 1 (3%) | 1 | W4 |
| XI · assessment | 28 | 20.2 | 3 (11%) | 0 | W5 |
| Annex B · method | 42 | 21.1 | 6 (14%) | 3 | no — left as it is, the author's decision (§8, «The scope of W5») |

**What W5 found.** As in W4, little to shorten and more to correct: five first-layer statements said other than, or more than, what they
rest on — one of them a «0» in a chip for a dated, partial not-found that the record behind it is typed not to count, and one a description
(«documented») of legislation the site never retrieved. The case taken for R1 came from claims already in the Part's CRITIQUE box. The Part
is 83 words longer and one reading time moved; for the first time in block W, a Part ends with no sentence over 40.

**The balance of block W (W1–W5).** All twelve of the brief's prose units (Parts I–XI, Annex B) were measured; ten Parts' first layers were rewritten (I–V,
VII–XI), as the author approved them, in five sessions. **Fifty-six keys are `superseded` in it and fr, sixty-four in es** (the eight more
are `annex-b.p2`–`p9`, from the author's rewrite of 24 Oct 2026): 8 (W1), 12 (W2), 16 (W3), 12 (W4), 8 (W5). Every one shows the English in
that edition, marked, until it is translated, and the Italian edition cannot be reviewed complete until then. The whole brief went from
375 sentences, 21.6 words a sentence, 72 over 30 and 26 over 40 (`docs/WRITING-STYLE.md` §2, 8 Dec 2026) to 423, 20.7, 65 and 21. **What
remains:** Part VI, once Track M's `data-act` session has its closure in §8; Annex B, by the author's decision, stays as it is; the
comprehension test, whose readers are not decided (§8, «Block W: the comprehension test's readers»); the translations of the withdrawn
strings, and their Italian reviews, the author's to record.

**What W5 does not establish.** That the new first layer is easier to understand: no reader has read either version. That the case is the
right one: it is the one the Part's claims offered. That any statement of Part XI is true: nothing was re-read from a legal text, and the
Hungary claims are time-sensitive — `clm-hungary-no-infringement` says «re-verify before every publication», and its last check is of 21 Oct
2026, against packages to 1 Oct 2026. That the five corrections are complete: they are what a comparison of each first-layer sentence with
its claims found, not a re-verification.

## 6 · What these notes do not establish

That any sentence of §1 is true: the claims say what was checked and when, and nothing was re-read here. That the first layer was hard
to understand: §2 measures length, and the comprehension test is the measure, not yet taken. That §1.1 is exactly what a reader sees in
every edition: it is the English; the Italian, French and Spanish editions translate the same keys. That the glossary definition placed as
a marker is right: it is the glossary's, read and not checked here. That the Hungary claims are current: both are time-sensitive and are
Track M's and the author's to re-verify.
