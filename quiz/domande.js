/* ==========================================================================
   quiz/domande.js — registro delle domande del quiz (dispensa SQL). JS puro, funziona da file://.

   Caricato PRIMA dei file quiz/domande-NN.js. Ogni file di modulo chiama:

     QUIZ.registra(N, [
       { question: 'Testo della domanda?',
         options: ['risposta A', 'risposta B', 'risposta C', 'risposta D'],
         correct: 1,                       // indice 0-based della risposta giusta (o lettera 'B')
         explanation: 'Perché B è giusta.' // facoltativa, mostrata dopo la risposta in allenamento
       }
     ]);

   Sono accettati anche i nomi di slide: domanda, opzioni, corretta, spiegazione.
   Una domanda con formato errato viene scartata e segnalata nella pagina (non in console).
   Un file mancante non rompe nulla: il modulo compare come «domande in preparazione».
   ========================================================================== */
(function () {
  'use strict';

  var TITOLI = {
    1: { titolo: 'Introduzione', slug: 'modulo-01-introduzione' },
    2: { titolo: 'DDL: creare tabelle', slug: 'modulo-02-ddl-tabelle' },
    3: { titolo: 'DDL: vincoli e modifiche', slug: 'modulo-03-ddl-vincoli' },
    4: { titolo: 'Ponte: dal diagramma allo script', slug: 'modulo-04-dal-diagramma-allo-script' },
    5: { titolo: 'DML: inserire, modificare, cancellare', slug: 'modulo-05-dml' },
    6: { titolo: 'Interrogazioni su una tabella', slug: 'modulo-06-select' },
    7: { titolo: 'JOIN', slug: 'modulo-07-join' },
    8: { titolo: 'Raggruppare', slug: 'modulo-08-aggregati' },
    9: { titolo: 'Subquery e insiemi', slug: 'modulo-09-subquery' },
    10: { titolo: 'Funzioni', slug: 'modulo-10-funzioni' },
    11: { titolo: 'Viste, CTE, window functions', slug: 'modulo-11-viste-cte' },
    12: { titolo: 'Trigger, permessi, sicurezza', slug: 'modulo-12-trigger-sicurezza' },
    13: { titolo: 'Verso la seconda prova', slug: 'modulo-13-verso-esame' }
  };

  var registro = {};
  var scartate = [];

  function lettera(x) {
    if (typeof x !== 'string' || x.length !== 1) return -1;
    return 'ABCDEF'.indexOf(x.toUpperCase());
  }

  // Restituisce la domanda normalizzata oppure null (e la segnala in scartate).
  function normalizza(n, d, i) {
    var testo = d && (d.question || d.domanda);
    var opzioni = d && (d.options || d.opzioni);
    var corretta = d && (d.correct !== undefined ? d.correct : d.corretta);
    var spiegazione = d && (d.explanation !== undefined ? d.explanation : d.spiegazione);
    var motivo = null;
    if (typeof testo !== 'string' || !testo.trim()) motivo = 'testo mancante';
    else if (!Array.isArray(opzioni) || opzioni.length < 2) motivo = 'servono almeno due opzioni';
    if (!motivo && typeof corretta === 'string') corretta = lettera(corretta);
    if (!motivo && (typeof corretta !== 'number' || corretta % 1 !== 0 || corretta < 0 || corretta >= opzioni.length)) motivo = 'indice della risposta corretta non valido';
    if (!motivo && spiegazione !== undefined && spiegazione !== null && typeof spiegazione !== 'string' && !Array.isArray(spiegazione)) motivo = 'spiegazione non testuale';
    if (motivo) {
      scartate.push({ modulo: n, posizione: i + 1, motivo: motivo });
      return null;
    }
    return {
      testo: testo.trim(),
      opzioni: opzioni.map(String),
      corretta: corretta,
      spiegazione: spiegazione ? spiegazione : null
    };
  }

  window.QUIZ = {
    corso: 'sql',
    moduli: 13,
    titoli: TITOLI,

    // Chiamata da ogni quiz/domande-NN.js. Sostituisce le domande già registrate per quel modulo.
    registra: function (n, lista) {
      n = Number(n);
      if (!TITOLI[n] || !Array.isArray(lista)) { scartate.push({ modulo: n, posizione: 0, motivo: 'modulo o lista non validi' }); return; }
      var pulite = [];
      lista.forEach(function (d, i) {
        var q = normalizza(n, d, i);
        if (q) pulite.push(q);
      });
      registro[n] = pulite;
    },

    domande: function (n) { return registro[Number(n)] || []; },

    // Moduli (numeri) che hanno almeno una domanda valida, in ordine.
    disponibili: function () {
      var out = [];
      for (var m = 1; m <= this.moduli; m++) if (this.domande(m).length) out.push(m);
      return out;
    },

    scartate: function () { return scartate.slice(); }
  };
})();
