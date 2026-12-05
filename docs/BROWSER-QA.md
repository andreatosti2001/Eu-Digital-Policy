# Browser QA

**Lifecycle:** active · **Authority:** reference · **Points to:** `agent/browser/` · **Catalogue:** `docs/README.md`

**SESSION 19.** The repository's own browser regression suite: `agent/browser/`.
**Status:** operational. Runs locally and in GitHub Actions.
**Read with:** `docs/IMPLEMENTATION-QA.md` (which makes it a gate) and `docs/UX-AUDIT.md`
(which said what a static read could not settle).

---

## 1. What this is, and why it exists

`docs/CURRENT-ARCHITECTURE.md` §12 ends with a sentence this session is the answer to:

> **There is no test runner.** The Playwright suites used during development live outside
> this repository.

And AGENTS.md carries the consequence as a known hazard: *"Nothing here has ever opened a
page."* `agent/ux/` audited the interface by reading the markup, the stylesheets and the
modules, and produced **twelve open questions** saying what a static read could not settle
(`docs/UX-AUDIT.md` §7). This suite is the first thing in this repository that opens one.

**It installs nothing.** No `package.json`, no lockfile, no Playwright. It drives a browser
already on the machine over the Chrome DevTools Protocol, using Node 22's global
`WebSocket`. That is not minimalism for its own sake: adding a dependency here is red tier
(`docs/AUTONOMY-POLICY.md` Class D), and
`agent/schemas/contracts/implementation-proposal.mjs` already refuses one by contract. A
suite that had to violate the architecture to test it would be testing a different
repository.

```
node agent/browser/cli.mjs                     # everything
node agent/browser/cli.mjs --quick             # a subset
node agent/browser/cli.mjs --only search,dialogs
node agent/browser/cli.mjs --json              # incl. the QAResult check
node agent/browser/cli.mjs --require-browser   # a missing browser is a hard failure
node --test agent/browser/selftest.mjs         # 19 tests
```

| Exit | Means |
|---|---|
| `0` | every check passed, possibly with an undecidable named |
| `1` | a check failed, or the run threw |
| **`2`** | **no browser was found — the suite did not run** |

**`2` rather than `0` is the design.** A suite that exits 0 when it could not open a browser
teaches a pipeline that green means checked. `--require-browser` turns the 2 into a 1 for CI,
where there is no human to read "skipped".

---

## 2. The three results a check can have

| Result | Means |
|---|---|
| `pass` | the check established what it set out to establish |
| `fail` | it established a defect |
| `undecidable` | **it established neither**, and says why |

`undecidable` is first-class for the same reason `absent` is a first-class evidence kind in
`agent/schemas/common.mjs`: a check that cannot settle its subject must say so rather than
pass by default. The runner counts undecidables separately and **never folds them into the
pass count**; `verdictOf()` returns `pass_with_findings` where any are present.

---

## 3. Coverage — the areas the suite names

Measured on the real site as at **2026-09-12**: **145 checks · 144 pass · 0 fail · 1
undecidable**, across 19 areas, Chromium 141.0.7390.37, 1,474 requests, every one to the
local origin.

SESSION 19 measured **121 checks · 116 pass · 3 fail · 2 undecidable** across 17 areas on
2026-09-03. What moved between the two: the three failures are fixed in the WEBSITE (§4a),
one undecidable was a defect in a CHECK and now passes (§5), and SESSION 30 added a
nineteenth area — the site served at its published GitHub Pages subpath, 15 checks (§5b).

| SESSION 19 asks for | Where | Checks | What it establishes that nothing else here can |
|---|---|---|---|
| every major page loads | `checkPageLoads` | 21 | `design-qa.mjs` can see `<div id="dnaTable">` in the markup. It cannot see whether anything ever put a table in it. |
| representative instrument views | `checkInstrumentView` | 2 | that `instrument.html?id=gdpr` renders, and that an **unknown** id renders a stated absence rather than a plausible empty page |
| search | `checkSearch` | 3 | that `/` opens the palette, focus lands in the input, typing produces results, Escape closes it |
| *(30 Sep 2026)* the brief's own index | `checkBriefIndex` | 4 | on `index.html`, through the prose provider the palette calls: every Part listed in order under the heading the page shows, the **last** paragraph of every Part found by search, every pager naming the heading it leads to, and no `window.__CONTENT__`. Run against the tree before that date, three of the four fail — Annex C was missing and three Parts' own closing paragraphs could not be found (`docs/CURRENT-ARCHITECTURE.md` §8). |
| glossary | `checkGlossary` | 2 | that clicking a term shows a definition |
| comparison views | `checkComparison` | 2 | that the DNA grid has rows AND columns, and that toggling a dimension changes it — a control that renders and does nothing is invisible to a static read |
| evidence interfaces | `checkEvidence` | 3 | that the bibliography renders entries, that the self-citation count resolves past "Counting…", and that the **derived** evidence grades actually derived |
| applicability | `checkApplicability` | 4 | including the one that matters most on this site: that a rendered answer never presents an absence of a matching rule as a negative finding (`AI-SAFE-BOUNDARIES` §0.5) |
| language switching | `checkLanguageSwitching` | 3 | `i18n-audit.mjs` compares the register to the markup. It cannot pick Italian and read the result. |
| navigation | `checkNavigation` | 2 | including **with scripting disabled**, which is where finding 1 below came from |
| mobile layouts | `checkViewports` | 15 | horizontal overflow at 390 / 820 / 1440 px, per page |
| keyboard navigation | `checkKeyboard` | 1 + 3 | tab order, accessible names, focus indicator |
| dialogs / interactions | `checkDialogs` | 5 | `aria-modal`, accessible name, background inertness, a focus trap tested with 25 real Tab presses, the theme toggle |
| internal links | `checkInternalLinks` | 1 | every distinct internal target on every page, followed with a real HEAD request |
| console errors | in `checkPageLoads` | 14 | console errors AND uncaught exceptions, kept apart — the site logs `[shell] failed` deliberately, and a thrown `TypeError` is a different fact |
| basic accessibility | `checkAccessibility` | 40 | the **rendered** outline: heading jumps, duplicate ids, missing alt, landmarks, `lang` |
| *(added)* no third-party request | `checkNoThirdParty` | 1 | `design-qa.mjs` errors on a third-party `<script>` in the markup. This measures it at the network layer, where a request a module makes at runtime is visible. |
| *(HP-04, 13 Nov 2026)* the homepage figure | `checkHome` in `agent/browser/home-checks.mjs`; `--only home` | 19 | what no other check can say about `index.html` since the figure: that it is built and its counts match the data; that with JavaScript off **and with its module refused** the published tree and the masthead stay; that the opening fetches its pictures on a first visit and never again, and not at all under reduced motion; that the gold mark is under the ticker's next deadline; that a month-precision count says "≈"; that the parts already read are lit and follow `progress:changed`; the English line in an edition; that the masthead is byte for byte the module-less one once the shapes are removed; that no review hook is on `window`; that no label sits on a label or a mark (one named exception, *Digital Networks Act*); and the contrast of the figure's text (4.5 : 1) and graphics (3 : 1) **against the pixels behind each element**, in Day and Night, both lenses. **Not proved:** timing (a person's measure on a phone, the plan's §6), a screen reader, hover and focus states, any browser but Chromium, widths other than 1440 × 900 for the labels, M2. Proven able to fail by `agent/browser/selftest.mjs` HOME 2 (four planted defects). *(13 Nov 2026, roadmap §8, "The mobile tree opens the Contents panel")* **`home:phone-tree-contents`**: at 390 × 844, on `/` and `/it/`, a tap on a part of the figure's tree opens the Contents panel without jumping, marks that part in the panel's tree and list (`aria-current`), lists the Site index's two columns "Sections" and "About this site" with the edition's own paths, and leaves no mark after closing; at 1440 × 900 the same tap still jumps. **Not proved:** a finger (a synthetic click: no target size, no touch gesture), any phone browser. HOME 2's fifth planted defect (the phone handler disabled) makes it fail. *(19 Nov 2026, the serpent's opening was not seen)* **`home:opening-waits-in-view`**: at 390 × 844, on a first visit, the opening holds its first frame and writes no `eupolicy:home-intro-seen-v2` while the figure is below the fold; a `pointerdown` and a scroll to the figure start it instead of ending it. **Not proved:** a finger, a real phone, any width but 390 × 844. HOME 2's sixth planted defect (the opening started on load again) makes it fail. *(5 Dec 2026, the check failed intermittently in CI: 6 of the 105 completed QA and Pages runs since 19 Nov, the first on 24 Nov)* After the scroll the check no longer samples once at 700 ms: the page records the most the serpent was drawn, and the check waits — 3 s at most, the deadline of a failure — for the key and the drawing, and states how long the start took (`startedAfterMs`); a failure also states whether the page was visible and drawing frames. The site's `html{scroll-behavior:smooth}` makes the check's scroll an animation paced by the runner, and the serpent is drawn above 0.05 only in its first ~1.2 s. `js/home-figure.js` reads the **last** `IntersectionObserver` entry of a callback, not the first: with entries delivered behind the frames (several in one callback, oldest first, as the specification allows) the first one held the opening at its first frame for good, the figure fully on screen and the key never written — CI's signature, reproduced only with that delivery forced. **Not proved:** that this delivery is what happened on the CI runner; it was never observed in Chromium here (0 failures in more than 150 local runs). |
| *(SESSION 30)* the published subpath | `checkDeployedSubpath` | 15 | the site served where it is actually deployed — a GitHub Pages **project** site one path segment down. A root-relative reference resolves at `/` and 404s there, and no run before this one could have told the difference. |

---

## 4. What it found — three defects the existing validators cannot see

**1 · With scripting off, the site has no navigation, and the `<noscript>` notice does not
say so.** `docs/UX-AUDIT.md` finding 3 established that five of seven pages are linked from
no markup anywhere, because `js/shell.js` builds the nav at runtime. That was a reading of
the source. This is a measurement: `instruments.html` loaded with script execution disabled
links to **none** of the six top-level pages, and its `<noscript>` notice — which lists
eight things that will not appear — does not list navigation among them.

**2 · The skip link is the tenth focusable element in the rendered page.** Every page carries
`<a class="skip-link">` as the first element in `<body>`, and `design-qa.mjs` confirms it
resolves. But `js/shell.js:258` inserts the chrome at `document.body.firstChild` — *ahead of
it*. A keyboard reader must tab through the entire navigation to reach the link that skips
the navigation. Nothing that reads the markup can see this; the markup is correct.

**3 · `enforcement.html` jumps h2 → h5 in its rendered outline.** The register renders each
pipeline stage as an `<h5>` directly under the `<h2>` naming the company.
`design-qa.mjs` checks heading order in the markup, where those headings do not exist —
`js/enforcement-page.js` creates them.

**None of the three was fixed in SESSION 19.** They are findings, and fixing them is Class C
interface work that needs a proposal and a human decision — which is exactly what
`agent/implement/` refuses to do without.

### 4a. All three are fixed in SESSION 30, and each was a defect in the WEBSITE

The decision came from the repository author, in a session instruction that named the three
by their symptoms and required them repaired at root cause rather than removed from the
suite. Each fix is the smallest change that makes the measured statement false:

**1 · The no-JS notice now names the navigation, and supplies it.** `tools/_footer.mjs`
regenerates the `<noscript>` block into all seven pages from one source, and the block now
lists the site navigation among what will not render *and* carries the six destinations as
links. Both halves of the finding are answered: a reader with scripting off is told, and is
not stranded. **The nav list is READ out of `export const NAV` in `js/shell.js`** rather than
retyped — one home per fact, the same way `agent/implement/baseline.mjs` parses §12 rather
than restating it — and the generator throws rather than emitting a plausible list if that
array stops being readable. `<noscript>` content is inert when scripting is on, so the page a
reader with JavaScript receives gains no element, no id and no focusable control.

This is the route `agent/ux/lenses.mjs` itself proposed, in the half of its recommendation
that says "add navigation to the list in the `<noscript>` notice, which `tools/_footer.mjs`
regenerates across all seven pages from one source".

**2 · The chrome is inserted after the skip link.** `initShell()` now asks for
`a.skip-link` and inserts the header with `insertAdjacentElement('afterend', …)` when it is a
direct child of `<body>`, falling back to the old `document.body.firstChild` when there is no
skip link to sit behind. The skip link is the first focusable element in the rendered page on
every page the suite loads.

**3 · The pipeline stage panels are `h3`.** `h5` was a type size chosen in the stylesheet,
not a level in the document: the panels are direct subsections of the record whose heading is
the `<h2>`, alongside "Legal basis" and "Requires verification", which were already `h3`.
`css/tools.css` sizes that heading itself — font family, size, letter-spacing, transform,
weight, colour and margin are all declared on the rule — so **the rendered appearance is
unchanged**. §14 of the session brief forbids a visual redesign and this is not one.

---

## 5. The undecidables

SESSION 19 reported two. **One was a defect in the check and is now decided; one is a
statement of what the suite did not establish and stays.**

**`keyboard:focus-visible` — was a defect in the CHECK, and now passes.** It reported that
focusing a link produced no change in computed `outline`/`box-shadow`/`border-color`. It was
measuring nothing. `checkKeyboard` presses `Tab` a few lines earlier, which focuses the first
focusable element, and `document.querySelector('a[href], button')` then returns *that same
element* — so the "before" style was read off an already-focused element and compared with
itself. `differs` was false by construction, and nothing about the page could have changed
it. Measured directly on `instruments.html`: the element examined is `a.skip-link`, it is
already `document.activeElement`, it already matches `:focus-visible`, and its outline
already reads `solid 2px` before `el.focus()` is called.

The check now blurs first, drives focus with a real `Tab` — because `:focus-visible`, which
is what `css/tokens.css` actually styles, is a question about how focus arrived — and
compares. The site's focus indicator is real and always was: `none 0px` → `solid 2px`. The
invariant is unchanged; what changed is that the check now measures it. The perceptual caveat
is kept verbatim on the pass: this is a computed-style difference, not a WCAG 2.4.7 result.

**`a11y:bound` — stays, and is the last one.** No contrast ratio was computed, no screen
reader was run, no pixels were compared. It is marked in `checks.mjs` as "not a check that
can pass", and that is deliberate: it is the suite stating the boundary of what it
established. Turning it into a pass to reach "0 undecidable" would be rendering an absence of
knowledge as a finding, which `docs/AI-SAFE-BOUNDARIES.md` §0.5 forbids and which is the
single thing this repository is most arranged against. **It is reported as the one remaining
undecidable, and the suite exits 0 with it — which is its documented contract.**

---

## 5b. SESSION 30 · the site at its published address

Deployment is GitHub Pages serving `main` as a **project site** at
`https://andreatosti2001.github.io/Eu-Digital-Policy/`. Every run before SESSION 30 served
the repository at `/`, which is the one layout the deployment is not.

The difference is one path segment and it breaks a static site silently: a root-relative
reference — `/css/tokens.css`, `fetch('/data/claims.json')`, `href="/instruments.html"` —
resolves at the root and 404s under the prefix. `serveSite({ basePath })` now serves the site
where it is published and refuses anything outside the prefix, exactly as a project site
does, and `checkDeployedSubpath` loads all seven pages there.

**Result: 15 checks, all passing.** Nothing here is written root-relative, so the finding is
an absence — and it is an absence the suite could not previously have established. The proof
that the check can fail is in `agent/browser/selftest.mjs`: it copies the tree, rewrites one
`href="css/tokens.css"` to `href="/css/tokens.css"`, and asserts the check reports it — and
that the same reference resolves 200 when the same tree is served at the root, which is the
whole asymmetry.

Reading a 404 needed one addition to `cdp.mjs`: `Network.responseReceived` is now recorded
with its status. `Network.loadingFailed`, which the harness already had, fires on a transport
failure and **not** on a 404 — a 404 is a successful exchange carrying a status — so a
missing stylesheet was previously indistinguishable from a present one.

**What it does not prove.** Nothing in this repository has ever reached the deployed origin:
this environment's network policy refuses `andreatosti2001.github.io` (HTTP 403 on CONNECT,
recorded again in SESSION 30). This is the published *layout*, served locally. It says
nothing about what GitHub Pages does with dot-prefixed paths, about redirect behaviour, or
about the real origin's headers.

---



## 6. Limitations

1. **One browser.** Chromium, headless. No Firefox, no WebKit, no real device. README
   limitation 7's "Chromium only" is unchanged by this suite.
2. **No screen reader, no contrast, no pixels.** The suite reads the DOM and computed
   styles. It closes some of `docs/UX-AUDIT.md` §7's twelve open questions and cannot close
   the perceptual ones.
3. **Network quiet is `settleMs` after the last request**, not Playwright's `networkidle`. A
   renderer slower than 350 ms after its last fetch would be read as not having rendered.
   It happened once, on 12 Nov 2026: `load:datasets.html:mount` failed in a local run with
   no console error, exception or CSP refusal, while CI on the same tree passed. The cause in
   that run was not recorded; the mechanism was reproduced by holding one data file for
   600 ms. `checkPageLoads` now waits, bounded by `MOUNT_WAIT_MS` (10 s), for the mount point
   to leave the fallback before it applies the same assertion, and a failure records how long
   it waited, which `data/*.json` requests were never answered, error responses, failed
   requests and the console (`agent/browser/selftest.mjs` MOUNT 1 and MOUNT 2: a slow file
   passes, a never-answered one still fails). **Still true:** `goto()` itself is unchanged,
   and the other `goto` + `evaluate` pairs in `checkDatasets` do not wait.
4. **No visual regression.** Nothing is screenshotted or compared. A layout that renders
   without horizontal overflow and looks wrong passes every check here.
5. **The undecidable checks are judgements about what a check can conclude**, written once
   per check with the reason. A check whose subject moved would report undecidable rather
   than adapting, which understates rather than overstates. **SESSION 30's correction to
   `keyboard:focus-visible` is the counter-case worth remembering**: an undecidable can also
   mean the check was measuring the wrong thing, and the way to tell is to establish WHY it
   could not conclude before touching it. That one was proved — the element it examined was
   already focused by the check's own `Tab` — and only then changed. An undecidable removed
   without that proof is a finding deleted.
6. **It is not a deploy gate.** `.github/workflows/qa.yml` makes a failure visible. Making
   it blocking needs a branch protection rule, which is repository configuration outside
   this tree.
7. **The fixture server is a fixture.** It binds 127.0.0.1, serves GET and HEAD only, and
   refuses a path outside the repository. Since SESSION 30 it can also serve the site under
   the published `/Eu-Digital-Policy/` prefix and refuse anything outside it, which is the
   *layout* a GitHub Pages project site has. **It is still not the deployment**: nothing in
   this repository has ever reached `andreatosti2001.github.io` — this environment's network
   policy refuses it with HTTP 403 on CONNECT, confirmed again in SESSION 30 — so nothing
   here proves what the live origin serves, what it does with dot-prefixed paths, or what
   headers it sets.
8. **`network:first-party` is a statement about the SITE, not about Chromium.** It is
   measured from `Network` events on the page's own CDP session. The browser *process* has
   its own traffic — component updates, safe-browsing, autofill — and a run during
   construction left connection attempts to `www.google.com` and
   `content-autofill.googleapis.com` in this environment's proxy log, **none of them made by
   a page**. `cdp.mjs` suppresses what flags reach (`--disable-background-networking`,
   `--no-pings`, `--safebrowsing-disable-auto-update` and the rest, each listed with its
   reason). It is not claimed to have eliminated it: a browser is not a sandbox, and running
   this suite where outbound traffic matters is a decision to make deliberately.

---

## 7. The two false positives that shaped the harness

Recorded because they are why `cdp.mjs` is shaped as it is, and the next session should not
"simplify" them back.

**A `keyDown` carrying `text` types the character as well as firing the binding.** The first
draft opened the search palette with `key('/', { text: '/' })`, which fired `js/palette.js`'s
`/` binding **and** typed a slash into the input it had just focused. The palette searched
for `/gdpr`, found nothing, and the check reported a working search as broken. `key()` now
sends `text` only when a character is wanted, and says so in its own comment.

**`localStorage` survives a reload, and the language check writes to it.** The language
switch stores the chosen locale in `eupolicy:lang`. Running it on the shared page left every
*later* check reading an Italian DOM — observed as a heading-order finding reported against a
page whose `lang` attribute said `it`. The language check now runs in its own browser
context, which `newPage()` creates precisely so this cannot cross.

---

## 8. Running it in CI

`.github/workflows/qa.yml`, job **browser** (and `pages.yml`, job **gate-browser**). It uses
the browser the *runner image* already has — the first of `/usr/bin/chromium`, the image's
Chromium build and `/usr/bin/google-chrome` that actually runs `--version` — and falls back
to `apt` only when the image has none; either way a runner dependency, not a repository one,
and nothing is added to the tree. It then runs the suite with `--require-browser`, so a
missing browser fails the job rather than skipping it. **Until 23 Oct 2026 the step always ran
`apt-get install chromium-browser`**, which on Ubuntu 24.04 replaces the image's working
Chromium link with a wrapper around the chromium snap, fetched from the snap store on every
run; when the store answered HTTP 408 on 22 Oct 2026 (QA run 39770094879, `c5b2ad7`) the
snap was left half-installed, an `||` fallback hid the apt failure, and "Report which browser
this run used" exited 3. That report step is unchanged and still fails the job on a browser
that cannot start. The machine-readable result is uploaded as an artifact. The job then asserts the
repository is byte-identical afterwards.

The workflow's final job prints what a green tick does **not** mean: it is not a deploy gate,
the validators do not read prose, no URL has ever been fetched, no contrast was computed, and
111 records still carry an unverified note.


## 27 September 2026 — contrast, reduced motion, reflow

The suite grew from 145 to 186 checks, and **`a11y:bound` narrowed rather than closed**:

- **`a11y:contrast:<theme>:<page>`** computes WCAG 2.x contrast (4.5:1; 3:1 for large text)
  for every visible text element, from its computed colour, alpha and ancestors' opacity,
  composited over the solid backgrounds behind it, in both themes. Text over an image is
  counted as not measured; text over the page's own faint gradient is measured against the
  page colour and reported as such. **It found one real failure**: past milestones on the
  instrument page were faded with `opacity:.72`, taking their text to 3.2–4.0:1 in both themes.
  They now keep full contrast and say "past" instead.
- **`a11y:reduced-motion:<page>`** emulates `prefers-reduced-motion: reduce` and fails on any
  animation still running for longer than a frame.
- **Viewports** now include 320px (WCAG 1.4.10 reflow — 1280px at 400% zoom) and 1024px, on
  all seven pages. **It found one real failure**: the bibliography scrolled sideways by 8px at
  320px (a grid track sized to a long citation, and a 200px search field). Fixed in
  `css/tools.css`.

Still not established, and `a11y:bound` says so on every run: no screen reader, no rendered
pixels, one browser.

## 27 September 2026 — the `seo` area

`checkSeo` (31 checks) loads the home page, the five directory pages and four instrument pages and
asks what `tools/seo-audit.mjs`, which reads HTML without running it, cannot: after every module
has run, are the title, canonical and `<h1>` still the ones the HTML declared; does the JSON-LD
parse and name the URL, title, description and visible breadcrumb; do the instrument pages carry
the same sections and substance before and after scripts. It also measures the compatibility
route — `instrument.html?id=dsa#sec-enforcement` must arrive at `instruments/dsa/#sec-enforcement`,
a thin record must render with `noindex` and no canonical, `instrument.html` must reach the
instrument list — and reads one instrument page as a reader meets it: first Tab on the skip link,
both themes, no sideways scroll at 390px. `PAGES` now loads `instruments/gdpr/` in place of
`instrument.html?id=gdpr`, and the fixture server serves a directory's `index.html` at the
directory's own address and redirects a missing trailing slash, as GitHub Pages does. The first
full run found two contrast failures in the new link styles; both were fixed before commit.

## 30 September 2026 — the brief's own index

`checkBriefIndex` (4 checks, in the `search` and `navigation` areas) is the browser half of
the regression protection for the removed `__CONTENT__` blob (`docs/CURRENT-ARCHITECTURE.md`
§8). It does not compare the index with any copy of the brief — there is none now — but with
the page itself, in the browser, after `app.js` has run: the Parts the provider lists against
the `section.part` headings; a phrase from the last paragraph of each Part against the
provider's passage hits; each pager against the next heading; and whether the old global is
defined. `design-qa.mjs` catches a copy coming back statically; this catches an index that no
longer covers the page, whatever it was built from. Measured against the tree before the
change with the same check: `search:brief-index`, `search:brief-prose` (3 Parts) and
`search:brief-one-home` fail, and `search:brief-pagers` passes — the pagers were right, the
search was not.

## Moved from `AGENTS.md` (26 Nov 2026, D4)

> **Moved verbatim from `AGENTS.md`** at `064488c` (lines 619–640) on 26 Nov 2026 by documentation session D4, on the
> author's row «Checkpoint D4.1 of the documentation session D4: the map of the moves out of `AGENTS.md`» (`docs/ROADMAP-v2.md` §8;
> `docs/AGENTS-ENTRY-MOVES.md`, units H07). Kept as `AGENTS.md` carried it: «above» and «below» in it refer to
> that file, and each dated claim is as of its own date. `AGENTS.md` keeps one line for each, pointing here.

- **`agent/ux/` has never opened a page, and `agent/browser/` now does.** Agent 8 reads the
  markup, the stylesheets and the modules and audits the interface from them; every record it
  writes says so as a blocking open question quoting README limitation 7, and that has not
  changed. SESSION 19's browser suite closes some of its twelve open questions by measurement
  and **found three defects none of the four validators can see**: with scripting off the
  site has no navigation and the `<noscript>` notice does not say so; the skip link is the
  tenth focusable element in the rendered page because `js/shell.js` inserted the chrome
  ahead of it; and `enforcement.html` jumps h2 → h5 in its rendered outline. **All three are
  fixed in SESSION 30, under an explicit instruction to repair them at root cause**, and each
  was a defect in the WEBSITE rather than in the check: the `<noscript>` notice now names the
  navigation among what will not render and carries the six destinations, read out of
  `js/shell.js`'s `NAV` by `tools/_footer.mjs` so the nav model keeps one home; `initShell()`
  inserts the chrome AFTER the skip link instead of at `document.body.firstChild`; and the
  pipeline stage panels are `h3`, which is their real level under the record's `h2`, with
  `css/tools.css` unchanged in appearance because it sized that heading itself. A fourth was a
  defect in the CHECK: `keyboard:focus-visible` reported `undecidable` on every run because it
  read its "before" style off the element its own preceding `Tab` had already focused, so it
  compared a focus ring with itself. It now blurs, tabs, and measures — and passes.
  `docs/BROWSER-QA.md` §4. Still not closed: contrast, screen readers, pixels, any browser
  but Chromium — `a11y:bound` says so on every run and is the one remaining `undecidable`,
  deliberately: it is a statement of what the suite did not establish, and a green tick in its
  place would be the thing this repository is arranged against.
