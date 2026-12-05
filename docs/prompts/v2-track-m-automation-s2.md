<!--
Provenance: drafted on 5 Dec 2026 at the end of Track M automation S1, on `claude/keen-shannon-oa7mrx`, from `main` `3902155`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Drawn from docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.3,
§C.5, §D and §F (S2), and from what S1 built and measured (docs/CELLAR-CONNECTOR.md). **Nothing was read from any legal text for this
prompt.** It records no §8 row of its own and has no scope row yet: S1 was approved alone (§8, «The scope of the Track M automation
session S1»), and **S2 runs only when the author approves it**. Written in Italian, as S1's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S2: GLI SNAPSHOT E IL DIFF

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`: su un clone superficiale la suite di `agent/proposals/governance/` fallisce cinque test che su un clone completo
passano, come misurato in S1). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di
`docs/HANDOVER.md`. **Come prima scrittura**, registra in `docs/ROADMAP-v2.md` §8 la riga «The scope of the Track M automation session S2»
con le parole dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/CELLAR-CONNECTOR.md` (quello che S1 ha
costruito e misurato, e §7 e §11: le differenze da §C.3 e le domande lasciate all'autore — segui ciò che l'autore ha deciso in §8);
`docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §C.3, §C.5, §D, §F (S2) e §H; `docs/AGENT-CONTRACTS.md`; `docs/CHANGE-DETECTOR.md` §5 (lo
snapshot che manca) e `agent/detector/snapshots.mjs`; `docs/DATA-GOVERNANCE.md` §5 (la sola forma ammessa di un duplicato).
Il codice: `agent/cellar/`, `agent/schemas/contracts/document-snapshot.mjs`, `agent/scout/store.mjs`.

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le 27 suite di `AGENT_SUITES` e
`.control-room/`, `node agent/schemas/cli.mjs check`, `node tools/docs-check.mjs`. Registra l'output. Non scrivere nel repository
mentre la batteria gira: `agent/policy/verify/selftest.mjs` asserisce che l'albero non cambi durante la sua esecuzione.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, licenza o condizione di riuso. Ogni CELEX
  viene dalla watchlist di S1. **Le condizioni di riuso dei testi della Gazzetta ufficiale si leggono nella fonte che le pubblica**, con
  l'indirizzo e lo SHA-256 registrati; se non si possono leggere, è un `DataGap` e nessun byte di un testo esce dalla directory
  ignorata da git.
- Non scrivere in `data/`, `i18n/`, `js/`, `css/`, nelle pagine, in `tools/`, `agent/policy/`, `.github/`, `.gitignore`.
- Nessuna dipendenza, nessun `package.json`, nessun passo di build: solo i moduli `node:` (`node:zlib` per la compressione).
- **Nessun push di un branch di evidenze, nessun `evidence/cellar`**: il deposito di S2 vive in una directory locale già ignorata da git
  (per esempio `agent/records/snapshots/`), e nei test in una directory temporanea. Spingerlo su GitHub è di S5.
- **Un recupero rifiutato, fallito o troncato resta un `DataGap`** e porta avanti lo SHA-256 precedente senza dichiararlo attuale;
  `previous_sha256` nullo non è mai «invariato».
- **Nessuna lettura del diritto**: gli estrattori contano e separano markup; non dicono che cosa dice un articolo, e nessun loro
  risultato entra in `data/`.

## Obiettivo

- **S2.1 · Il deposito.** `agent/snapshots/store.mjs`: gli oggetti indirizzati per contenuto (`objects/<aa>/<sha256>.<ext>.gz`, scritti
  una volta sola, il nome ricalcolato dai byte alla lettura); `works/<celex>/<lang>/history.jsonl` e `works/<celex>/sparql/history.jsonl`,
  una riga per verifica, concatenate per hash (`prev_line_sha256`); `runs/<run_id>.json`. **Idempotente**: una riga porta `run_id`, e
  una riesecuzione con un `run_id` già registrato non scrive nulla. **Append-only**: una riga sbagliata si annulla con una riga
  successiva che nomina il suo `run_id`, mai cancellandola (§C.5).
- **S2.2 · Gli estrattori.** Due percorsi: l'XHTML con gli id ELI (`id="art_N"`, contati come markup in §A.1) e il testo «legacy»
  senza id (§A.1, `32002L0058`; G13). Il testo normalizzato di ogni articolo e il suo SHA-256. **Un testo legacy non dichiara un articolo
  che non ha analizzato**: dove la struttura non si legge, `structure: "unparsed"` e nessun articolo. L'indice degli articoli è un file
  derivato, rigenerato dai byte e rifiutato in caso di deriva (§C.3, `docs/DATA-GOVERNANCE.md` §5).
- **S2.3 · Il diff.** Contro lo snapshot precedente dello stesso CELEX, lingua e formato: prima i byte, poi il testo normalizzato
  per articolo. **Solo i byte cambiati è `metadata_only`**: una nuova resa non è un cambiamento del diritto. Il risultato elenca
  `article_changes: [{ article, change: added | removed | text_changed, before_sha256, after_sha256 }]`. L'estensione
  `RegulatoryChange.source_snapshot` (§C.3) **si propone all'autore al primo checkpoint**: se approvata la si aggiunge con la sua fixture,
  altrimenti resta a S3 e il diff è un oggetto semplice, non un contratto.
- **S2.4 · `previous_sha256`.** L'agente di S1 lo riempie dalla storia quando c'è; nullo resta «nessun confronto possibile». `structure`
  viene dall'estrattore.
- **S2.5 · La verifica.** `node agent/snapshots/cli.mjs verify`: ricalcola il nome di ogni oggetto, ripercorre ogni catena, rigenera ogni
  indice e confronta. **Eseguita due volte, con lo stesso esito** (criterio di uscita di §F).
- **S2.6 · I documenti.** Un documento del deposito (o una sezione di `docs/CELLAR-CONNECTOR.md`, a scelta dell'autore) catalogato in
  `docs/README.md` nello stesso commit, con i totali di §4 ricontati; la suite in `AGENT_SUITES`, nell'elenco di `AGENTS.md` e in R6
  (28). **Ogni testo del repository che il lavoro rende falso si corregge nello stesso commit** (§8, «The Track M automation audit, the
  author's two answers»), con una nota datata che conserva le parole vecchie — per esempio `docs/CHANGE-DETECTOR.md` §5 e
  `agent/detector/snapshots.mjs`, se e solo se la sessione li rende falsi.

## I test (`agent/snapshots/selftest.mjs`, senza rete)

Una nuova resa con lo stesso testo per articolo è `metadata_only` · un testo legacy non dichiara articoli che non ha analizzato · un
oggetto falsificato (byte cambiati sotto lo stesso nome) fallisce la verifica · una riga falsificata o rimossa rompe la catena e fallisce ·
la deriva di un estrattore (indice salvato ≠ indice rigenerato) fallisce · una riesecuzione con lo stesso `run_id` non scrive nulla · un
recupero fallito non scrive un oggetto e non sposta la storia · `previous_sha256` riempito dalla storia, e nullo dove non ce n'è ·
`data/` identico byte per byte prima e dopo · nessuna chiamata di scrittura fuori dal deposito · le fixture su host `.invalid`, testo
segnaposto neutro, nessun testo giuridico reale e nessuna data reale.

## La prova dal vivo (non in CI; dove la rete lo consente; mai committata)

Due esecuzioni dal vivo dello stesso CELEX (per esempio `32016R0679`) a qualche minuto di distanza, nel deposito locale: **riporta, senza
asserirlo**, se i byte sono identici e, se non lo sono, se il testo normalizzato per articolo lo è. Poi `verify` due volte. Un rifiuto è
un esito valido e si dichiara come tale.

## Criteri di uscita

Tutte le suite alla base o meglio; la nuova suite verde; `cli.mjs check` verde; `docs-check` 0 errori; `verify` eseguita due volte con lo
stesso esito; le condizioni di riuso lette e citate, oppure un `DataGap` che blocca il push di S5; la prova dal vivo riportata
onestamente; nessun file fuori da `agent/snapshots/`, il minimo necessario in `agent/cellar/` per `previous_sha256` e `structure`, il
contratto se l'autore l'ha approvato, i documenti e gli elenchi delle suite.

## Fuori ambito

Il push del branch delle evidenze e il suo guard (S5); la rilevazione, il controllo indipendente e l'impatto per articolo (S3); la modifica
dei file di `data/` (S4); la pianificazione e i workflow; ogni cambiamento di governance o di autonomia; l'unificazione di `celexOf`;
nuove query SPARQL non registrate.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt di S3, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il fetch di
`origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
