<!--
Provenance: drafted on 6 Dec 2026 at the end of Track M automation S6, on `claude/blissful-clarke-7er0q3`, from `main` `7ee6502`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Drawn from docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §E.4
(the «mode 2» design, the author's goal: §8, «Track M automation: the goal of a reliable «mode 2»»), §E.3 and §H; from
docs/MAINTENANCE-FIRST-RUN-2026-12-06.md (§3 F-1, §5, §7, §8 M-1…M-4); from the S6 rows of §8 (6 Dec 2026), in particular «Track M
automation S6: what the assessment leaves out», which gives F-1 to this session. **Nothing was read from any legal text for this prompt.**
It records no §8 row of its own and has no scope row yet: **S7 runs only when the author approves it**. Written in Italian, as S1's to
S6's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S7: LA MODALITÀ 2 PROGETTATA, E LA MODALITÀ OMBRA (NON PUBBLICA NULLA)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di
`docs/HANDOVER.md`. **Verifica che `main` contenga S6**: `docs/MAINTENANCE-FIRST-RUN-2026-12-06.md` e, in
`agent/maintenance/schedule/selftest.mjs`, i test «S6.2» e «S6.3». Se manca, fermati e dillo. **Come prima scrittura**, registra in
`docs/ROADMAP-v2.md` §8 la riga «The scope of the Track M automation session S7» con le parole dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/MAINTENANCE-FIRST-RUN-2026-12-06.md`
(tutto: è l'ingresso di S7; §5 il rumore e la stabilità, §8 le classi misurate e M-1…M-4, §3 F-1);
`docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §E.2, §E.3, §E.4, §H; `docs/AI-SAFE-BOUNDARIES.md` §0 e §3; `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`
§3 e §7; `docs/MAINTENANCE-PIPELINE.md` §6 e §10. Le righe di §8 del 6 dic 2026 (S5, S6, la modalità 2) e del 6 nov 2026 («The
production dispatcher: deferred, and what reopens it»).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le 31 suite di `AGENT_SUITES` e
`.control-room/` (al 6 dic 2026, dopo S6: 32 suite, 1641 test, 1639 passano e 2 saltati — rimisura), `node agent/schemas/cli.mjs check`,
`node tools/docs-check.mjs`, `node agent/maintenance/schedule/workflow.mjs`, `node agent/release/cli.mjs workflows`. Registra l'output.
Non scrivere nel repository mentre la batteria gira.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, relazione tra atti. Ogni caso che la sessione
  cita è uscito da un run della pipeline, con il suo `run_id` e lo SHA-256 della risposta. **Nessun testo letto per il suo significato.**
- **Nulla si pubblica.** La modalità ombra registra ciò che la modalità 2 *avrebbe* pubblicato e non scrive `data/`, nessuna pagina,
  nessun branch oltre al tuo. **Nessun testo di §E.3 né dell'elenco «The texts it would need amended» di §E.4 si modifica** in S7: sono
  di S8, ciascuno dietro il suo checkpoint. `docs/AI-SAFE-BOUNDARIES.md` non si tocca.
- **I criteri di promozione sono dell'autore.** La sessione propone una forma e chiede i numeri — N run stabili, il minimo di casi reali,
  il tetto per run, la scadenza della revisione — una domanda alla volta; **non scrive un numero che l'autore non ha dato**.
- **Restano in vigore**: `record` `if: false` e i cinque punti di `docs/SNAPSHOT-STORE.md` §8 non decisi; SA-0 non adottato; la variabile
  `REGULATORY_MAINTENANCE_PROPOSE` non impostata da nessuno; la riga del 6 nov 2026 (`agent/orchestrator/dispatchers.mjs` non si crea,
  `agent/production/` e `agent/policy/` non si modificano senza checkpoint, i dispatcher di `LEGAL_CHANGE` non attivati).
- **Nessuna firma, nessuna chiave — nemmeno una «chiave macchina» (§E.4, meccanismo 9) —, nessun segreto, nessun merge, nessun push su
  `main`.** Un dispatch reale del workflow solo dopo un checkpoint che nomini il workflow, l'input e la riga di §8; l'artifact
  `regulatory-store` di ogni run live avviato dalla sessione si cancella una volta letto, come in S6, salvo una riga che decida altrimenti.

## Obiettivo

- **S7.1 · F-1** (§8, «Track M automation S6: what the assessment leaves out»): `assessment.json` e `summary.md` riportano le righe
  `not_compared` del rilevatore con la loro ragione e l'elenco delle sue lacune di copertura, non solo il conteggio. Un test che fallisce
  sul codice di S5 (misuralo) e passa dopo.
- **S7.2 · Il documento di progetto della modalità 2**, sotto `docs/`, con il nome che l'autore sceglie, catalogato: le classi A0, A1, A2
  come §E.4 le definisce, misurate da S6; per ciascuna i nove meccanismi di §E.4 resi concreti (che cosa è «due canali concordano», che
  cosa è un'anomalia che ferma il run, che cosa annulla automaticamente); **M-1** (un arco «repeals» accanto a uno stato «in force»: se
  `repeals` resta in A1, e con quale condizione) e **M-2** (il secondo canale che non può girare: se la watchlist debba includere gli atti
  che modificano, e a quale costo) come domande per l'autore, non come decisioni. **Il rapporto S6 §5**: il rilevatore confronta con
  `data/`, non con il run precedente, e ripete ogni volta le stesse 105 rilevazioni; un tetto per run (meccanismo 4) o un arresto per
  «troppe rilevazioni» (meccanismo 5) scatterebbe a ogni run. Che cosa è «nuovo dall'ultimo run», e dove vive, è parte del progetto.
- **S7.3 · La modalità ombra**, costruita: dato l'output di `assess` (un `assessment.json` e lo store), un modulo che scrive per ogni
  rilevazione la classe, la ragione, e «avrebbe pubblicato» o «non avrebbe pubblicato, perché»; un registro append-only dei run ombra con
  la stabilità tra run consecutivi (la stessa rilevazione, la stessa classe, lo stesso esito). **Dove vive quel registro** è una domanda per
  l'autore: un artifact soltanto, un file sotto `agent/records/` (git-ignored), o altro — e finché `record` è spento nessun run su GitHub
  parte da quello precedente (rapporto S6 §7). Senza rete nei test; il mondo scriptato.
- **S7.4 · Il confronto con la persona.** §E.4 confronta ogni scelta dell'ombra con la decisione della persona sulla pull request
  corrispondente; oggi `propose` è spento e non esiste nessuna pull request di anteprima. Misura che cosa manca perché il confronto sia
  possibile e dillo; **non accendere `propose`**.
- **S7.5 · I criteri di promozione, chiesti.** Per A0 e A1, separatamente: la forma (quanti casi reali, quanti run stabili, zero falsi
  positivi in A1, nessun caso pubblicato che la persona avrebbe rifiutato) e i numeri, ciascuno con le parole dell'autore in §8. Se
  l'autore non li dà, si scrive «non decisi» e S8 non parte.
- **S7.6 · Il rapporto e la prossima sessione**: nel documento di S7.2, i criteri decisi o non decisi; ogni testo che il lavoro rende falso
  corretto con una nota datata.

## I test

Le suite nuove o estese senza rete. `data/` identico byte per byte; la modalità ombra non scrive fuori dalla directory che le si dà;
`agent/orchestrator/dispatchers.mjs` assente; `node agent/maintenance/schedule/workflow.mjs` verde; `pages.yml` unico a pubblicare. Se il
workflow cambia (per esempio un passo ombra in `assess`), solo dopo un checkpoint che nomini il file, la modifica e la riga di §8, e
M0–M12 restano verdi.

## Criteri di uscita

F-1 chiuso con il suo test; il documento di progetto scritto e catalogato; la modalità ombra costruita e provata sul mondo scriptato e,
se l'autore lo approva, su un run reale; i criteri di promozione decisi dall'autore o detti non decisi; nulla pubblicato; nulla su `main`
senza una persona.

## Fuori ambito

Qualsiasi pubblicazione automatica; l'emendamento di qualsiasi testo di §E.3 o di §E.4 (S8); l'attivazione di A0 (S9) o di A1 (S10); una
chiave o un'identità macchina; l'attivazione di `record`, dello schedule o di `propose`; l'adozione di SA-0 o SA-2; un nuovo tipo di
cambiamento nella tabella di transizione (le 31 lacune di copertura di S6 restano nominate); le raccomandazioni su C-2, C-3, C-6, salvo che
l'autore le decida.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt della sessione successiva — S8, i testi da emendare, ciascuno dietro il suo checkpoint, solo se
i criteri di promozione sono stati decisi; altrimenti dillo e proponi che cosa viene prima — aggiorna `docs/HANDOVER.md` e il registro dei
branch, ri-esegui il fetch di `origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
