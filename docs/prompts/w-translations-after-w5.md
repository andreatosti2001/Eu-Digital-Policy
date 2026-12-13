<!--
Provenance: drafted on 13 Dec 2026 on `claude/admiring-wright-ae90cm`, from `main` `1c68f0b`, at the end of W5, the writing of Part XI
(docs/ROADMAP-v2.md §8, the rows of 13 Dec 2026 from «The scope of W5, the writing of Part XI» to «W5.5: what comes after block W»; the
reading notes docs/W5-PARTS-VI-XI-NOTES-2026-12-13.md). Written under the standing rule «A standing rule: the next session's prompt is a
precondition of closing a session's work» (§8, 4 Nov 2026). The author's answers, in the author's words: after block W, «Translations
next (Recommended)»; which strings, «All: it 56, fr 56, es 64 (Recommended)»; when, «Any time; Track M pre-empts (Recommended)». It is
approved with W5's work at its final checkpoint, and it records no §8 row of its own. Nothing was read from any legal text for this prompt.
Written in Italian. The author may change it before use.
-->

SESSIONE W-T — Le traduzioni delle stringhe ritirate dal blocco W: it 56, fr 56, es 64

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`, un fetch
più profondo: le suite di governance falliscono su un clone superficiale). Segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`.

**Verifica che `main` contenga W5**: `docs/W5-PARTS-VI-XI-NOTES-2026-12-13.md` esiste; §8 ha le righe «W5.4» e «W5.5» del 13 dicembre 2026;
`i18n/locales.json` dichiara `superseded` le otto chiavi della Parte XI. **Rimisura le liste**: il 13 dicembre 2026 erano 56 chiavi in it e fr
e 64 in es (le otto in più sono `annex-b.p2`–`p9`, ritirate il 24 ottobre 2026 quando l'autore ha riscritto l'Allegato B). Se una sessione
W per la Parte VI ha ritirato altre chiavi nel frattempo, sono nell'ambito anche quelle: dillo. Se manca qualcosa, fermati e dillo.

**La Traccia M ha la precedenza** (§8, «W5.5: what comes after block W»): `node tools/evidence-audit.mjs --as-of <oggi>`. Se la data è il
24 dicembre 2026 o dopo e la sessione `eidas2` non ha la sua chiusura in §8, dillo per primo; lo stesso per `dma` dal 1° gennaio 2027 e
`data-act` dal 12 gennaio 2027. Se la data è il 16 febbraio 2027 o dopo, le regole di applicabilità sono scadute: dillo per primo.

**Come prima scrittura**, registra in §8 la riga «The scope of W-T» con le parole dell'autore, chieste con lo strumento di domande: le
lingue e le chiavi nell'ambito (tutte, come deciso il 13 dicembre 2026, o meno) e fin dove arriva la sessione. Lavora sul branch assegnato;
non su `main`.

Leggi: `docs/DATA-GOVERNANCE.md` §6 (`superseded` è un atto editoriale); `docs/AI-SAFE-BOUNDARIES.md` §0 e §3 (**registrare una revisione di
traduzione è rosso**: nessun ledger, nessun `i18n-review.mjs record`); il campo `note` di ciascuna lingua in `i18n/locales.json` (come sono
state fatte e dichiarate le traduzioni del 27 settembre, del 6 e 14 ottobre e del 24 novembre 2026); `.agents/skills/legal-editorial/references/house-register.md`;
`docs/SEO-OPERATIONS.md` §6 (perché un'edizione resta noindex finché la revisione non è completa); le note di W1–W5 solo per il testo
inglese di ciascuna chiave e i suoi marcatori del glossario.

## Obiettivo

- **T.1 · L'inventario** (nelle note della sessione, `docs/W-T-TRANSLATIONS-NOTES-<data>.md`, un documento `run`, catalogato): per ogni
  lingua, l'elenco delle chiavi `superseded` con il loro inglese attuale **parola per parola**, il markup interno (i marcatori
  `<button class="gloss" data-term="…">`, gli `<span data-count>`, gli `<br/>`) e le entità come le usa il file di quella lingua
  (`i18n/it.json` usa le entità HTML). Per `annex-b.p2`–`p9` in es: il testo inglese, scritto dall'italiano dell'autore, e quell'italiano
  (`i18n/it.json`), consultato per il senso come per il francese il 24 novembre 2026.
- **T.2 · Le traduzioni**, dall'inglese attuale, nel registro e con i termini che le note di `i18n/locales.json` fissano (la revisione di
  coerenza del 24 novembre 2026: un termine, una forma; i termini del Data Act come nel testo ufficiale). Ogni marcatore e ogni `data-count`
  resta, con lo stesso `data-term`; il testo del pulsante si traduce come lo traducono le altre chiavi della stessa lingua. Nessuna data,
  cifra, articolo, nome o stato cambia nel passaggio: si confronta ogni numero e ogni nome della traduzione con l'inglese, e il confronto va
  nelle note. Le traduzioni sono **scritte con l'assistenza di un modello e non lette da un madrelingua** (README, limitazione 5): dillo.
- **T.3 · L'applicazione**, in un solo cambiamento per lingua o in uno solo per tutte: le chiavi rimesse in `i18n/{it,fr,es}.json`; tolte da
  `superseded` in `i18n/locales.json`; il conteggio `keys` di ogni lingua rifatto; `complete` e la nota di ogni lingua aggiornati con una frase
  datata, come le precedenti («Updated <data> (block W translations): …, AI-assisted and not reviewed by a native speaker, like the earlier
  batches»); `node tools/_footer.mjs` per le edizioni. Il commit che cambia i file pubblicati porta la sua riga `Evidence:`
  (`tools/commit-evidence.mjs`).
- **T.4 · I test.** Il test A8 di `tools/selftest.mjs` dà un segnaposto, nella sua copia, alle chiavi italiane ritirate da W1–W5. Quando sono
  di nuovo tradotte il segnaposto non serve più: misura il test senza, e toglilo solo se passa, con una riga di §8 prima; lo stesso per A7 e
  per ogni altro test che prende come esempio una chiave tradotta. Nessuna asserzione si toglie o si indebolisce.
- **T.5 · Il punto di controllo**: i validatori, `i18n-audit` a 0 errori e 0 avvisi, le suite, la suite del browser (le tre edizioni
  aperte, nessuna chiave che ricade sull'inglese tra quelle tradotte); **le revisioni italiane da registrare**, chiave per chiave, con i
  fogli di revisione rigenerati (`node tools/i18n-review.mjs`, senza `record`), e i numerali dell'occhiello `part-N.span1` cambiati da
  W1–W5, la cui revisione è anch'essa da rifare. Le revisioni restano dell'autore: dillo.

## Cosa NON fare

- Non cambiare l'inglese, un claim, un record, un caveat, un'etichetta «NOT LAW», il testo di non affiliazione o di non consulenza legale.
  Se una traduzione rivela un problema dell'inglese, va all'autore, non si corregge.
- Non registrare revisioni, non toccare `i18n/review/` a mano, non dichiarare un'edizione indicizzabile.
- Non tradurre chiavi che non sono `superseded` o `pending_translation`; non riscrivere traduzioni esistenti per uniformarle, salvo che
  l'autore lo decida in §8.
- Non scrivere nel testo italiano dell'Allegato B (`annex-b.p2`–`p10` in it): è dell'autore.

## Chiusura

Il punto di controllo finale come in `AGENTS.md`: le misure (validatori, `docs-check`, le suite, la suite del browser), la voce in
`docs/HANDOVER.md` con il registro dei branch, la domanda sulla pull request, e il prompt della sessione successiva (§8, la regola del 4
novembre 2026). Le revisioni italiane delle chiavi tradotte restano da registrare all'autore: dillo.
