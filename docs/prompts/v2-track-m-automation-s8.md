<!--
Provenance: drafted on 7 Dec 2026 at the end of Track M automation S7, on `claude/dazzling-hopper-ac9386`, from `main` `3a436d7`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Drawn from docs/MODE-2-DESIGN.md (§2 the mechanisms, §7 what
the comparison with the person lacks, §8 the questions, §9 the promotion criteria), docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §E.3 and §E.4
(«The texts it would need amended»), and the S7 rows of §8 (6–7 Dec 2026), in particular the two rows of the promotion criteria, which the
S7 prompt made the condition for writing this one. **Nothing was read from any legal text for this prompt.** It records no §8 row of its
own and has no scope row yet: **S8 runs only when the author approves it**. Written in Italian, as S1's to S7's. The author may change it
before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S8: I TESTI DA EMENDARE, CIASCUNO DIETRO IL SUO CHECKPOINT (NON ACCENDE NULLA)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di
`docs/HANDOVER.md`. **Verifica che `main` contenga S7**: `docs/MODE-2-DESIGN.md`, `agent/maintenance/schedule/shadow.mjs` e, in
`docs/ROADMAP-v2.md` §8, le due righe «Track M automation S7: the promotion criteria of the A0 stage» e «… of the A1 stage». Se manca,
fermati e dillo. **Come prima scrittura**, registra in §8 la riga «The scope of the Track M automation session S8» con le parole
dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/MODE-2-DESIGN.md` (tutto: è l'ingresso
di S8); `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §E.2, §E.3, §E.4; `docs/AI-SAFE-BOUNDARIES.md` (tutto, non solo §0 e §3: S8 ne propone
un emendamento); `docs/SCHEMA-EVOLUTION.md` §4; `agent/release/README.md` (C5, C7, C8); `docs/AUTONOMY-POLICY.md`;
`docs/AUTONOMY-AUTHORIZATION-POLICY.md` §19–§20; `docs/LIMITED-AUTONOMY.md`. Le righe di §8 del 6–7 dic 2026 (S7) e del 6 nov 2026 («The
production dispatcher: deferred, and what reopens it»).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le suite di `AGENT_SUITES` e
`.control-room/` (al 7 dic 2026, dopo S7: rimisura — S7 ha aggiunto test alla suite di `agent/maintenance/schedule/`, nessuna suite),
`node agent/schemas/cli.mjs check`, `node tools/docs-check.mjs`, `node agent/maintenance/schedule/workflow.mjs`,
`node agent/release/cli.mjs workflows`. Registra l'output. Non scrivere nel repository mentre la batteria gira.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, relazione tra atti. **Nessun testo letto per
  il suo significato.**
- **Un testo, un checkpoint.** Ogni testo dell'elenco di §E.4 «The texts it would need amended» e degli elementi 5–9 di §E.3 si emenda
  solo dopo un checkpoint che nomini il file, la sezione, il testo proposto parola per parola e la riga di §8; la risposta dell'autore va
  in §8 con le sue parole e si committa subito, **prima** del commit che emenda il testo. Un testo che l'autore non approva resta com'è, e
  si scrive «non emendato».
- **`docs/AI-SAFE-BOUNDARIES.md` §0 e §3 per ultimi**, e solo come **eccezione stretta e nominata** per A0–A2 (`docs/MODE-2-DESIGN.md`
  §1): mai una riscrittura dei divieti; i divieti 1–8 restano interi per tutto ciò che non è una delle tre classi. Se l'autore non approva
  l'eccezione, nessun altro testo che la presuppone si emenda in S8.
- **Nulla si accende.** Emendare un testo non attiva nulla: nessuna classe pubblica in S8 (A0 è S9, A1 è S10). `record` resta `if: false`
  finché i cinque punti di `docs/SNAPSHOT-STORE.md` §8 non sono decisi; SA-0 non adottato; `REGULATORY_MAINTENANCE_PROPOSE` non impostata
  da nessuno; la riga del 6 nov 2026 resta in vigore (`agent/orchestrator/dispatchers.mjs` non si crea).
- **Nessuna firma, nessuna chiave — nemmeno una «chiave macchina» —, nessun segreto, nessun merge, nessun push su `main`.** Il meccanismo
  9 si **progetta** come testo, non si crea.
- `agent/policy/` è nella lista mai-automatica: una modifica lì la scrive una persona, o la sessione dopo un checkpoint che la nomini e
  con l'autore che la approva riga per riga.

## Obiettivo

- **S8.1 · L'ordine dei testi**, proposto e chiesto: per ciascun testo, che cosa cambierebbe, perché, che cosa resta vietato, e quali
  testi dipendono da quale. Raccomandazione da misurare: prima i testi che non cambiano nulla che il sito pubblica (il campo di
  provenienza in `docs/SCHEMA-EVOLUTION.md` §4, il percorso di decisione della macchina nel release gate), poi la politica, ultimi
  `docs/AI-SAFE-BOUNDARIES.md` §0 e §3.
- **S8.2 · I testi**, uno per checkpoint, ciascuno con la sua nota datata dove un testo esistente diventa falso; ogni modifica al codice
  che un testo comporta (un validatore, `agent/release/`) solo dopo il suo checkpoint, con un test che fallisce prima e passa dopo.
- **S8.3 · Le domande di S7**, una alla volta, con la raccomandazione per prima: **M-1** (`repeals` accanto a `in force`), **M-2** (la
  watchlist e gli atti che modificano), **Q-3** (A0 da un testo solo), **Q-4** (il ripristino su un'assenza) — `docs/MODE-2-DESIGN.md` §8.
  Se l'autore ne decide una, la modalità ombra la applica e la sua suite lo prova; se no, restano domande.
- **S8.4 · Ciò che manca al confronto con la persona** (`docs/MODE-2-DESIGN.md` §7): per A1, il `proposal_id` in `composed[]` e che cosa
  servirebbe perché `propose` apra una pull request di anteprima (permessi, M5 e M8 di `workflow.mjs`, una riga di §8); per A0 e A2, la
  superficie di revisione del meccanismo 8. Progettare e chiedere; **non accendere `propose`**, non concedere permessi al workflow.
- **S8.5 · Il rapporto e la prossima sessione**: in `docs/MODE-2-DESIGN.md`, ogni testo emendato o non emendato con la sua riga;
  il prompt di S9 solo se l'eccezione di `docs/AI-SAFE-BOUNDARIES.md` è stata approvata; altrimenti dillo e proponi che cosa viene prima.

## I test

Ogni modifica al codice con il suo test, che fallisce prima e passa dopo. `data/` identico byte per byte; nessun file pubblicato cambia
(se cambia, `node agent/browser/cli.mjs` e la QA del browser); `agent/orchestrator/dispatchers.mjs` assente;
`node agent/maintenance/schedule/workflow.mjs` verde; `pages.yml` unico a pubblicare; i criteri di promozione di S7 invariati salvo una
riga dell'autore.

## Criteri di uscita

Ogni testo dell'elenco emendato con la sua riga o detto «non emendato»; le quattro domande decise o dette non decise; nulla acceso; nulla
su `main` senza una persona.

## Fuori ambito

Accendere A0 (S9) o A1 (S10); qualsiasi pubblicazione automatica; una chiave o un'identità macchina creata; l'attivazione di `record`, dello
schedule o di `propose`; l'adozione di SA-0 o SA-2; un nuovo tipo di cambiamento nella tabella di transizione; F-2 di
`docs/MODE-2-DESIGN.md` §5 (il grafo d'impatto sul `data/` del repository), salvo che l'autore lo assegni a S8.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt della sessione successiva, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il
fetch di `origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
