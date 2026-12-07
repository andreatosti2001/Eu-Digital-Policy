<!--
Provenance: drafted on 7 Dec 2026 at the end of Track M automation S9, on `claude/vigilant-lovelace-w4l0i4`, from `main` `6ce7e7f`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026) and by the author's answer in the row «Track M automation
S9: real shadow runs, and the next session» («Real runs first»). Drawn from docs/MODE-2-DESIGN.md §9 and §12, docs/SNAPSHOT-STORE.md §8
(the five reuse points), docs/TRACK-M-AUTOMATION-ARCHITECTURE.md (SA-0), the S7 row «where the shadow ledger lives» and the S9 rows of §8.
**Nothing was read from any legal text for this prompt.** It records no §8 row of its own and has no scope row yet: **S9b runs only when
the author approves it**. Written in Italian, as S1's to S9's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S9b: ESECUZIONI OMBRA REALI — DECIDERE CIÒ CHE LE BLOCCA, ACCENDERE SOLO RIGA PER RIGA

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di
`docs/HANDOVER.md`. **Verifica che `main` contenga S9**: `docs/MODE-2-DESIGN.md` §12, `agent/maintenance/review/review.mjs`,
`tools/machine-record.mjs`, `js/machine-record.js`, e in `docs/ROADMAP-v2.md` §8 la riga «Track M automation S9: real shadow runs, and the
next session». Se manca, fermati e dillo. **Come prima scrittura**, registra in §8 la riga «The scope of the Track M automation session
S9b» con le parole dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/MODE-2-DESIGN.md` (§9, §10, §12 per primi);
`docs/SNAPSHOT-STORE.md` §8 (i cinque punti di riuso, citati alla lettera); `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`;
`.github/workflows/regulatory-maintenance.yml` e `agent/maintenance/schedule/workflow.mjs` (M1–M8); `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md`
(SA-0, §E.2); le righe di §8 «Track M automation S7: where the shadow ledger lives» e quelle del 7 dic 2026 (S9).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le suite di `AGENT_SUITES` e
`.control-room/` (al 7 dic 2026, dopo S9: rimisura), `node agent/schemas/cli.mjs check`, `node tools/docs-check.mjs`,
`node agent/maintenance/schedule/workflow.mjs`, `node agent/release/cli.mjs workflows`, e `promotionOf` sul registro ombra reale. Registra
l'output. Non scrivere nel repository mentre la batteria gira.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**, e **nessuna lettura giuridica dei testi di riuso**: i cinque punti si decidono con le
  parole dell'autore, non con un'interpretazione della sessione. La Decisione 2011/833/UE **non è stata letta** in questo repository; se
  l'autore chiede di leggerla, si recupera dalla fonte primaria e si cita ciò che è stato letto, con data e hash, come in
  `docs/SNAPSHOT-STORE.md` §8.
- **Un cambiamento, un checkpoint**: ogni risposta dell'autore va in §8 con le sue parole e si committa **prima** del commit che la applica.
  Un file sotto `.github/` cambia solo con una riga che nomina il file; `workflow.mjs` cambia con la stessa riga e con il suo test.
- **Nessun byte di testo memorizzato lascia lo store** senza una riga sui punti di riuso che lo permetta. Il registro ombra contiene solo
  metadati (CELEX, `change_id`, classi, conteggi, `snapshot_id`), nessun byte di testo: **misuralo** sul codice di `shadow.mjs` prima di
  proporlo come pubblicabile, e dillo se non è così.
- **Nessuna concessione, nessuna accensione di A0**: S9b produce esecuzioni ombra, non pubblicazioni. `propose` resta spento; nessun
  permesso di scrittura che non sia quello approvato per il registro.
- **Nessuna firma, nessuna chiave, nessun segreto, nessun merge, nessun push su `main`.**

## Obiettivo

- **S9b.1 · Ciò che serve a un'esecuzione ombra reale, misurato.** Quali dei cinque punti di riuso blocca (a) `record` (il ramo
  `evidence/cellar`, byte di testo), (b) la sola esecuzione ombra (che legge lo store dentro il job e scrive metadati). Se (b) non dipende
  da nessun punto, dillo con la prova; se dipende, quale. Proponi l'ordine e chiedilo.
- **S9b.2 · I punti di riuso**, uno alla volta, la raccomandazione per prima, ciascuno con la sua riga; la licenza del repository resta
  rossa (`docs/AI-SAFE-BOUNDARIES.md` §3): una dichiarazione sulla licenza la scrive l'autore.
- **S9b.3 · La casa durevole del registro ombra** (F-S9-2): un ramo dedicato append-only, un artifact concatenato, o un file versionato —
  ciascuna opzione con ciò che pubblica e chi può scriverla; la riga di S7 che lo vuole ignorato da git si modifica solo con una riga nuova.
- **S9b.4 · Il passo ombra nel workflow**: `shadow.mjs` dopo `assess`, con la sua casa, e `workflow.mjs` che lo controlla; una
  esecuzione `workflow_dispatch` reale solo se l'autore la chiede, riportata con il suo numero di run.
- **S9b.5 · Lo schedule (SA-0)**: chiesto, non presupposto. Con N = 4, quante settimane prima che un caso conti.
- **S9b.6 · Il rapporto e la prossima sessione**, in `docs/MODE-2-DESIGN.md` (una sezione nuova): che cosa è acceso, `promotionOf` così
  com'è, e il prompt della sessione dopo — S10 (A1) salvo che l'autore chieda altro.

## I test

Ogni modifica al codice con il suo test, che fallisce prima e passa dopo. `data/` identico byte per byte; `agent/orchestrator/dispatchers.mjs`
assente; `node agent/maintenance/schedule/workflow.mjs` verde; `pages.yml` unico a pubblicare; i criteri di promozione invariati; il registro
di revisione (`agent/maintenance/review/`) scritto solo da una persona; l'output di C7/C8 del gate sulla storia reale invariato.

## Criteri di uscita

Ogni punto di riuso deciso o detto non deciso; la casa del registro ombra decisa o detta non decisa; il passo ombra nel workflow con la sua
riga, o detto non aggiunto; lo schedule deciso o detto non deciso; `promotionOf` riportato; nulla su `main` senza una persona.

## Fuori ambito

A1 (S10): archi, `propose`, la pull request di anteprima, M-2, Q-4, la rigenerazione delle pagine `instruments/` (anche per le
disposizioni di A0, riga «provisions and the pre-rendered pages»); qualsiasi concessione; l'accettazione del contratto per
`machine_record`; l'adozione di SA-2; i claims; un nuovo tipo di cambiamento nella tabella di transizione; F-S9-1 (il segnale di una
persona sotto un record macchina), salvo che l'autore lo assegni.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt della sessione successiva, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il
fetch di `origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
