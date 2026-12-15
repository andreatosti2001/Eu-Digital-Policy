# Source policy

**Lifecycle:** active · **Authority:** normative · **Home of:** what may be cited · **Catalogue:** `docs/README.md`

**Status:** binding. Governs what may be cited, what a citation is allowed to
support, and the absolute prohibition on inventing legal facts. Expands
`AI-SAFE-BOUNDARIES.md` §0.1–§0.2 and §3; where they differ, the stricter
reading governs.

---

## 1. The rule that outranks every other rule

**Never invent a legal fact.**

An article number, a date, a fine amount, a status, a Member State position, a
publication title, a URL, a case number, a recital: if it has not been read in
the source, it does not go in. Not as a placeholder, not "pending verification",
not because it is almost certainly right, not because a model is confident, and
not because the shape of the record has a hole in it.

Where a value is not established, the record says so in its own vocabulary:
`requires_verification: true` with a `verification_note`, `url_status:
url:none` with a `resolution`, `legislative_status: null` with a `status_note`,
or `reference_gap` with a `gap_note`. The repository already contains records
that do exactly this, and they are the model:

> `dga` — *"Status NOT ESTABLISHED in this build. Recorded for scope-mapping
> only (§24). No primary source consulted. Must not be rendered with a status
> until verified."*

That record is **correct**. An agent that "helpfully" fills in the DGA's status
from general knowledge has broken the project.

**A related prohibition:** several provisions carry the note *"Article number
and heading recorded from general knowledge of the instrument; confirm the
wording against the consolidated text before display."* Those notes are a debt
the project has admitted. An agent may not remove such a note without having
read the consolidated text, and may not add a new record carrying that
justification — general knowledge is not a source.

## 2. Never turn uncertainty into certainty

Every transition from an uncertain state to a certain one is a **substantive
claim about the world** and is governed by `VERIFICATION-POLICY.md`. Any of the
following is a Class C or D change, never automatic:

- clearing `requires_verification`
- setting `last_verified` on a record that had none
- moving `url_status` from `url:none` to `url:live`
- removing `reference_gap` / `gap_note`
- filling a `null` `legislative_status`, `action_status` or `payment_status`
- narrowing a `date_precision` (`month` → `day`)
- removing a `verification_note` that describes a limit

The reverse — marking something *less* certain than it was recorded — is always
permitted and never needs approval. **Uncertainty flows in one direction
freely.**

## 3. Commentary is not primary legal authority

The tiers in `data/taxonomy.json`, and what each may carry:

| Tier | What it is | Grade it can support |
|---|---|---|
| `tier:1` | The legal text; a court judgment | **Primary law** |
| `tier:2` | A regulator or an EU institution | **Official source** |
| `tier:3` | Research, academic work | **Secondary only** |
| `tier:4` | Press, advocacy, industry submission | **Secondary only** |

`js/format.js` `evidenceGrade()` implements this and takes the **strongest
direct** source. Consequences an agent must not attempt to route around:

- **Tiers 3 and 4 can never produce a "Primary law" or "Official source"
  grade**, however many of them agree. Ten think-tank papers do not make a legal
  fact.
- **A think tank quoting a regulator is still tier 4.** Cite the regulator.
  `src-itif-dma-compliance` records this explicitly: *"Note that ITIF is itself
  quoting studies for the first phrase."*
- **Adjusting a source's `tier` to raise a claim's grade is falsification.**
  Tier describes the publisher, not the usefulness of the citation.
- **`tier:1` is enforced, not just described.** `tools/source-contract.mjs`
  `TIER1_TYPES` admits only regulation, judgment, legislative-document and
  decision; `tools/validate.mjs` fails on a tier:1 press release, court press
  release, guidance page or report (AUDIT-2026-09-25 T-31, after 22 such records
  had to be moved to tier:2 in T-30).
- A source's `publisher` must resolve to an institution ID (or `eu`), so
  "who says this" is itself structured data.
- **Who may carry which tier is a register, in code** (15 Dec 2026; `docs/ROADMAP-v2.md` §8, «Source reliability,
  automatic: piece 1, the publisher register»). `PUBLISHER_REGISTER` in `tools/source-contract.mjs` gives each exact host the
  highest tier a document published there may carry; `tierCeiling()` applies it, with the rule above that tier:1 is only for
  `TIER1_TYPES`. A host not in the register gets **no** tier, never a plausible one. It is a ceiling — a record may sit below it —
  and says nothing about whether a source supports a claim. Only a person can add a host (`tools/` is never automatic).
  `eucrim.eu` (ceiling `tier:3`) and `judiciary.house.gov` (`tier:4`) are in it by the author's row (§8, «… the two hosts left to
  the author»); the one Commission decision the committee released stays `tier:2` as a named exception (`REGISTER_EXCEPTIONS`), pinned
  to its record, its address and its tier.
  `tools/validate.mjs` applies it to every record, offline (§8, «… piece 4, the check on every source record»): an error for
  `tier:1` or `tier:2` on a host not in the register, for a tier above the host's ceiling, and for a type that differs from the one
  the CELEX class in the address gives (`TYPE_BY_CELEX_CLASS`, a map read out of the corpus); a warning for an unexpected publisher.
  `tier:3` and `tier:4` need no registration.

## 4. What a source does for a claim

Every entry in `claim.sources[]` carries a `supports` value. Only
`supports:direct` can raise a grade. A source that supplies context, background
or a contrary position is recorded with its true relation and is **not** a
substitute for a missing direct source.

## 5. Self-citation

`src-brief-original` is the brief citing itself. It is **not a source**, and the
code treats it as one everywhere:

- `evidenceGrade()` filters it out before grading. A claim whose only direct
  source is the brief grades **Unresolved**, not "Secondary".
- `freshness.mjs` classifies it `self-reference — not a source at all`.
- `validate.mjs`'s unverified report excludes it when looking for a "strongest
  direct" source.

**40 claims currently rest on nothing but the brief itself** (audit F-08,
independently reproduced). That number is meant to be uncomfortable. An agent
may not reduce it by attaching a loosely related substitute.

## 6. The asterisk, and the prohibition on closing a gap the wrong way

An asterisk in the running text means **the reference is missing, not that the
statement is doubted**. It appears on a claim graded *Unresolved*, and on a
claim that is partly sourced with a named hole (`reference_gap` + `gap_note`).

From `tools/_refsweep.mjs`, and binding:

> *"Nothing was attached because it looked related — the method note forbids
> that, and a loosely related substitute is worse than an admitted gap because
> it looks resolved."*

A gap is closed by finding the publication the brief was pointing at, opening
it, and confirming it says what the brief says it says. It is closed by nothing
else. An unclosed gap is a correct state.

## 7. Provenance every source must carry

- `id`, `tier`, `type`, `title`, `publisher`
- `url` **and** `url_status`; if `url:none`, a `resolution` naming *why*:
  - `url-not-located` — publication identified, no stable URL found; findable
  - `publication-not-identified` — no specific publication named; **cannot** be
    fixed by finding a link
  - `self-reference` — not a source at all
- `published`, `accessed`
- `note` — what was checked, when, and what the source actually says

The `note` on the sources resolved in the August 2026 sweep is the standard:
what was located, on what date, and how closely it matches the brief's
characterisation.

### 7a. The contract has ONE home, and it is executable

The list above is prose. **`tools/source-contract.mjs` is the contract**, and
`tools/validate.mjs` enforces it on every record: 12 required fields, 2
optional, each with its shape, why it exists, who writes it and who reads it. A
record missing one, carrying a value of the wrong shape, or carrying a field the
contract does not name is an ERROR. `tools/selftest.mjs` §B plants a violation
of every rule in it.

Before SESSION 30 the validator asked whether four values *resolved* — `tier`,
`type`, `url_status`, `publisher` against the taxonomy and the institutions —
and never whether a record had the other eight at all. A source with no `title`,
no `accessed` and no `note` passed every check in this repository.

| | |
|---|---|
| **required (12)** | `id` · `tier` · `type` · `publisher` · `publisher_name` · `title` · `url` · `url_status` · `published` · `accessed` · `language` · `note` |
| **optional (2)** | `resolution` — **required when `url` is null** · `resolution_note` |

`publisher` and `note` are nullable and their null is not a gap: 25 records name
a non-EU publisher, whose name is in `publisher_name`, and 11 have nothing to
add beyond the citation. `published` accepts `YYYY`, `YYYY-MM` and
`YYYY-MM-DD`, because some documents carry only a month or a year and padding
one to a day would invent precision.

### 7b. Six fields the governance grant names that this dataset does not have

`agent/policy/governance.mjs` allowlists eight fields on `data/sources.json` for
limited autonomy. Two exist — `url` and `url_status`. Six do not, on any of the
77 records, in no `$description` and in no `$note`: `last_retrieved`,
`retrieved_at`, `checksum`, `content_hash`, `recheck_interval`,
`freshness_window`. `agent/improve/reach.mjs` measured this and
`tools/source-contract.mjs` records it as **`ABSENT_BY_DESIGN`**.

**They are not a TODO.** Every one asserts that a document was FETCHED, and §8
below is the reason that cannot honestly be written here: no URL in this
repository has ever been retrieved. A `checksum` written without retrieving the
document is a fabricated fact about evidence, which is the first prohibition in
`AGENTS.md`. A source record carrying one is refused **by name**, with that
reason, rather than as an unknown key — so a future session reading the grant
and concluding the fields are simply missing meets the explanation instead.

A permission over a surface that does not exist is not a hazard: it can do
nothing. What was missing was anybody writing down which of the two lists is the
data model. This one is.

## 8. Reachability is asserted, not measured

`url_status` is a **stored assertion by whoever last edited the record**.
Nothing in this repository has ever fetched a URL — `freshness.mjs` prints its
counts under a heading reading `SOURCE REACHABILITY` but performs no network
I/O (audit F-12).

An agent must not describe `url:live` as verified, and must not report the
freshness output as evidence that links work.

## 9. Legal-text conventions

- Cite the **consolidated** text on EUR-Lex for anything in force.
- Quotations from and links to EU legal texts carry those documents' own reuse
  terms, which this site neither extends nor restricts.
- **The repository is licensed under CC BY 4.0**, declared by the author on
  21 October 2026 over the analysis, the datasets and the code (`LICENSE`).
  It does not reach the EU texts and other publications the site quotes. No
  agent may change, remove or reinterpret it — that is the author's decision
  alone (Class D).
- The independence disclaimer and the "not legal advice" statement are on every
  page by design and may not be moved into JavaScript-rendered chrome.

## 8. Reading the legal text itself (27 September 2026)

**The Official Journal is retrievable here, by CELEX number, from the Publications Office.**
EUR-Lex answers this environment with an AWS WAF challenge (HTTP 202, empty body), which is
why nine source records cite privately published reproductions and say so. The Publications
Office's Cellar serves the same Official Journal text by content negotiation:

```
curl -sL -H "Accept: application/xhtml+xml" -H "Accept-Language: eng" \
  http://publications.europa.eu/resource/celex/32016R0679
```

Every legal verification made on 27 Sep 2026 used this route and names the CELEX number it
read. A record that says "read from the Official Journal" means this document, not a
reproduction of it.

**Primary law takes priority over its reproductions.** A privately published reproduction of a
legal text now carries `reproduces: <the tier-1 record of the text>` (`tools/source-contract.mjs`).
It keeps tier 4 — it cannot borrow the tier of what it copies, and `evidence-audit.mjs` refuses
one that does — and a claim of law whose only support for the text is a reproduction is
reported as `secondary-reproduction-only` until someone reads the Official Journal. Three
claims were upgraded that way on 27 Sep 2026; the remediation backlog lists the rest.

**A claim of law citing the legal text needs an article.** Direct support from a tier-1
legislative source without an article, recital or annex locator is an error in
`tools/evidence-audit.mjs`. `docs/EVIDENCE-MODEL.md` §3 grades locators.

## Moved from `AGENTS.md` (26 Nov 2026, D4)

> **Moved verbatim from `AGENTS.md`** at `064488c` (lines 398–405) on 26 Nov 2026 by documentation session D4, on the
> author's row «Checkpoint D4.1 of the documentation session D4: the map of the moves out of `AGENTS.md`» (`docs/ROADMAP-v2.md` §8;
> `docs/AGENTS-ENTRY-MOVES.md`, units V4). Kept as `AGENTS.md` carried it: «above» and «below» in it refer to
> that file, and each dated claim is as of its own date. `AGENTS.md` keeps one line for each, pointing here.

**`tools/source-contract.mjs` is the one contract a source record satisfies** — 12 required
fields, 2 optional, each with its shape, why it exists, who writes it and who reads it —
and `validate.mjs` enforces it. Before SESSION 30 the validator asked whether four values
RESOLVED and never whether a record had the other eight at all, which is how the governance
grant could allowlist eight fields of which six exist on none of the 77 records.
**Those six are `ABSENT_BY_DESIGN` and are not a TODO**: every one asserts a document was
FETCHED, and no URL here has ever been fetched (AUDIT F-12), so writing one would be a
fabricated fact about evidence. A record carrying one is refused by name.
