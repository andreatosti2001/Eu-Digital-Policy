<!--
Provenance: drafted on 12 Dec 2026 on `claude/relaxed-bell-k6bcby`, from `main` `da692df`, at the end of W2, the writing of Parts IV and VIII
(docs/ROADMAP-v2.md §8, the rows of 12 Dec 2026 from «The scope of W2, the writing of Parts IV and VIII» to «W2.5: the sessions after W2, and
W3's prompt»; the reading notes docs/W2-PARTS-IV-VIII-NOTES-2026-12-12.md). It is approved with W2's work at its final checkpoint, and it records
no §8 row of its own. Nothing was read from any legal text for this prompt. Written in Italian. The author may change it before use.
-->

SESSIONE W3 — La scrittura per il lettore principale: il primo livello e le aperture delle Parti I (l'architettura), II (GDPR) e III (DSA)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`, un fetch più
profondo: le suite di governance falliscono su un clone superficiale). Segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`.

**Verifica che `main` contenga W2**: `docs/W2-PARTS-IV-VIII-NOTES-2026-12-12.md` esiste; §8 ha le righe «W2.4» e «W2.5» del 12 dicembre 2026;
`i18n/locales.json` dichiara `superseded` i venti tasti delle Parti IV, V e VIII (meno quelli tradotti nel frattempo). Se manca qualcosa,
fermati e dillo.

**La Traccia M ha la precedenza** (§8, «W2.5: the sessions after W2, and W3's prompt»): `node tools/evidence-audit.mjs --as-of <oggi>`. Se la
data è il 24 dicembre 2026 o dopo e la sessione `eidas2` non ha la sua chiusura in §8, dillo per primo; lo stesso per `dma` dal 1° gennaio 2027 e
`data-act` dal 12 gennaio 2027. Se una tappa ha cambiato un claim che il primo livello di una delle
tre Parti porta, la riscrittura parte dal claim nuovo. Se la data è il 16 febbraio 2027 o dopo, le regole di
applicabilità sono scadute: dillo per primo.

**Come prima scrittura**, registra in §8 la riga «The scope of W3» con le parole dell'autore, chieste con lo strumento di domande (le tre Parti,
o meno). Lavora sul branch assegnato; non su `main`.

Leggi: `docs/WRITING-STYLE.md` per intero — **vincolante**, con R3, R5 e R10 come le modifica «W1.5: the verdict on R1–R10»; le note di W2,
§2, §4, §7.3 e §7.4 (che cosa la seconda prova ha trovato: le affermazioni non registrate, le regole non soddisfatte e perché); le note di W1,
§6.3; `docs/AI-SAFE-BOUNDARIES.md` §0, §2 e §3; `docs/DATA-GOVERNANCE.md` §6; `docs/ROADMAP-v2.md` §8, le righe di W1 e W2.

## Il punto di partenza (misurato il 12 dicembre 2026 con il metodo delle note di W1, §3; **rimisura tutto**)

- **Parte I** (`section#part-1`): 46 frasi, 18,6 parole per frase, 5 oltre le 30 (11%), 2 oltre le 40; 1284 parole, 6 minuti. Il primo
  livello (dek, quattro punti, `part-1.p2`): 10 frasi, 17,3 parole per frase, nessuna oltre le 30.
- **Parte II** (`section#part-2`): 42 frasi, 20,5 parole per frase, 7 oltre le 30 (17%), 2 oltre le 40; 1495 parole, 7 minuti. Il primo
  livello: 8 frasi, 21,9, una oltre le 30 (`part-2.li3`, 37).
- **Parte III** (`section#part-3`): 38 frasi, 18,8 parole per frase, 5 oltre le 30 (13%), 1 oltre le 40; 1699 parole, 7 minuti. Il primo
  livello (cinque punti): 10 frasi, 15,7, nessuna oltre le 30.
- **Che cosa cambia rispetto a W1 e W2.** Le tre Parti sono più leggere, e i loro primi livelli rispettano già quasi tutta R4. Il lavoro, se c'è,
  è R1 (un caso prima della struttura), R3 (i termini), R7 (articoli tra parentesi) e R10 (le affermazioni non registrate): **misuralo prima di
  scrivere**, e se una Parte non ha nulla da correggere dillo all'autore invece di riscriverla. Ogni chiave cambiata costa una traduzione in tre
  lingue.
- **I risultati di W1 e W2.** Parte V: da 24,6 a 21,4 parole per frase, 91 parole in più. Parte IV: da 25,4 a 24,7, 97 in più. Parte VIII: da
  28,3 a 25,5, 64 in più. Frasi più corte non vogliono dire un testo più corto: non prometterlo.
- **I lettori del test non ci sono** (`docs/POST-V2.md` §6, domanda 12): W3 non esegue il test e non dice più chiara alcuna riscrittura.

## Obiettivo, per ciascuna Parte nell'ambito

- **W3.1 · Le note di lettura** (`docs/W3-PARTS-I-III-NOTES-<data>.md`, un documento `run`, catalogato), come quelle di W2: il primo livello
  attuale **parola per parola**, con il suo HTML e le sue chiavi `data-i18n`; le aperture delle sezioni; per ogni frase del primo livello i claim su
  cui poggia o «non registrata» (R10: ogni affermazione non registrata va all'autore); la misura rieseguita; i termini del primo livello contro
  `data/glossary.json` (R3).
- **W3.2 · Le tre domande del test** per Parte, con le risposte legate a un claim ciascuna e la regola di correzione, approvate dall'autore con lo
  strumento di domande. Il test non si esegue.
- **W3.3 · La bozza**: dek, «Essential thread», primo paragrafo, aperture delle sezioni, secondo R1–R10 — solo dove la misura e le regole trovano
  qualcosa da correggere. Ogni frase con i suoi claim; ogni caveat del passaggio originale elencato e ritrovato; per R3, la spiegazione dal
  glossario o da un claim che definisce il termine, o un marcatore del glossario; per R5, una lista resta nella sua frase se un `<ul>` costerebbe
  una chiave per voce, e lo si dice. Nelle note, fuori dai file pubblicati; **nulla in `index.html` né in `data/brief.json`**; nessun
  `EditorialProposal` la porta.
- **W3.4 · L'applicazione, solo del testo che l'autore ha corretto e approvato**, con le sue parole in una riga di §8, e i costi di
  `docs/WRITING-STYLE.md` §5 nello stesso cambiamento: `tools/evidence-audit.mjs` a 0 errori; ogni chiave `data-i18n` cambiata ritirata da it, fr
  ed es e dichiarata `superseded` in `i18n/locales.json` — **ogni lingua ha la sua lista e il suo conteggio** (in W2 lo spagnolo aveva già
  `part-4.p2`); titolo e dek in entrambe le sedi; `node tools/reading-time.mjs --write`, poi `node tools/_footer.mjs`. **Il test A8 di
  `tools/selftest.mjs`** dà un segnaposto, nella sua copia, alle chiavi italiane ritirate (§8, «W2.4: the test A8 and the twelve withdrawn
  Italian keys of Parts IV and VIII»): aggiungi le nuove alla stessa lista, con una riga di §8 prima. Il commit che cambia i file pubblicati
  porta la sua riga `Evidence:` (`tools/commit-evidence.mjs`).
- **W3.5 · Il punto di controllo**: la misura rieseguita su ciascuna Parte; che cosa W3 non stabilisce; la stima delle sessioni W che restano,
  rifatta dai risultati di W1–W3, e la domanda all'autore se scrivere il prompt di W4.

## Cosa NON fare

- Non cambiare che cosa un claim afferma, un caveat, un'etichetta «NOT LAW», il testo di non affiliazione o di non consulenza legale (R10;
  `docs/AI-SAFE-BOUNDARIES.md` §0). Una riscrittura che lo farebbe è un cambiamento analitico: va all'autore come tale.
- Non toccare altre Parti, le pagine degli strumenti o `data/` oltre `data/brief.json` (titoli e dek delle Parti nell'ambito, se l'autore li
  cambia). Le Parti IV, V e VIII sono chiuse con W1 e W2.
- Non scrivere né approvare traduzioni, e non registrare revisioni. Non inventare una scala, un confronto, un esempio o la spiegazione di un
  termine che i claim, i record o il glossario non sostengono.
- Non dire che il testo nuovo è più chiaro.

## Chiusura

Il punto di controllo finale come in `AGENTS.md`: le misure (validatori, `docs-check`, le suite, la suite del browser), la voce in `docs/HANDOVER.md`
con il registro dei branch, la domanda sulla pull request. Le revisioni italiane delle chiavi cambiate restano da registrare all'autore: dillo.
