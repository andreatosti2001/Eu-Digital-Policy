<!--
Provenance: drafted on 12 Dec 2026 on `claude/relaxed-goldberg-k1qvgq`, from `main` `0483b9b`, at the end of W4, the writing of Parts VII, IX
and X (docs/ROADMAP-v2.md §8, the rows of 12 Dec 2026 from «The scope of W4, the writing of Parts VII, IX and X» to «W4.5: the sessions
after W4, and W5's prompt»; the reading notes docs/W4-PARTS-VII-IX-X-NOTES-2026-12-12.md). It is approved with W4's work at its final
checkpoint, and it records no §8 row of its own. Nothing was read from any legal text for this prompt. Written in Italian. The author may
change it before use.
-->

SESSIONE W5 — La scrittura per il lettore principale: il primo livello e le aperture delle Parti VI (il Data Act) e XI (la valutazione), e
l'Allegato B (il metodo) se l'autore lo decide

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`, un fetch più
profondo: le suite di governance falliscono su un clone superficiale). Segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`.

**Verifica che `main` contenga W4**: `docs/W4-PARTS-VII-IX-X-NOTES-2026-12-12.md` esiste; §8 ha le righe «W4.4» e «W4.5» del 12 dicembre 2026;
`i18n/locales.json` dichiara `superseded` le dodici chiavi delle Parti VII, IX e X (meno quelle tradotte nel frattempo). Se manca qualcosa,
fermati e dillo.

**La Traccia M ha la precedenza** (§8, «W4.5: the sessions after W4, and W5's prompt»): `node tools/evidence-audit.mjs --as-of <oggi>`. Se la
data è il 24 dicembre 2026 o dopo e la sessione `eidas2` non ha la sua chiusura in §8, dillo per primo; lo stesso per `dma` dal 1° gennaio 2027 e
`data-act` dal 12 gennaio 2027. **La Parte VI entra nell'ambito solo se la sessione `data-act` ha la sua chiusura in §8**: altrimenti dillo e
proponi l'ambito senza di essa. Se quella sessione ha cambiato un claim che il primo livello della Parte VI porta, la riscrittura parte dal claim
nuovo. Se la data è il 16 febbraio 2027 o dopo, le regole di applicabilità sono scadute: dillo per primo.

**Come prima scrittura**, registra in §8 la riga «The scope of W5» con le parole dell'autore, chieste con lo strumento di domande: le Parti
(VI, XI, o meno) e **se l'Allegato B è nell'ambito**. L'Allegato B è testo dell'autore (`annex-b.p2`–`p10`, riscritti dall'autore il 24 ottobre
2026, in italiano prima, con l'inglese scritto dall'italiano; `annex-b.p1` non lo è): spetta all'autore decidere se una sessione lo riscrive, se
lo riscrive l'autore o se resta com'è. Lavora sul branch assegnato; non su `main`.

Leggi: `docs/WRITING-STYLE.md` per intero — **vincolante**, con R3, R5 e R10 come le modifica «W1.5: the verdict on R1–R10»; le note di W4,
§1.4, §4, §6.4, §6.5 e §7 (che cosa la quarta prova ha trovato: un caso prima della struttura in ogni Parte, quattro punti del primo livello
che dicevano altro dal loro claim o record, uno stato «proposta» che il primo livello non diceva); le note di W3, §6.4; `docs/AI-SAFE-BOUNDARIES.md`
§0, §2 e §3; `docs/DATA-GOVERNANCE.md` §6; `docs/ROADMAP-v2.md` §8, le righe di W1–W4.

## Il punto di partenza (misurato il 12 dicembre 2026 con il metodo delle note di W1, §3; **rimisura tutto**)

- **Parte VI** (`section#part-6`): 15 frasi, 18,8 parole per frase, 1 oltre le 30 (`part-6.p3`, 60, anche oltre le 40); 282 parole contate, 2
  minuti. Il primo livello (dek, tre punti, `part-6.p2`): 10 frasi, 15,0 parole per frase, nessuna oltre le 30. Gran parte della Parte sta in
  riquadri e tabelle, che la misura non conta. Il dek nomina i capitoli e lo switching del cloud.
- **Parte XI** (`section#part-11`): 23 frasi, 21,1 parole per frase, 4 oltre le 30 (`part-11.p4` 39 e 38, `part-11.p5` 41 e 34), 1 oltre le
  40; 1029 parole, 4 minuti. Il primo livello (dek, quattro punti, `part-11.p2`): 7 frasi, 21,7 parole per frase, nessuna oltre le 30. È la
  valutazione dell'autore: molte frasi saranno `prose:synthesis` o `prose:critique` senza claim (R10).
- **Allegato B** (`section#annex-b`): 42 frasi, 21,1 parole per frase, 6 oltre le 30, 3 oltre le 40 (`annex-b.p1` 49, `annex-b.p3` 42,
  `annex-b.p10` 41); 893 parole, 4 minuti. Non ha «Essential thread»: il suo primo livello, se l'autore lo mette nell'ambito, va definito con
  l'autore prima di misurarlo.
- **Che cosa cambia rispetto a W1–W4.** W3 e W4 hanno trovato poco da accorciare e più da correggere: R1, R2, R3 e R7, e in W4 quattro punti
  del primo livello che dicevano altro dal loro claim o record (`part-7.li3`, `part-9.li3`, `part-10.li2`, `part-10.li3`). **Misura prima di
  scrivere**, confronta ogni conteggio, ogni stato e ogni elenco del primo livello con il corpo, con i claim e con i record (anche `kind` e
  `legislative_status` in `data/instruments.json`), e se una Parte non ha nulla da correggere dillo all'autore invece di riscriverla. Ogni
  chiave cambiata costa una traduzione in tre lingue.
- **I risultati di W1–W4.** Parte V: da 24,6 a 21,4 parole per frase, 91 parole in più. Parte IV: da 25,4 a 24,7, 97 in più. Parte VIII: da
  28,3 a 25,5, 64 in più. Parti I, II e III: da 18,6, 20,5 e 18,8 a 18,4, 19,6 e 19,6, con 46, 59 e 73 parole in più. Parti VII, IX e X: da
  20,9, 18,4 e 16,6 a 20,9, 18,7 e 17,1, con 62, 42 e 50 parole in più; la Parte VII è passata da 2 a 3 minuti. Frasi più corte non vogliono
  dire un testo più corto: non prometterlo. Un tempo di lettura che cambia cambia anche il numero nell'occhiello `part-N.span1` di ogni
  edizione, e la revisione italiana di quella chiave diventa da rifare.
- **I lettori del test non ci sono** (`docs/POST-V2.md` §6, domanda 12): W5 non esegue il test e non dice più chiara alcuna riscrittura.

## Obiettivo, per ciascuna unità nell'ambito

- **W5.1 · Le note di lettura** (`docs/W5-PARTS-VI-XI-NOTES-<data>.md`, un documento `run`, catalogato), come quelle di W4: il primo livello
  attuale **parola per parola**, con il suo HTML e le sue chiavi `data-i18n`, ogni estratto verificato come sottostringa del file; le aperture
  delle sezioni; per ogni frase del primo livello i claim e i record su cui poggia o «non registrata» (R10: ogni affermazione non registrata va
  all'autore); la misura rieseguita; i termini del primo livello contro `data/glossary.json` (R3).
- **W5.2 · Le tre domande del test** per unità, con le risposte legate a un claim ciascuna e la regola di correzione, approvate dall'autore con lo
  strumento di domande. Il test non si esegue. Se la risposta poggia su un claim che il primo livello non porta, dillo nella domanda.
- **W5.3 · La bozza**: dek, «Essential thread», primo paragrafo, aperture delle sezioni, secondo R1–R10 — solo dove la misura e le regole trovano
  qualcosa da correggere. Ogni frase con i suoi claim; ogni caveat del passaggio originale elencato e ritrovato; per R3, la spiegazione dal
  glossario o da un claim che definisce il termine, o un marcatore del glossario; per R5, una lista resta nella sua frase se un `<ul>` costerebbe
  una chiave per voce, e lo si dice. Le modifiche che correggono solo R2 o R3 sono **facoltative** e lo si dice; una correzione oltre l'apertura
  di una sezione è **offerta** e lo si dice. Nelle note, fuori dai file pubblicati; **nulla in `index.html` né in `data/brief.json`**; nessun
  `EditorialProposal` la porta. Per l'Allegato B, se nell'ambito, la bozza parte dal testo italiano dell'autore e lo dice.
- **W5.4 · L'applicazione, solo del testo che l'autore ha corretto e approvato**, con le sue parole in una riga di §8, e i costi di
  `docs/WRITING-STYLE.md` §5 nello stesso cambiamento: `tools/evidence-audit.mjs` a 0 errori; ogni chiave `data-i18n` cambiata ritirata da it, fr
  ed es e dichiarata `superseded` in `i18n/locales.json` — **ogni lingua ha la sua lista e il suo conteggio `keys`**; titolo e dek in entrambe le
  sedi; `node tools/reading-time.mjs --write`, poi `node tools/_footer.mjs`. **Il test A8 di `tools/selftest.mjs`** dà un segnaposto, nella sua
  copia, alle chiavi italiane ritirate (§8, «W4.4: the test A8 and the twelve withdrawn Italian keys of Parts VII, IX and X»): le nuove si
  aggiungono alla lista, con una riga di §8 prima; lo stesso se un altro test prende come esempio una chiave ritirata. Il commit che cambia i
  file pubblicati porta la sua riga `Evidence:` (`tools/commit-evidence.mjs`). Un marcatore del glossario in un riquadro «Essential thread»
  eredita il colore del testo (`.thread .gloss`): la suite del browser lo verifica.
- **W5.5 · Il punto di controllo**: la misura rieseguita su ciascuna unità e sull'intero brief; che cosa W5 non stabilisce; il bilancio del
  blocco W (W1–W5: le Parti riscritte, le chiavi `superseded` in ciascuna lingua, che cosa resta), e la domanda all'autore su che cosa viene
  dopo: le traduzioni delle stringhe ritirate, il test di comprensione, o altro.

## Cosa NON fare

- Non cambiare che cosa un claim afferma, un caveat, un'etichetta «NOT LAW», il testo di non affiliazione o di non consulenza legale (R10;
  `docs/AI-SAFE-BOUNDARIES.md` §0). Una riscrittura che lo farebbe è un cambiamento analitico: va all'autore come tale.
- Non toccare altre Parti, le pagine degli strumenti o `data/` oltre `data/brief.json` (titoli e dek delle unità nell'ambito, se l'autore li
  cambia) e gli attributi `data-claim` e `data-record` che l'autore approva. Le Parti I–V e VII–X sono chiuse con W1–W4.
- Non riscrivere l'Allegato B senza la decisione dell'autore in §8.
- Non scrivere né approvare traduzioni, e non registrare revisioni. Non inventare una scala, un confronto, un esempio o la spiegazione di un
  termine che i claim, i record o il glossario non sostengono.
- Non dire che il testo nuovo è più chiaro.

## Chiusura

Il punto di controllo finale come in `AGENTS.md`: le misure (validatori, `docs-check`, le suite, la suite del browser), la voce in `docs/HANDOVER.md`
con il registro dei branch, la domanda sulla pull request. Le revisioni italiane delle chiavi cambiate restano da registrare all'autore: dillo.
