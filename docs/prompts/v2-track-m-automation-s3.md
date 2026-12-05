<!--
Provenance: drafted on 5 Dec 2026 at the end of Track M automation S2, on `claude/fervent-darwin-rgib65`, from `main` `2eff22d`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Drawn from docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.3,
§C.4 (steps 5–8), §E.1, §F (S3) and §F.1, from docs/FIRST-END-TO-END-AUDIT.md (V-3, I-1, I-2, by name only), and from what S2 built,
measured and left (docs/SNAPSHOT-STORE.md §5, §8, §12). **Nothing was read from any legal text for this prompt.** It records no §8 row of
its own and has no scope row yet: S2 was approved alone (§8, «The scope of the Track M automation session S2»), and **S3 runs only when
the author approves it**. Written in Italian, as S1's and S2's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S3: IL MOTORE DI MANUTENZIONE (RILEVAZIONE, CONTROLLO INDIPENDENTE, IMPATTO)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`: su un clone superficiale la suite di `agent/proposals/governance/` fallisce cinque test, misurato in S1). Esegui
`git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`. **Come prima scrittura**,
registra in `docs/ROADMAP-v2.md` §8 la riga «The scope of the Track M automation session S3» con le parole dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/SNAPSHOT-STORE.md` (quello che S2 ha
costruito e misurato; §5 il diff, §8 i termini di riuso, §12 ciò che resta all'autore); `docs/CELLAR-CONNECTOR.md`;
`docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §C.3, §C.4 (passi 5–8), §E.1, §F (S3), §F.1 e §H; `docs/CHANGE-DETECTOR.md` (§5 con la nota
datata di S2, §6, §9); `docs/REGULATORY-IMPACT-MAPPING.md`; `docs/LEGAL-VERIFIER.md`; `docs/ORCHESTRATOR.md`;
`docs/FIRST-END-TO-END-AUDIT.md` (V-3, I-1, I-2); `docs/AGENT-CONTRACTS.md`; `docs/RULE-MAINTENANCE.md` §2 (le due query registrate, e
nessun'altra). Il codice: `agent/snapshots/`, `agent/cellar/`, `agent/detector/`, `agent/verifier/`, `agent/orchestrator/`,
`agent/schemas/contracts/regulatory-change.mjs`, `tools/attestation-audit.mjs` (il parser dei locator, A-4).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le 28 suite di `AGENT_SUITES` e
`.control-room/`, `node agent/schemas/cli.mjs check`, `node tools/docs-check.mjs`. Registra l'output. Non scrivere nel repository
mentre la batteria gira: `agent/policy/verify/selftest.mjs` asserisce che l'albero non cambi durante la sua esecuzione.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, relazione tra atti. Ogni CELEX viene dalla
  watchlist di S1 o da una riga di una risposta SPARQL conservata nel deposito di S2, citata con il suo `snapshot_id`.
- Non scrivere in `data/`, `i18n/`, `js/`, `css/`, nelle pagine, in `tools/`, `agent/policy/`, `.github/`, `.gitignore`. **S3 non
  modifica nessun file del sito**: le operazioni sui file sono di S4.
- **I dispatcher di `LEGAL_CHANGE` si scrivono e non si attivano**: nessun percorso li chiama fuori dalla suite.
- **Nessun push del deposito e nessun `evidence/cellar`**: i termini di riuso di `docs/SNAPSHOT-STORE.md` §8 lo bloccano finché l'autore
  non decide, e il push è di S5 comunque.
- **Una rilevazione non verifica sé stessa** (`LEGAL_CHANGE`): una relazione letta nei metadati SPARQL è confermata, o no, nel testo
  dell'atto che modifica — un secondo canale — e il controllo è del Verifier, non del Detector.
- **«Nessuna modifica rilevata» non è «nessuna modifica»** (§H): ogni esito dice che cosa ha confrontato e che cosa no. Un `DataGap` del
  deposito resta un `DataGap`.
- **Nessuna nuova query SPARQL non registrata.** Il test «un atto di esecuzione per "based on"» ha bisogno di una query che
  `docs/RULE-MAINTENANCE.md` §2 non registra (`docs/CELLAR-CONNECTOR.md` §5): o la sessione legge l'ontologia CDM e registra il testo
  della query in quel documento, con l'indirizzo e lo SHA-256 di ciò che ha letto, **prima** di usarla — ed è un checkpoint —, oppure il
  test resta aperto e lo dice.

## Obiettivo

- **S3.1 · L'estensione rinviata.** **Al primo checkpoint** si ripropone all'autore `RegulatoryChange.source_snapshot`
  (`previous_snapshot_id`, `current_snapshot_id`, `article_changes`), rinviata da S2 (§8, «Track M automation S2: the
  `RegulatoryChange.source_snapshot` extension»), con in mano il diff di `docs/SNAPSHOT-STORE.md` §5 come suo ingresso. Se approvata, la si
  aggiunge con la sua fixture e le sue regole (un `metadata_only` non porta un `article_changes` non vuoto; `text_changed_not_located` non
  è mai «nessun articolo»).
- **S3.2 · La rilevazione dagli snapshot e da SPARQL.** Dal diff di S2 e dalle righe delle risposte SPARQL conservate, attraverso la
  tabella di transizione esistente del Detector, invariata (§C.4, passo 6): una relazione `amends`/`repeals`/`corrects` che il corpus non
  registra (il delta di §C.4, passo 5, contro `instruments.relationships` e `timeline.json`: chiude G8) e un cambiamento del testo di un
  articolo. Gli esiti `metadata_only`, `identical` e `no_previous` non producono una rilevazione; `text_changed_not_located` e
  `text_changed_outside_articles` la producono senza articolo.
- **S3.3 · Il controllo indipendente.** Il Verifier conferma nel testo dell'atto che modifica che esso nomina l'atto che SPARQL dice
  modificato (§C.4, passo 7) — un confronto di identificativi nel testo conservato, non una lettura del diritto. Se il testo non è nel
  deposito, è un `DataGap`, non una conferma.
- **S3.4 · L'impatto per articolo.** Articolo → regola → disposizione → claim → pagina (§C.4, passo 8; G7), con il parser dei locator
  esistente (A-4), non uno nuovo. Una chiave `legacy:N` o `art_N` di S2 è una posizione nel markup: la sessione dichiara come la mette in
  corrispondenza con un locator, e dove non può, lo dice.
- **S3.5 · Il registro delle capacità.** `cellar-connector` (e lo snapshot store, se serve) nel registro delle capacità dell'orchestratore
  (`docs/CELLAR-CONNECTOR.md` §11, punto 5). `agent/orchestrator/dispatchers.mjs` per `LEGAL_CHANGE`, **non attivato**.
- **S3.6 · V-3, I-1, I-2.** Ciascuno corretto, oppure delimitato per iscritto con il motivo (`docs/FIRST-END-TO-END-AUDIT.md`).
- **S3.7 · La concordanza (§F.1).** Su una copia temporanea di `data/`, una relazione e un evento che il corpus già registra, letti da una
  persona, vengono tolti; la pipeline gira su quella copia; ciò che rileva è confrontato con ciò che la persona ha scritto. **Ogni
  differenza è un risultato, e nessuna si risolve nel test.** Le risposte SPARQL registrate in `docs/TRACK-M-EIDAS2-READING.md` §3 e
  `docs/FRESHNESS-READING-2026-12-05.md` si confrontano allo stesso modo, come **rapporto**.
- **S3.8 · I documenti.** Un documento del motore (o sezioni dei documenti esistenti, a scelta dell'autore) catalogato in `docs/README.md`
  nello stesso commit, con i totali di §4 ricontati; la nuova suite, se c'è, in `AGENT_SUITES`, nell'elenco di `AGENTS.md` e in R6.
  **Ogni testo che il lavoro rende falso si corregge nello stesso commit** con una nota datata che conserva le parole vecchie — per
  esempio la nota datata di S2 in `docs/CHANGE-DETECTOR.md` §5, se il Detector comincia a leggere il deposito.

## I test (senza rete)

Un emendamento non registrato trovato · un corrigendum `CORRECTED` · un atto di esecuzione per «based on» (solo se la query è registrata,
vedi sopra) · una data anteriore non classificata · un conflitto messo da parte · un `metadata_only` che non produce nessuna rilevazione ·
un `text_changed_not_located` che non dichiara nessun articolo · una relazione SPARQL non confermata nel testo dell'atto che resta non
confermata · un dispatcher non raggiungibile fuori dalla suite · `data/` identico byte per byte prima e dopo · le fixture su host
`.invalid`, testo segnaposto, nessun testo giuridico reale e nessuna data reale.

## Criteri di uscita

Tutte le suite alla base o meglio; la nuova suite verde; `cli.mjs check` verde; `docs-check` 0 errori; la concordanza di §F.1 riportata,
ogni differenza nominata; V-3, I-1, I-2 corretti o delimitati; nessun file del sito toccato; nessun dispatcher attivato; nessun push del
deposito.

## Fuori ambito

La modifica dei file di `data/` e le pull request di anteprima (S4); la pianificazione, i workflow e il push del deposito (S5); ogni
cambiamento di governance o di autonomia; i termini di riuso, che sono dell'autore; l'unificazione di `celexOf`.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt di S4, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il fetch di
`origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
