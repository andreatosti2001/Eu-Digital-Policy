<!--
Provenance: drafted on 6 Dec 2026 at the end of Track M automation S5, on `claude/keen-bell-mvrclg`, from `main` `bccfe03`, by the
standing rule «the next session's prompt» (docs/ROADMAP-v2.md §8, 4 Nov 2026). Drawn from docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.5,
§C.7, §F (S6), §F.1 and §H; from docs/REGULATORY-MAINTENANCE-WORKFLOW.md (what S5 built and left: §3, §7, §10); from the S5 rows of §8
(6 Dec 2026: the reuse points left undecided, SA-0 not adopted, the workflow with `propose` dry, its own document). **Nothing was read
from any legal text for this prompt.** It records no §8 row of its own and has no scope row yet: **S6 runs only when the author approves
it**. Written in Italian, as S1's to S5's. The author may change it before use.
Amended before use on 6 Dec 2026, on `claude/mode2-goal-179658669524763`, by the §8 row «Track M automation: the goal of a reliable «mode 2»»
(the author: «La #158 é stata aperta, leggila e integrala»): S6.7 (the report becomes S6.8), the reading of §E.4, and S7 as the next prompt. Nothing else changed.
-->

SESSIONE TRACCIA M — AUTOMAZIONE S6: DA CAPO A FONDO, UNA VOLTA, PER DAVVERO (SOLO OSSERVARE)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`). Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di
`docs/HANDOVER.md`. **Verifica che `main` contenga S5**: `.github/workflows/regulatory-maintenance.yml`, `agent/maintenance/schedule/`,
`docs/REGULATORY-MAINTENANCE-WORKFLOW.md`, e in `agent/implement/checks.mjs` 31 voci di `AGENT_SUITES`. Se manca qualcosa, fermati e dillo:
un `workflow_dispatch` si avvia solo per un file presente sul branch predefinito. **Come prima scrittura**, registra in `docs/ROADMAP-v2.md`
§8 la riga «The scope of the Track M automation session S6» con le parole dell'autore.

Leggi `AGENTS.md`, poi segui `.agents/skills/project-context/SKILL.md` per livelli. Poi: `docs/REGULATORY-MAINTENANCE-WORKFLOW.md` (tutto:
è l'ingresso di S6; §3 ciò che è spento e cosa solo lo accenderebbe, §7 le impostazioni del proprietario, §10 ciò che S5 ha lasciato);
`docs/MAINTENANCE-PIPELINE.md` §6 (SA-0) e §10; `docs/SNAPSHOT-STORE.md` §8; `docs/TRACK-M-AUTOMATION-ARCHITECTURE.md` §C.5, §C.7, §E.4
(la «modalità 2», obiettivo dell'autore), §F (S6), §F.1, §H; `docs/AI-SAFE-BOUNDARIES.md` §0 e §3. Le righe di §8 del 6 dic 2026 (S5) e del 6 nov 2026 («The production dispatcher:
deferred, and what reopens it»).

**La base**, prima di toccare qualsiasi file: i quattro validatori, `evidence-audit`, `seo-audit`, le 31 suite di `AGENT_SUITES` e
`.control-room/` (al 6 dic 2026: 32 suite, 1636 test, 1634 passano e 2 saltati — rimisura), `node agent/schemas/cli.mjs check`,
`node tools/docs-check.mjs`, `node agent/maintenance/schedule/workflow.mjs`, `node agent/release/cli.mjs workflows`. Registra l'output.
Non scrivere nel repository mentre la batteria gira.

## Regole assolute

- **Nessun fatto giuridico dalla memoria del modello**: nessun CELEX, URL, data, articolo, relazione tra atti. Ogni richiesta è una delle
  query registrate (`agent/cellar/sparql.mjs`) o un recupero per CELEX della watchlist derivata da `data/`. **Nessun testo letto per il
  suo significato**: S6 misura la pipeline, non la legge.
- **Solo osservare.** `record` resta `if: false` salvo una riga di §8 che decida i cinque punti di `docs/SNAPSHOT-STORE.md` §8; la
  variabile `REGULATORY_MAINTENANCE_PROPOSE` non la imposta nessuno in questa sessione; nessuno `schedule` senza una riga che adotti SA-0.
  **Nessun byte di un testo memorizzato lascia il contenitore o gli artifact di GitHub.**
- **Il dispatch reale lo avvia l'autore**, dalla pagina Actions del repository (`mode: live`), o la sessione con l'API **solo** dopo un
  checkpoint che nomini il workflow, l'input e la riga di §8 che lo autorizza. Gli artifact si leggono; non si ripubblicano altrove.
- **La riga del 6 nov 2026 resta in vigore:** `agent/orchestrator/dispatchers.mjs` non si crea, `agent/production/` e `agent/policy/` non
  si modificano senza checkpoint, i dispatcher di `LEGAL_CHANGE` restano non attivati.
- **Nessuna firma, nessuna decisione nel registro reale, nessuna chiave letta o chiesta, nessun segreto.** Nessun merge, nessun push su
  `main`, nessun branch `evidence/cellar` né `maintenance/*`, nessuna pull request di anteprima.
- **Un fallimento è una lacuna, mai «nessun cambiamento»** (architettura §C.5, §H).

## Obiettivo

- **S6.1 · Un dispatch reale, solo osservare.** `mode: live` del workflow su GitHub; si leggono il riepilogo, `assessment.json`,
  `monitor.md`, le tracce. Si confronta con un `acquire --live` eseguito nello stesso giorno dal contenitore della sessione (S1–S2 l'hanno
  fatto): stessi CELEX, stessi SHA-256 o la differenza nominata. Se Cellar non risponde dai runner di GitHub, è una lacuna con la sua
  causa misurata, non un risultato.
- **S6.2 · Iniezione di guasti**, sul mondo scriptato e in repository temporanei: 404, 429, 5xx, troncamento, redirect fuori host, un
  oggetto riscritto, una riga cambiata, un ramo delle prove spostato tra `acquire` e `record` — ciascuno una lacuna o un rifiuto nominato,
  nessuno un passaggio silenzioso.
- **S6.3 · Replay.** Lo stesso `run_id` due volte non scrive nulla; lo stesso store, `assess` due volte, lo stesso `assessment.json` byte
  per byte (a parità di `--as-of`).
- **S6.4 · Il rumore.** Due run live a distanza: quante comparazioni `metadata_only`, `text_changed`, `rows_changed` senza un cambiamento
  noto; ciò che SA-0 produrrebbe ogni settimana. **È l'informazione su cui l'autore riconsidera SA-0** (§8, «Track M automation S5:
  SA-0»).
- **S6.5 · La concordanza (§F.1)** ripetuta sul risultato del run reale, come rapporto: ogni differenza nominata, nessuna risolta.
- **S6.6 · I fatti di prontezza.** Per ciascuna parte spenta (`schedule`, `record`, `propose`, il push dei `maintenance/*`): che cosa S6 ha
  misurato a favore e contro, e la riga di §8 che servirebbe. Nessuna parte si accende in S6.
- **S6.7 · Le misure per la modalità 2** (§8, «Track M automation: the goal of a reliable «mode 2»»; architettura §E.4). Sul risultato dei
  run reali, **senza pubblicare nulla e senza scrivere `data/`**: ogni rilevazione classificata A0, A1, A2, B o C con la sua ragione; per
  A1, se i due canali (metadati SPARQL e testo dell'atto) concordano, e dove no perché; la stabilità tra i due run live di S6.4; ciò che
  una modalità 2 avrebbe pubblicato, con la causa per cui non lo avrebbe fatto quando non lo fa. È l'informazione su cui S7 propone i
  criteri di promozione; S6 non ne propone.
- **S6.8 · Il rapporto**, che riporta anche le misure di S6.7. Un documento di lettura sotto `docs/`, con il nome che l'autore sceglie, catalogato;
  ogni testo che il lavoro rende falso si corregge con una nota datata.

## I test

Le suite nuove o estese senza rete; il run reale non è un test e non entra in nessuna suite. `data/` identico byte per byte;
`agent/orchestrator/dispatchers.mjs` assente; `node agent/maintenance/schedule/workflow.mjs` verde; `pages.yml` unico a pubblicare.

## Criteri di uscita

Ogni stadio ha girato per davvero una volta, o la sua lacuna è nominata con la causa; ogni guasto iniettato è una lacuna o un rifiuto;
nulla ha raggiunto `main` senza una persona; lo stato di SA-0, dei cinque punti e della variabile detto con la riga di §8 che lo decide, o
detto non deciso.

## Fuori ambito

L'implementazione di qualsiasi parte della modalità 2 (S7–S10), compresa la modalità ombra; l'attivazione di qualsiasi parte spenta; l'adozione di SA-0 o SA-2; il ritiro del cron dello Scout; la firma di qualsiasi decisione; le
raccomandazioni su C-2, C-3, C-6, salvo che l'autore le decida; un nuovo tipo di cambiamento nella tabella di transizione.

## Checkpoint

Una domanda alla volta, la raccomandazione per prima; ogni risposta in `docs/ROADMAP-v2.md` §8 con le parole dell'autore, committata subito.
Prima del checkpoint finale scrivi il prompt della sessione successiva — S7, il progetto della modalità 2 e la modalità ombra (§E.4), che
non pubblica nulla — aggiorna `docs/HANDOVER.md` e il registro dei branch, ri-esegui il
fetch di `origin/main` e il diff prima dell'ultima scrittura, e chiedi se aprire una pull request. Non fare merge.
