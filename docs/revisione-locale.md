# Correggere i testi delle slide in locale

Strumento per il docente: si correggono i testi direttamente sulla slide aperta nel browser, poi si passa
l'elenco a Claude, che applica le modifiche al sorgente, verifica e pubblica. Il codice non si tocca mai.

## Come si usa

1. Aprire il file della slide con doppio clic, per esempio `modulo-05-dml/slide.html`.
   La modalità funziona solo così, da file. Nel sito pubblicato non compare.
2. Premere **✎ Revisione** in basso al centro.
   - I testi modificabili hanno un bordo tratteggiato.
   - Si clicca su un testo e lo si corregge.
   - Esc, oppure un clic fuori dal testo, registra la correzione, che diventa azzurra.
3. Per le note per chi parla: premere il pulsante delle note (o il tasto N) e correggerle allo stesso modo.
4. Per ciò che non si corregge scrivendo, si usa **Aggiungi nota**, che vale per la slide aperta.
   Per esempio: «togli questa slide», «accorcia il riquadro», un testo dentro un diagramma o un pulsante.
5. A fine giro: **Copia elenco** e incollarlo nella chat con Claude.
6. Quando Claude ha applicato le correzioni: **Svuota**.

Le correzioni restano nel browser, una lista per ogni file, anche se si chiude la pagina.
Restano finché non si svuota l'elenco.

## Che cosa fa Claude con l'elenco

- Cerca nel sorgente il testo «prima» della slide indicata e lo sostituisce con il testo «dopo».
  Nel sorgente il testo può contenere corsivi, codice o apostrofi da proteggere.
- Applica le note come istruzioni sulla slide.
- Lancia `node tests/verifica.js modulo-05` (con il modulo toccato), poi commit e pubblicazione con l'ok del docente.

## Come è fatto

- Il codice sta in `scripts/revisione.js` (copia identica di quello della skill `educational-presentation`).
- Lo carica una riga nella `<head>` di ogni `slide.html` (e di `modello/slide.html`), solo se la pagina è
  aperta da file (`file:`).
- `assets/deck.js` costruisce il DOM che lo script si aspetta: sezione con classe `slide-content`,
  contatore con classe `counter`, note in `aside.notes-panel` con un `<p>` per paragrafo.
- Il workflow di deploy pubblica anche `scripts/`, ma online la riga di caricamento non fa nulla.
- Non si modificano i testi dentro i diagrammi SVG e i pulsanti: per quelli si usa una nota.
