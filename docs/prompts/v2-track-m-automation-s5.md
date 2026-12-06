<!--
Provenance: drafted on 6 Dec 2026 at the end of Track M automation S4, on `claude/festive-pascal-273zde`, from `main` `f79df1c`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Drawn from docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.5,
§C.6, §C.7, §E.2, §E.3, §F (S5) and §H; from docs/MAINTENANCE-PIPELINE.md (what S4 built and left: §6 SA-0, §10); from
docs/SNAPSHOT-STORE.md §8 (the five reuse points, S5's entry condition); from `.github/workflows/source-scout.yml` (the split and the
guard the architecture says to copy); and from the §8 rows of 6 Nov 2026 and of 6 Dec 2026 (the S4 rows). **Nothing was read from any
legal text for this prompt.** It records no §8 row of its own and has no scope row yet: **S5 runs only when the author approves it**.
Written in Italian, as S1's to S4's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S5: L'ESECUZIONE PROGRAMMATA (OSSERVARE PER DEFAULT, NIENTE SU `main`)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`: su un clone superficiale la suite di `agent/proposals/governance/` fallisce cinque test, misurato in S1). Esegui
`git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`. **Come prima scrittura**,
registra in `docs/ROADMAP-v2.md` §8 la riga «The scope of the Track M automation session S5» con le parole dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/MAINTENANCE-PIPELINE.md` (tutto: è
l'ingresso di S5; §6 è il testo di SA-0, §10 ciò che S4 ha lasciato); `docs/SNAPSHOT-STORE.md` §8 e §12; `docs/CELLAR-CONNECTOR.md`;
`docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §C.5–§C.7, §E.2, §E.3, §F (S5), §H; `docs/AUTONOMY-POLICY.md`; `docs/AI-SAFE-BOUNDARIES.md`
§0 e §3; `docs/DEPLOYMENT.md` §1b, §3, §3b; `agent/release/README.md`. Le righe di §8 del 6 nov 2026 («The production dispatcher:
deferred, and what reopens it») e del 6 dic 2026 (le righe di S4). Il codice: `.github/workflows/source-scout.yml` e
`agent/scout/schedule/` (la divisione dei job, la guardia, il fork guard), `agent/release/workflows.mjs` e
`node agent/release/cli.mjs workflows`, `agent/snapshots/` (il deposito e il suo `cli.mjs`), `agent/cellar/`, `agent/maintenance/`.

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le 30 suite di `AGENT_SUITES` e
`.control-room/` (al 6 dic 2026: 31 suite, 1623 test, 1621 passano e 2 saltati), `node agent/schemas/cli.mjs check`,
`node tools/docs-check.mjs` (0 errori, 10 avvisi al 6 dic 2026: cinque nominano `docs/REGULATORY-MONITOR.md`, generato e per decisione dell'autore
non committato). Registra l'output. Non scrivere nel repository mentre la batteria gira: `agent/policy/verify/selftest.mjs` asserisce che
l'albero non cambi durante la sua esecuzione.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, relazione tra atti. Ogni richiesta che il
  workflow fa è una delle query registrate (`agent/cellar/sparql.mjs`) o un recupero per CELEX della watchlist derivata da `data/`.
- **Nessun byte di un testo memorizzato lascia il deposito ignorato da git finché una riga di §8 non decide i cinque punti di
  `docs/SNAPSHOT-STORE.md` §8.** È la condizione d'ingresso di S5: senza quella riga il job `record` si scrive e si prova su un repository
  temporaneo, **non si abilita**, e nessun branch `evidence/cellar` si crea su GitHub. La licenza del repository è rosso (§3).
- **Osservare per default.** Il job `propose` è spento salvo una variabile del repository che solo il proprietario imposta, registrata in
  §8 (§C.7); in questa sessione non la imposta nessuno. Nessun job scrive su `main`; nessun job ha le chiavi Ed25519 dei revisori (§C.6),
  quindi nessun job produce una decisione umana.
- **`.github/` solo dopo un checkpoint** che nomina il file, la modifica e la riga di §8 che la autorizza. Il workflow nuovo **non
  pubblica**: `node agent/release/cli.mjs workflows` deve continuare a dire che `pages.yml` è l'unico che pubblica, con il gate nel suo
  percorso. Non toccare `pages.yml`, `qa.yml`, `source-scout.yml` (il ritiro del cron dello Scout è fuori ambito).
- **SA-0 è un testo, non un'autorizzazione** finché l'autore non lo adotta con una riga di §8. Uno schedule attivo è l'azione di SA-0:
  senza quella riga il workflow si scrive con il solo `workflow_dispatch`, e lo `schedule` si propone in un checkpoint, non si attiva.
  SA-2 resta una bozza (`agent/maintenance/drafts/sa-2.patch`); `agent/policy/` non si modifica senza checkpoint.
- **La riga del 6 nov 2026 resta in vigore:** `agent/orchestrator/dispatchers.mjs` non si crea, `agent/production/` non si modifica, i
  dispatcher di `LEGAL_CHANGE` restano non attivati.
- **Nessuna firma, nessuna decisione nel registro reale, nessuna chiave letta o chiesta; nessun segreto chiesto** (Cellar e SPARQL sono
  pubblici, §C.6). Nessuna nuova query SPARQL non registrata. Nessun merge, nessun push su `main`, nessuna pull request di anteprima
  aperta su GitHub.

## Obiettivo

- **S5.1 · Il workflow.** `.github/workflows/regulatory-maintenance.yml` (checkpoint prima di scriverlo): quattro job come §C.6 —
  `acquire` (solo `publications.europa.eu`, `contents: read`, `persist-credentials: false`), `assess` (nessuna rete), `record`
  (`contents: write`, solo `evidence/cellar`, dietro la guardia), `propose` (solo branch `maintenance/*`, mai `main`, spento per default);
  il fork guard e il passaggio degli input per variabili d'ambiente copiati da `source-scout.yml`; `workflow_dispatch`; lo `schedule`
  settimanale, fuori dall'ora, non di lunedì, **solo se** l'autore adotta SA-0.
- **S5.2 · La guardia del deposito delle prove.** Uno script che, prima di ogni scrittura su `evidence/cellar`, verifica i percorsi e che
  nessun oggetto o riga esistente sia cambiato (append-only, `docs/SNAPSHOT-STORE.md`), con la sua suite, su repository temporanei: un
  oggetto riscritto, una riga cambiata, un percorso fuori dal deposito — ciascuno rifiutato.
- **S5.3 · Il workflow verificato come `pages.yml`.** `agent/release/workflows.mjs` lo legge; il test asserisce che non pubblica, che
  nessun job ha `contents: write` su `main`, che `propose` dipende dalla variabile del proprietario, e che nessun passo legge una chiave.
- **S5.4 · Un dispatch simulato.** Il flusso dei quattro job eseguito in locale sul mondo scriptato (`agent/snapshots/fixtures.mjs`, host
  `.invalid`): `acquire` → `assess` → `record` in un repository temporaneo con la guardia → il monitor rigenerato
  (`node agent/maintenance/cli.mjs monitor`) → `propose` che, spento, non fa nulla e lo dice.
- **S5.5 · I documenti.** Un documento del workflow o sezioni di `docs/MAINTENANCE-PIPELINE.md`, a scelta dell'autore, catalogato in
  `docs/README.md` con i totali di §4 ricontati; ogni suite nuova in `AGENT_SUITES`, in `AGENTS.md` e in R6; `docs/DEPLOYMENT.md` se il
  workflow cambia ciò che dice dei workflow. **Ogni testo che il lavoro rende falso si corregge nello stesso commit** con una nota datata.

## I test (senza rete)

La guardia rifiuta un oggetto riscritto, una riga cambiata, un percorso fuori dal deposito · il workflow non pubblica e `pages.yml` resta
l'unico che pubblica · nessun job scrive su `main` · `propose` spento senza la variabile · nessun passo legge una chiave o un segreto ·
`acquire` limitato all'host · il dispatch simulato su host `.invalid` · `data/` del repository identico byte per byte prima e dopo ·
`agent/orchestrator/dispatchers.mjs` assente.

## Criteri di uscita

Tutte le suite alla base o meglio; le nuove verdi; `cli.mjs check` verde; `docs-check` 0 errori; `node agent/release/cli.mjs workflows`
invariato quanto a chi pubblica; nessun file di `data/` o del sito cambiato nel branch; nessun branch `evidence/cellar` né `maintenance/*`
su GitHub; nessun dispatcher attivato; `agent/policy/` intatto salvo checkpoint; lo stato di SA-0 e dei cinque punti di
`docs/SNAPSHOT-STORE.md` §8 detto con la riga di §8 che lo decide, o detto non deciso.

## Fuori ambito

L'esecuzione reale end-to-end e la misura del rumore (S6); il ritiro del cron dello Scout; l'adozione di SA-2; l'impostazione della
variabile del proprietario; la firma di qualsiasi decisione reale; le raccomandazioni su C-2, C-3, C-6 di
`docs/MAINTENANCE-PIPELINE.md` §8, salvo che l'autore le decida; un nuovo tipo di cambiamento nella tabella di transizione;
l'unificazione di `celexOf`.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt di S6, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il fetch di
`origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
