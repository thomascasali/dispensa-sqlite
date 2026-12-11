# SQL con SQLite, nel browser

Dispensa interattiva di SQL per la 5ª ITIS Informatica (seconda prova di Informatica). Ogni esempio si esegue
nella pagina, su un database SQLite in memoria (sql.js): non serve installare niente. Un solo caso di studio,
**Suonami**, una piattaforma di streaming musicale; Biblioteca, Torneo e Car pooling (traccia 2017) sono casi secondari per gli esercizi.

**Sito:** https://thomascasali.github.io/dispensa-sqlite/

## Lezioni

| # | Argomento | Cartella |
|---|-----------|----------|
| S01 | Introduzione | `modulo-01-introduzione` |
| S02 | DDL: creare tabelle | `modulo-02-ddl-tabelle` |
| S03 | DDL: vincoli e modifiche | `modulo-03-ddl-vincoli` |
| S04 | Dal diagramma allo script | `modulo-04-dal-diagramma-allo-script` |
| S05 | DML: inserire, modificare, cancellare | `modulo-05-dml` |
| S06 | Interrogazioni su una tabella | `modulo-06-select` |
| S07 | JOIN | `modulo-07-join` |
| S08 | Raggruppare | `modulo-08-aggregati` |
| S09 | Subquery e insiemi | `modulo-09-subquery` |
| S10 | Funzioni | `modulo-10-funzioni` |
| S11 | Viste, CTE, window functions | `modulo-11-viste-cte` |
| S12 | Trigger, permessi, sicurezza | `modulo-12-trigger-sicurezza` |
| S13 | Verso la seconda prova | `modulo-13-verso-esame` |

Ogni lezione è `modulo-NN-slug/slide.html`. In più: `laboratorio/` (SQL libero), `esercizi/` (71 esercizi in un'unica pagina con filtri) e `quiz/` (un quiz per lezione e una verifica finale, `quiz.html?modulo=N` oppure `?modulo=finale`).
Gli script scaricabili dei casi di studio sono in `sql/`. La teoria sta nella dispensa gemella
(https://thomascasali.github.io/dispensa-dbms/); gli schemi si disegnano con DBcampus (https://dbcampus.com).

## Comandi delle slide

Frecce o spazio per avanzare · Home/End · **N** note per il docente · **I** elenco delle slide · **F** schermo intero ·
**Ctrl+Invio** esegue la query nell'editor.

## Per chi sviluppa

Pagine HTML autonome, senza build: React, ReactDOM e Babel arrivano da CDN con versioni fisse; il motore SQL
(sql.js 1.17.0) si scarica da jsDelivr la prima volta. Le parti in comune stanno in `assets/`.

```bash
npm install
npx playwright install chromium
node scripts/genera-seed.js       # rigenera assets/db/*.js dai file in sql/
node --test tests/sql.test.js     # seed, esecutore, impronte; soluzioni di docente/ se presenti
node tests/verifica.js            # console, scroll, overflow, note, link locali (ogni slide, per hash)
node ../dbms/scripts/sync-kit.js --check   # il kit è allineato a ../dbms?
```

Gli script dei casi di studio nascono in `../docs/caso-studio/`: dopo averli cambiati si lancia `node scripts/genera-seed.js`.

Il modello di lezione è `modello/slide.html`. Specifiche in [DESIGN.md](DESIGN.md) e [CONVENZIONI.md](CONVENZIONI.md).
Per correggere i testi dalle slide aperte in locale: [docs/revisione-locale.md](docs/revisione-locale.md).
`style.css`, `print.css`, `deck.js`, `er.js`, `link.js`, `revisione.js` e `tests/verifica.js` sono copie dalla
dispensa DBMS: non si modificano qui.

La versione precedente (Vite + React, 46 slide su SQLite) resta nel tag `v1-vite`.
Le soluzioni degli esercizi stanno in `docente/`, una cartella esclusa dal repository.
