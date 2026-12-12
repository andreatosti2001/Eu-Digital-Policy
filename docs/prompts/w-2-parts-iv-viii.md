<!--
Provenance: drafted on 12 Dec 2026 on `claude/eager-dijkstra-4r5qss`, from `main` `48cd44b`, at the end of W1, the writing pilot on Part V
(docs/ROADMAP-v2.md §8, the rows of 11–12 Dec 2026 from «The scope of W1, the writing pilot on Part V» to «W1.5: whether block W continues»;
the reading notes docs/W1-PART-V-NOTES-2026-12-11.md). It is approved with W1's work at its final checkpoint, and it records no §8 row of its
own. Nothing was read from any legal text for this prompt. Written in Italian. The author may change it before use.
-->

SESSIONE W2 — La scrittura per il lettore principale: il primo livello e le aperture delle Parti IV (DMA) e VIII (Digital Omnibus)

## Prima di iniziare

Esegui `git status --short --branch`, `git fetch --all --prune`, `git branch -a`, `git rev-parse --is-shallow-repository` (se `true`, un fetch più
profondo: le suite di governance falliscono su un clone superficiale). Segnala ogni branch né tuo né nel registro di `docs/HANDOVER.md`.

**Verifica che `main` contenga W1**: `docs/W1-PART-V-NOTES-2026-12-11.md` esiste; `docs/WRITING-STYLE.md` dice «Status: binding»; §8 ha le righe
«W1.5» del 12 dicembre 2026. Se manca qualcosa, fermati e dillo.

**La Traccia M ha la precedenza** (§8, «W1.5: whether block W continues»): `node tools/evidence-audit.mjs --as-of <oggi>`. Se la data è il 24
dicembre 2026 o dopo e la sessione `eidas2` non ha la sua chiusura in §8, dillo per primo. **La Parte IV è il DMA**: se la data è il 1° gennaio 2027
o dopo e la sessione Traccia M per `dma` non ha chiuso, la Parte IV non si riscrive — i suoi claim possono cambiare con quella tappa; proponi
all'autore la sola Parte VIII. Lo stesso per `data-act` dal 12 gennaio 2027 se la Parte VIII ne porta i claim. Se la data è il 16 febbraio 2027 o
dopo, le regole di applicabilità sono scadute: dillo per primo.

**Come prima scrittura**, registra in §8 la riga «The scope of W2» con le parole dell'autore, chieste con lo strumento di domande (le due Parti, o una
sola). Lavora sul branch assegnato; non su `main`.

Leggi: `docs/WRITING-STYLE.md` per intero — **vincolante**, con R3, R5 e R10 modificate (§8, «W1.5: the verdict on R1–R10»); le note di W1,
§2, §6 e §6.3 (che cosa il pilota ha trovato: le regole non soddisfatte e perché); `docs/AI-SAFE-BOUNDARIES.md` §0, §2 e §3; `docs/DATA-GOVERNANCE.md`
§6; `docs/ROADMAP-v2.md` §8, le righe di W1.

## Il punto di partenza (misurato l'11 dicembre 2026 con il metodo delle note di W1, §3; **rimisura tutto**)

- **Parte IV** (`section#part-4`): 44 frasi, 25,4 parole per frase, 13 oltre le 30 (30%), 6 oltre le 40; 7 minuti.
- **Parte VIII** (`section#part-8`): 24 frasi, 28,2 parole per frase, 11 oltre le 30 (46%), 5 oltre le 40; 4 minuti.
- **Il pilota (Parte V)**: da 24,6 a 21,4 parole per frase, ma **91 parole in più**. Frasi più corte non vogliono dire un testo più corto: non
  prometterlo.
- **I lettori del test non ci sono** (`docs/POST-V2.md` §6, domanda 12): W2 non esegue il test e non dice più chiara alcuna riscrittura.

## Obiettivo, per ciascuna Parte nell'ambito

- **W2.1 · Le note di lettura** (`docs/W2-PARTS-IV-VIII-NOTES-<data>.md`, un documento `run`, catalogato), come quelle di W1: il primo livello
  attuale **parola per parola**, con il suo HTML e le sue chiavi `data-i18n`; le aperture delle sezioni; per ogni frase del primo livello i claim su
  cui poggia o «non registrata» (R10: ogni affermazione non registrata va all'autore); la misura rieseguita.
- **W2.2 · Le tre domande del test** per Parte, con le risposte legate a un claim ciascuna e la regola di correzione, approvate dall'autore con lo
  strumento di domande. Il test non si esegue.
- **W2.3 · La bozza**: dek, «Essential thread», primo paragrafo, aperture delle sezioni, secondo R1–R10. Ogni frase con i suoi claim; ogni caveat
  del passaggio originale elencato e ritrovato; per R3, la spiegazione dal glossario o un marcatore del glossario; per R5, una lista resta nella sua
  frase se un `<ul>` costerebbe una chiave per voce, e lo si dice. Nelle note, fuori dai file pubblicati; **nulla in `index.html` né in
  `data/brief.json`**; nessun `EditorialProposal` la porta.
- **W2.4 · L'applicazione, solo del testo che l'autore ha corretto e approvato**, con le sue parole in una riga di §8, e i costi di
  `docs/WRITING-STYLE.md` §5 nello stesso cambiamento: `tools/evidence-audit.mjs` a 0 errori; ogni chiave `data-i18n` cambiata ritirata da it, fr
  ed es e dichiarata `superseded` in `i18n/locales.json` (non si traduce e non si approva una traduzione); titolo e dek in entrambe le sedi;
  `node tools/reading-time.mjs --write`, poi `node tools/_footer.mjs`. **Il test A8 di `tools/selftest.mjs`** dà un segnaposto, nella sua copia,
  alle chiavi italiane ritirate (§8, «W1.4: the test A8 and the eight withdrawn Italian keys»): aggiungi le nuove alla stessa lista, con una riga
  di §8 prima.
- **W2.5 · Il punto di controllo**: la misura rieseguita su ciascuna Parte; che cosa W2 non stabilisce; la stima delle sessioni W che restano,
  fatta dai risultati di W1 e W2, e la domanda all'autore se scrivere il prompt di W3.

## Cosa NON fare

- Non cambiare che cosa un claim afferma, un caveat, un'etichetta «NOT LAW», il testo di non affiliazione o di non consulenza legale (R10;
  `docs/AI-SAFE-BOUNDARIES.md` §0). Una riscrittura che lo farebbe è un cambiamento analitico: va all'autore come tale.
- Non toccare altre Parti, le pagine degli strumenti o `data/` oltre `data/brief.json` (titoli e dek delle Parti nell'ambito, se l'autore li
  cambia). La Parte V è chiusa con W1.
- Non scrivere né approvare traduzioni, e non registrare revisioni. Non inventare una scala, un confronto o un esempio che i claim della Parte non
  sostengono.
- Non dire che il testo nuovo è più chiaro.

## Chiusura

Il punto di controllo finale come in `AGENTS.md`: le misure (validatori, `docs-check`, le suite, la suite del browser), la voce in `docs/HANDOVER.md`
con il registro dei branch, la domanda sulla pull request. Le revisioni italiane delle chiavi cambiate restano da registrare all'autore: dillo.
