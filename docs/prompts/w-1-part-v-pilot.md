<!--
Provenance: drafted on 11 Dec 2026 on `claude/w-decisions`, from `main` `d4afdd3` (#166 merged: the content-readability session W0), after the
author's answers to `docs/POST-V2.md` §6 questions 10–12 (docs/ROADMAP-v2.md §8, the rows of 11 Dec 2026 «Block W: where it sits», «Block W: who
drafts the rewrites», «Block W: the comprehension test's readers»). It records no §8 row of its own. Nothing was read from any legal text for this
prompt. Written in Italian. The author may change it before use.
-->

SESSIONE W1 — Il pilota della scrittura: il primo livello della Parte V (AI Act) per il lettore principale

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`, un fetch più
profondo: le suite di governance falliscono su un clone superficiale). Segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`.

**Verifica che `main` contenga W0 e le risposte dell'11 dicembre**: esistono `tools/reading-time.mjs` e `docs/WRITING-STYLE.md`; `docs/POST-V2.md` §6
ha le «Risposta dell'11 dicembre 2026» alle domande 10–12; §8 ha le tre righe dell'11 dicembre. Se manca qualcosa, fermati e dillo.

**W1 viene dopo la sessione che `docs/HANDOVER.md` nomina come prossima** (§8, «Block W: where it sits»): se `docs/prompts/v2-coverage-reading-2.md`
non è ancora stato eseguito, dillo all'autore e chiedi se procedere comunque. **La Traccia M ha la precedenza**: `node tools/evidence-audit.mjs
--as-of <oggi>`, e se una tappa è passata (`eidas2` 24 dic 2026, `dma` 1 gen 2027, `data-act` 12 gen 2027) dillo per primo. Se la data è il 16 febbraio
2027 o dopo, le regole di applicabilità sono scadute: dillo per primo.

**Come prima scrittura**, registra in §8 la riga «The scope of W1, the writing pilot on Part V» con le parole dell'autore; se il prompt arriva senza,
chiedigliele con lo strumento di domande. Lavora sul branch assegnato; non su `main`.

Leggi: `docs/WRITING-STYLE.md` per intero (è lo stile che W1 mette alla prova); `docs/POST-V2.md`, il blocco W e il §6, domande 10–12 con le risposte;
`docs/AI-SAFE-BOUNDARIES.md` §0, §2 e §3 (la prosa del brief è dell'autore); `docs/DATA-GOVERNANCE.md` §6 (le chiavi i18n `superseded`);
`docs/ROADMAP-v2.md` §8, le righe dell'8 e dell'11 dicembre 2026.

## Il punto di partenza (misurato l'8 dicembre 2026; **rimisura tutto**)

- **Parte V** (`index.html`, `section#part-5`): 47 frasi nella prosa corrente, 24,6 parole per frase, 16 oltre le 30 (34%), 2 oltre le 40
  (`docs/WRITING-STYLE.md` §2); 7 minuti di lettura (`node tools/reading-time.mjs`). L'intero brief: 21,6 parole per frase, 19% oltre le 30.
- **Il primo livello** (`docs/WRITING-STYLE.md` §1): il titolo, il dek, il riquadro «Essential thread», il primo paragrafo. Titolo e dek hanno due sedi,
  `index.html` e `data/brief.json`.
- **L'illustrazione di R1** in `docs/WRITING-STYLE.md` §3 **non è testo adottato**: è un esempio. Non la si copia; la bozza si scrive dai claim.
- **I lettori del test non ci sono** (§8, «Block W: the comprehension test's readers»): W1 non esegue il test e non dice più chiara alcuna riscrittura.

## Obiettivo

- **W1.1 · Le note di lettura** (`docs/W1-PART-V-NOTES-<data>.md`, un documento `run`, catalogato): il primo livello attuale della Parte V **parola per
  parola**, con il suo HTML e le sue chiavi `data-i18n` — serve al test che si farà dopo, perché il «prima» non si può più leggere una volta cambiato il
  testo; per ogni frase del primo livello, i claim su cui poggia (`data/claims.json`) o «non registrata»; la misura del §2 rieseguita.
- **W1.2 · Le tre domande del test**, con le risposte legate a un claim ciascuna (`docs/WRITING-STYLE.md` §4, passo 1), approvate dall'autore con lo
  strumento di domande. Registrate nelle note; il test non si esegue.
- **W1.3 · La bozza** (§8, «Block W: who drafts the rewrites»): il dek, l'«Essential thread», il primo paragrafo e le aperture delle sezioni della
  Parte V, secondo R1–R10. **Ogni frase con i suoi claim**; un numero senza una scala già citata resta senza scala (R6); ogni caveat del passaggio
  originale elencato e ritrovato nella bozza (R10). Mostrata all'autore in un documento fuori dai file pubblicati; **nulla in `index.html` né in
  `data/brief.json`**. Nessun `EditorialProposal` porta la bozza.
- **W1.4 · L'applicazione, solo del testo che l'autore ha corretto e approvato**, con le sue parole in una riga di §8. Con i costi di
  `docs/WRITING-STYLE.md` §5, nello stesso cambiamento: `tools/evidence-audit.mjs` a 0 errori (la registrazione dei passaggi rifatta); ogni chiave
  `data-i18n` cambiata dichiarata `superseded` in it, fr ed es (non si traduce e non si approva una traduzione); titolo e dek in entrambe le sedi;
  `node tools/reading-time.mjs --write`, poi `node tools/_footer.mjs`.
- **W1.5 · Il verdetto sulle regole**, dell'autore: per ciascuna di R1–R10, tenuta, cambiata o lasciata; la misura del §2 rieseguita sulla Parte V; che
  cosa W1 non stabilisce (senza il test, nulla sulla comprensione). Alla chiusura l'autore decide se `docs/WRITING-STYLE.md` diventa vincolante, la via
  per le riscritture successive (domanda 11) e se W continua; solo allora si scrive il prompt di W2.

## Cosa NON fare

- Non cambiare che cosa un claim afferma, un caveat, un'etichetta «NOT LAW», il testo di non affiliazione o di non consulenza legale (R10;
  `docs/AI-SAFE-BOUNDARIES.md` §0). Una riscrittura che lo farebbe è un cambiamento analitico: va all'autore come tale, e non in W1.
- Non toccare altre Parti, le pagine degli strumenti o `data/` oltre `data/brief.json` (titolo e dek della Parte V, se l'autore li cambia).
- Non scrivere né approvare traduzioni. Non inventare una scala, un confronto o un esempio che i claim della Parte V non sostengono.
- Non dire che il testo nuovo è più chiaro: senza il test, è più corto, e basta.

## Chiusura

Il punto di controllo finale come in `AGENTS.md`: le misure (validatori, `docs-check`, le suite, la suite del browser), la voce in `docs/HANDOVER.md` con
il registro dei branch, la domanda sulla pull request. Le revisioni italiane delle chiavi cambiate restano da registrare all'autore: dillo.
