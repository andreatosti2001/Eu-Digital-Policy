# WRITING STYLE — how the brief is written for its primary reader

**Lifecycle:** active · **Authority:** normative · **Home of:** the style sheet for the brief's prose and the comprehension test, binding since W1 · **Catalogue:** `docs/README.md`

**Status: binding** (12 Dec 2026, §8, «W1.5: `docs/WRITING-STYLE.md` binding»): every later rewrite of the brief's prose is held to
it, with R3, R5 and R10 amended by «W1.5: the verdict on R1–R10» after the pilot on Part V (`docs/W1-PART-V-NOTES-2026-12-11.md`).
Rewrites are drafted by a session and edited and approved by the author (§8, «W1.5: who drafts the rewrites after W1»). The comprehension
test of §4 is still the measure, and still has no readers. *The status before, kept:* **Status: a proposal.** Written on 8 Dec 2026 by the content-readability session W0 (`docs/ROADMAP-v2.md` §8, «The scope of the
content-readability session W0»), on `claude/content-readability-w0`. **Nothing here binds a session until a row of §8 adopts it.**
It is the style sheet that block W of `docs/POST-V2.md` (the addition of 8 Dec 2026) proposes to apply; that block says when and in
what order. No prose of the brief was rewritten to write it: editing the argument is the author's work (`docs/AI-SAFE-BOUNDARIES.md` §2).

---

## 0 · The reader

**Decided** (§8, «W0: the brief's primary reader»): the brief's first layer is written for **the informed non-lawyer** — policy
staff, journalists, students, people in tech. They know what the EU is and roughly what it does; they do not know what Article 114
TFEU is, what «transposition» means, or why «entry into force» and «application» differ. The other readers of
`docs/DISCOVERABILITY-STRATEGY.md` §1 are served by the deeper layers, which keep their precision.

A test for any sentence in the first layer: **could a reader of a serious newspaper act on it without looking anything up?**

## 1 · Three layers, one text

The brief already has the parts of a layered text; this names them and says which reader each is for.

| Layer | What it is in `index.html` | Written for | Rule |
|---|---|---|---|
| 1 | the Part's title, its dek, the «Essential thread» box, and the Part's first paragraph | the primary reader | understandable with no other part of the page |
| 2 | the body: headings and running prose | the primary reader, reading on | each section opens with its point, then its detail |
| 3 | MECHANICS and CRITIQUE boxes, tables, footnotes, «Terms in this Part», provenance | specialists | precision first; article numbers, thresholds and citations live here |

Nothing moves between layers to make a page look simpler: a caveat that qualifies a layer-1 statement stays in layer 1 (§3, R10).

## 2 · The baseline, measured on 8 Dec 2026

Sentences of the running prose (`<p>` and `<li>` with more than four words, split at a full stop followed by a capital), from
`index.html` on this branch, by a scratch script that is not kept; Annex A is a table and has none.

| | Sentences | Words per sentence | Over 30 words | Over 40 words |
|---|---:|---:|---:|---:|
| Whole brief | 375 | 21.6 | 72 (19%) | 26 |
| Part IV (DMA) | 43 | 25.9 | 13 (30%) | 6 |
| Part V (AI Act) | 47 | 24.6 | 16 (34%) | 2 |
| Part VIII (Digital Omnibus) | 24 | 28.3 | 11 (46%) | 5 |
| Part X (innovation) — the lightest | 26 | 17.3 | 1 (4%) | 1 |

Reading times at 230 words a minute are now derived (`tools/reading-time.mjs`): 6–7 minutes for Parts I–V, 56 minutes for the
whole brief. **What this does not measure:** whether a reader understands a sentence. Length is a proxy, and §4 is the measure.

## 3 · The rules

Each rule says what to do, why, and how a reviewer checks it.

**R1 · Open with a case, not the framework.** A Part's first paragraph starts from something a reader can picture — a product, a
company, a decision, a date that affects them — and reaches the legal structure second. *Check:* the first sentence names no article,
no acronym and no category of the law.

> *An illustration of R1 only, not adopted text.* Part V opens today: «Regulation (EU) 2024/1689 entered into force on 1 August 2024 as
> the world's first comprehensive horizontal AI law. It is, structurally, product-safety legislation…». Under R1 it could open: «A
> CV-screening tool and a spam filter are both AI. Under the AI Act the first needs documentation, human oversight and a conformity check
> before it can be sold; the second faces almost nothing. That is the Act's logic: it treats AI like a product and scales the paperwork to
> the risk. It is also why it is late: product rules need technical standards, and those were not ready.» Every fact in it must already
> be a claim the Part registers (employment and worker management in Annex III; the Commission's position on spam filters; the delay
> and its cause) — R10.

**R2 · The «Essential thread» is for the primary reader.** Three or four bullets, each one consequence a reader could repeat, each
under 30 words. An article number appears only in parentheses at the end of a bullet, never as its subject. *Check:* read the bullets
alone; nothing in them needs the body to be understood.

**R3 · Explain a term the first time layer 1 uses it,** in the sentence, in a dozen words or fewer: «transposition — each Member State
writing the directive into its own law». The glossary stays, for layers 2 and 3. *Check:* every acronym and term of art in layer 1 is
explained where it first appears or is not used there. *Amended 12 Dec 2026* (§8, «W1.5: the verdict on R1–R10»): **the explanation
comes from the glossary's definition** (`data/glossary.json`), shortened without changing it, **or a glossary marker is placed** on the term
(`<button class="gloss" data-term="…">`); the marker is part of the text the author approves. A term with neither a glossary entry nor a
claim that defines it stays unexplained, and is reported to the author: the pilot found seven (FLOP, systemic risk, AI Omnibus,
conformity assessment, notified bodies, CE marking, post-market monitoring).

**R4 · Sentence length.** Layer 1: no sentence over 30 words. Layers 1 and 2 together: an average of 20 words or fewer per Part, and no
sentence over 40 words. Layer 3 is not held to a number. *Check:* the measure of §2, re-run on the rewritten Part.

**R5 · One idea per paragraph; a list is a list.** A parenthesis enumerating more than four items (Annex III's areas, Article 5's
prohibitions) becomes a list or moves to layer 3. *Check:* no parenthesis in layers 1–2 holds more than four commas. *Amended 12 Dec 2026* (§8, «W1.5: the verdict on R1–R10»): **a list
may stay in one sentence where a `<ul>` would cost a translation key per item** (each `pending_translation` in three locales); the
rewrite then says so, and the list's sentence is not counted against R4. Part V's prohibitions (`part-5.p3`) and Annex III's areas
(`part-5.p4`) stayed in their sentences on this ground.

**R6 · A number comes with its scale, from a source.** «10^25 FLOP» means nothing to the primary reader. Give its scale **only from a
comparison a source the Part already cites makes** — a model the Commission names as above or below it, for instance — and otherwise
say plainly that it is a threshold only the largest models cross, if a cited source says so. Never invent the comparison
(`docs/AI-SAFE-BOUNDARIES.md` §0.1). *Check:* every scale given is a registered claim.

**R7 · Rules in words, articles in brackets.** Layer 1 and the openings of layer 2 name what a rule does («the ban on social scoring»),
and the article follows in parentheses or in layer 3. *Check:* no sentence in layer 1 has an article number as its subject.

**R8 · Method after substance.** On every page, what the law does comes before how the site checked it. A status note, a claims count
(«20 claims rest under this part: 16 direct · 4 partial», as the Hybrid prototype's article page shows it) or a provenance line follows
the text it qualifies, visibly — it is never hidden (R10). *Check:* the first screen of a page, at 390 px and at 1280 px, shows
substance. W0 applied this to the instrument pages' status note (`js/instrument-view.js` `statusNote`).

**R9 · Keep the voice.** Plain is not bland. Lines that carry the argument stay — «The delay was substantively justified, and that is
itself the indictment», «an administrable proxy for an unadministrable concept», «It does not, and never claimed to». A rewrite that
loses the brief's judgement has failed even if every sentence is short. *Check:* the author reads the Part before and after.

**R10 · What a rewrite never changes.** What any claim asserts; any caveat, qualification or «where a claim is contested, both
positions are given»; the distinctions the site exists for (entry into force ≠ application; announced ≠ collected; unknown ≠ zero; no
matching rule ≠ no obligation); a «NOT LAW» label; the non-affiliation and no-legal-advice text (§0.8). A rewrite that would change one of
these is not a rewrite but an analytical change, and goes to the author as one. *Check:* in a proposal, `changes_what_a_claim_asserts` is
`false` and `caveats_preserved` lists every caveat of the passage (`agent/schemas/contracts/editorial-proposal.mjs`). *Amended 12 Dec
2026* (§8, «W1.5: the verdict on R1–R10»): **a first-layer statement that no claim and no record states goes to the author**, named in
the draft, and is never kept or dropped silently; the pilot found one («as the world's first comprehensive horizontal AI law», Part V,
dropped on the author's word). In a draft, as in a proposal, every caveat of the passage is listed and found again (W1's notes, §6.2).

## 4 · The comprehension test

Length is a proxy; this is the measure. It needs real readers, so **a person runs it**; a session prepares it and records it.

1. **Before a Part is rewritten**, the session writes three questions whose answers are in that Part's layer 1 (what the instrument
   does; whom it affects; one date or one consequence that matters), and the answers, each tied to a claim the Part registers. The author
   approves the questions.
2. **Three to five readers who match §0** — not lawyers, not people who have read the brief — read layer 1 of the current Part, without
   the body, and answer. Then a different three to five read the rewritten layer 1. The same questions, no time limit, no help.
3. **The result is the share of right answers, before and after,** reported per question with the number of readers. **Pass:** at
   least two of three questions answered right by most readers after the rewrite, and no question answered worse than before. Five readers
   is a signal, not a statistic, and the report says so.
4. **Recorded** as a dated `run` document (`docs/DOCUMENTATION-ARCHITECTURE.md` §3), with the questions, the anonymous answers and the
   text each group read. No reader's name or identifying detail is recorded.

## 5 · What a rewrite costs in this repository

A rewritten passage is not only new words. Each of these follows from rules already in force:

- **Claims.** Every substantive passage is registered to claims or classified (`tools/evidence-audit.mjs`: 0 errors). A passage
  rewritten keeps its registration, or the registration is redone in the same change.
- **Translations.** Every changed string with a `data-i18n` key is declared `superseded` in it, fr and es in the same change
  (`docs/DATA-GOVERNANCE.md` §6); the Italian edition's recorded reviews of those keys become stale until the author records them again.
- **Titles and deks** have two homes, `index.html` and `data/brief.json` (`docs/AI-SAFE-BOUNDARIES.md` §4): a changed one is changed
  in both.
- **Reading times** follow the text: `node tools/reading-time.mjs --write`, then `node tools/_footer.mjs`. `tools/design-qa.mjs` fails
  until they do.

## 6 · What this document does not establish

That the rules are right for this brief: the pilot (block W, W1) and its comprehension test are how they are tested, and the author
may change any of them. That a shorter sentence is clearer. That five readers represent the primary reader. That any rewrite is
approved: each is the author's. That the thresholds in R2 and R4 (30, 20, 40 words) are anything but round numbers chosen against the
baseline of §2.

*Added 12 Dec 2026, after W1* (§8, «W1.5: the verdict on R1–R10»): the pilot established what the rules cost on one Part and how the
measure of §2 moved (Part V: 24.6 → 21.4 words a sentence, 34% → 22% over 30, **91 words longer**); it did not establish that the new
text is clearer, because no reader read it. A rewrite that follows R1 and R10 can lengthen a Part: shorter sentences are not a shorter
text.
