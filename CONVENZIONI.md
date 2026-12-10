# Convenzioni di sviluppo (vincolanti) — dispensa SQL

Modello da copiare: `modello/slide.html` (vetrina di tutti i componenti, compresi quelli dell'esecutore SQL).
Specifica: `DESIGN.md`. Piano e indice delle lezioni: `../docs/PIANO.md` (§D).
I componenti comuni sono descritti in `../dbms/CONVENZIONI.md`; qui sotto ciò che cambia per la parte SQL.

## Pagine

- Head: copiare quello di `modello/slide.html`. Ordine degli script: `link.js`, `deck.js`, `er.js` e `caso.js` (solo se la
  lezione disegna E/R o schemi logici), `db/<nome>.js` dei database usati, poi **`sqlrunner.js` per ultimo**
  (`deck.js` ridefinisce `window.UI`: se `sqlrunner.js` viene prima, i suoi componenti spariscono).
- Favicon e meta `og:*` li inietta `assets/link.js`. Riga di revisione subito dopo il titolo (vedi il modello). Script inline `type="text/babel"` con JSX.
- `Deck.mount(slides, {modulo, nome, sottotitolo, indice, corso: 'sql', prefisso})`. Slide = `{sezione, titolo,
  contenuto: () => <jsx/>, note: stringa|array, copertina?, senzaTitolo?}`. Le note sono obbligatorie su ogni slide.
- Pagine singole (laboratorio, esercizi): `Deck.imposta({corso: 'sql'})` prima di `UI.salva`; `UI.Pagina` e `UI.render`.

## SQL nelle slide

- Tutto l'SQL è **eseguibile**: `SqlRunner{db, sql, id, title, showSchema, readOnly, queryOnly, maxRows, height}`.
  `Code` solo per comandi di shell (`sqlite3`, `mysql`, `mysqldump`).
- Esercizi: `SqlExercise{n, id, db, text, hints[], solution}`. Il risultato dello studente si confronta con quello della
  soluzione (ordine ignorato salvo ORDER BY nella soluzione; nomi delle colonne ignorati).
- `solution` ed `expected` hanno il valore tra apici singoli, doppi o backtick, **senza `${...}`**: li legge la regex di
  `tests/sql.test.js`. Una soluzione senza righe in uscita è ammessa solo con `vuoto: true` vicino.
- `db` sceglie il database del seed: `suonami` (predefinito), `biblioteca`, `torneo`, `carpooling`, `vuoto`.
  Ogni database usato richiede il suo `../assets/db/<nome>.js` nell'head.
- Differenze di dialetto: solo con `MySQLDiff{sqlite, mysql, note}`, mai in una slide a parte scritta a mano.
- `id` unico per esecutore dentro la pagina: serve a conservare il testo scritto (`UI.salva('sql:' + id)`).
- Nelle note con apostrofo: `\'` dentro una stringa tra apici singoli. Per SQL su più righe usare i backtick.
- Una idea per slide. Se l'esecutore, il testo e il risultato non stanno a 1366x768 senza scroll, si divide la slide.

## Esercizi svolti e sfide

Un esercizio *svolto* (anche guidato, a passi) mostra la soluzione in slide: è ammesso, si chiama "Esercizio svolto" e usa `Esercizio`.
Una *sfida* non ha mai la soluzione in slide, note, pagine pubbliche o codice servito: la soluzione sta in `docente/` (non versionata).
In caso di dubbio, se la soluzione è visibile al pubblico l'esercizio è svolto e va chiamato così.

## Regole di contenuto

Italiano corretto con accenti · testi passati con la skill `kb:testi-umani` · nessun riferimento cronologico ·
esempi e numeri verificati eseguendo la query su Suonami · nessuna soluzione delle sfide in slide, note o pagine
pubbliche (stanno in `docente/`, esclusa da git) · note per chi parla su ogni slide · `node tests/verifica.js` a 0 errori
e `node --test tests/sql.test.js` verde.

## File che non si toccano

`assets/style.css`, `print.css`, `deck.js`, `er.js`, `link.js`, `scripts/revisione.js`, `tests/verifica.js`: copie di
`../dbms`, si aggiornano con `node ../dbms/scripts/sync-kit.js`. `assets/db/*.js`: generati da `scripts/genera-seed.js`.

## Comandi

```
npm install && npx playwright install chromium
node scripts/genera-seed.js                rigenera assets/db/*.js da sql/*.sql
node --test tests/sql.test.js              seed, esecutore e soluzioni degli esercizi
node tests/verifica.js                     tutte le pagine
node tests/verifica.js modello index       solo i percorsi che contengono questi testi
```
