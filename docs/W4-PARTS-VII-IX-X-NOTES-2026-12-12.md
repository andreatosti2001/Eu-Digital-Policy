# W4, the writing of Parts VII, IX and X — the reading notes of 12 Dec 2026

**Lifecycle:** closed · **Authority:** canonical · **Home of:** Parts VII, IX and X's first layer and section openings as they stood before W4, word for word; the claims each first-layer sentence rests on; the measure of `docs/WRITING-STYLE.md` §2 re-run; the three questions of the comprehension test for each Part; the session's draft, and the measure after · **Closed by:** «Final checkpoint of W4, the writing of Parts VII, IX and X» · **Catalogue:** `docs/README.md`

**Session:** W4 (`docs/prompts/w-4-parts-vii-ix-x.md`), on `claude/relaxed-goldberg-k1qvgq`, from `main` `0483b9b`; its decisions are the
§8 rows of 12 Dec 2026 in `docs/ROADMAP-v2.md` from «The scope of W4, the writing of Parts VII, IX and X» on. **Nothing here was read from
a legal text.** What a sentence rests on is read from `data/claims.json`, `data/instruments.json`, `data/glossary.json`, `data/sources.json`
and the `data-claim`, `data-record` and `data-prose` attributes of `index.html` at `0483b9b`. These notes are the «before» of a comprehension
test that has not been run (§8, «Block W: the comprehension test's readers»): once W4.4 changes the text, this is the one place outside git
where the old first layers can be read as a reader read them.

The method is W3's (`docs/W3-PARTS-I-III-NOTES-2026-12-12.md` §1–§5). «Carried» means the element's `data-claim` or `data-record` names
it; «not registered» means nothing the element carries states that part of the sentence; a claim or record elsewhere that states it is named
as **not attached** — a finding for W4.3, not a registration. Types are the claims' `type`; nothing in these tables was checked against a
legal text. A bullet's length is counted whole, as R2 counts it; a sentence's, as R4 and §4 count it.

## 1 · Part VII (the cyber layer)

The title and the dek have a second home, `data/brief.json` `parts[6]` (`title`, `dek`), identical to the markup at `0483b9b`.

### 1.1 As a reader reads it

- **Eyebrow** (`part-7.span1`): Part VII · 2 min · 0 mechanics · 1 critique
- **Title** (`part-7.h21`): The cyber layer: NIS2, CER, DORA, CRA and the transposition failure
- **Dek** (`part-7.p1`): Four instruments · Article 20 management liability · what the transposition failure proves
- **Chips** (`part-7.span2`, `part-7.span3`, `part-7.span4`): Only 4/27 states met NIS2 deadline · 2 Directives, 2 Regulations · Art. 20 = board accountability
- **Essential thread · read this first** (`part-7.span5`):
  - (`part-7.li1`) Four instruments split by legal form: NIS2/CER are Directives (national transposition); DORA/CRA are Regulations (direct application).
  - (`part-7.li2`) NIS2's transposition failure is the sharpest evidence in the whole brief that Directives underperform Regulations here: only 4 of 27 Member States met the deadline.
  - (`part-7.li3`) Art. 20 NIS2 makes management bodies accountable, and potentially liable, for cyber-risk oversight. It is the provision that actually changes boardroom behaviour.
- **First paragraph** (`part-7.p2`): Cybersecurity is the part of the rulebook where the EU chose directives over regulations, and it is paying for that choice. The substantive obligations are reasonable and largely uncontroversial; the delivery has been the worst in the entire digital acquis.

### 1.2 The markup, as in `index.html` at `0483b9b`

Three excerpts, each a byte-for-byte substring of the file (checked when these notes were written); between the first and the second the
file has a newline, between the second and the third a newline and `<div class="part-body reveal-group">`.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">VII</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-7.span1">Part VII · 2 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">1</span> critique</span>
<h2 data-i18n="part-7.h21">The cyber layer: NIS2, CER, DORA, CRA and the transposition failure</h2>
<p class="part-dek" data-i18n="part-7.p1">Four instruments · Article 20 management liability · what the transposition failure proves</p>
<div class="statrow"><span class="chip" data-i18n="part-7.span2">Only 4/27 states met NIS2 deadline</span><span class="chip" data-i18n="part-7.span3">2 Directives, 2 Regulations</span><span class="chip" data-i18n="part-7.span4">Art. 20 = board accountability</span></div>
</div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-7.span5">Essential thread · read this first</span><ul><li data-i18n="part-7.li1" data-record="nis2 cer dora cra">Four instruments split by legal form: NIS2/CER are Directives (national transposition); DORA/CRA are Regulations (direct application).</li><li data-i18n="part-7.li2" data-claim="clm-nis2-only-four-on-time">NIS2's transposition failure is the sharpest evidence in the whole brief that Directives underperform Regulations here: only 4 of 27 Member States met the deadline.</li><li data-i18n="part-7.li3" data-claim="clm-nis2-management-liability">Art. 20 NIS2 makes management bodies accountable, and potentially liable, for cyber-risk oversight. It is the provision that actually changes boardroom behaviour.</li></ul></aside>
```

```html
<p data-i18n="part-7.p2" data-claim="clm-directives-underperform" data-prose="prose:critique">Cybersecurity is the part of the rulebook where the EU chose directives over regulations, and it is paying for that choice. The substantive obligations are reasonable and largely uncontroversial; the delivery has been the worst in the entire digital acquis.</p>
```

### 1.3 The body, as it stands

Part VII has **no `h3` section in its body**: after the first paragraph come a table of the four instruments (`part-7.th1`–`td12`, layer 3),
one paragraph (`part-7.p3`) and the CRITIQUE box (`part-7.h41`, `part-7.div1`, layer 3), whose heading is an `h3` but which is a box. So
there is no section opening for W4 to reach; `part-7.p3` is the body's one paragraph of running prose, kept whole here because §4 finds
its third sentence over 40 words.

```html
<p data-i18n="part-7.p3" data-claim="clm-nis2-art-21-measures clm-nis2-art-23-reporting clm-nis2-management-liability clm-nis2-art-32-6-personal-liability clm-nis2-art-34-4-fines">Article 21 <button class="gloss" data-term="nis2">NIS2</button> sets ten baseline risk-management measures including risk analysis, incident handling, business continuity, supply chain security, cyber hygiene, cryptography policy and multi-factor authentication. Article 23 sets the reporting cascade: early warning within 24 hours, incident notification within 72 hours, final report within one month. Article 20 is the provision that changes behaviour: management bodies must approve and oversee the risk-management measures and can be held liable for the entity's infringements (Art. 20(1)); for essential entities, Article 32(6) additionally requires that the natural persons responsible can be held liable for breaching their duties. For essential entities, Member States must set maximum fines of at least EUR 10 million or 2% of global turnover.</p>
```

### 1.4 What each sentence of Part VII's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-7.h21` title | The cyber layer: NIS2, CER, DORA, CRA and the transposition failure | not registered | a heading; `tools/evidence-audit.mjs` counts no heading as a substantive passage |
| `part-7.p1` dek | Four instruments · Article 20 management liability · what the transposition failure proves | not registered | a list of what the Part holds; names «Article 20» (R7) |
| `part-7.span2` chip | Only 4/27 states met NIS2 deadline | not registered | stated by `clm-nis2-only-four-on-time` (derived), not attached |
| `part-7.span3` chip | 2 Directives, 2 Regulations | not registered | the `kind` of the four instrument records: `kind:directive` for `nis2` and `cer`, `kind:regulation` for `dora` and `cra` |
| `part-7.span4` chip | Art. 20 = board accountability | not registered | stated in part by `clm-nis2-management-liability` (law), not attached; «board» is not the claim's word («management bodies») |
| `part-7.li1` | Four instruments split by legal form: NIS2/CER are Directives (national transposition); DORA/CRA are Regulations (direct application). | `data-record="nis2 cer dora cra"`; no claim | carried by the records' `kind`; the parentheses say what each form means, in words; `data/glossary.json` has an entry for each of the four acronyms (`gl-nis2`, `gl-cer`, `gl-dora`, `gl-cra`), and none carries a marker in the thread (the table below does) |
| `part-7.li2` | NIS2's transposition failure is the sharpest evidence in the whole brief that Directives underperform Regulations here: | **not attached** | `clm-directives-underperform` (interpretation, carried by `part-7.p2` and the box) states that directive-based instruments «underperform its regulation-based ones badly»; **«the sharpest evidence in the whole brief» is a ranking no claim states** — the claim's own ranking is a different one, «the strongest single argument for the regulation-first drafting approach» (R10: to the author) |
| | only 4 of 27 Member States met the deadline. | `clm-nis2-only-four-on-time` (derived) | carried; the claim's note: no official source says «four» — it is 27 less the 23 sent letters of formal notice on 28 Nov 2024, and «"Met the deadline" is the site's reading of not being pursued» |
| `part-7.li3` | Art. 20 NIS2 makes management bodies accountable, and potentially liable, for cyber-risk oversight. | `clm-nis2-management-liability` (law) | carried **in part**: the claim says Article 20(1) requires management bodies to «approve and oversee the cybersecurity risk-management measures» and that they «can be held liable for **the entity's infringements**»; the bullet's «liable … for cyber-risk oversight» is looser than that. The claim's note (audit T-12): Article 20(1) is not personal liability; that is Article 32(6), essential entities only — said in `part-7.p3`, not in the thread; and Article 20 was read from an unofficial reproduction, not yet checked against the Official Journal. The article opens the bullet (R2, R7) |
| | It is the provision that actually changes boardroom behaviour. | **no claim** | the author's, said again in `part-7.p3` («Article 20 is the provision that changes behaviour») (R10: to the author) |
| `part-7.p2` | Cybersecurity is the part of the rulebook where the EU chose directives over regulations, and it is paying for that choice. | `clm-directives-underperform` (interpretation; its note: «the generalisation is the author's»), `data-prose="prose:critique"` | carried in part; **two of the Part's four instruments are Regulations** (`part-7.li1`, the chip `part-7.span3`): the sentence holds of NIS2 and CER, not of the Part as a whole (R10: to the author) |
| | The substantive obligations are reasonable and largely uncontroversial; the delivery has been the worst in the entire digital acquis. | not registered | the author's critique; **«the worst in the entire digital acquis» is a ranking no claim states** (the claim says «badly») (R10: to the author) |

**What a rewrite inherits from this table.** Part VII's first layer is short and mostly registered, but three of its statements are
rankings no claim states (the sharpest evidence, the provision that actually changes behaviour, the worst delivery), one bullet is looser
than its claim, and the first paragraph speaks of directives for a Part that is half Regulations. The facts that would give it a case are
in the box, not in the first layer: the Commission's referral of Ireland, Spain, France and the Netherlands to the Court of Justice on 8 July
2026, with a request for financial sanctions (`clm-nis2-transposition-failure`, fact; the `nis2` record's `status_note`: «for failing to
notify complete transposition of Directive (EU) 2022/2555»).

## 2 · Part IX (synthesis)

The title and the dek have a second home, `data/brief.json` `parts[8]` (`title`, `dek`), identical to the markup at `0483b9b`.

### 2.1 As a reader reads it

- **Eyebrow** (`part-9.span1`): Part IX · 2 min · 0 mechanics · 0 critique
- **Title** (`part-9.h21`): Synthesis: six structural tensions, and how to read the system
- **Dek** (`part-9.p1`): The analytical takeaways worth retaining
- **Chips** (`part-9.span2`, `part-9.span3`): 6 structural tensions · 3 questions per headline fine
- **Essential thread · read this first** (`part-9.span4`):
  - (`part-9.li1`) Six structural tensions recur across every instrument; the capacity-ambition gap is the master variable.
  - (`part-9.li2`) The working discipline: for any fine, ask if it is final, if it is collected, and whether conduct changed. Behavioural change is the output that matters; revenue is not.
  - (`part-9.li3`) Vagueness is delegation: open-textured standards move real lawmaking power to the Commission, codes of practice and enforcement decisions.
- **First paragraph** (`part-9.p2`): Read as a whole rather than as seven separate compliance projects, the European digital framework exhibits six tensions that explain most of what happens next.

### 2.2 The markup, as in `index.html` at `0483b9b`

Three excerpts, each a byte-for-byte substring of the file; between them, as for Part VII.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">IX</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-9.span1">Part IX · 2 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">0</span> critique</span>
<h2 data-i18n="part-9.h21">Synthesis: six structural tensions, and how to read the system</h2>
<p class="part-dek" data-i18n="part-9.p1">The analytical takeaways worth retaining</p>
<div class="statrow"><span class="chip" data-i18n="part-9.span2">6 structural tensions</span><span class="chip" data-i18n="part-9.span3">3 questions per headline fine</span></div>
</div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-9.span4">Essential thread · read this first</span><ul><li data-i18n="part-9.li1" data-claim="clm-capacity-ambition-gap" data-prose="prose:critique">Six structural tensions recur across every instrument; the capacity-ambition gap is the master variable.</li><li data-i18n="part-9.li2" data-claim="clm-announced-vs-collected clm-dpc-collected">The working discipline: for any fine, ask if it is final, if it is collected, and whether conduct changed. Behavioural change is the output that matters; revenue is not.</li><li data-i18n="part-9.li3" data-claim="clm-vagueness-is-delegation" data-prose="prose:synthesis">Vagueness is delegation: open-textured standards move real lawmaking power to the Commission, codes of practice and enforcement decisions.</li></ul></aside>
```

```html
<p data-i18n="part-9.p2" data-prose="prose:synthesis">Read as a whole rather than as seven separate compliance projects, the European digital framework exhibits six tensions that explain most of what happens next.</p>
```

### 2.3 The section openings, as they stand

Part IX's six `h3` sections, each with the one paragraph it holds, kept whole. The fourth holds a generated figure (the recorded
interactions, `data-render="interactions"`, layer 3) after its paragraph.

```html
<h3 data-i18n="part-9.h31" id="1-the-capacity-ambition-gap-is-the-maste">1. The capacity-ambition gap is the master variable</h3>
```

```html
<p data-i18n="part-9.p3" data-claim="clm-capacity-ambition-gap" data-prose="prose:critique">Every instrument here promises more supervision than its supervisor can deliver. Enforcement can therefore be expected to remain selective, slow and concentrated on a small number of very large firms.</p>
```

```html
<h3 data-i18n="part-9.h32" id="2-announced-enforcement-and-delivered-en">2. Announced enforcement and delivered enforcement are different quantities</h3>
```

```html
<p data-i18n="part-9.p4" data-claim="clm-announced-vs-collected clm-dpc-collected">Announced is not collected: the Irish DPC has collected on the order of EUR 20 million against more than EUR 4 billion levied. Three questions apply to any headline number: is it final, is it collected, and did the conduct change? The third often answers yes when the first two answer no. Behavioural change is the output that matters. Revenue is not.</p>
```

```html
<h3 data-i18n="part-9.h33" id="3-vagueness-is-delegation-and-delegation">3. Vagueness is delegation, and delegation moves power to the executive</h3>
```

```html
<p data-i18n="part-9.p5" data-claim="clm-vagueness-is-delegation" data-prose="prose:synthesis">The operative standards of this rulebook (systemic risk, high-impact capabilities, effective interoperability, genuinely equivalent alternative) are almost all open-textured. The effective content of the law is set by Commission guidelines, delegated acts, codes of practice and harmonised standards, rather than by the legislature.</p>
```

```html
<h3 data-i18n="part-9.h34" id="4-overlap-is-deliberate-and-its-cost-is-">4. Overlap is deliberate, and its cost is borne by the compliant</h3>
```

```html
<p data-i18n="part-9.p6" data-claim="clm-three-impact-assessments clm-overlap-one-control-set" data-prose="prose:synthesis">A single recommender system can simultaneously engage GDPR Articles 6, 22 and 35, DSA Articles 27, 34, 35 and 38, AI Act transparency duties, and DMA Article 5(2) if the operator is a gatekeeper. The rational compliance strategy is to build one control set mapped to several regimes.</p>
```

```html
<h3 data-i18n="part-9.h35" id="5-the-rulebook-is-now-a-foreign-policy-o">5. The rulebook is now a foreign-policy object</h3>
```

```html
<p data-i18n="part-9.p7" data-claim="clm-dma-asymmetry clm-rulebook-foreign-policy">Every designated gatekeeper undertaking and nearly every <button class="gloss" data-term="vlop">VLOP</button> is non-European. This shapes the timing of decisions, the choice between fines and commitments, and the political viability of expanding scope.</p>
```

```html
<h3 data-i18n="part-9.h36" id="6-the-pendulum-has-swung-and-it-will-swi">6. The pendulum has swung, and it will swing again</h3>
```

```html
<p data-i18n="part-9.p8" data-claim="clm-consolidation-contested clm-data-omnibus-council-mandate clm-data-omnibus-parliament-stage" data-prose="prose:synthesis">2016-2024 was the accumulation phase. 2025-2027 is the consolidation phase. But consolidation is contested from within: the Council agreed its negotiating mandate on the Data Omnibus, which carries the Commission's own GDPR reforms, only on 21 October 2026, after successive Presidency texts had failed to win one, and Parliament had no position as at 28 October 2026, while the co-legislators used the AI Omnibus to add new prohibitions even as they delayed the high-risk tier. Simplification and expansion are happening in the same instrument.</p>
```

### 2.4 What each sentence of Part IX's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-9.h21` title | Synthesis: six structural tensions, and how to read the system | not registered | a heading |
| `part-9.p1` dek | The analytical takeaways worth retaining | not registered | a description of the Part, not a statement |
| `part-9.span2` chip | 6 structural tensions | not registered | the six `h3` headings, the author's synthesis |
| `part-9.span3` chip | 3 questions per headline fine | not registered | the three questions of `part-9.p4`, which carries `clm-announced-vs-collected` |
| `part-9.li1` | Six structural tensions recur across every instrument; | **no claim**; `data-prose="prose:critique"` | the author's synthesis; **«recur across every instrument» is stronger than the body**, whose first paragraph says the framework «exhibits six tensions that explain most of what happens next», and whose fifth tension rests on gatekeepers and VLOPs, that is on the DMA and the DSA (R10: to the author) |
| | the capacity-ambition gap is the master variable. | `clm-capacity-ambition-gap` (critique; rests on the brief and, in part, on a Bruegel brief) | carried; the claim states the gap as «the recurring objection across every instrument»; «master variable» is the heading's and the author's. **The term is not explained in the bullet** (R3); Part I's thread explains it: «a capacity-ambition gap between broad obligations and thin enforcement resources» (`part-1.li4`, the same claim) |
| `part-9.li2` | The working discipline: for any fine, ask if it is final, if it is collected, and whether conduct changed. | `clm-announced-vs-collected` (interpretation; rests on the brief), `clm-dpc-collected` (fact) | carried; the three questions are `part-9.p4`'s |
| | Behavioural change is the output that matters; revenue is not. | **no claim** | the author's, said again in `part-9.p4` (R10: to the author; kept by R9) |
| `part-9.li3` | Vagueness is delegation: open-textured standards move real lawmaking power to the Commission, codes of practice and enforcement decisions. | `clm-vagueness-is-delegation` (interpretation; rests on the brief alone), `data-prose="prose:synthesis"` | carried **in part**: the claim says the law's effective content is set by «Commission guidelines, delegated acts, codes of practice and harmonised standards rather than by the legislature»; the bullet names **«enforcement decisions», which the statement does not** (its note names the DMA specification decisions of July 2026 as instances of content set below the legislature), and leaves out delegated acts and harmonised standards, both in the glossary (`gl-delegated-act`, `gl-harmonised-standard`). «Open-textured» is not explained (R3); the claim gives its examples: «systemic risk, high-impact capabilities, effective interoperability, genuinely equivalent alternative» |
| `part-9.p2` | Read as a whole rather than as seven separate compliance projects, the European digital framework exhibits six tensions that explain most of what happens next. | **not registered**; `data-prose="prose:synthesis"` | the author's synthesis; «seven» is the number of instrument Parts before it (II to VIII), which no claim states |

**What a rewrite inherits from this table.** Part IX is the author's synthesis, as the prompt expected: of its first layer, one bullet's
first half, one bullet's second sentence and the whole first paragraph carry no claim, and the claims that are carried (`clm-capacity-
ambition-gap`, `clm-announced-vs-collected`, `clm-vagueness-is-delegation`) rest on the brief itself. A draft keeps the synthesis as it is.
What it can correct is a bullet that says other than its claim (`part-9.li3`), a term the bullet does not explain, and a first paragraph
with no case. The one case the Part's claims offer is the fourth tension's: «A single recommender system can engage the GDPR, the DSA,
the AI Act and, for a gatekeeper, the DMA at once» (`clm-overlap-one-control-set`, interpretation, carried by `part-9.p6`; its note: «the
article lists in the prose have not been checked one by one»).

## 3 · Part X (innovation)

The title and the dek have a second home, `data/brief.json` `parts[9]` (`title`, `dek`), identical to the markup at `0483b9b`.

### 3.1 As a reader reads it

- **Eyebrow** (`part-10.span1`): Part X · 3 min · 0 mechanics · 1 critique
- **Title** (`part-10.h21`): Innovation and the future: can Europe regulate and build at the same time?
- **Dek** (`part-10.p1`): The Draghi diagnosis · the Tech Sovereignty Package · what Europe should actually do
- **Chips** (`part-10.span2`, `part-10.span3`): ~70% of foundation models built in the US since 2017 · Dual legal basis: Art. 114 + 173(3)
- **Essential thread · read this first** (`part-10.span4`):
  - (`part-10.li1`) Draghi's diagnosis: the EU-US productivity gap is largely a tech gap, and the rulebook itself is named as part of the problem.
  - (`part-10.li2`) Europe has effectively lost the cloud and foundation-model race, but retains a credible position in robotics and vertically-integrated AI.
  - (`part-10.li3`) The Cloud and AI Development Act pairs an internal-market basis with an industrial-policy basis, as the Chips Act already does. Its sovereignty logic, however, sits in tension with the Data Act’s own interoperability mandate.
- **First paragraph** (`part-10.p2`): Everything in Parts I to IX describes a Union that legislates well and produces little. That is now the official diagnosis, not a critique from outside.

### 3.2 The markup, as in `index.html` at `0483b9b`

Three excerpts, each a byte-for-byte substring of the file; between them, as for Part VII.

```html
<div class="part-head">
<span aria-hidden="true" class="part-roman">X</span>
<div class="part-head-text">
<span class="part-eyebrow" data-i18n="part-10.span1">Part X · 3 min · <span data-count="mech">0</span> mechanics · <span data-count="crit">1</span> critique</span>
<h2 data-i18n="part-10.h21">Innovation and the future: can Europe regulate and build at the same time?</h2>
<p class="part-dek" data-i18n="part-10.p1">The Draghi diagnosis · the Tech Sovereignty Package · what Europe should actually do</p>
<div class="statrow"><span class="chip" data-i18n="part-10.span2">~70% of foundation models built in the US since 2017</span><span class="chip" data-i18n="part-10.span3">Dual legal basis: Art. 114 + 173(3)</span></div>
</div>
</div>
```

```html
<aside class="thread"><span class="thread-label" data-i18n="part-10.span4">Essential thread · read this first</span><ul><li data-i18n="part-10.li1" data-claim="clm-draghi-diagnosis">Draghi's diagnosis: the EU-US productivity gap is largely a tech gap, and the rulebook itself is named as part of the problem.</li><li data-i18n="part-10.li2" data-claim="clm-draghi-statistics" data-prose="prose:synthesis">Europe has effectively lost the cloud and foundation-model race, but retains a credible position in robotics and vertically-integrated AI.</li><li data-i18n="part-10.li3" data-claim="clm-cloud-ai-act-dual-basis clm-sovereignty-vs-interoperability">The Cloud and AI Development Act pairs an internal-market basis with an industrial-policy basis, as the Chips Act already does. Its sovereignty logic, however, sits in tension with the Data Act’s own interoperability mandate.</li></ul></aside>
```

```html
<p data-i18n="part-10.p2" data-claim="clm-draghi-diagnosis" data-prose="prose:synthesis">Everything in Parts I to IX describes a Union that legislates well and produces little. That is now the official diagnosis, not a critique from outside.</p>
```

### 3.3 The section openings, as they stand

Part X's three `h3` sections and the paragraph that opens each, kept whole. The figure after `part-10.p3` (an SVG and its caption
`part-10.figcaption1`) and the CRITIQUE box (`part-10.h41`, `part-10.div1`) are layer 3.

```html
<h3 data-i18n="part-10.h31" id="the-diagnosis-what-draghi-actually-said">The diagnosis: what Draghi actually said</h3>
```

```html
<p data-i18n="part-10.p3" data-claim="clm-draghi-statistics">Mario Draghi’s The Future of European Competitiveness (September 2024) is the hinge document of this period. Draghi is explicit that the EU-US productivity divergence is largely explained by the tech sector. Around 70% of foundational AI models have been developed in the US since 2017, and three US hyperscalers account for over 65% of the global and European cloud market. The largest European operator holds just 2% of the EU market, and European providers’ combined share of it had fallen below 16% by 2021. Draghi’s blunt assessment was that the bloc has lost the cloud market. But he identified segments where European firms retain a credible position (autonomous robotics at roughly 22% of worldwide activity, AI services at around 17%) and argued the decisive play is vertical integration of AI into European industrial strengths: pharmaceuticals, energy, automotive. Draghi also named the rulebook itself as part of the problem: a complex web of overlapping rules producing an innovation gap.</p>
```

```html
<h3 data-i18n="part-10.h32" id="the-response-the-tech-sovereignty-packag">The response: the Tech Sovereignty Package</h3>
```

```html
<p data-i18n="part-10.p4" data-claim="clm-cloud-ai-act-dual-basis">On 3 June 2026 the Commission published the European Technological Sovereignty Package, which positions von der Leyen’s second Commission as pivoting from regulatory superpower to production powerhouse. Its centrepiece, the Cloud and AI Development Act, rests on a dual legal basis: Article 114 TFEU (internal market) and Article 173(3) TFEU (industrial competitiveness). The Chips Act (Regulation (EU) 2023/1781) already rests on the same pairing.</p>
```

```html
<h3 data-i18n="part-10.h33" id="what-the-evidence-suggests-europe-should">What the evidence suggests Europe should actually do</h3>
```

```html
<p data-i18n="part-10.p5" data-prose="prose:recommendation">1. Fix the physical layer first. Permitting, grid connection and time-to-energise are the measurable European disadvantage, and they are entirely within European policy control.<br/>2. Prioritise adoption over creation. Europe is unlikely to win the foundation-model race; it can plausibly win productivity by integrating existing models vertically into industries where it already leads.<br/>3. Solve scale-up capital, not seed capital. The recurring failure mode is European firms founding successfully and then failing to scale.<br/>4. Make sovereignty risk-assessed rather than declarative: identify which specific sovereignty threats to prioritise, and quantify likelihood and consequence.<br/>5. Reduce cumulative burden through architecture, not exemptions. The Omnibus’s failure so far suggests substantive carve-outs without institutional reform achieve little.</p>
```

### 3.4 What each sentence of Part X's first layer rests on

| Element | Sentence or part of it | Rests on | Note |
|---|---|---|---|
| `part-10.h21` title | Innovation and the future: can Europe regulate and build at the same time? | not registered | a heading |
| `part-10.p1` dek | The Draghi diagnosis · the Tech Sovereignty Package · what Europe should actually do | not registered | the three `h3` sections |
| `part-10.span2` chip | ~70% of foundation models built in the US since 2017 | not registered | stated by `clm-draghi-statistics` (fact), not attached |
| `part-10.span3` chip | Dual legal basis: Art. 114 + 173(3) | not registered | stated by `clm-cloud-ai-act-dual-basis` (law), not attached; the chip says neither of which act nor that the act is a proposal |
| `part-10.li1` | Draghi's diagnosis: the EU-US productivity gap is largely a tech gap, and the rulebook itself is named as part of the problem. | `clm-draghi-diagnosis` (attributed) | carried; the claim: the report «holds that the EU–US productivity divergence is largely explained by the tech sector, and names the rulebook itself as part of the problem». **The bullet does not say who Draghi is or what the diagnosis is in** (R3): the claim names the report, *The Future of European Competitiveness*, and `src-ec-draghi-report` gives its publisher (the European Commission) and its date (9 Sep 2024) |
| `part-10.li2` | Europe has effectively lost the cloud and foundation-model race, | `clm-draghi-statistics` (fact), `data-prose="prose:synthesis"` | carried in part: the claim gives the figures (around 70% of foundation models developed in the US since 2017; three US hyperscalers over 65% of the cloud market; the largest European operator 2% of the EU market; European providers under 16% by 2021); «effectively lost … race» is the author's reading of them. `part-10.p3`'s «Draghi's blunt assessment was that the bloc has lost the cloud market» is in no claim |
| | but retains a credible position in robotics and vertically-integrated AI. | the same | carried **in part**: the claim says European firms hold «roughly 22% of worldwide autonomous-robotics activity and around 17% of AI services»; **«vertically-integrated AI» is not what it measures**. Vertical integration is what Draghi argued for (`part-10.p3`: «argued the decisive play is vertical integration of AI into European industrial strengths»), not a position held; the figure's caption says «robotics, AI services» |
| `part-10.li3` | The Cloud and AI Development Act pairs an internal-market basis with an industrial-policy basis, as the Chips Act already does. | `clm-cloud-ai-act-dual-basis` (law) | carried; **the claim says «The proposed Cloud and AI Development Act»**, and the record `cloud-ai-development-act` is `kind:proposal`, `status:proposal`, its `status_note` opening «NOT LAW.»: **the bullet does not say it is a proposal**. «as the Chips Act already does» is the correction of 27 Sep 2026 (the claim's note) |
| | Its sovereignty logic, however, sits in tension with the Data Act’s own interoperability mandate. | `clm-sovereignty-vs-interoperability` (critique; rests on the brief) | carried; the element has no `data-prose`. **The bullet is 34 words** (R2) |
| `part-10.p2` | Everything in Parts I to IX describes a Union that legislates well and produces little. | `clm-draghi-diagnosis` (attributed), `data-prose="prose:synthesis"` | not stated by the claim; the author's synthesis |
| | That is now the official diagnosis, not a critique from outside. | the same | **«official» is the author's characterisation**: the report is published by the Commission (`src-ec-draghi-report`), and the claim is typed attributed because «the site does not adopt the position» (R10: to the author) |

**What a rewrite inherits from this table.** Part X's first layer states two things its claims do not: a European position in
«vertically-integrated AI», where the claim measures AI services, and an act described without the word that says it is not law. Both are
corrections towards a claim and a record. The rest is the author's reading of Draghi, attributed or classified `prose:synthesis`, and is
kept. The figures that would give the first paragraph a case are the Part's own (`clm-draghi-statistics`).

**Found outside the first layer, not this session's to change:** the record `cloud-ai-development-act` says in its `status_note` «First
instrument in this field with industrial competitiveness as an explicit co-basis», which `clm-cloud-ai-act-dual-basis` corrected on 27 Sep
2026 (the Chips Act already rests on the same pairing) and which the brief no longer says; the record is in `data/`, outside W4's reach
(the prompt, «Cosa NON fare»). `part-10.p4`'s second sentence also calls the act «the Cloud and AI Development Act» without «proposed»,
and its first sentence's «pivoting from regulatory superpower to production powerhouse» is in no claim (`src-ec-tech-sovereignty-2026`,
partial, no locator).

## 4 · The measure of `docs/WRITING-STYLE.md` §2, re-run on 12 Dec 2026

By the method of W1's notes §3, as in W3's notes §4 (the `section` elements of class `part` or `annex`; every `<p>` and `<li>`, tags
removed, entities decoded, white space collapsed; those of more than four words kept; split after a full stop followed by white space and a
capital; words counted at white space; the dek counted as a sentence), by a scratch script that is not kept. On `0483b9b` it reproduces W3's
measure after W3.4 to the tenth (the whole brief 411 sentences, 20.7, 66 over 30, 22 over 40; W3's notes §7).

| At `0483b9b` | Sentences | Words per sentence | Over 30 words | Over 40 words |
|---|---:|---:|---:|---:|
| Part VII, all of it | 11 | 20.9 | 1 (9%) | 1 |
| Part VII, the first layer (dek, three bullets, `part-7.p2`) | 7 | 16.6 | 0 | 0 |
| Part IX, all of it | 21 | 18.4 | 2 (10%) | 1 |
| Part IX, the first layer (dek, three bullets, `part-9.p2`) | 6 | 15.2 | 0 | 0 |
| Part X, all of it | 27 | 16.6 | 1 (4%) | 1 |
| Part X, the first layer (dek, three bullets, `part-10.p2`) | 7 | 16.4 | 0 | 0 |
| The whole brief | 411 | 20.7 | 66 (16%) | 22 |

Every figure is the prompt's of 12 Dec 2026. **Reading time** (`node tools/reading-time.mjs`): Part VII 566 words, 2 minutes; Part IX 522,
2; Part X 685, 3; every stored copy matches the derivation. The first layers are 116, 91 and 115 words. As the prompt says, much of the
three Parts is not counted: Part VII's table and box, Part IX's figure, Part X's figure and box are `td`, `div` and `figcaption`
elements; `part-10.p5`'s five recommendations are one `<p>` split at `<br/>`, so the method splits them where a numeral follows a full stop
(«…policy control.2.») and counts «1.» as a sentence of one word, as it did before W4.

The sentences over 30 words, by element. **Part VII**: `part-7.p3` 48. **Part IX**: `part-9.p6` 34 · `part-9.p8` 65. **Part X**:
`part-10.p3` 41.

**Against the rules, before any draft:**

- **R4 · sentence length.** No first layer has a sentence over 30. Layers 1 and 2 average 20.9, 18.4 and 16.6, where R4 asks 20 or fewer:
  Part VII is nine tenths over, on eleven sentences. Three sentences are over 40, where R4 allows none — `part-7.p3` (48), `part-9.p8` (65),
  `part-10.p3` (41) — and **none opens a section**: `part-7.p3` follows the table under no heading, and the other two are inside paragraphs
  whose first sentence is short («2016-2024 was the accumulation phase.», «Mario Draghi’s The Future of European Competitiveness (September
  2024) is the hinge document of this period.»).
- **R2 · bullets under 30 words, an article only last and in parentheses.** By length, counted whole: Part VII 16 · 25 · 22; Part IX 14 ·
  29 · 18; Part X 22 · 19 · **34** — `part-10.li3` is over. By article: `part-7.li3` opens with «Art. 20 NIS2».
- **R1 · a case first.** None of the three first paragraphs opens with a case. Part VII's first sentence names a category of the law
  («directives over regulations») and fails the mechanical check; Parts IX's and X's pass it — no article, acronym or category — and open
  with the brief itself («Read as a whole…», «Everything in Parts I to IX…»).
- **R7 · rules in words, articles in brackets.** In layer 1: Part VII's dek («Article 20 management liability») and `part-7.li3`. In the
  openings of layer 2: none of Part IX's six or Part X's three opens with an article; `part-7.p3`, which opens no section, does («Article 21
  NIS2 sets…»).
- **R5 · lists of more than four as lists.** No parenthesis in layers 1–2 holds more than four commas: `part-9.p5`'s holds three,
  `part-10.p3`'s one. `part-7.p3`'s seven measures and `part-9.p6`'s articles are lists inside sentences, not parentheses.
- **R6 · a scale from a source.** The numbers in the first layers are shares and counts («4 of 27»), already scaled; Part X's chip gives a
  share. Nothing to add.

**The terms layer 1 uses, against the glossary (R3).** `data/glossary.json` has an entry, and so a marker (`data-term`), for **NIS2**,
**CER**, **DORA** and **CRA** (`part-7.li1`, `li2`, `li3`; marked in Part VII's table, not in its thread), and for **delegated act** and
**harmonised standard**, which `part-9.li3`'s claim names and the bullet does not. It has none for: Directive, Regulation, transposition,
Member States, management bodies, cyber-risk oversight, digital acquis (Part VII); structural tensions, capacity-ambition gap, master
variable, open-textured standards, codes of practice, compliance projects (Part IX); Draghi, productivity gap, foundation model, cloud,
Cloud and AI Development Act, internal-market basis, industrial-policy basis, Chips Act, sovereignty, Data Act, interoperability mandate
(Part X). Under R3 as amended such a term is explained from a claim that defines it, or stays unexplained and is reported. `part-7.li1`
already says what a Directive and a Regulation are, in words; `clm-capacity-ambition-gap` and `part-1.li4` say what the capacity-ambition
gap is; `clm-vagueness-is-delegation` gives the open-textured standards by example; `clm-draghi-diagnosis` and `src-ec-draghi-report` say
what Draghi's diagnosis is in.

**What the measure says W4 has to do.** Less than W3, as the prompt expected: no first layer is long by R4, and only one bullet breaks R2's
length. The work is R1 in all three first paragraphs; R2 and R7 in Part VII's dek and one bullet, R2 in one bullet of Part X; R3 in each
Part; and **three statements of the first layers that say other than their claim or record** — `part-7.li3` (looser than its claim),
`part-9.li3` (a different list from its claim's), `part-10.li2` and `li3` (a position the claim does not measure; an act described without
the word that says it is not law). **No Part has nothing to correct**, so none is reported to the author as needing no rewrite; how little
each draft changes is §6's to show.

## 5 · The three questions of the comprehension test (W4.2)

Written by the session from the first layers of §1.1, §2.1 and §3.1 and approved by the author on 12 Dec 2026 (§8, «W4.2: the three
questions of the comprehension test for Parts VII, IX and X»), in the words shown to the author. Asked of both groups, the
same words, with no time limit and no help (`docs/WRITING-STYLE.md` §4, step 2). Each answer rests on one claim the Part registers; the
scoring rule says what counts as right, so that the person who runs the test does not decide it after reading the answers.

**Part VII (the cyber layer)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · whom it affects | Under NIS2, who inside an organisation is made responsible for its cybersecurity measures, and can they be held liable? | Its management bodies: they must approve and oversee the risk-management measures, and can be held liable for the entity's infringements. | `clm-nis2-management-liability` (law) | says the management (board, leadership, management body), and yes, they can be held liable |
| Q2 · a date that matters | How many of the 27 Member States met NIS2's deadline for writing it into national law? | Four. | `clm-nis2-only-four-on-time` (derived) | says four, or «very few» |
| Q3 · a consequence | According to this Part, what does the NIS2 experience show about Directives compared with Regulations? | That the EU's Directives perform worse than its Regulations: they are delivered late and unevenly. | `clm-directives-underperform` (interpretation) | says Directives underperform, are slower or are delivered worse than Regulations |

Part VII's first layer explains the two legal forms by records, not by a claim (`part-7.li1`), so no question asks for them. Q2's answer is
the site's arithmetic (27 less the 23 sent letters of formal notice), and «met the deadline» is the site's reading (§1.4); the question
asks the number the first layer states. Q3 rests on a claim `part-7.p2` carries and `part-7.li2` states without carrying it.

**Part IX (synthesis)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · what it says | What, according to this Part, is the «master variable» of the EU's digital rulebook? | The capacity-ambition gap: broad obligations and thin resources to enforce them. | `clm-capacity-ambition-gap` (critique) | says that enforcement capacity or resources fall short of what the rules demand; the phrase itself is not required |
| Q2 · how to read it | What should a reader ask about any headline fine? | Is it final, is it collected, and did the conduct change? | `clm-announced-vs-collected` (interpretation) | names at least two of the three |
| Q3 · a consequence | When the EU's digital rules are vague, who ends up setting what they mean in practice? | The Commission (guidelines, delegated acts), codes of practice and harmonised standards, rather than the legislature. | `clm-vagueness-is-delegation` (interpretation) | names the Commission, or codes or standards, or says «not the legislature» |

Part IX names no group a rule affects, so its Q1 asks what it says, as Part I's Q2 did. Q3's answer is the claim's list; the current
bullet (`part-9.li3`) gives a different one, with «enforcement decisions» and without delegated acts and harmonised standards (§2.4): a
reader of the current text who names the Commission is right, and so is one who names codes of practice.

**Part X (innovation)**

| | Question | The answer | Rests on | Right if the reader |
|---|---|---|---|---|
| Q1 · the diagnosis | According to the Draghi report, what largely explains the EU–US productivity gap? | The tech sector. | `clm-draghi-diagnosis` (attributed) | says technology or the tech sector |
| Q2 · where Europe stands | In which areas does Europe still hold a credible position? | Autonomous robotics (about 22% of worldwide activity) and AI services (about 17%). | `clm-draghi-statistics` (fact) | names robotics; AI services alone also counts; numbers are not required |
| Q3 · its status | Is the Cloud and AI Development Act already law? | No: it is a proposal. | `clm-cloud-ai-act-dual-basis` (law: «The proposed Cloud and AI Development Act»); the record `cloud-ai-development-act`, `status:proposal`, «NOT LAW» | says no, or that it is a proposal or not yet adopted |

**Two of Part X's answers rest on what the current first layer does not carry.** Q2: the current `part-10.li2` says «vertically-integrated
AI» where the claim says AI services (§3.4), so robotics alone counts as right. Q3: the current first layer never says the act is a
proposal (`part-10.li3`, §3.4); a reader of the current text can only guess. That is the point of asking it: the distinction between a
proposal and law is one the site exists for (`docs/WRITING-STYLE.md` R10).

**The test is not run** (§8, «Block W: the comprehension test's readers»: not decided). The «before» groups read §1.1, §2.1 and §3.1 of
these notes, without the body of the Part.

## 6 · The draft (W4.3), shown to the author

Written by the session on 12 Dec 2026 from the claims and records of §1.4, §2.4 and §3.4, held to R1–R10 of `docs/WRITING-STYLE.md` as
amended (§8, «W1.5: the verdict on R1–R10»), **only where §4 found something to correct**. **It is not in `index.html` or
`data/brief.json`**, and no `EditorialProposal` carries it; what reaches the page is only what the author edits and approves, in a row of
§8 (W4.4). Two edits are marked **optional**: each corrects R3 only, and each costs a translation key in three locales like any other. One
is marked **offered**: it corrects a body sentence beyond a section's opening, towards its claim and record.

**Not rewritten**: the three titles, eyebrows and chips; the deks of Parts IX and X; `part-7.li2`, `part-9.li2`; `part-7.p3` (it opens no
section, §1.3); the openings of Part IX's six sections (each opens with its point and no article as subject: «Every instrument here
promises…», «Announced is not collected…», «The operative standards of this rulebook…», «A single recommender system can simultaneously
engage…», «Every designated gatekeeper undertaking…», «2016-2024 was the accumulation phase.») and of Part X's three («Mario Draghi’s The
Future of European Competitiveness (September 2024) is the hinge document of this period.», «On 3 June 2026 the Commission published…»,
«1. Fix the physical layer first.»); everything after the opening of each section but `part-10.p4`'s second sentence (offered); the boxes,
tables and figures.

### 6.1 Part VII, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-7.p1` dek | Four instruments · the liability of management bodies · what the transposition failure proves | not registered, as now (a dek); «Article 20 management liability» becomes the rule in words (R7), from `clm-nis2-management-liability` («management bodies … can be held liable»); the dek in both homes |
| `part-7.li1` **optional** | Four instruments split by legal form: `[NIS2]` and `[CER]` are Directives (national transposition); `[DORA]` and `[CRA]` are Regulations (direct application). | `data-record="nis2 cer dora cra"`, as now; `[…]` are glossary markers, `<button class="gloss" data-term="nis2">` and so on (R3); «NIS2/CER» and «DORA/CRA» become «and»; 16 → 20 words |
| `part-7.li3` | Management bodies must approve and oversee cyber-risk measures, and can be held liable for the entity’s infringements (NIS2 Art. 20). This is the provision that actually changes boardroom behaviour. | `clm-nis2-management-liability`, as now; **«accountable, and potentially liable, for cyber-risk oversight» becomes the claim's «approve and oversee» and «can be held liable for the entity's infringements»** (§6.4); the article last (R2, R7); the second sentence word for word but «It» → «This»; 22 → 29 words |
| `part-7.p2` | On 8 July 2026 the Commission took Ireland, Spain, France and the Netherlands to the Court of Justice and asked for financial sanctions. The ground was failing to transpose `[NIS2]`, the EU’s baseline cybersecurity Directive, into national law. The deadline was 17 October 2024; only four Member States met it. Cybersecurity is the part of the rulebook where the EU chose directives over regulations, and it is paying for that choice. The substantive obligations are reasonable and largely uncontroversial; the delivery has been the worst in the entire digital acquis. | `data-claim` gains `clm-nis2-transposition-failure` (the referral, its date, the four states, «requesting financial sanctions») and `clm-nis2-only-four-on-time` (the deadline and «four») beside `clm-directives-underperform`; `data-record` gains `nis2` (its `status_note`: referred «for failing to notify complete transposition of Directive (EU) 2022/2555»; `src-ec-nis2-referral-2026`'s title: «for failing to transpose NIS2»); «the EU’s baseline cybersecurity Directive» is the glossary's definition of NIS2 (`gl-nis2`), with its marker (R3); `data-prose="prose:critique"` kept; the last two sentences unchanged |

### 6.2 Part IX, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-9.li1` | Six structural tensions recur across the rulebook; the master variable is the capacity-ambition gap between broad obligations and thin enforcement resources. | `clm-capacity-ambition-gap`, as now, `data-prose="prose:critique"` kept; the gap explained in the words of `part-1.li4`, which carries the same claim (R3); **«across every instrument» becomes «across the rulebook»** (§6.4); «master variable» kept; 14 → 21 words |
| `part-9.li3` | Vagueness is delegation: open-textured standards, such as systemic risk, move real lawmaking power to Commission guidelines, `[delegated acts]`, codes of practice and `[harmonised standards]`. | `clm-vagueness-is-delegation`, as now, `data-prose="prose:synthesis"` kept; **the list becomes the claim's** — Commission guidelines, delegated acts, codes of practice, harmonised standards — **and «enforcement decisions», which the statement does not name, goes** (§6.4); «such as systemic risk» is the claim's first example of an open-textured standard (R3); `[delegated acts]` and `[harmonised standards]` are glossary markers, `data-term="delegated-act"` and `"harmonised-standard"`; «move real lawmaking power» kept; 18 → 24 words |
| `part-9.p2` | A single recommender system can engage four EU laws at once. They are the GDPR, the DSA, the AI Act and, if its operator is a `[gatekeeper]`, the DMA. Read as a whole rather than as seven separate compliance projects, the European digital framework exhibits six tensions that explain most of what happens next. | `data-claim` gains `clm-overlap-one-control-set` («A single recommender system can engage the GDPR, the DSA, the AI Act and, for a gatekeeper, the DMA at once»; interpretation, the brief's own); `[gatekeeper]` is a glossary marker, `data-term="gatekeeper"` (R3); `data-prose="prose:synthesis"` kept; the last sentence unchanged, «seven» included (§6.4) |

### 6.3 Part X, the text

| Key | The draft | Rests on (carried by the element) |
|---|---|---|
| `part-10.li1` **optional** | Mario Draghi’s 2024 report on European competitiveness holds that the EU–US productivity gap is largely a tech gap, and names the rulebook itself as part of the problem. | `clm-draghi-diagnosis`, as now (attributed: «holds», «names»); the report's title and year from the claim and `src-ec-draghi-report` (*The Future of European Competitiveness*, 9 Sep 2024) (R3); «largely a tech gap» kept; 22 → 28 words |
| `part-10.li2` | Europe has effectively lost the cloud and foundation-model race, but retains a credible position in autonomous robotics and AI services. | `clm-draghi-statistics`, as now, `data-prose="prose:synthesis"` kept; **«robotics and vertically-integrated AI» becomes the claim's «autonomous robotics» and «AI services»** (§6.4); «effectively lost» kept; 19 → 20 words |
| `part-10.li3` | The proposed Cloud and AI Development Act pairs internal-market and industrial-policy bases, as the Chips Act does. Its sovereignty logic sits in tension with the Data Act’s interoperability mandate. | `clm-cloud-ai-act-dual-basis` and `clm-sovereignty-vs-interoperability`, as now; **«proposed» from the claim's statement and the record (`status:proposal`, «NOT LAW»)** (§6.4); «as the Chips Act already does» → «as the Chips Act does», «however» and «own» dropped, to bring the bullet under R2: 34 → 29 words |
| `part-10.p2` | Around 70% of foundation models have been developed in the US since 2017, and the largest European cloud operator holds just 2% of the EU market. Mario Draghi’s 2024 report on European competitiveness, which gives both figures, names the rulebook itself as part of the problem. Everything in Parts I to IX describes a Union that legislates well and produces little. That is now the official diagnosis, not a critique from outside. | `data-claim` gains `clm-draghi-statistics` (both figures, located in the report, Part A, p. 24) beside `clm-draghi-diagnosis` (the rulebook named as part of the problem); `data-prose="prose:synthesis"` kept; the last two sentences unchanged, «official» included (§6.4) |
| `part-10.p4` **offered** | *the first sentence unchanged;* Its centrepiece, the proposed Cloud and AI Development Act, rests on a dual legal basis: Article 114 TFEU (internal market) and Article 173(3) TFEU (industrial competitiveness). *the third sentence unchanged* | `clm-cloud-ai-act-dual-basis`, as now; «proposed», as in `part-10.li3` (§6.4). Beyond the section's opening sentence, so outside what the prompt asks a draft to reach: offered because it is the same status the thread now states, and the author may decline it |

### 6.4 What the draft takes out, and what it keeps (R10)

- **For the author to decide — statements no claim and no record states:**
  - **Part VII, kept:** «the sharpest evidence in the whole brief» (`part-7.li2`, unchanged), «the provision that actually changes
    boardroom behaviour» (`part-7.li3`), «the worst in the entire digital acquis» (`part-7.p2`) — three rankings no claim states, kept
    because they carry the Part's argument (R9); and «the part of the rulebook where the EU chose directives over regulations», which
    holds of NIS2 and CER but not of DORA and CRA, two of the Part's four instruments (§1.4). If the author prefers, the sentence can read
    «Cybersecurity is the part of the rulebook where the EU chose directives for its two baseline instruments…» — not drafted, because
    no claim calls CER baseline.
  - **Part IX, changed:** «Six structural tensions recur across every instrument» becomes «across the rulebook»: the body says the
    framework «exhibits» six tensions, and the fifth is about gatekeepers and VLOPs (§2.4). Restoring it restores it as it was.
  - **Part IX, kept:** «the master variable», «Behavioural change is the output that matters; revenue is not» (`part-9.li2`, unchanged),
    «seven separate compliance projects» and «explain most of what happens next» (`part-9.p2`).
  - **Part X, kept:** «effectively lost … race» (`part-10.li2`), «Everything in Parts I to IX describes a Union that legislates well and
    produces little» and «That is now the official diagnosis» (`part-10.p2`). «Official» is the author's word for a report the Commission
    publishes and the site does not adopt (§3.4); if the author prefers, the sentence can read «That is now the diagnosis of a report the
    Commission published, not a critique from outside».
- **Corrected towards the claim or the record:** `part-7.li3` said management bodies are «accountable, and potentially liable, for
  cyber-risk oversight»; its claim says they must approve and oversee the measures and can be held liable for the entity's infringements,
  and the draft says so. `part-9.li3` named «enforcement decisions» and not delegated acts or harmonised standards; the draft gives the
  claim's list. `part-10.li2` said Europe retains a position in «vertically-integrated AI»; the claim measures AI services, and vertical
  integration is what Draghi argued for. `part-10.li3` (and, offered, `part-10.p4`) described the Cloud and AI Development Act without
  saying it is a proposal; the claim says «proposed», the record «NOT LAW».
- **Added to the first layer, from claims or records that were not attached:** the referral of 8 July 2026, its four Member States and
  the request for sanctions, the deadline and «four» (`part-7.p2`, `clm-nis2-transposition-failure`, `clm-nis2-only-four-on-time`, the
  `nis2` record); the recommender system and its four laws (`part-9.p2`, `clm-overlap-one-control-set`); the 70% and 2% figures and the
  report's name and year (`part-10.p2`, `clm-draghi-statistics`).
- **Kept, each caveat of the passages rewritten:** «can be held liable» (`part-7.li3`: liability is possible, not automatic); «only four
  Member States met it» in the derived claim's words, whose note keeps «met the deadline» as the site's reading (`part-7.p2`); «asked for
  financial sanctions» — a request, not a sanction (`part-7.p2`); «Around» 70% and «just» 2% (`part-10.p2`); «holds» and «names», the
  report's position and not the site's (`part-10.li1`, `part-10.p2`); «as the Chips Act does», the correction of 27 Sep 2026
  (`part-10.li3`); «can engage» and «if its operator is a gatekeeper» (`part-9.p2`); «effectively» (`part-10.li2`). `prose:critique` and
  `prose:synthesis` stay on every element that had one.
- **Made less specific:** `part-9.li3`'s «to the Commission» becomes «to Commission guidelines»: the claim names the guidelines, not the
  institution; the heading of section 3 («delegation moves power to the executive») is unchanged. `part-10.li3` drops «however» and «own»
  to meet R2. `part-7.p2`'s «failing to transpose … into national law» is the Commission's ground in the words of its release's title,
  with «into national law» said in words where `part-7.li1` says «national transposition»; **no glossary entry or claim defines
  transposition** (R3: reported).
- **No scale was given to any number** (R6): «four», 70% and 2% are counts and shares, and no claim compares them with anything else.
- **Found, not changed:** `part-7.p3` (48 words), `part-9.p8` (65) and `part-10.p3` (41) are over 40, inside paragraphs no opening reaches;
  `part-7.p3` opens with «Article 21 NIS2 sets…» (R7), under no heading. The chips `part-7.span4` («Art. 20 = board accountability») and
  `part-10.span3` («Dual legal basis: Art. 114 + 173(3)») name articles and, the second, an act that is a proposal without saying so. The
  «Terms in this Part» recap of Part IX lists VLOP only, and would not list the three markers the draft adds; W3 added markers without
  changing a recap. `clm-capacity-ambition-gap`'s statement still says «a few hundred staff», where its note says the prose replaced it on
  22 Oct 2026. The record `cloud-ai-development-act` still says «First instrument in this field with industrial competitiveness as an
  explicit co-basis» (§3.4). `part-10.p4`'s «pivoting from regulatory superpower to production powerhouse» is in no claim. All are the
  author's or Track M's, not a rewrite's.

### 6.5 The rules, checked against the draft

| Rule | Part VII | Part IX | Part X |
|---|---|---|---|
| R1 · a case first | yes: the Commission taking four named Member States to the Court; the first sentence names no article, no acronym and no category of the law | yes: a recommender system; the first sentence names no article, no category and no acronym but «EU» | yes: foundation models and a cloud operator; the first sentence names no article and no category, its abbreviations «US» and «EU» |
| R2 · bullets under 30 words, article last | yes: 20 · 25 · 29; «(NIS2 Art. 20)» last | yes: 21 · 29 · 24; no article | yes: 28 · 20 · 29; no article |
| R3 · a term explained, or a marker placed | **in part**: NIS2 from the glossary in the first paragraph, markers on the four acronyms (optional); **not explained**: transposition (said in words), management bodies, Member States, digital acquis | **in part**: the capacity-ambition gap explained; open-textured by its example; markers on delegated acts, harmonised standards, gatekeeper; **not explained**: recommender system, codes of practice, GDPR, DSA, AI Act, DMA | **in part**: Draghi's report named (optional in the thread, in the first paragraph regardless); **not explained**: foundation model, cloud, internal-market and industrial-policy bases, Chips Act, Data Act, interoperability mandate |
| R4 · layer 1 none over 30; layers 1–2 average ≤ 20, none over 40 | **in part**: layer 1 none over 30; the Part averages 20.9, as before; `part-7.p3` (48) not drafted | **in part**: layer 1 none over 30; the Part averages 18.7; `part-9.p8` (65) not drafted | **in part**: layer 1 none over 30; the Part averages 17.1; `part-10.p3` (41) not drafted |
| R5 · lists of more than four as lists | yes | yes | yes |
| R6 · no invented scale | yes | yes | yes |
| R7 · rules in words, articles in brackets | yes, in the dek and the bullets; `part-7.p3` still opens with an article (not drafted) | yes | yes, in layer 1; the offered `part-10.p4` changes one word of a second sentence that names its articles, as now, and opens no section |
| R8 · method after substance | not applicable | not applicable | not applicable |
| R9 · the voice | the author's to judge: «sharpest evidence», «actually changes boardroom behaviour», «it is paying for that choice», «the worst in the entire digital acquis» kept | the author's to judge: «Vagueness is delegation», «move real lawmaking power», «the master variable», «revenue is not» kept | the author's to judge: «effectively lost», «legislates well and produces little», «the official diagnosis» kept |
| R10 · nothing a claim asserts changes | yes, by §6.4, with one bullet brought back to its claim | yes, by §6.4, with one bullet brought back to its claim and one unregistered statement weakened | yes, by §6.4, with two bullets brought back to their claim and record |

### 6.6 The measure of §4, on the draft

On a copy of the repository with the draft applied, outside it (a scratch worktree; not kept), the optional and offered edits included,
the reading times written and the footer regenerated:

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part VII, before → the draft | 11 → 14 | 20.9 → 20.9 | 1 (9%) → 1 (7%) | 1 → 1 | 566 → 628 · **2 → 3** |
| Part VII's first layer, before → the draft | 7 → 10 | 16.6 → 17.8 | 0 → 0 | 0 → 0 | 116 → 178 words |
| Part IX, before → the draft | 21 → 23 | 18.4 → 18.7 | 2 (10%) → 2 (9%) | 1 → 1 | 522 → 564 · 2 |
| Part IX's first layer, before → the draft | 6 → 8 | 15.2 → 16.6 | 0 → 0 | 0 → 0 | 91 → 133 words |
| Part X, before → the draft | 27 → 29 | 16.6 → 17.1 | 1 (4%) → 1 (3%) | 1 → 1 | 685 → 735 · 3 |
| Part X's first layer, before → the draft | 7 → 9 | 16.4 → 18.1 | 0 → 0 | 0 → 0 | 115 → 163 words |
| The whole brief | 411 → 418 | 20.7 → 20.7 | 66 → 66 | 22 → 22 | |

**All three Parts are longer** — by 62, 42 and 50 words — because each first paragraph now opens with a case before the structure, and
three bullets say in words what an article or a looser phrase said. **Part VII's reading time goes from 2 to 3 minutes** (628 words at 230
a minute is 2.7): `node tools/reading-time.mjs --write` sets every copy, including the numeral in the eyebrow `part-7.span1` in it, fr and
es, which is not a translation and is not declared superseded, but whose recorded Italian review reads as stale until the author records
it again. Every first layer is longer per sentence than before, and still none over 30. On that copy: `tools/evidence-audit.mjs --as-of
2026-12-12` 0 errors, 11 warnings, the only line changed being the prose coverage (one passage, `part-9.p2`, registered where it was
classified: 148 registered, 21 classified, 0 unclassified); `validate` 0 errors · 7 warnings; `design-qa`, `i18n-audit`, `seo-audit` 0 · 0.
**Nothing here says the draft is clearer** (§8, «Block W: the comprehension test's readers»).

**What W4.4 would cost** (`docs/WRITING-STYLE.md` §5), the optional and offered edits included: twelve keys withdrawn from
`i18n/{it,fr,es}.json` and declared `superseded` — `part-7.p1`, `li1`, `li3`, `p2`; `part-9.li1`, `li3`, `p2`; `part-10.li1`, `li2`,
`li3`, `p2`, `p4` — ten without the optional two and eleven without the offered one; Part VII's dek in `data/brief.json`; Part VII's reading
time in every copy.

## 7 · After W4.4: applied and measured (W4.5)

**Applied on 12 Dec 2026** as drafted, the optional and offered edits included (§8, «W4.4: the drafts of Parts VII, IX and X applied»):
§6.1, §6.2 and §6.3 word for word in `index.html`, with the glossary markers on NIS2, CER, DORA, CRA, delegated acts, harmonised standards and
gatekeeper; Part VII's dek in `data/brief.json`; `part-7.p1`, `li1`, `li3`, `p2`, `part-9.li1`, `li3`, `p2` and `part-10.li1`, `li2`, `li3`,
`p2`, `p4` withdrawn from `i18n/{it,fr,es}.json` and declared `superseded` (48 keys in it and fr, 56 in es), so the three editions show the
English for those strings, marked; `clm-nis2-transposition-failure`, `clm-nis2-only-four-on-time` and the `nis2` record attached to
`part-7.p2`, `clm-overlap-one-control-set` to `part-9.p2`, `clm-draghi-statistics` to `part-10.p2`; the reading times derived again — Part
VII from 2 to 3 minutes, in the eyebrow `part-7.span1` of every edition too; the editions regenerated. The test A8 of `tools/selftest.mjs`
gives the withdrawn Italian keys a placeholder in its scratch copy (§8, «W4.4: the test A8 and the twelve withdrawn Italian keys of Parts
VII, IX and X»); A7 needed nothing.

**Measured on the page as applied**, by the method of §4 — the figures of §6.6:

| | Sentences | Words per sentence | Over 30 words | Over 40 words | Words · minutes |
|---|---:|---:|---:|---:|---:|
| Part VII, before → after | 11 → 14 | 20.9 → 20.9 | 1 (9%) → 1 (7%) | 1 → 1 | 566 → 628 · 2 → 3 |
| Part IX, before → after | 21 → 23 | 18.4 → 18.7 | 2 (10%) → 2 (9%) | 1 → 1 | 522 → 564 · 2 |
| Part X, before → after | 27 → 29 | 16.6 → 17.1 | 1 (4%) → 1 (3%) | 1 → 1 | 685 → 735 · 3 |
| The whole brief, before → after | 411 → 418 | 20.7 → 20.7 | 66 (16%) → 66 (16%) | 22 → 22 | |

**Every Part, after W4** (the same method; the boxes, tables and captions are not counted).

| Part | Sentences | Words per sentence | Over 30 | Over 40 | Rewritten |
|---|---:|---:|---:|---:|---|
| I · the architecture | 49 | 18.4 | 5 (10%) | 2 | W3 |
| II · GDPR | 47 | 19.6 | 7 (15%) | 1 | W3 |
| III · DSA | 40 | 19.6 | 5 (13%) | 1 | W3 |
| IV · DMA | 49 | 24.6 | 12 (24%) | 5 | W2 |
| V · AI Act | 58 | 21.3 | 13 (22%) | 2 | W1 |
| VI · Data Act | 15 | 18.8 | 1 (7%) | 1 | no |
| VII · the cyber layer | 14 | 20.9 | 1 (7%) | 1 | W4 |
| VIII · Digital Omnibus | 29 | 25.5 | 9 (31%) | 3 | W2 |
| IX · synthesis | 23 | 18.7 | 2 (9%) | 1 | W4 |
| X · innovation | 29 | 17.1 | 1 (3%) | 1 | W4 |
| XI · assessment | 23 | 21.1 | 4 (17%) | 1 | no |
| Annex B · method | 42 | 21.1 | 6 (14%) | 3 | no |

**What W4 did that W1–W3 did not.** It found the least to shorten — no first layer had a sentence over 30, and only one bullet broke R2's
length — and the most first-layer statements that said other than what they rest on: four, against two in W3 and one in W2. One of them
was a status: the thread spoke of the Cloud and AI Development Act without the word that says it is not law, which the claim and the record
both say. Three Parts are longer (62, 42 and 50 words) and one reading time moved; Part VII's average is unchanged at 20.9, because its new
sentences are as long as its old ones. The work was R1 in every first paragraph, the case taken from a claim or a record that was already in
the Part but not in its first layer.

**The sessions after W4** (the estimate «redone from the results of W1–W4», the prompt's W4.5; decided in §8, «W4.5: the sessions after
W4, and W5's prompt»): three units remain — Part VI (18.8), Part XI (21.1) and Annex B (21.1). **One more session**: W5
(`docs/prompts/w-5-parts-vi-xi-annex-b.md`), with Part VI only once Track M's `data-act` session (12 Jan 2027) has its closure in §8, and
Annex B only if the author decides that a session rewrites it — it is the author's own text but for `annex-b.p1`. Five W sessions in all,
as W2.5 and W3.5 estimated. The cost to read alongside it: 48 Italian and French strings and 56 Spanish now show the English, and none can
be reviewed until it is translated.

**What W4 does not establish.** That the new first layers are easier to understand: no reader has read either version, and §5's questions
wait for readers. That the cases chosen are the right ones: each is the one case the Part's claims and records offered, and the author chose
from drafts that offered no other. That any statement of Parts VII, IX or X is true: nothing was re-read from a legal text, and the claims
say what was checked and when — the referral of 8 July 2026 and the Commission's grounds (`clm-nis2-transposition-failure`, the `nis2`
record, re-read on 21 Oct 2026) and the proposal's status (`cloud-ai-development-act`, `status_as_of` 27 Aug 2026) are live, and are Track
M's to re-verify, not this session's. That the four corrections are complete: they are what a comparison of each first-layer sentence with
its claims found, not a re-verification.

## 8 · What these notes do not establish

That any sentence of §1, §2 or §3 is true: the claims say what was checked and when, and nothing was re-read here. That the first layers
were hard to understand: §4 measures length, and the comprehension test is the measure, not yet taken. That §1.1, §2.1 and §3.1 are exactly
what a reader sees in every edition: they are the English; the Italian, French and Spanish editions translate the same keys. That the
glossary's definitions placed as markers are right: they are the glossary's, read and not checked here.
