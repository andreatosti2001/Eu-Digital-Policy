<!--
Provenance: drafted on 6 Dec 2026 at the end of Track M automation S3, on `claude/practical-cerf-4zis3u`, from `main` `905513f`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Drawn from docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.2,
§E.1–§E.3, §F (S4) and §H; from docs/MAINTENANCE-ENGINE.md (what S3 built, measured and left: §8 the concordance, §10); from the §8 rows
of 6 Nov 2026 («The production dispatcher: deferred, and what reopens it») and of 6 Dec 2026 (the four S3 rows); and from
docs/SNAPSHOT-STORE.md §8 (the five reuse points). **Nothing was read from any legal text for this prompt.** It records no §8 row of its
own and has no scope row yet: S3 was approved alone (§8, «The scope of the Track M automation session S3»), and **S4 runs only when the
author approves it**. Written in Italian, as S1's, S2's and S3's. The author may change it before use.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S4: DALLA RILEVAZIONE AI FILE (OPERAZIONI, ANTEPRIMA, AUTONOMIA SOLO SCRITTA)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`: su un clone superficiale la suite di `agent/proposals/governance/` fallisce cinque test, misurato in S1). Esegui
`git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`. **Come prima scrittura**,
registra in `docs/ROADMAP-v2.md` §8 la riga «The scope of the Track M automation session S4» con le parole dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/MAINTENANCE-ENGINE.md` (tutto: è
l'ingresso di S4, e §8 e §10 dicono che cosa S3 non ha risolto); `docs/SNAPSHOT-STORE.md` §8 e §12; `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md`
§C.2, §C.6, §E.1–§E.3, §F (S4), §H; `docs/AUTONOMY-POLICY.md`; `docs/AI-SAFE-BOUNDARIES.md` §0 e §3; `docs/ATTESTATION-FORM.md`;
`docs/CONTENT-FRESHNESS-POLICY.md` §4–§5; `docs/DEPLOYMENT.md` §3b; `agent/release/README.md` (C7); `docs/DOCUMENTATION-ARCHITECTURE.md`
§4. Le righe di §8 del 6 nov 2026 («The production dispatcher: deferred, and what reopens it») e del 6 dic 2026 (le quattro di S3). Il
codice: `agent/detector/store/`, `agent/verifier/naming.mjs`, `agent/orchestrator/legal-change-dispatchers.mjs`, `agent/implement/`
(`apply.mjs`, la preflight, il registro), `agent/proposals/data/annotate.mjs`, `agent/release/gate.mjs`, `tools/_footer.mjs`,
`agent/policy/` (in lettura).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le 29 suite di `AGENT_SUITES` e
`.control-room/`, `node agent/schemas/cli.mjs check`, `node tools/docs-check.mjs`. Registra l'output. Non scrivere nel repository
mentre la batteria gira: `agent/policy/verify/selftest.mjs` asserisce che l'albero non cambi durante la sua esecuzione.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, relazione tra atti. Ogni valore che
  un'operazione scriverebbe viene da una rilevazione di S3 e dagli snapshot che essa cita, con i loro `snapshot_id` e SHA-256.
- **Una rilevazione non confermata non diventa un'operazione.** Solo una relazione il cui controllo indipendente
  (`agent/verifier/naming.mjs`) è `confirmed` può produrre un'operazione su un file; `not_determinable` e `source_unavailable` restano
  quello che sono, e un `DataGap` resta un `DataGap`. Un corrigendum non ha una casa strutturata in `data/` (`docs/MAINTENANCE-ENGINE.md`
  §8, C-3): **nessuna operazione per un corrigendum** finché l'autore non ne decide una. Un testo cambiato è un `DataGap` (§8 del 6 dic
  2026): l'operazione che l'architettura prevede per esso (`requires_verification: true`, §C.2) è un checkpoint, non un'assunzione.
- **I file di `data/` cambiano solo in un clone o in una directory temporanea, nella suite.** Nessun commit su `data/` in questo branch,
  nessuna pull request di anteprima aperta su GitHub senza la risposta dell'autore a un checkpoint, nessun merge, nessun push su `main`.
- Non scrivere in `i18n/`, `js/`, `css/`, nelle pagine, in `tools/`, `.github/`, `.gitignore`. **`agent/policy/` solo dopo un
  checkpoint** che nomina il file, la modifica e la riga di §8 che la autorizza; SA-0 e SA-2 si **scrivono come testi per l'autore**,
  non si adottano.
- **La riga del 6 nov 2026 resta in vigore:** `agent/orchestrator/dispatchers.mjs` non si crea, `agent/production/` non si modifica,
  `production_dispatcher_wired` continua a bloccare. I dispatcher di `LEGAL_CHANGE` restano non attivati; un dispatcher di
  `editorial_impact`, se serve, si scrive accanto a loro e non si attiva.
- **Nessuna firma, nessuna decisione simulata nel registro reale, nessuna chiave letta o chiesta.** `decide` si esercita solo su un
  registro temporaneo con una chiave di prova generata nella suite.
- **Nessun push del deposito, nessun `evidence/cellar`, nessuna nuova query SPARQL non registrata** (i cinque punti di
  `docs/SNAPSHOT-STORE.md` §8 restano aperti finché l'autore non decide).

## Obiettivo

- **S4.1 · Dalla rilevazione all'operazione.** `agent/maintenance/`: una rilevazione confermata → le operazioni di §C.2 (un arco
  `rel-kind:amends`/`rel-kind:repeals` in `data/instruments.json` con `sources[]` e una `verification_note` composta dagli `snapshot_id`,
  col metodo di `agent/proposals/data/annotate.mjs`), come proposta che `agent/implement/` sa leggere. Ogni operazione dichiara la sua
  classe di autonomia (§E): oggi **tutte `human_only`**, e il test lo asserisce.
- **S4.2 · I file cambiati, in temporaneo.** In un clone temporaneo: l'applicazione con `apply.mjs`, `node tools/_footer.mjs`, ogni
  controllo; il commit di anteprima con `Proposal:` e `Proposal-SHA256:` **rifiutato da C7**; poi, su un registro temporaneo con una
  decisione di prova, il commit deciso **accettato** (le due pull request di §C.2, simulate, nessuna aperta).
- **S4.3 · Il documento di monitoraggio.** `docs/REGULATORY-MONITOR.md` generato (§C.2): per CELEX sorvegliato l'ultimo controllo, il
  suo SHA-256, le relazioni trovate, i testi cambiati dall'ultima lettura umana di ogni regola, ogni recupero fallito. Un nuovo file
  generato richiede la riga dell'autore in `docs/DOCUMENTATION-ARCHITECTURE.md` §4: **checkpoint** prima di crearlo.
- **S4.4 · I testi SA-0 e SA-2, solo scritti.** Le bozze per l'autore (§E.2), ciascuna con i testi di §E.3 che richiederebbero una modifica
  esplicita, nominati e non modificati. Per SA-2: un campo separato di controllo macchina, ammesso da una concessione di prova **in una
  directory temporanea**, che rifiuta `last_verified`.
- **S4.5 · Ciò che S3 ha lasciato.** Per ciascuno di C-2…C-6 di `docs/MAINTENANCE-ENGINE.md` §8: chiuso, delimitato per iscritto o
  rimesso all'autore con la raccomandazione. Nessuno si risolve in silenzio.
- **S4.6 · I documenti.** Un documento di `agent/maintenance/` o sezioni di `docs/MAINTENANCE-ENGINE.md`, a scelta dell'autore, catalogato
  in `docs/README.md` con i totali di §4 ricontati; la nuova suite in `AGENT_SUITES`, nell'elenco di `AGENTS.md` e in R6. **Ogni testo
  che il lavoro rende falso si corregge nello stesso commit** con una nota datata che conserva le parole vecchie.

## I test (senza rete)

Una relazione confermata diventa un'operazione `human_only` · una non confermata (`not_determinable`, `source_unavailable`) non diventa
nulla · un corrigendum non diventa nulla · un testo cambiato non scrive `last_verified` né `attestation` · il commit di anteprima rifiutato
da C7 e quello deciso accettato, su un registro temporaneo · la concessione di prova ammette il campo di controllo macchina e rifiuta
`last_verified` · `data/` del repository identico byte per byte prima e dopo · `agent/orchestrator/dispatchers.mjs` assente ·
le fixture su host `.invalid`, testo segnaposto, nessun testo giuridico reale e nessuna data reale.

## Criteri di uscita

Tutte le suite alla base o meglio; la nuova suite verde; `cli.mjs check` verde; `docs-check` 0 errori; nessun file di `data/` o del
sito cambiato nel branch; nessun dispatcher attivato; `agent/policy/` intatto salvo checkpoint; SA-0 e SA-2 scritti e non adottati; C-2…C-6
ciascuno nominato con il suo esito.

## Fuori ambito

La pianificazione, i workflow e il push del deposito (S5); l'esecuzione reale end-to-end (S6); l'adozione di qualsiasi livello della
Standing Authorization; la firma di qualsiasi decisione reale; i termini di riuso, che sono dell'autore; un nuovo tipo di cambiamento nella
tabella di transizione senza la decisione dell'autore; l'unificazione di `celexOf`.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt di S5, aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il fetch di
`origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
