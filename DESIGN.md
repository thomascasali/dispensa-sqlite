# Dispensa SQL — specifica di design

Destinatari: studenti di quinta ITIS Informatica (seconda prova di Informatica) e il docente, che proietta le slide
sulla LIM e le pubblica su GitHub Pages. Prodotto autosufficiente, nessun riferimento cronologico ("oggi", "la scorsa
lezione"). Lingua: italiano. Piano di riferimento: `../docs/PIANO.md` (§A, §B, §D).

## Stack

- HTML autonomi, zero build. React 18.3.1 + ReactDOM 18.3.1 + @babel/standalone 7.26.4 da jsDelivr con versioni
  fisse (mai `latest`, mai unpkg). Font: Fraunces, Public Sans, IBM Plex Mono.
- Motore SQL: sql.js (SQLite compilato in WebAssembly), versione fissa in `assets/sqlrunner.js`, caricato da jsDelivr
  la prima volta. Funziona anche da `file://`.
- Deve funzionare anche aperto da `file://`: niente `<script type="text/babel" src=...>`; i file condivisi sono JS puro
  o CSS, il JSX sta solo negli script inline. Da `file://` non si leggono file locali con `fetch`: i dati dei casi stanno
  in `assets/db/<nome>.js` come stringhe JS (`window.SEED.<nome> = {ddl, dati}`), generati da `scripts/genera-seed.js`.
- Verifica con Node + Playwright (`tests/verifica.js`) e con `node --test tests/sql.test.js` (sql.js in Node).

## Tema e contrasto

Tema unico scuro caldo, uguale alla dispensa DBMS (`assets/style.css`, canonico in `../dbms`). Regole vincolanti:
testo ≥ 4.5:1 sullo sfondo reale; testo grande e linee informative ≥ 3:1; target di tocco ≥ 44 px; il tipo di un riquadro
si legge anche dal simbolo. L'esecutore SQL usa solo i token di `style.css` (stili `sqlr-*` iniettati da `sqlrunner.js`).
Responsive: nessuna slide con scroll a 1366x768 e 1920x1080, nessun overflow orizzontale a 390x844.

## Componenti

Comuni (da `deck.js`): Box, Glow, Chip, Grid, Card, Btn, Field, Table, Flow, CompareTwo, ActivityBadge, Kbd, Steps, Code,
Quiz, CommandBox, Esercizio, DataTable, Dict, FD, Algebra, Traccia. E/R (da `er.js`): ER, Rel.
Solo SQL (da `sqlrunner.js`): `SqlRunner`, `SchemaPanel`, `MySQLDiff`, `SqlExercise`. Nucleo senza React in
`window.SqlRunnerCore` (usato dai test). Dettagli e props: `CONVENZIONI.md` e intestazione di `assets/sqlrunner.js`.

- Ogni istanza di `SqlRunner` ha il suo database in memoria, ricreato dal seed; `PRAGMA foreign_keys = ON` sempre.
- Errori in italiano con il messaggio originale; `expected`/`solution` confrontano risultati o stato finale.
- Il testo scritto si salva per esecutore con `id`; il contenuto del database no.

## Struttura cartelle

```
index.html                        indice: 13 lezioni, laboratorio, esercizi, quiz, link a DBMS e DBcampus
assets/                           kit copiato da ../dbms + sqlrunner.js + caso.js + db/ (seed generati)
modello/slide.html                modello di lezione e vetrina dei componenti
modulo-NN-slug/slide.html         una lezione per cartella (NN a due cifre)
laboratorio/index.html            SQL libero su Suonami, Biblioteca, Torneo, vuoto, file .sql o progetto DBcampus
esercizi/  quiz/                  esercizi eseguibili; quiz per lezione (domande-NN.js) e verifica finale
sql/                              script scaricabili dei casi di studio (SQLite, MySQL, dati)
scripts/genera-seed.js            sql/*.sql -> assets/db/*.js ; scripts/revisione.js (copia)
tests/verifica.js (copia)  tests/sql.test.js  tests/runner-vetrina.html
docente/                          PRIVATO (.gitignore): soluzioni degli esercizi (soluzioni.json, soluzioni-esercizi.md)
scripts/impronte.js               docente/soluzioni.json -> check (impronte) delle pagine
```

## Deploy

GitHub Pages con workflow (`.github/workflows/deploy.yml`): checkout, configure-pages, upload-pages-artifact con
`path: .`, deploy-pages. Nessuna build. Commit, push e deploy li decide la sessione principale.
