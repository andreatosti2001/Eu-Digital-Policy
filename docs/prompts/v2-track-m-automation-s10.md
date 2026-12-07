<!--
Provenance: drafted on 7 Dec 2026 at the end of Track M automation S9b, on `claude/gallant-edison-cfw8qz`, from `main` `07e6f74`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026) and by the S9b prompt's S9b.6 («il prompt della sessione
dopo — S10 (A1) salvo che l'autore chieda altro»). Drawn from docs/MODE-2-DESIGN.md §7, §9, §11, §12 and §13, the S8 rows on M-2, Q-4 and
«the comparison with the person, A1», the S9 row «provisions and the pre-rendered pages», and the S9b rows of §8. **Nothing was read from
any legal text for this prompt.** It records no §8 row of its own and has no scope row yet: **S10 runs only when the author approves it**.
**A1 cannot be switched on by it before the promotion criteria are met**, and they cannot be met before the fourth consecutive recorded run
on `shadow/ledger` — the weekly schedule adopted in S9b starts only once S9b is on `main` — nor while no preview pull request exists to
compare an A1 case with. Written in Italian, as S1's to S9b's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S10: A1 — IL CONFRONTO CON LA PERSONA, POI ACCENDERE SOLO SE I CRITERI SONO SODDISFATTI

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di
`docs/HANDOVER.md` — **tranne `shadow/ledger`**, che è la casa del registro ombra (§8, «Track M automation S9b: the shadow ledger's durable
home») e non si unisce mai a `main`. **Verifica che `main` contenga S9b**: `docs/MODE-2-DESIGN.md` §13,
`agent/maintenance/schedule/shadow-branch.mjs`, il job `shadow` e lo schedule in `.github/workflows/regulatory-maintenance.yml`, M13 in
`agent/maintenance/schedule/workflow.mjs`, e in `docs/ROADMAP-v2.md` §8 la riga «Final checkpoint of the Track M automation session S9b».
Se manca, fermati e dillo. **Come prima scrittura**, registra in §8 la riga «The scope of the Track M automation session S10» con le parole
dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/MODE-2-DESIGN.md` (§7, §9, §11, §12, §13 per
primi); `docs/REGULATORY-MAINTENANCE-WORKFLOW.md`; `agent/maintenance/schedule/shadow.mjs`, `propose.mjs`, `workflow.mjs`;
`agent/maintenance/plan.mjs` (`edgeProposalId`); `agent/implement/ledger.mjs`; `agent/release/` (C7, C8, `machine.mjs`);
`docs/SCHEMA-EVOLUTION.md` §4 (T1); le righe di §8 di S8 su M-2, Q-4 e «the comparison with the person, A1», e quelle di S9 e S9b.

**Il registro ombra reale**, prima di tutto il resto: `git fetch origin shadow/ledger`, poi `readLedger` sul suo `shadow-ledger.jsonl`
(o `parseLedger` sul blob), e `promotionOf` con il registro di revisione (`agent/maintenance/review/reviews.jsonl`). Riporta: quante
esecuzioni reali, quante fermate (mechanism 5) e perché, le serie per chiave, i casi A0/A2 e A1 che pubblicherebbero, quanti letti da una
persona. **Se il ramo non esiste o ha meno di quattro esecuzioni, dillo: nessuno stadio può essere soddisfatto**, e S10 costruisce senza
accendere.

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le suite di `AGENT_SUITES` e
`.control-room/` (al 7 dic 2026, dopo S9b: 32 suite, 1667 test, 1665 passano, 2 saltati — rimisura), `node agent/schemas/cli.mjs check`,
`node tools/docs-check.mjs`, `node agent/maintenance/schedule/workflow.mjs` (M0–M13), `node agent/release/cli.mjs workflows`. Registra
l'output. Non scrivere nel repository mentre la batteria gira.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello.** Un arco A1 esiste solo se i metadati SPARQL **e** il testo dell'atto che lo
  stabilisce lo nominano, letti da una fonte recuperata dalla pipeline (`docs/AI-SAFE-BOUNDARIES.md` §0a). Mai una data, uno stato,
  un obbligo, il contenuto di una regola, un claim, `last_verified` o `attestation`.
- **Un cambiamento, un checkpoint**: ogni risposta dell'autore va in §8 con le sue parole e si committa **prima** del commit che la applica.
  Un file sotto `.github/` cambia solo con una riga che nomina il file; `workflow.mjs` cambia con la stessa riga e con il suo test.
- **Nessun byte di testo memorizzato lascia lo store** senza una riga sui punti di riuso che lo permetta: i punti 1, 2, 3 e 5, e il punto 4
  per le risposte SPARQL, sono ancora non decisi (§8, «Track M automation S9b: point 4, for the shadow ledger»). M-2 recupera testi:
  restano nello store e nell'artifact di un giorno.
- **A1 si accende solo se `promotionOf` riporta `met: true` per A1 e l'autore approva una concessione a un checkpoint che la nomina**
  (categoria `document_relation`, ambiente `production`, i percorsi e i campi di T4, una scadenza), scritta da una persona. Lo stesso per
  A0: se lo stadio A0 è soddisfatto, è una domanda, non una conseguenza.
- **Nessuna firma, nessuna chiave, nessun segreto, nessun merge, nessun push su `main`**; nessun push a `shadow/ledger` dalla sessione:
  lo scrive solo il job `shadow`.

## Obiettivo

- **S10.1 · Il registro ombra, letto.** Come sopra; e, per ogni fermata, se è la lista permanente (S7: 105 nuovi alla prima esecuzione) o
  un'anomalia vera. Le serie interrotte, con la causa.
- **S10.2 · La pull request di anteprima (§7, link 1 e 5).** Progettata in S8: `propose` che spinge `maintenance/*` e apre una pull request,
  con `contents: write` e `pull-requests: write`, M5, M7 e M8 modificati, la variabile del proprietario. Una riga per il permesso, una per
  la definizione di «rifiutato» (`denied` o chiusa senza merge; un merge con i byte cambiati è una correzione, contata a parte), una per il
  join con `promotionOf` per A1 (`proposal_id`). Chiesta, non presupposta.
- **S10.3 · M-2**, deciso in S8: i testi degli atti che stabiliscono la relazione recuperati su richiesta, solo quando sono l'atto di un
  candidato A1 della stessa esecuzione. Misura il costo (richieste, tempo) su un'esecuzione e dillo prima di costruirlo.
- **S10.4 · Q-4**, deciso in S8: un arco pubblicato si ritira solo su una contraddizione positiva; una riga sparita va alla coda di
  revisione e non causa nulla. Costruito con il suo test, senza nulla da ritirare finché nulla è pubblicato.
- **S10.5 · Le pagine `instruments/`** (§8, «Track M automation S9: provisions and the pre-rendered pages»): chi le rigenera quando un arco
  A1 (o un avviso A0 su una disposizione) cambia `data/instruments.json`, dato che `instruments/` è fuori da ogni percorso ammesso. Le
  opzioni, ciascuna con ciò che pubblica; chiesto.
- **S10.6 · Il contratto per un arco con `machine_record`**: il bump MAJOR di `$schema_version` per il `last_verified` null e la mappa
  M-09 — scritti e testati, accettati solo nel commit del primo record macchina.
- **S10.7 · L'accensione, o il suo rifiuto motivato.** `promotionOf` com'è; se A1 non è soddisfatto, nulla si accende e il rapporto dice
  quanto manca e quando, al più presto, potrebbe esserlo.
- **S10.8 · Il rapporto e la prossima sessione**, in `docs/MODE-2-DESIGN.md` (una sezione nuova), e il prompt della sessione dopo.

## I test

Ogni modifica al codice con il suo test, che fallisce prima e passa dopo. `data/` identico byte per byte salvo un record macchina approvato
a un checkpoint; `agent/orchestrator/dispatchers.mjs` assente; `node agent/maintenance/schedule/workflow.mjs` verde; `pages.yml` unico a
pubblicare; i criteri di promozione invariati; il registro di revisione scritto solo da una persona; `shadow/ledger` scritto solo dal job
`shadow`; l'output di C7/C8 del gate sulla storia reale invariato.

## Criteri di uscita

Il registro ombra letto e riportato; la pull request di anteprima costruita con le sue righe, o detta non costruita; M-2, Q-4, le pagine
`instruments/` e il contratto ciascuno deciso o detto non deciso; `promotionOf` riportato per A0 e A1; nulla acceso senza `met: true` e una
concessione approvata; nulla su `main` senza una persona.

## Fuori ambito

Il testo di SA-0 oltre lo schedule (il ramo delle evidenze, il documento di monitoraggio) e SA-2; l'abilitazione di `record` e i punti di
riuso 1, 2, 3, 5 salvo che l'autore li porti; i claims; date, stati, obblighi; un nuovo tipo di cambiamento nella tabella di transizione;
il cambio dei criteri di promozione; F-S9-1 (il segnale di una persona sotto un record macchina), salvo che l'autore lo assegni.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt della sessione successiva, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il
fetch di `origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
