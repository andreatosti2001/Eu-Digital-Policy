<!--
Provenance: drafted on 12 Dec 2026 on `claude/vibrant-newton-gsu1uy`, from `main` `943479f`, at the end of W3, the writing of Parts I, II and
III (docs/ROADMAP-v2.md §8, the rows of 12 Dec 2026 from «The scope of W3, the writing of Parts I, II and III» to «W3.5: the sessions after
W3, and W4's prompt»; the reading notes docs/W3-PARTS-I-III-NOTES-2026-12-12.md). It is approved with W3's work at its final checkpoint, and
it records no §8 row of its own. Nothing was read from any legal text for this prompt. Written in Italian. The author may change it before use.
-->

SESSIONE W4 — La scrittura per il lettore principale: il primo livello e le aperture delle Parti VII (lo strato cyber), IX (la sintesi) e X
(l'innovazione)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`, un fetch più
profondo: le suite di governance falliscono su un clone superficiale). Segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`.

**Verifica che `main` contenga W3**: `docs/W3-PARTS-I-III-NOTES-2026-12-12.md` esiste; §8 ha le righe «W3.4» e «W3.5» del 12 dicembre 2026;
`i18n/locales.json` dichiara `superseded` le sedici chiavi delle Parti I, II e III (meno quelle tradotte nel frattempo). Se manca qualcosa,
fermati e dillo.

**La Traccia M ha la precedenza** (§8, «W3.5: the sessions after W3, and W4's prompt»): `node tools/evidence-audit.mjs --as-of <oggi>`. Se la
data è il 24 dicembre 2026 o dopo e la sessione `eidas2` non ha la sua chiusura in §8, dillo per primo; lo stesso per `dma` dal 1° gennaio 2027 e
`data-act` dal 12 gennaio 2027. Se una tappa ha cambiato un claim che il primo livello di una delle tre Parti porta, la riscrittura parte dal
claim nuovo. Se la data è il 16 febbraio 2027 o dopo, le regole di applicabilità sono scadute: dillo per primo.

**Come prima scrittura**, registra in §8 la riga «The scope of W4» con le parole dell'autore, chieste con lo strumento di domande (le tre Parti,
o meno). Lavora sul branch assegnato; non su `main`.

Leggi: `docs/WRITING-STYLE.md` per intero — **vincolante**, con R3, R5 e R10 come le modifica «W1.5: the verdict on R1–R10»; le note di W3,
§1.4, §4, §6.4, §6.5 e §7 (che cosa la terza prova ha trovato: un caso prima della struttura in ogni Parte, articoli in fondo, termini in
parole, due affermazioni non più vere della pagina); le note di W2, §7.3; `docs/AI-SAFE-BOUNDARIES.md` §0, §2 e §3;
`docs/DATA-GOVERNANCE.md` §6; `docs/ROADMAP-v2.md` §8, le righe di W1, W2 e W3.

## Il punto di partenza (misurato il 12 dicembre 2026 con il metodo delle note di W1, §3; **rimisura tutto**)

- **Parte VII** (`section#part-7`): 11 frasi, 20,9 parole per frase, 1 oltre le 30 (`part-7.p3`, 48, anche oltre le 40); 566 parole, 2 minuti.
  Il primo livello (dek, tre punti, `part-7.p2`): 7 frasi, 16,6 parole per frase, nessuna oltre le 30. La sostanza della Parte sta in gran parte
  in riquadri e tabelle, che la misura non conta. Il dek nomina «Article 20» (R7).
- **Parte IX** (`section#part-9`): 21 frasi, 18,4 parole per frase, 2 oltre le 30 (`part-9.p6` 34, `part-9.p8` 65); 522 parole, 2 minuti. Il
  primo livello: 6 frasi, 15,2, nessuna oltre le 30. È la sintesi dell'autore: molte frasi saranno `prose:synthesis` senza claim (R10).
- **Parte X** (`section#part-10`): 27 frasi, 16,6 parole per frase, 1 oltre le 30 (`part-10.p3`, 41); 685 parole, 3 minuti. Il primo livello:
  7 frasi, 16,4, nessuna oltre le 30.
- **Che cosa cambia rispetto a W1–W3.** Le tre Parti sono le più leggere misurate finora. In W3 il lavoro non era la lunghezza ma R1, R2, R3 e
  R7, e ha toccato sedici chiavi in tre Parti; due affermazioni del primo livello non erano più vere della pagina (un conteggio nel dek, un punto
  più forte del suo claim). **Misura prima di scrivere**, confronta ogni conteggio e ogni stato del primo livello con il corpo e con i record, e
  se una Parte non ha nulla da correggere dillo all'autore invece di riscriverla. Ogni chiave cambiata costa una traduzione in tre lingue.
- **I risultati di W1–W3.** Parte V: da 24,6 a 21,4 parole per frase, 91 parole in più. Parte IV: da 25,4 a 24,7, 97 in più. Parte VIII: da
  28,3 a 25,5, 64 in più. Parti I, II e III: da 18,6, 20,5 e 18,8 a 18,4, 19,6 e 19,6, con 46, 59 e 73 parole in più; la Parte III è passata da
  7 a 8 minuti. Frasi più corte non vogliono dire un testo più corto: non prometterlo. Un tempo di lettura che cambia cambia anche il numero
  nell'occhiello `part-N.span1` di ogni edizione, e la revisione italiana di quella chiave diventa da rifare.
- **I lettori del test non ci sono** (`docs/POST-V2.md` §6, domanda 12): W4 non esegue il test e non dice più chiara alcuna riscrittura.

## Obiettivo, per ciascuna Parte nell'ambito

- **W4.1 · Le note di lettura** (`docs/W4-PARTS-VII-IX-X-NOTES-<data>.md`, un documento `run`, catalogato), come quelle di W3: il primo livello
  attuale **parola per parola**, con il suo HTML e le sue chiavi `data-i18n`, ogni estratto verificato come sottostringa del file; le aperture
  delle sezioni; per ogni frase del primo livello i claim su cui poggia o «non registrata» (R10: ogni affermazione non registrata va all'autore);
  la misura rieseguita; i termini del primo livello contro `data/glossary.json` (R3).
- **W4.2 · Le tre domande del test** per Parte, con le risposte legate a un claim ciascuna e la regola di correzione, approvate dall'autore con lo
  strumento di domande. Il test non si esegue. Se la risposta poggia su un claim che il primo livello non porta, dillo nella domanda.
- **W4.3 · La bozza**: dek, «Essential thread», primo paragrafo, aperture delle sezioni, secondo R1–R10 — solo dove la misura e le regole trovano
  qualcosa da correggere. Ogni frase con i suoi claim; ogni caveat del passaggio originale elencato e ritrovato; per R3, la spiegazione dal
  glossario o da un claim che definisce il termine, o un marcatore del glossario; per R5, una lista resta nella sua frase se un `<ul>` costerebbe
  una chiave per voce, e lo si dice. Le modifiche che correggono solo R2 o R3 sono **facoltative** e lo si dice. Nelle note, fuori dai file
  pubblicati; **nulla in `index.html` né in `data/brief.json`**; nessun `EditorialProposal` la porta.
- **W4.4 · L'applicazione, solo del testo che l'autore ha corretto e approvato**, con le sue parole in una riga di §8, e i costi di
  `docs/WRITING-STYLE.md` §5 nello stesso cambiamento: `tools/evidence-audit.mjs` a 0 errori; ogni chiave `data-i18n` cambiata ritirata da it, fr
  ed es e dichiarata `superseded` in `i18n/locales.json` — **ogni lingua ha la sua lista e il suo conteggio `keys`**; titolo e dek in entrambe le
  sedi; `node tools/reading-time.mjs --write`, poi `node tools/_footer.mjs`. **I test A7 e A8 di `tools/selftest.mjs`** danno un segnaposto,
  nelle loro copie, alle chiavi italiane ritirate (§8, «W3.4: the tests A7 and A8 and the sixteen withdrawn Italian keys of Parts I, II and
  III»): se il cambiamento ritira una chiave che un altro test prende come esempio, lo stesso rimedio, con una riga di §8 prima. Il commit che
  cambia i file pubblicati porta la sua riga `Evidence:` (`tools/commit-evidence.mjs`). Un marcatore del glossario in un riquadro «Essential
  thread» eredita il colore del testo (`.thread .gloss`, §8, «W2.4: the glossary marker in Part IV's Essential thread and its contrast»): la
  suite del browser lo verifica.
- **W4.5 · Il punto di controllo**: la misura rieseguita su ciascuna Parte; che cosa W4 non stabilisce; la stima delle sessioni W che restano,
  rifatta dai risultati di W1–W4 — W5 sulla Parte VI dopo `data-act`, sulla Parte XI e sull'Allegato B, che è testo dell'autore e spetta
  all'autore decidere se riscrivere — e la domanda all'autore se scrivere il prompt di W5.

## Cosa NON fare

- Non cambiare che cosa un claim afferma, un caveat, un'etichetta «NOT LAW», il testo di non affiliazione o di non consulenza legale (R10;
  `docs/AI-SAFE-BOUNDARIES.md` §0). Una riscrittura che lo farebbe è un cambiamento analitico: va all'autore come tale.
- Non toccare altre Parti, le pagine degli strumenti o `data/` oltre `data/brief.json` (titoli e dek delle Parti nell'ambito, se l'autore li
  cambia) e gli attributi `data-claim` che l'autore approva. Le Parti I, II, III, IV, V e VIII sono chiuse con W1–W3.
- Non scrivere né approvare traduzioni, e non registrare revisioni. Non inventare una scala, un confronto, un esempio o la spiegazione di un
  termine che i claim, i record o il glossario non sostengono.
- Non dire che il testo nuovo è più chiaro.

## Chiusura

Il punto di controllo finale come in `AGENTS.md`: le misure (validatori, `docs-check`, le suite, la suite del browser), la voce in `docs/HANDOVER.md`
con il registro dei branch, la domanda sulla pull request. Le revisioni italiane delle chiavi cambiate restano da registrare all'autore: dillo.
