# CLAUDE.md — dispensa-sqlite

Dispensa di SQL con SQLite nel browser per la 5ª ITIS Informatica. HTML autonomi senza build:
React 18.3.1 + Babel standalone 7.26.4 da jsDelivr, motore SQL sql.js (versione fissa in `assets/sqlrunner.js`).
Caso di studio unico: Suonami (`sql/suonami-sqlite.sql`, `sql/dati.sql`); casi secondari Biblioteca e Torneo.
Piano e decisioni: `../docs/PIANO.md` (§D), `../docs/DECISIONI.md`. Specifiche: `DESIGN.md`, `CONVENZIONI.md`.

## Regole

- `assets/style.css`, `print.css`, `deck.js`, `er.js`, `link.js`, `caso.js`, `scripts/revisione.js`, `tests/verifica.js` sono
  **copie** di `../dbms`: mai modificarle qui. Si aggiornano con `node ../dbms/scripts/sync-kit.js`.
- Mai modificare a mano `assets/db/*.js` (generati da `node scripts/genera-seed.js` a partire da `sql/*.sql`).
- Nuova lezione: copiare `modello/slide.html` in `modulo-NN-slug/slide.html`. Ordine degli script: `link.js`,
  `deck.js`, `er.js`/`caso.js` (solo se servono), `db/<nome>.js` dei database usati, poi `sqlrunner.js`.
- Tutto l'SQL delle slide è eseguibile (`SqlRunner`, `SqlExercise`); `Code` solo per comandi di shell.
  Le differenze di dialetto si mostrano solo con `MySQLDiff`. Ogni esercizio ha il suo `check`: l'impronta del
  risultato atteso, mai la query. Le soluzioni stanno in `docente/soluzioni.json` (non versionata); `node scripts/impronte.js`
  ricalcola i `check` delle pagine da quel file.
- Ogni slide ha le note per chi parla. Nessun riferimento cronologico nei testi ("oggi", "la scorsa lezione").
- Italiano, testi con `kb:testi-umani`. Nessuna soluzione (di sfide o esercizi) in slide, note, pagine pubbliche o
  codice servito (`assets/*.js` compresi): stanno in `docente/` (non versionata), come in `../dbms`.
- Contrasto: solo token di `style.css`. Nessun secret nel repo. Commit, push e deploy li decide la sessione principale.

## Verifica

```
node --test tests/sql.test.js           seed, esecutore, impronte; le soluzioni di docente/ se presenti (altrimenti avviso)
node scripts/impronte.js [--check]      ricalcola (o verifica) i check delle pagine da docente/soluzioni.json
node tests/verifica.js [filtro...]      0 errori richiesti (console, scroll a 1366x768 e 1920x1080,
                                        overflow a 390x844, slide senza note); i link mancanti sono avvisi
```

La versione precedente (Vite + React) è nel tag `v1-vite`: `git show v1-vite:percorso` per recuperarne i contenuti.
