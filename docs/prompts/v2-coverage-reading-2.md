<!--
Provenance: drafted on 4 Dec 2026 on `claude/nice-brahmagupta-72unmh`, from `main` `8c02ba4`, at the end of the session that ran Track M for `ai-act`
and the coverage reading's R.1–R.3 (docs/ROADMAP-v2.md §8, the rows of 4 Dec 2026 «Track M (`ai-act`) …», «The scope of the coverage reading
session», «Coverage reading, R.2 …», «… the four `selftest` pins …»; the reading notes docs/COVERAGE-READING-2026-12-04.md). It is the prompt that
standing rule of §8 (4 Nov 2026) requires; it is approved with that session's work at its final checkpoint, and it records no §8 row of its own.
Nothing was read from any legal text for this prompt beyond what the reading notes record. Written in Italian. The author may change it before use.
-->

SESSIONE SUCCESSIVA ALLA LETTURA DELLA COPERTURA — Track M (`pld`, `eidas2`), il glossario (C.3) e ciò che la lettura del 4 dicembre non ha letto

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`,
`git fetch --unshallow`: il pacchetto di test di governance ha 5 fallimenti su un clone superficiale, e li ha anche sul commit di base).
Esegui `git branch -r --no-merged origin/main` e segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`: il 4 dicembre
`scout/digest-digest-2026-11-30T19-22-15Z` non vi era registrato.

**Verifica che `main` contenga il lavoro del 4 dicembre** (la sua PR, se l'autore l'ha aperta e fusa): `data/instruments.json` ha `dna.objective` per
`gdpr-procedural`, `eprivacy` e `cloud-ai-development-act`; `cloud-ai-development-act` ha `celex` `52026PC0502`; `data/timeline.json` ha
`tl-eprivacy-2002-07-31-entry-into-force`; esistono `instruments/{gdpr-procedural,eprivacy,cloud-ai-development-act}/`; `ai-act` ha `status_as_of` e
`last_verified` 2026-12-04; esiste `docs/COVERAGE-READING-2026-12-04.md`. Se manca qualcosa, fermati e dillo.

**Rimisura la data e la Traccia M, prima di ogni altra cosa**: `node tools/evidence-audit.mjs --as-of <oggi>` e conta le righe
`STATUS_PREDATES_MILESTONE`. Le tappe note: `pld` 9 dic 2026, `eidas2` 24 dic 2026 (con N1, la domanda sull'art. 5a(1) e il Reg. di esecuzione
2026/1731, in `docs/prompts/v2-session-25.md`, «Aggiunta del 23 novembre 2026»), `dma` 1 gen 2027, `data-act` 12 gen 2027. **La Traccia M ha la
precedenza** (`docs/SESSION-ARCHITECTURE.md` §1): per ogni strumento la cui tappa è passata, rileggi lo stato contro il testo della tappa, letto da Cellar in
questa sessione, con la parola dell'autore per ogni modifica. Se la data è il 12 gennaio 2027 o dopo, la finestra della sessione 25 è aperta: dillo
all'autore prima di ogni altra cosa. **Se la data è il 3 febbraio 2027 o dopo**, le regole di applicabilità sono `RULE_STALE`: dillo per primo.

**Come prima scrittura**, registra in §8 la riga «The scope of the coverage reading, second session» con le parole dell'autore; se il prompt
arriva senza parole dell'autore, chiedigliele con lo strumento di domande. Lavora sul branch assegnato; non su `main`.

Leggi: `docs/BRIEF-v2.md` «Cosa NON fare»; `docs/AI-SAFE-BOUNDARIES.md` §0, §2, §3 e §6; `docs/SOURCE-POLICY.md` §8 (la rotta di Cellar);
`docs/COVERAGE-READING-2026-12-04.md` per intero (ciò che è stato letto, con gli hash, e ciò che no); `docs/prompts/v2-visible-coverage.md` (C.3) e
`docs/prompts/v2-visible-coverage-reading.md` (R.4); `docs/ROADMAP-v2.md` §8, le righe del 4 dicembre 2026.

## Il punto di partenza (misurato il 4 dicembre 2026; **rimisura tutto**)

- **Cellar**: `Accept: application/xhtml+xml` per i testi della Gazzetta ufficiale; la Direttiva 2002/58/CE risponde 404 a quella rappresentazione e
  risponde 200 a `Accept: text/html`; COM(2026) 502 risponde 300 (si segue l'elenco: `DOC_1`). La SPARQL sul prefisso `52026PC05` non ha dato righe.
- **Pagine**: 20 pagine di strumenti dopo il lavoro del 4 dicembre (17 prima). Rimisurale con `tools/_footer.mjs --check` e `seo-audit`.
- **`eprivacy`**: oggi ha un solo evento di timeline (entrata in vigore, 2002-07-31); il recepimento (art. 17(1), «Before 31 October 2003») non è
  registrato perché la data non è univoca; `dna` ha solo `objective`, gli altri campi vuoti o `null` (non ricercato).
- **Il glossario (C.3), misurato il 23–24 novembre sul testo del brief, 15 termini senza voce**: «systemic risk» 14 (esiste `gl-dsa-art-34`: dire
  all'autore se coincide), «high-risk» 13, DPC 9, EDPB 8, EDPS 7, «delegated act» 7, «ex ante» 5, «conformity assessment» 4, «harmonised standard» 4.
  È una misura di frequenza, non una proposta: rimisurala.
- **`/it/`**: 431/431 rivista, indicizzabile; `/fr/` e `/es/` 0/431, `noindex`. Non scrivere né approvare una traduzione.
- **Test**: `tools/selftest.mjs` 201/201; le suite di agenti e `.control-room/` passano (governance: 5 fallimenti su clone superficiale, identici sul commit
  di base); **la suite del browser (`agent/browser/cli.mjs --require-browser`) e il gate avversariale non sono stati eseguiti il 4 dicembre**.

## Obiettivo

- **T.1 · La Traccia M** (se una tappa è passata): lo stato riletto, come sopra. Per `eidas2`, dopo il 24 dicembre, con N1 come domanda.
- **B.1 · La suite del browser sulle tre pagine nuove**: `node agent/browser/cli.mjs --require-browser`, in background; **non scrivere nell'albero mentre
  gira**. Riporta l'esito per intero; un controllo rosso si nomina e si decide.
- **R.4 · Il glossario (C.3)**: i termini proposti all'autore, uno per volta, con le occorrenze rimisurate; ogni definizione nuova cita la sua fonte
  primaria letta da Cellar, con SHA-256 nelle note di lettura. Ciò che non si legge non si scrive.
- **R.6 · Ciò che il 4 dicembre non ha letto**: le rettifiche `32024R1689R(01)`…`R(04)` (con il loro CELEX codificato, `R%28NN%29`; la rappresentazione
  inglese può non esistere: dillo); la Direttiva 2009/136/CE e il testo consolidato della 2002/58/CE; i metadati del Publications Office di COM(2026) 502
  (se la SPARQL li dà); l'evento di recepimento di `eprivacy` solo se l'autore decide data e precisione. Ogni scrittura in `data/` dopo la sua riga di §8.
- **R.5 · Il prompt della sessione successiva**, con ciò che resta. Il checkpoint finale approva insieme il lavoro e il prompt.

**Regola d'arresto**: se la sessione si allunga, cadono nell'ordine R.6, poi R.4; T.1 e B.1 non cadono. Ciò che cade si nomina nel prompt successivo.
Una pagina che direbbe più di quanto il record regge non si pubblica.

## Scrivere e verificare

Ogni commit che tocca un file pubblicato porta `Evidence:`. Dopo ogni modifica a `data/`: `node tools/_footer.mjs`, `node tools/og-image.mjs` se compare una
pagina nuova, poi `validate`, `i18n-audit`, `design-qa`, `evidence-audit --as-of <oggi>`, `freshness --as-of <oggi>`, `seo-audit`,
`node --test tools/selftest.mjs`, `node tools/docs-check.mjs`. Prima del checkpoint: `node tools/commit-evidence.mjs <base> HEAD`, tutte le suite di
`agent/` e `.control-room/`, la suite del browser. Un pin di `selftest` si aggiorna solo sulla parola dell'autore, esattamente, e lo si dice.

## Cosa NON fare

Non scrivere una traduzione né approvarla. Non allentare il gate perché un istrumento abbia una pagina. Non dare una pagina a un record *excluded* o
*watched*. Non aggiungere una fonte senza averla letta. Non scrivere un CELEX, una data o un numero d'articolo da memoria. Non rinominare un ID. Non
abbassare gate, validator o test. Non rinnovare la concessione di autonomia (scade il 9 marzo 2027: si segnala). Non toccare licenza, non affiliazione,
assenza di consulenza legale, README. Non pushare dopo aver aperto una PR. Vale «Cosa NON fare» del brief.

## Criterio di uscita e consegna

Completa quando: lo stato degli strumenti giunti alla tappa è riletto o nominato; la suite del browser è stata eseguita e il suo esito riportato;
le decisioni del glossario sono in §8 con le parole dell'autore e ogni definizione nuova cita una fonte letta; ciò che non è stato letto è dichiarato;
validatori, `selftest`, le suite e `.control-room/` passano e ogni avvertimento nuovo è spiegato; **il prompt della sessione successiva esiste sul branch,
porta questa stessa regola nel suo criterio di uscita ed è approvato con il lavoro; senza il prompt non si approva.** Oppure l'autore decide di
fermarsi: anche allora si scrive il prompt della successiva.

Prima di chiudere, la checklist T.1, B.1, R.4, R.6, R.5: cosa è stato scritto (file, righe di §8, commit), come verificarlo a mano, se esiste un test e dove.
Poi chiedi se aprire una pull request verso `main` e registra la sorte del branch in `docs/HANDOVER.md`.

## Aggiunta del 7 dicembre 2026 — T.1 per `pld` (la tappa del 9 dicembre 2026)

*Aggiunta dopo l'ultima sessione di automazione (Track M automation S10), su `claude/gallant-gates-syux6i`, da `main` `0280e49`, per la decisione
dell'autore (`docs/ROADMAP-v2.md` §8, 7 dic 2026, «Track M (`pld`): the milestone of 9 Dec 2026, its home, and a note to T.1»): la tappa resta qui,
in T.1, e non ha un prompt a sé. Il resto del prompt è come scritto il 4 dicembre 2026. **Nulla qui è stato letto da un testo giuridico**: sono
misure dell'albero e ciò che i record dicono di sé. **Nulla è deciso**: ogni punto è una domanda per T.1. **Rimisura tutto.***

**Quando.** Il 7 dicembre `evidence-audit --as-of 2026-12-07` non dà alcun `STATUS_PREDATES_MILESTONE`; `--as-of 2026-12-09` dà
`instruments/pld` (`status_as_of` 2026-08-27; «2026-12-09 application, 2026-12-09 transposition»). È un avvertimento: il CI resta verde e nessun
lavoro automatico lo tratta (la pipeline non vede una data che passa, e §0a di `docs/AI-SAFE-BOUNDARIES.md` le vieta di scrivere uno stato o una
data). **Esegui T.1 per `pld` dal 9 dicembre 2026 in poi**, non prima.

**Ciò che T.1 troverà, misurato il 7 dicembre in `data/`:**

- **Lo stato.** `pld` è `status:transposition-pending`, `status_as_of` 2026-08-27, `last_verified` 2026-08-27. Il vocabolario
  (`data/taxonomy.json`) definisce `status:transposition-overdue` come «the transposition deadline has passed and transposition is not complete
  in every Member State»: sceglierlo richiede una prova per Stato membro, non la sola data. **Il precedente**: `nis2` e `cer` registrano solo gli
  Stati stabiliti da una fonte primaria — i rinvii della Commissione alla Corte e le misure nazionali di recepimento lette dalla SPARQL di Cellar
  (`src-cellar-nim-nis2-cer-2026-09-27`) — e la nota dice quali Stati non sono registrati e perché. Se il 9 dicembre o dopo nessuna fonte letta
  stabilisce lo stato del recepimento, **si nomina e si chiede all'autore**: nessuno stato si sceglie per esclusione.
- **Una nota che diventa falsa.** `transposition.state_note` dice: «The transposition deadline is 9 December 2026 (Art. 22(1)) and has not passed,
  so no Member State can yet be late; per-state positions will be recorded once it has.» `transposition.state` è vuoto, `last_verified` 2026-09-27.
- **Due eventi ancora `scheduled`.** `tl-pld-2026-12-09-application` e `tl-pld-2026-12-09-transposition` (`last_verified` 2026-12-05).
  `freshness --as-of 2026-12-10` li nomina entrambi: «fell due after the last verification».
- **Le rettifiche.** Secondo la nota di verifica di `ap-pld-01` (18 nov 2026), la SPARQL elenca tre rettifiche; solo R(01) (7 mag 2026) ha
  un'espressione inglese; R(02) (29 set 2026) e R(03) (11 nov 2026) hanno risposto 404 in XHTML e in HTML e non sono state lette: riprovale, con
  il CELEX codificato.
- **Ciò che non cambia per la data.** `ap-pld-01` (`last_verified` 2026-11-18) cita `tl-pld-2026-12-09-application` e dice «from 9 December
  2026»; la sua nota registra che l'art. 21 abroga la Direttiva 85/374/CEE con effetto dal 9 dicembre 2026, ma **85/374/CEE non è nel corpus**
  (nessun record in `data/`): non c'è uno stato da aggiornare. Il residuo R-9 (la formulazione «after 8 December 2026» di R(01)) è stato chiuso
  dalla sessione 24 (24.2).

**Ogni modifica** a stato, `status_as_of`, nota, evento o `last_verified` di `pld` passa dalla sua riga di §8, con le parole dell'autore, dopo una
lettura da Cellar fatta in questa sessione (SHA-256 nelle note di lettura). Per `eidas2` vale T.1 com'è, dopo il 24 dicembre 2026, con N1.
