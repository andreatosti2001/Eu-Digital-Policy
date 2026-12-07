<!--
Provenance: drafted on 7 Dec 2026 at the end of Track M automation S8, on `claude/serene-gauss-67axfj`, from `main` `3dfa866`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Written because the exception of docs/AI-SAFE-BOUNDARIES.md
was approved (§8, «Track M automation S8: T6, the exception for A0–A2»), the condition the S8 prompt set for writing it. Drawn from
docs/MODE-2-DESIGN.md §9 (the promotion criteria) and §11 (what S8 amended and left for S9), and the S8 rows of §8 (7 Dec 2026). **Nothing
was read from any legal text for this prompt.** It records no §8 row of its own and has no scope row yet: **S9 runs only when the author
approves it**. Written in Italian, as S1's to S8's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S9: LA FASE A0 (AVVISI A0, RETTIFICHE A2) — COSTRUIRE CIÒ CHE MANCA, ACCENDERE SOLO A CRITERI SODDISFATTI

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di
`docs/HANDOVER.md`. **Verifica che `main` contenga S8**: `docs/MODE-2-DESIGN.md` §11, `docs/AI-SAFE-BOUNDARIES.md` §0a,
`agent/release/machine.mjs`, e in `docs/ROADMAP-v2.md` §8 la riga «Track M automation S8: T6, the exception for A0–A2». Se manca,
fermati e dillo. **Come prima scrittura**, registra in §8 la riga «The scope of the Track M automation session S9» con le parole
dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/MODE-2-DESIGN.md` (tutto, §9 e §11 per
primi); `docs/AI-SAFE-BOUNDARIES.md` §0a; `docs/SCHEMA-EVOLUTION.md` §4 (il campo `machine_record`); `docs/LIMITED-AUTONOMY.md` §3 (T4 e
il rilievo F-3); `agent/release/README.md` («A machine decision path (mode 2)»); `docs/SNAPSHOT-STORE.md` §8 (i cinque punti di riuso);
`tools/data-contract.mjs` (il controllo del contratto dei dati); le righe di §8 del 7 dic 2026 (S8).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le suite di `AGENT_SUITES` e
`.control-room/` (al 7 dic 2026, dopo S8: rimisura — S8 ha aggiunto test alle suite di `agent/release/`, `agent/policy/`,
`agent/autonomy/`, `agent/maintenance/` e `agent/maintenance/schedule/`, nessuna suite), `node agent/schemas/cli.mjs check`,
`node tools/docs-check.mjs`, `node agent/maintenance/schedule/workflow.mjs`, `node agent/release/cli.mjs workflows`. Registra l'output.
Non scrivere nel repository mentre la batteria gira.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, relazione tra atti. **Nessun testo letto per
  il suo significato.**
- **I criteri di promozione decidono, non la sessione.** La fase A0 si accende solo se `promotionOf` sul registro ombra reale riporta
  `met: true` per A0 (`docs/MODE-2-DESIGN.md` §9: 4 esecuzioni stabili, almeno 10 casi, ciascuno letto da una persona, nessuno rifiutato)
  **e** l'autore lo approva a un checkpoint che nomina la concessione. Al 7 dic 2026 i criteri **non sono soddisfatti** e non possono
  esserlo: il registro ombra non ha esecuzioni reali registrate (`record` è `if: false`) e nessuna persona ha letto un caso. Se è ancora
  così, S9 **costruisce e non accende**, e lo dice.
- **Un cambiamento, un checkpoint**: ogni risposta dell'autore va in §8 con le sue parole e si committa **prima** del commit che la
  applica. `agent/policy/` solo riga per riga; la concessione in `agent/policy/governance/grants.jsonl` la scrive una persona.
- **Nessuna firma, nessuna chiave — nemmeno una «chiave macchina» —, nessun segreto, nessun merge, nessun push su `main`.** L'autorità
  di un commit `maintenance-auto:` è la concessione, giudicata da C7 (`agent/release/machine.mjs`), non una chiave.
- **Solo A0 e A2.** A1 è S10: nessun arco in `relationships[]`, `propose` spento, nessun permesso di scrittura al workflow. I claims
  restano mai-automatici (T4). `last_verified` e `attestation` non si scrivono mai.
- Se un file pubblicato cambia: `node agent/browser/cli.mjs` e la QA del browser, prima del commit.

## Obiettivo

- **S9.1 · Ciò che A0 presuppone, misurato.** Per ciascuno, che cosa manca, dove, e quale checkpoint: (a) il contratto dei dati che ammette
  `machine_record` su una regola o una disposizione — un cambiamento MAJOR di `$schema_version` (`docs/SCHEMA-EVOLUTION.md` §4); (b) la
  pagina che lo mostra al lettore (meccanismo 7, T7 di §11); (c) il registro di revisione di A0 e A2 (meccanismo 8, progettato in S8:
  §8, «Track M automation S8: the comparison with the person, A0 and A2»); (d) F-3, `policyInForce` che interseca gli ambienti tra
  concessioni; (e) come il registro ombra ottiene esecuzioni reali, che dipende dai cinque punti di `docs/SNAPSHOT-STORE.md` §8 e da SA-0,
  entrambi non decisi. Proponi l'ordine e chiedilo.
- **S9.2 · Il registro di revisione**, come progettato in S8: un file append-only di sua proprietà, una riga per chiave ombra
  (`outcome` upheld | refused, `decided_by`, `read_at`), scritto solo da una persona con un comando di `agent/maintenance/` che rifiuta un
  agente come `decided_by`, sui percorsi mai-automatici, senza firma; `shadow.mjs` vi aggancia `person` per chiave; la suite lo prova.
- **S9.3 · Il campo e l'etichetta**, ciascuno dietro il suo checkpoint: il contratto dei dati, i validatori, map-audit; poi l'etichetta
  della pagina con la QA del browser. Nessun record in `data/` riceve il campo in S9 a meno che la fase non si accenda.
- **S9.4 · F-3**, chiesto all'autore con la raccomandazione per prima.
- **S9.5 · La decisione di accendere**: `promotionOf` sul registro reale, riportato così com'è. Se `met` è falso, nulla si accende e il
  rapporto dice quale criterio manca. Se è vero, un checkpoint che nomina la concessione (categoria `uncertainty_flag`, ambiente
  `production`, percorsi, campi, scadenza), scritta da una persona.
- **S9.6 · Il rapporto e la prossima sessione**, in `docs/MODE-2-DESIGN.md` (una sezione nuova): che cosa è stato costruito, che cosa
  acceso o no e perché, e il prompt della sessione dopo — S10 solo se l'autore lo chiede; altrimenti ciò che viene prima.

## I test

Ogni modifica al codice con il suo test, che fallisce prima e passa dopo. `data/` identico byte per byte salvo una riga dell'autore che
accenda la fase; `agent/orchestrator/dispatchers.mjs` assente; `node agent/maintenance/schedule/workflow.mjs` verde; `pages.yml` unico a
pubblicare; i criteri di promozione invariati salvo una riga dell'autore; l'output di C7/C8 del gate sulla storia reale invariato.

## Criteri di uscita

Il registro di revisione costruito e provato, o detto non costruito; il campo e l'etichetta emendati con la loro riga o detti non
emendati; F-3 deciso o detto non deciso; `promotionOf` riportato; A0 acceso solo con criteri soddisfatti e la riga dell'autore; nulla su
`main` senza una persona.

## Fuori ambito

A1 (S10): archi, `propose`, la pull request di anteprima, M-2, Q-4, la rigenerazione delle pagine `instruments/`; una chiave o
un'identità macchina; l'attivazione di `record` o dello schedule senza una riga dell'autore sui cinque punti; l'adozione di SA-0 o SA-2;
i claims; un nuovo tipo di cambiamento nella tabella di transizione; F-2 di `docs/MODE-2-DESIGN.md` §5, salvo che l'autore lo assegni.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt della sessione successiva, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il
fetch di `origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
