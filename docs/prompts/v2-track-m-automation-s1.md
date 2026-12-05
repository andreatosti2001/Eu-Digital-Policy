<!--
Provenance: drafted on 5 Dec 2026 in the Track M automation audit («Session 0»), on `claude/eu-digital-policy-audit-quw1f8`, from `main`
`e29d117`, as the audit's part I (docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §F, S1). Drawn from that document, docs/RULE-MAINTENANCE.md §1–2,
docs/TRACK-M-EIDAS2-READING.md §2–3, docs/RULES-MAINTENANCE-B-READING.md and the author's decision «The corrigenda without an English
expression» (docs/ROADMAP-v2.md §8). **Nothing was read from any legal text for this prompt.** It records no §8 row of its own and has no
scope row yet: it runs only when the author approves the architecture. Written in Italian. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S1: IL CONNETTORE CELLAR

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`.
**Come prima scrittura**, registra in `docs/ROADMAP-v2.md` §8 la riga «The scope of the Track M automation session S1» con le parole
dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` (il
progetto; §A, §B G1–G3 e G14, §C.3, §C.5, §C.6, §F); `docs/RULE-MAINTENANCE.md` §1–2 (gli indirizzi, le intestazioni, le due query);
`docs/TRACK-M-EIDAS2-READING.md` §2–3 e `docs/RULES-MAINTENANCE-B-READING.md` (la pratica, i corrigenda senza espressione inglese);
`docs/SOURCE-SCOUT.md`; `docs/AGENT-CONTRACTS.md`; `docs/OBSERVABILITY.md`; `docs/SCHEMA-EVOLUTION.md`. Il codice:
`agent/scout/transport.mjs`, `agent/scout/store.mjs`, `tools/attestation-audit.mjs` (`celexOf`), `agent/schemas/` (define, registry,
fixtures, validate).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, `node --test tools/selftest.mjs`, le suite
degli agenti elencate in `AGENTS.md`, `node agent/schemas/cli.mjs check`, `node tools/docs-check.mjs`. Registra l'output.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data o articolo. Ogni CELEX viene da `data/instruments.json`
  `celex` o da `celexOf()` dell'URL di una fonte. Si usano solo gli schemi di indirizzo e i testi di query registrati in
  `docs/RULE-MAINTENANCE.md` §1–2 e `docs/TRACK-M-EIDAS2-READING.md` §3. Una proprietà SPARQL ulteriore si usa solo se letta nell'ontologia
  CDM durante la sessione, con l'indirizzo da cui è stata letta registrato.
- Non scrivere in `data/`, `i18n/`, `js/`, `css/`, nelle pagine, in `tools/`, `agent/policy/`, `.github/`.
- Nessuna dipendenza, nessun `package.json`, nessun passo di build: solo i moduli `node:`.
- **Un recupero rifiutato, fallito o troncato è un `DataGap`**, mai uno snapshot e mai «invariato».
- **Non aggiungere un quarto `celexOf`**: si importa quello di `tools/attestation-audit.mjs`. Gli altri due restano come sono
  (`docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §A.3, punto 3).
- Nessuna persistenza oltre `agent/records/` (ignorato da git): il branch delle evidenze è di S2.

## Obiettivo

- **S1.1 · La watchlist, derivata.** `agent/cellar/watchlist.mjs`: `instruments[].celex` ∪ `celexOf(url)` delle fonti di tier 1 citate da
  `applicability.rules[]` (`sources[]` e `attestation.read[]`). Un disaccordo tra il CELEX di uno strumento e quello della sua fonte citata
  si **segnala**, non si risolve. Non viene mai salvata.
- **S1.2 · Il trasporto, esteso solo per opzioni.** In `agent/scout/transport.mjs`, conservando ogni test esistente: `Accept` e
  `Accept-Language` per richiesta; un elenco di host ammessi (un redirect fuori elenco è rifiutato); il passaggio da `http` a `https` fatto
  esplicitamente e registrato; **troncamento ⇒ `ok: false`** (G3); un 300 restituisce il corpo perché lo legga il resolver; tre tentativi
  con backoff solo su timeout, 429 e 5xx.
- **S1.3 · Il resolver.** `agent/cellar/resolve.mjs`: CELEX → manifestazione (XHTML, altrimenti HTML), la catena dei redirect registrata;
  le parentesi di un corrigendum codificate. **Un corrigendum senza espressione inglese si chiede in italiano, poi in francese**, come ha
  deciso l'autore (§8, «The corrigenda without an English expression»); la lingua ottenuta è nel record, e uno che non risponde in nessuna
  delle tre resta un `DataGap`.
- **S1.4 · Il client SPARQL.** `agent/cellar/sparql.mjs`: le query registrate come modelli con versione (`query_id`, `query_sha256`), GET
  con `query`, `Accept: text/csv`, un parser CSV, un CELEX per chiamata.
- **S1.5 · Il contratto.** `agent/schemas/contracts/document-snapshot.mjs`, il diciannovesimo, con la sua fixture e la riga di registro.
  Regole: `truncated` vero ⇒ invalido; `previous_sha256` nullo non è «invariato»; `simulated` viene dal trasporto. La forma è in
  `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §C.3; una differenza dalla forma si propone all'autore, non si decide.
- **S1.6 · L'agente e la CLI.** `agent/cellar/acquire.mjs` e `cli.mjs`: `--mock | --live`, `--celex X`, `--all`, `--dry`; i record in
  `agent/records/`; gli span `cellar.watchlist`, `cellar.retrieve`, `cellar.sparql`; un `AgentRun`.
- **S1.7 · Le fixture.** `agent/cellar/fixtures.mjs`: host `.invalid`, solo struttura, testo segnaposto neutro — **nessun testo giuridico
  reale, nessuna data reale**.
- **S1.8 · I documenti.** `docs/CELLAR-CONNECTOR.md`, catalogato in `docs/README.md` nello stesso commit, con i totali di §4 ricontati;
  l'elenco delle suite in `AGENTS.md`, `docs/CURRENT-ARCHITECTURE.md` §12 e `agent/implement/selftest.mjs` R6 aggiornati meccanicamente.
  **Ogni testo del repository che il lavoro rende falso si corregge nello stesso commit** (la richiesta dell'autore, §8, «The Track M
  automation audit, the author's two answers»): per esempio `docs/RULE-MAINTENANCE.md` §2 dove dice che nessuno strumento esegue la query
  — con una nota datata che conserva le parole vecchie, e solo se la sessione ha davvero reso falsa la frase.

## I test (`agent/cellar/selftest.mjs`, senza rete)

Catena 303 · 300 risolto · 404 XHTML → HTML · 400 senza lingua → gap · troncamento → gap · redirect fuori host rifiutato · corrigendum
`eng` 404 → `ita` → `fra` · CSV con virgole tra virgolette · la watchlist uguale alla derivazione dal `data/` reale · `data/` identico byte
per byte prima e dopo un'esecuzione completa · nessuna chiamata di scrittura nei moduli · il contratto soddisfacibile · la suite del
trasporto esistente invariata. La suite entra nell'elenco di `AGENTS.md` (S1.8), **non** in `qa.yml`: `.github/` non si tocca in S1, e
aggiungerla lì si propone all'autore.

## La prova dal vivo (non in CI; dove la rete lo consente; mai committata)

`node agent/cellar/cli.mjs --live --celex <un CELEX della watchlist> --dry`: riporta stato, URI della manifestazione, lunghezza, SHA-256.
Esegui la query amends/repeals/corrects per `32016R0679` e **riporta, senza asserirlo**, il confronto con la risposta che
`docs/RULE-MAINTENANCE.md` §2 registra al 4 novembre 2026. Un rifiuto è un esito valido e si dichiara come tale.

## Criteri di uscita

Tutte le suite alla base o meglio; la nuova suite verde; `cli.mjs check` verde; `docs-check` 0 errori; la prova dal vivo riportata
onestamente; nessun file fuori da `agent/cellar/`, le opzioni del trasporto, il contratto con la sua riga e la sua fixture, i documenti e
gli elenchi delle suite.

## Fuori ambito

La persistenza e il branch delle evidenze; il diff; l'estrazione degli articoli; la rilevazione; la modifica dei file di `data/`; la
pianificazione e i workflow; ogni cambiamento di governance o di autonomia; l'unificazione di `celexOf`.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt di S2 (`docs/ROADMAP-v2.md` §8, la regola permanente del 4 novembre 2026), aggiorna
`docs/HANDOVER.md` e il registro dei branch, ri-esegui il fetch di `origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire
una pull request. Non fare merge.
