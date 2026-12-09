/* ==========================================================================
   link.js — tabella dei link tra dispensa DBMS, dispensa SQL e Schemio.
   Un URL si cambia qui e in nessun altro posto. File canonico in dbms/assets/:
   sql/assets/link.js è una copia scritta da scripts/sync-kit.js.

   Uso nelle pagine statiche:   <a data-link="sql.laboratorio">Laboratorio SQL</a>  (href impostato da setLinks)
   Uso nelle slide:             LINK.sql.modulo('S04')  ->  URL assoluto della lezione
   Da dbms/modulo-NN/ a un'altra pagina di dbms si usano percorsi relativi (../modulo-NN/slide.html):
   questa tabella serve per ciò che cambia sito (dbms <-> sql <-> Schemio).
   ========================================================================== */
(function () {
  'use strict';
  var SQL = 'https://thomascasali.github.io/dispensa-sqlite/';
  var DBMS = 'https://thomascasali.github.io/dispensa-dbms/';
  var SCHEMIO = 'https://db.bvu.life/';   // nome provvisorio del software: da confermare (appendice del piano)

  var SQL_MODULI = {
    S01: 'modulo-01-introduzione', S02: 'modulo-02-ddl-tabelle', S03: 'modulo-03-ddl-vincoli',
    S04: 'modulo-04-dal-diagramma-allo-script', S05: 'modulo-05-dml', S06: 'modulo-06-select',
    S07: 'modulo-07-join', S08: 'modulo-08-aggregati', S09: 'modulo-09-subquery', S10: 'modulo-10-funzioni',
    S11: 'modulo-11-viste-cte', S12: 'modulo-12-trigger-sicurezza', S13: 'modulo-13-verso-esame'
  };
  var DBMS_MODULI = {
    1: 'modulo-01-sistemi-informativi', 2: 'modulo-02-dbms', 3: 'modulo-03-modelli-transazioni',
    4: 'modulo-04-metodologia', 5: 'modulo-05-er-base', 6: 'modulo-06-er-avanzato',
    7: 'modulo-07-progettazione-concettuale', 8: 'modulo-08-modello-relazionale', 9: 'modulo-09-ristrutturazione',
    10: 'modulo-10-traduzione', 11: 'modulo-11-normalizzazione', 12: 'modulo-12-algebra-relazionale',
    13: 'modulo-13-progettazione-fisica', 14: 'modulo-14-web-sicurezza', 15: 'modulo-15-seconda-prova'
  };

  var LINK = {
    sql: {
      home: SQL,
      laboratorio: SQL + 'laboratorio/',
      // lezione 'S04' -> .../modulo-04-dal-diagramma-allo-script/slide.html
      modulo: function (codice) { return SQL + SQL_MODULI[codice] + '/slide.html'; },
      quiz: SQL + 'quiz/quiz.html'
    },
    dbms: {
      home: DBMS,
      // modulo 8 -> .../modulo-08-modello-relazionale/slide.html
      modulo: function (n) { return DBMS + DBMS_MODULI[n] + '/slide.html'; },
      quiz: DBMS + 'quiz/quiz.html'
    },
    schemio: {
      home: SCHEMIO,
      suonami: SCHEMIO + '?esempio=suonami',
      biblioteca: SCHEMIO + '?esempio=biblioteca',
      torneo: SCHEMIO + '?esempio=torneo'
    }
  };

  // Imposta href (e rel/target se esterno) sugli elementi con data-link="gruppo.chiave" o "gruppo.funzione:argomento".
  LINK.setLinks = function (radice) {
    var els = (radice || document).querySelectorAll('[data-link]');
    for (var i = 0; i < els.length; i++) {
      var spec = els[i].getAttribute('data-link').split(':'), parti = spec[0].split('.');
      var v = LINK[parti[0]] && LINK[parti[0]][parti[1]];
      if (typeof v === 'function') v = v(spec[1]);
      if (typeof v === 'string') els[i].setAttribute('href', v);
    }
  };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { LINK.setLinks(); });
    else LINK.setLinks();
  }
  window.LINK = LINK;
})();
