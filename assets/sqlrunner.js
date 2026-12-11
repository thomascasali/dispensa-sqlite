/* ==========================================================================
   sqlrunner.js — esecutore SQL nel browser (sql.js) e componenti SQL delle slide.

   Carica DOPO deck.js (che ridefinisce window.UI) e DOPO assets/db/<nome>.js dei
   database usati. Funziona da file:// e da GitHub Pages: nessun fetch di file locali.

   Due livelli:
   1. NUCLEO (window.SqlRunnerCore, anche require() in Node, senza React):
        caricaMotore()            Promise<SQL>   carica sql.js da jsDelivr (versione fissa)
        impostaMotore(SQL)        usa un motore già pronto (test in Node)
        creaDb(SQL, seed)         database in memoria dal seed ('suonami', 'vuoto', {ddl,dati})
        eseguiScript(db, sql)     esegue più istruzioni; risultati, messaggi, errore tradotto
        traduciErrore(msg)        messaggio SQLite -> italiano
        confronta(att, ott, o)    confronto di due risultati ({colonne, righe})
        verifica(SQL, seed, studente, soluzione)   {ok, motivo}: esegue entrambi su db nuovi (solo test e strumenti)
        calcolaCheck(SQL, seed, soluzione)         impronta del risultato atteso: la soluzione non viaggia nelle pagine
        verificaCheck(SQL, seed, studente, check)  {ok, motivo}: confronta lo studente con l'impronta
        schemaDi(db)              tabelle e colonne (PK, FK) per il pannello schema
   2. COMPONENTI (window.UI.*, se c'è React):
        SqlRunner{db, sql, readOnly, check, title, maxRows, height, showSchema, id, queryOnly}
        SchemaPanel{db}           elenco tabelle e colonne
        MySQLDiff{sqlite, mysql, note}
        SqlExercise{n, text, db, check, hints, sql, id}
   ========================================================================== */
(function (radice) {
  'use strict';

  /* ----------------------------------------------------------------- motore */

  var SQLJS_VERSIONE = '1.17.0'; // fissa: mai "latest". Verificata su jsDelivr il 9/12/2026 (SQLite 3.54).
  var SQLJS_SRI = 'sha384-o9sSRwR4Uvda2Zu4YdRBgsSybZmTPOsq8vagmU5DPs+UOjuqhOnaUwUfH0sTimHM';
  var SQLJS_BASE = 'https://cdn.jsdelivr.net/npm/sql.js@' + SQLJS_VERSIONE + '/dist/';
  var promessaMotore = null;

  function impostaMotore(SQL) { promessaMotore = Promise.resolve(SQL); }

  function caricaMotore() {
    if (promessaMotore) return promessaMotore;
    promessaMotore = new Promise(function (ok, ko) {
      function avvia() {
        radice.initSqlJs({ locateFile: function (f) { return SQLJS_BASE + f; } }).then(ok, ko);
      }
      if (typeof radice.initSqlJs === 'function') return avvia();
      if (typeof document === 'undefined') return ko(new Error('sql.js non disponibile'));
      var s = document.createElement('script');
      s.src = SQLJS_BASE + 'sql-wasm.js';
      s.integrity = SQLJS_SRI; // hash di sql-wasm.js 1.17.0 calcolato sul file di jsDelivr; da rifare se cambia SQLJS_VERSIONE
      s.crossOrigin = 'anonymous';
      s.onload = avvia;
      s.onerror = function () { ko(new Error('Impossibile scaricare il motore SQL (sql.js) da jsDelivr.')); };
      document.head.appendChild(s);
    });
    promessaMotore.catch(function () { promessaMotore = null; }); // permette di riprovare
    return promessaMotore;
  }

  /* ------------------------------------------------------------------- database */

  function datiSeed(seed) {
    if (!seed || seed === 'vuoto') return null;
    if (typeof seed === 'object') return { ddl: seed.ddl || '', dati: seed.dati || '' };
    var S = radice.SEED && radice.SEED[seed];
    if (!S) throw new Error('Database «' + seed + '» sconosciuto: manca assets/db/' + seed + '.js?');
    return S;
  }

  /* Un database in memoria nuovo, con le chiavi esterne attive (in sql.js sono spente di default). */
  function creaDb(SQL, seed, opzioni) {
    var db = new SQL.Database();
    db.run('PRAGMA foreign_keys = ON');
    var S = datiSeed(seed);
    if (S) {
      if (S.ddl) db.exec(S.ddl);
      if (S.dati) db.exec(S.dati);
      db.run('PRAGMA foreign_keys = ON');
    }
    if (opzioni && opzioni.queryOnly) db.run('PRAGMA query_only = ON');
    return db;
  }

  /* ------------------------------------------------------------- errori in italiano */

  var TRADUZIONI = [
    [/^near "([\s\S]*)": syntax error/, function (m) { return 'Errore di sintassi vicino a «' + m[1] + '». Controlla virgole, parentesi e parole chiave scritte male.'; }],
    [/^incomplete input/, function () { return 'Istruzione incompleta: manca qualcosa alla fine (una parentesi, una condizione o il punto e virgola).'; }],
    [/^unrecognized token: "?([\s\S]*?)"?$/, function (m) { return 'Simbolo non riconosciuto: «' + m[1] + '». Forse manca un apice di chiusura.'; }],
    [/^no such table: (.+)$/, function (m) { return 'La tabella «' + m[1] + '» non esiste. Controlla il nome (schema a lato).'; }],
    [/^no such column: (.+?)( - should this be.*)?$/, function (m) { return 'La colonna «' + m[1] + '» non esiste. Controlla il nome, l\'alias o la tabella da cui la leggi.' + (m[2] ? ' I testi vanno tra apici singoli.' : ''); }],
    [/^ambiguous column name: (.+)$/, function (m) { return 'La colonna «' + m[1] + '» è ambigua: compare in più tabelle. Scrivila come tabella.colonna.'; }],
    [/^no such function: (.+)$/, function (m) { return 'La funzione «' + m[1] + '» non esiste in SQLite.'; }],
    [/^no such (index|view|trigger): (.+)$/, function (m) { return 'Non esiste ' + ({ index: 'l\'indice', view: 'la vista', trigger: 'il trigger' })[m[1]] + ' «' + m[2] + '».'; }],
    [/^(table|index|view|trigger) (.+) already exists$/, function (m) { return ({ table: 'La tabella', index: 'L\'indice', view: 'La vista', trigger: 'Il trigger' })[m[1]] + ' «' + m[2] + '» esiste già. Usa IF NOT EXISTS oppure Ripristina il database.'; }],
    [/^duplicate column name: (.+)$/, function (m) { return 'La colonna «' + m[1] + '» è già presente.'; }],
    [/^UNIQUE constraint failed: index '(.+)'$/, function (m) { return 'Vincolo di unicità violato (indice «' + m[1] + '»): esiste già una riga con quegli stessi valori.'; }],
    [/^UNIQUE constraint failed: (.+)$/, function (m) { return 'Vincolo UNIQUE o chiave primaria violato: esiste già una riga con lo stesso valore in ' + m[1] + '.'; }],
    [/^NOT NULL constraint failed: (.+)$/, function (m) { return 'La colonna ' + m[1] + ' non può essere NULL: serve un valore.'; }],
    [/^CHECK constraint failed: ?(.*)$/, function (m) { return 'Un vincolo CHECK non è rispettato' + (m[1] ? ' (' + m[1] + ')' : '') + ': il valore è fuori dai limiti consentiti.'; }],
    [/^FOREIGN KEY constraint failed/, function () { return 'Vincolo di chiave esterna violato: il valore non esiste nella tabella riferita, oppure la riga è ancora usata da altre tabelle.'; }],
    [/^foreign key mismatch - "(.+)" referencing "(.+)"/, function (m) { return 'Chiave esterna non valida: «' + m[1] + '» punta a «' + m[2] + '», ma le colonne riferite non sono PRIMARY KEY o UNIQUE.'; }],
    [/^table (.+) has (\d+) columns? but (\d+) values? were supplied$/, function (m) { return 'La tabella «' + m[1] + '» ha ' + m[2] + ' colonne ma hai indicato ' + m[3] + ' valori.'; }],
    [/^(\d+) values? for (\d+) columns?$/, function (m) { return 'Hai indicato ' + m[1] + ' valori per ' + m[2] + ' colonne: devono essere in numero uguale.'; }],
    [/^sub-select returns (\d+) columns? - expected (\d+)/, function (m) { return 'La sottoquery restituisce ' + m[1] + ' colonne, ma ne serve ' + m[2] + '.'; }],
    [/^misuse of aggregate(?: function)?:? ?(.*)$/, function (m) { return 'Funzione di aggregazione usata nel posto sbagliato' + (m[1] ? ' (' + m[1] + ')' : '') + ': nel WHERE non si possono usare COUNT, SUM, AVG..., si usa HAVING.'; }],
    [/^a GROUP BY clause is required before HAVING/, function () { return 'HAVING richiede un GROUP BY (o una funzione di aggregazione).'; }],
    [/^(\w+ )?ORDER BY term does not match any column/, function () { return 'Un elemento dell\'ORDER BY non corrisponde a nessuna colonna del risultato.'; }],
    [/^(\w+ )?GROUP BY term out of range/, function () { return 'Un numero nel GROUP BY non corrisponde a nessuna colonna.'; }],
    [/^no tables specified/, function () { return 'Manca la clausola FROM: indica da quale tabella leggere.'; }],
    [/^cannot start a transaction within a transaction/, function () { return 'C\'e\' già una transazione aperta: chiudila con COMMIT o ROLLBACK prima di iniziarne un\'altra.'; }],
    [/^cannot (commit|rollback) - no transaction is active/, function (m) { return 'Nessuna transazione aperta: ' + m[1].toUpperCase() + ' va usato dopo un BEGIN.'; }],
    [/^attempt to write a readonly database/, function () { return 'Questo database è in sola lettura: qui si possono eseguire solo interrogazioni (SELECT).'; }],
    [/^datatype mismatch/, function () { return 'Tipo di dato non compatibile con la colonna.'; }],
    [/^ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint/, function () { return 'La clausola ON CONFLICT deve indicare colonne che formano una PRIMARY KEY o un vincolo UNIQUE.'; }],
    [/^Cannot add a NOT NULL column with default value NULL/, function () { return 'Una colonna NOT NULL aggiunta con ALTER TABLE ha bisogno di un valore DEFAULT.'; }],
    [/^Cannot add a (UNIQUE|PRIMARY KEY) column/, function (m) { return 'Con ALTER TABLE ADD COLUMN non si può aggiungere una colonna ' + m[1] + ': SQLite richiede di ricostruire la tabella.'; }],
    [/^row value misused/, function () { return 'Valore di riga usato in modo non valido: controlla le parentesi.'; }],
    [/^too many (levels of trigger recursion|terms)/, function () { return 'Troppe ripetizioni o termini: controlla la ricorsione.'; }],
    [/^database (table )?is locked/, function () { return 'Il database è bloccato da un\'altra operazione.'; }],
    [/^cannot (DROP|drop) (.+)$/, function (m) { return 'Impossibile eliminare «' + m[2] + '».'; }],
    [/^no such savepoint: (.+)$/, function (m) { return 'Il punto di salvataggio «' + m[1] + '» non esiste.'; }],
    [/^integer overflow/, function () { return 'Numero troppo grande per un intero.'; }],
    [/^(.+) may not be modified$/, function (m) { return 'La tabella «' + m[1] + '» non si può modificare.'; }],
    [/^cannot modify (.+) because it is a view/, function (m) { return '«' + m[1] + '» è una vista: non si può modificare direttamente.'; }]
  ];

  /* Messaggio SQLite -> { it, originale }. Se non riconosciuto, it è generico. */
  function traduciErrore(msg) {
    var originale = String(msg && msg.message !== undefined ? msg.message : msg).replace(/^Error:\s*/, '');
    for (var i = 0; i < TRADUZIONI.length; i++) {
      var m = TRADUZIONI[i][0].exec(originale);
      if (m) return { it: TRADUZIONI[i][1](m), originale: originale };
    }
    return { it: 'Il motore SQL ha segnalato un errore che non so spiegare meglio: leggi il messaggio originale qui sotto.', originale: originale };
  }

  /* ------------------------------------------------------------------ esecuzione */

  function primaParola(sql) {
    var s = String(sql).replace(/^(?:\s+|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/, '');
    var m = /^[A-Za-z]+/.exec(s);
    return m ? m[0].toUpperCase() : '';
  }
  var COMANDI_DML = { INSERT: 1, UPDATE: 1, DELETE: 1, REPLACE: 1 };

  /* Esegue tutte le istruzioni di `sql`. Ritorna:
     { risultati: [{colonne, righe}], messaggi: [{sql, testo}], ultimo, errore, nIstruzioni }
     `ultimo` = ultimo risultato con colonne (anche a zero righe), o null.
     `errore` = null oppure { it, originale, istruzione } (le istruzioni precedenti restano eseguite). */
  function eseguiScript(db, sql) {
    var out = { risultati: [], messaggi: [], ultimo: null, errore: null, nIstruzioni: 0 };
    var k = 0, inCorso = false;
    try {
      var it = db.iterateStatements(String(sql));
      for (var st of it) {
        k++;
        inCorso = true;
        var testoSql = st.getSQL().replace(/^\s+/, '');
        var colonne = st.getColumnNames();
        if (colonne.length) {
          var righe = [];
          while (st.step()) righe.push(st.get());
          var ris = { colonne: colonne, righe: righe, sql: testoSql };
          out.risultati.push(ris);
          out.ultimo = ris;
        } else {
          st.step();
          var cmd = primaParola(testoSql);
          var n = COMANDI_DML[cmd] ? db.getRowsModified() : null;
          out.messaggi.push({
            sql: testoSql,
            testo: n === null ? 'Eseguito (' + (cmd || 'istruzione') + ').' :
              cmd + ': ' + n + (n === 1 ? ' riga interessata.' : ' righe interessate.')
          });
        }
        inCorso = false;
        out.nIstruzioni = k;
      }
    } catch (e) {
      var t = traduciErrore(e);
      t.istruzione = inCorso ? k : out.nIstruzioni + 1; // errore durante l'istruzione o gia' nella sua preparazione
      out.errore = t;
    }
    return out;
  }

  /* ------------------------------------------------------------------- confronto */

  function norma(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return Math.round(v * 1e6) / 1e6;
    if (typeof v === 'object' && v.length !== undefined) return 'blob:' + Array.prototype.join.call(v, ',');
    return v;
  }
  function chiaveRiga(r) { return JSON.stringify(r.map(norma)); }
  function etichetta(n, sing, plur) { return n + ' ' + (n === 1 ? sing : plur); }

  /* Confronta due risultati {colonne, righe}. I nomi delle colonne non contano.
     opz.ordinato: true = conta anche l'ordine delle righe. */
  function confronta(att, ott, opz) {
    if (!ott) return { ok: false, motivo: 'La tua istruzione non produce un risultato da confrontare (serve una SELECT).' };
    if (att.colonne.length !== ott.colonne.length) {
      return { ok: false, motivo: 'Il risultato ha ' + etichetta(ott.colonne.length, 'colonna', 'colonne') + ', ne servono ' + att.colonne.length + '.' };
    }
    if (att.righe.length !== ott.righe.length) {
      return { ok: false, motivo: 'Il risultato ha ' + etichetta(ott.righe.length, 'riga', 'righe') + ', ne servono ' + att.righe.length + '.' };
    }
    var a = att.righe.map(chiaveRiga), b = ott.righe.map(chiaveRiga);
    var ordinato = opz && opz.ordinato;
    if (!ordinato) { a.sort(); b.sort(); }
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        return { ok: false, motivo: ordinato && a.slice().sort().join('|') === b.slice().sort().join('|')
          ? 'Le righe sono giuste ma l\'ordine è diverso: controlla ORDER BY.'
          : 'Il numero di righe è giusto, ma i valori sono diversi.' };
      }
    }
    return { ok: true, motivo: '' };
  }

  /* Fotografia dello stato di un database: tabelle (colonne e righe), viste, indici, trigger. */
  function statoDb(db) {
    var stato = { tabelle: {}, altri: [] };
    var oggetti = db.exec("SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name");
    (oggetti.length ? oggetti[0].values : []).forEach(function (o) {
      if (o[0] !== 'table') { stato.altri.push(o[0] + ':' + o[1]); return; }
      var cols = db.exec('PRAGMA table_info("' + o[1].replace(/"/g, '""') + '")');
      var righe = db.exec('SELECT * FROM "' + o[1].replace(/"/g, '""') + '"');
      stato.tabelle[o[1]] = {
        colonne: (cols.length ? cols[0].values : []).map(function (c) { return [c[1], String(c[2]).toUpperCase(), c[3], c[5]].join('/'); }).join(','),
        righe: (righe.length ? righe[0].values : []).map(chiaveRiga).sort()
      };
    });
    stato.altri.sort();
    return stato;
  }

  function confrontaStati(att, ott) {
    var na = Object.keys(att.tabelle).sort(), no = Object.keys(ott.tabelle).sort();
    if (na.join() !== no.join()) return { ok: false, motivo: 'Le tabelle presenti non sono quelle attese (' + (no.join(', ') || 'nessuna') + ').' };
    if (att.altri.join() !== ott.altri.join()) return { ok: false, motivo: 'Mancano o sono di troppo viste, indici o trigger.' };
    for (var i = 0; i < na.length; i++) {
      var A = att.tabelle[na[i]], O = ott.tabelle[na[i]];
      if (A.colonne !== O.colonne) return { ok: false, motivo: 'La struttura della tabella «' + na[i] + '» (colonne, tipi, NOT NULL, chiave) è diversa da quella attesa.' };
      if (A.righe.length !== O.righe.length) return { ok: false, motivo: 'La tabella «' + na[i] + '» contiene ' + etichetta(O.righe.length, 'riga', 'righe') + ', ne servono ' + A.righe.length + '.' };
      if (A.righe.join('|') !== O.righe.join('|')) return { ok: false, motivo: 'I dati della tabella «' + na[i] + '» sono diversi da quelli attesi.' };
    }
    return { ok: true, motivo: '' };
  }

  /* Esegue lo script dello studente e la soluzione, ciascuno su un database nuovo, e li confronta.
     - la soluzione produce un risultato (SELECT, PRAGMA...): si confronta l'ultimo risultato;
     - altrimenti (INSERT, UPDATE, CREATE...): si confronta lo stato finale del database.
     L'ordine delle righe conta solo se la soluzione contiene ORDER BY. */
  function verifica(SQL, seed, sqlStudente, sqlSoluzione, opzioni) {
    var dbA = creaDb(SQL, seed, opzioni), dbS = creaDb(SQL, seed, opzioni);
    try {
      var rA = eseguiScript(dbA, sqlSoluzione);
      if (rA.errore) return { ok: false, motivo: 'La soluzione di riferimento non si esegue: ' + rA.errore.originale, interno: true };
      var rS = eseguiScript(dbS, sqlStudente);
      if (rS.errore) return { ok: false, motivo: 'Lo script contiene un errore.', errore: true };
      if (rA.ultimo) return confronta(rA.ultimo, rS.ultimo, { ordinato: /\border\s+by\b/i.test(sqlSoluzione) });
      return confrontaStati(statoDb(dbA), statoDb(dbS));
    } finally { dbA.close(); dbS.close(); }
  }

  /* ------------------------------------------------------------ impronte (verifica senza soluzione)
     Le pagine pubbliche non contengono la query di soluzione ma solo l'impronta del risultato atteso:
       risultato  {k:'r', c: colonne, n: righe, o: 1 se l'ordine conta, h: hash, s: hash delle righe ordinate (solo se o)}
       stato      {k:'s', t: {tabella: {c: hash colonne, n: righe, h: hash righe}}, a: hash di viste/indici/trigger}
     Le impronte si calcolano con scripts/impronte.js a partire da docente/soluzioni.json (non versionata). */
  function hash(str) { // cyrb53: non e' un segreto, serve solo a non rendere leggibile il risultato
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  function checkRisultato(ris, ordinato) {
    var righe = ris.righe.map(chiaveRiga), ord = righe.slice();
    if (!ordinato) { righe.sort(); ord = righe; }
    var c = { k: 'r', c: ris.colonne.length, n: ris.righe.length, o: ordinato ? 1 : 0, h: hash(righe.join('|')) };
    if (ordinato) c.s = hash(righe.slice().sort().join('|'));
    return c;
  }
  function checkStato(st) {
    var t = {};
    Object.keys(st.tabelle).sort().forEach(function (n) {
      var x = st.tabelle[n];
      t[n] = { c: hash(x.colonne), n: x.righe.length, h: hash(x.righe.join('|')) };
    });
    return { k: 's', t: t, a: hash(st.altri.join('|')) };
  }

  function calcolaCheck(SQL, seed, sqlSoluzione, opzioni) {
    var db = creaDb(SQL, seed, opzioni);
    try {
      var rA = eseguiScript(db, sqlSoluzione);
      if (rA.errore) throw new Error('La soluzione non si esegue: ' + rA.errore.originale);
      return rA.ultimo ? checkRisultato(rA.ultimo, /\border\s+by\b/i.test(sqlSoluzione)) : checkStato(statoDb(db));
    } finally { db.close(); }
  }

  function verificaCheck(SQL, seed, sqlStudente, check, opzioni) {
    var db = creaDb(SQL, seed, opzioni);
    try {
      var rS = eseguiScript(db, sqlStudente);
      if (rS.errore) return { ok: false, motivo: 'Lo script contiene un errore.', errore: true };
      if (check.k === 'r') {
        var u = rS.ultimo;
        if (!u) return { ok: false, motivo: 'La tua istruzione non produce un risultato da confrontare (serve una SELECT).' };
        if (u.colonne.length !== check.c) return { ok: false, motivo: 'Il risultato ha ' + etichetta(u.colonne.length, 'colonna', 'colonne') + ', ne servono ' + check.c + '.' };
        if (u.righe.length !== check.n) return { ok: false, motivo: 'Il risultato ha ' + etichetta(u.righe.length, 'riga', 'righe') + ', ne servono ' + check.n + '.' };
        var m = checkRisultato(u, !!check.o);
        if (m.h === check.h) return { ok: true, motivo: '' };
        return { ok: false, motivo: check.o && m.s === check.s
          ? 'Le righe sono giuste ma l\'ordine è diverso: controlla ORDER BY.'
          : 'Il numero di righe è giusto, ma i valori sono diversi.' };
      }
      var st = checkStato(statoDb(db)), na = Object.keys(st.t), no = Object.keys(check.t);
      if (na.join() !== no.join()) return { ok: false, motivo: 'Le tabelle presenti non sono quelle attese (' + (no.join(', ') || 'nessuna') + ').' };
      if (st.a !== check.a) return { ok: false, motivo: 'Mancano o sono di troppo viste, indici o trigger.' };
      for (var i = 0; i < na.length; i++) {
        var A = st.t[na[i]], O = check.t[na[i]];
        if (A.c !== O.c) return { ok: false, motivo: 'La struttura della tabella «' + na[i] + '» (colonne, tipi, NOT NULL, chiave) è diversa da quella attesa.' };
        if (A.n !== O.n) return { ok: false, motivo: 'La tabella «' + na[i] + '» contiene ' + etichetta(A.n, 'riga', 'righe') + ', ne servono ' + O.n + '.' };
        if (A.h !== O.h) return { ok: false, motivo: 'I dati della tabella «' + na[i] + '» sono diversi da quelli attesi.' };
      }
      return { ok: true, motivo: '' };
    } finally { db.close(); }
  }

  /* Tabelle e colonne di un database, per il pannello schema:
     [{ nome, colonne: [{ nome, tipo, pk, fk: 'tabella'|null, notnull }] }] */
  function schemaDi(db) {
    var r = db.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type DESC, name");
    var nomi = r.length ? r[0].values.map(function (v) { return v[0]; }) : [];
    return nomi.map(function (n) {
      var q = '"' + n.replace(/"/g, '""') + '"';
      var cols = db.exec('PRAGMA table_info(' + q + ')');
      var fks = db.exec('PRAGMA foreign_key_list(' + q + ')');
      var fkDi = {};
      (fks.length ? fks[0].values : []).forEach(function (f) { fkDi[f[3]] = f[2]; });
      return {
        nome: n,
        colonne: (cols.length ? cols[0].values : []).map(function (c) {
          return { nome: c[1], tipo: c[2] || '', notnull: !!c[3], pk: c[5] > 0, fk: fkDi[c[1]] || null };
        })
      };
    });
  }

  var Nucleo = {
    versioneSqlJs: SQLJS_VERSIONE, caricaMotore: caricaMotore, impostaMotore: impostaMotore, creaDb: creaDb,
    eseguiScript: eseguiScript, traduciErrore: traduciErrore, confronta: confronta, verifica: verifica, calcolaCheck: calcolaCheck, verificaCheck: verificaCheck,
    schemaDi: schemaDi, statoDb: statoDb
  };
  radice.SqlRunnerCore = Nucleo;
  if (typeof module !== 'undefined' && module.exports) module.exports = Nucleo;

  /* ====================================================================== componenti */

  var React = radice.React;
  if (!React || typeof document === 'undefined') return; // Node o React assente: solo il nucleo

  var h = React.createElement;
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;

  function cls() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function salvaStato(id, v) { if (id && radice.UI && radice.UI.salva) radice.UI.salva('sql:' + id, v); }
  function caricaStato(id, v) { return id && radice.UI && radice.UI.carica ? radice.UI.carica('sql:' + id, v) : v; }

  /* Stili: solo token del tema (con valori di riserva uguali ai token). */
  var CSS = [
    '.sqlr{margin:.7rem 0 0;border:1px solid var(--border,#4a3f33);border-radius:10px;background:var(--bg-card,#1e1a15);overflow:hidden;min-width:0}',
    '.sqlr-head{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap;padding:.3rem .8rem;background:var(--bg-light,#29231d);border-bottom:1px solid var(--border,#4a3f33);font-family:var(--f-mono,monospace);font-size:var(--fs-xs,13px);color:var(--text-muted,#b0a28b)}',
    '.sqlr-main{display:grid;grid-template-columns:minmax(0,1fr);gap:0}',
    '.sqlr-main.con-schema{grid-template-columns:minmax(0,1fr) minmax(0,15rem)}',
    '@media (max-width:900px){.sqlr-main.con-schema{grid-template-columns:minmax(0,1fr)}}',
    '.sqlr-editor{display:block;width:100%;box-sizing:border-box;margin:0;padding:.7rem .9rem;border:0;border-bottom:1px solid var(--border,#4a3f33);background:#0e0c0a;color:var(--text,#f4eee3);font-family:var(--f-mono,monospace);font-size:var(--fs-sm,14px);line-height:1.55;resize:vertical;tab-size:2;white-space:pre;overflow:auto}',
    '.sqlr-editor[readonly]{color:var(--text-dim,#d2c8b8)}',
    '.sqlr-bar{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;padding:.5rem .8rem;background:var(--bg-light,#29231d);border-bottom:1px solid var(--border,#4a3f33)}',
    '.sqlr-bar .sqlr-sugg{margin-left:auto;font-size:var(--fs-xs,13px);color:var(--text-muted,#b0a28b)}',
    '.sqlr-schema{padding:.6rem .8rem;border-left:1px solid var(--border,#4a3f33);background:var(--bg,#15120f);max-height:22rem;overflow:auto;min-width:0}',
    '@media (max-width:900px){.sqlr-schema{border-left:0;border-top:1px solid var(--border,#4a3f33);max-height:14rem}}',
    '.sqlr-schema h4{margin:0 0 .4rem;font-size:var(--fs-sm,14px);color:var(--accent-alt,#f0c169)}',
    '.sqlr-schema ul{list-style:none;margin:0;padding:0}',
    '.sqlr-schema li{font-family:var(--f-mono,monospace);font-size:var(--fs-xs,13px);color:var(--text-dim,#d2c8b8);padding:.2rem 0;overflow-wrap:anywhere;line-height:1.4}',
    '.sqlr-schema li b{color:var(--text,#f4eee3)}',
    '.sqlr-schema li u{text-decoration-thickness:2px}',
    '.sqlr-schema .legenda{margin-top:.5rem;font-size:var(--fs-xs,13px);color:var(--text-muted,#b0a28b);font-family:var(--f-text,sans-serif)}',
    '.sqlr-out{padding:.7rem .8rem;min-width:0}',
    '.sqlr-out:empty{display:none}',
    '.sqlr-msg{font-family:var(--f-mono,monospace);font-size:var(--fs-xs,13px);color:var(--text-dim,#d2c8b8);margin:.2rem 0}',
    '.sqlr-msg.ok::before{content:"\\2713  ";color:var(--success-t,#8ccb78)}',
    '.sqlr-cap{font-size:var(--fs-xs,13px);color:var(--text-muted,#b0a28b);margin:.5rem 0 .25rem}',
    '.sqlr-scroll{overflow-x:auto;max-width:100%;border:1px solid var(--border,#4a3f33);border-radius:8px}',
    '.sqlr-table{border-collapse:collapse;width:100%;font-size:var(--fs-sm,14px)}',
    '.sqlr-table th,.sqlr-table td{border:1px solid var(--border,#4a3f33);padding:.25em .6em;text-align:left;vertical-align:top;font-family:var(--f-mono,monospace);white-space:nowrap}',
    '.sqlr-table th{background:var(--bg-light,#29231d);color:var(--accent-alt,#f0c169);font-weight:700;position:sticky;top:0}',
    '.sqlr-table td{color:var(--text,#f4eee3)}',
    '.sqlr-table td.num{text-align:right}',
    '.sqlr-table td.null{color:var(--text-muted,#b0a28b);font-style:italic}',
    '.sqlr-table td.vuota{color:var(--text-muted,#b0a28b)}',
    '.sqlr-table th.rn,.sqlr-table td.rn{color:var(--text-muted,#b0a28b);text-align:right;width:1%}',
    '.sqlr-box{border-radius:0 8px 8px 0;border:1px solid color-mix(in srgb,var(--c) 40%,transparent);border-left:5px solid var(--c);background:color-mix(in srgb,var(--c) 12%,var(--bg,#15120f));padding:.5rem .9rem;margin:.5rem 0 0;color:var(--text-dim,#d2c8b8);font-size:var(--fs-sm,14px)}',
    '.sqlr-box strong{display:block;color:var(--ct);text-transform:uppercase;letter-spacing:.05em;font-size:var(--fs-xs,13px);margin-bottom:.2em}',
    '.sqlr-box code{font-family:var(--f-mono,monospace);font-size:var(--fs-xs,13px);color:var(--text,#f4eee3);overflow-wrap:anywhere}',
    '.sqlr-box.err{--c:var(--danger,#e0563a);--ct:var(--danger-t,#f58468)}',
    '.sqlr-box.ok{--c:var(--success,#6fae5c);--ct:var(--success-t,#8ccb78)}',
    '.sqlr-box.no{--c:var(--warn,#d9a441);--ct:var(--warn-t,#e8b85a)}',
    '.sqlr-box.info{--c:var(--info,#4e93b8);--ct:var(--info-t,#78b8da)}',
    '.sqlr-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;cursor:pointer;min-height:44px;min-width:44px;padding:.4em 1em;border-radius:8px;font-weight:600;font-size:var(--fs-sm,14px);background:var(--bg-light,#29231d);border:1px solid var(--border,#4a3f33);color:var(--text,#f4eee3);font-family:var(--f-text,sans-serif)}',
    '.sqlr-btn:hover:not(:disabled){border-color:var(--info,#4e93b8)}',
    '.sqlr-btn:disabled{opacity:.55;cursor:not-allowed}',
    '.sqlr-btn.primary{background:var(--accent,#d9a441);border-color:var(--accent,#d9a441);color:var(--on-accent,#15120f)}',
    '.sqlr-btn.ghost{background:transparent;color:var(--text-dim,#d2c8b8)}',
    '.sqlr-btn[aria-pressed="true"]{border-color:var(--info-t,#78b8da);color:var(--info-t,#78b8da)}',
    '.sqlr-es{margin:.7rem 0 0;border:1px solid var(--border,#4a3f33);border-left:5px solid var(--accent,#d9a441);border-radius:0 10px 10px 0;background:var(--bg-card,#1e1a15);padding:.6rem .9rem}',
    '.sqlr-es-t{display:flex;gap:.6rem;align-items:baseline;flex-wrap:wrap;font-weight:700;color:var(--accent-alt,#f0c169);font-size:var(--fs-sm,14px);text-transform:uppercase;letter-spacing:.05em}',
    '.sqlr-es-testo{color:var(--text,#f4eee3);font-size:var(--fs-body,16px);margin:.3rem 0 0}',
    '.sqlr-es details{margin:.4rem 0 0}',
    '.sqlr-es summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--info-t,#78b8da);font-size:var(--fs-sm,14px);font-weight:600}',
    '.sqlr-es pre{margin:.2rem 0 .4rem;padding:.6rem .8rem;background:#0e0c0a;border:1px solid var(--border,#4a3f33);border-radius:8px;font-family:var(--f-mono,monospace);font-size:var(--fs-sm,14px);color:var(--text,#f4eee3);overflow-x:auto}',
    '.sqlr-es .hint{color:var(--text-dim,#d2c8b8);font-size:var(--fs-sm,14px);margin:.2rem 0 .4rem}',
    '.sqlr-diff{margin:.7rem 0 0;border:1px solid var(--info,#4e93b8);border-radius:10px;background:color-mix(in srgb,var(--info,#4e93b8) 10%,var(--bg,#15120f));overflow:hidden}',
    '.sqlr-diff-h{display:flex;align-items:center;gap:.5rem;padding:.35rem .9rem;background:color-mix(in srgb,var(--info,#4e93b8) 22%,var(--bg,#15120f));color:var(--info-t,#78b8da);font-weight:700;font-size:var(--fs-sm,14px)}',
    '.sqlr-diff-c{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem;padding:.6rem .9rem}',
    '@media (max-width:700px){.sqlr-diff-c{grid-template-columns:minmax(0,1fr)}}',
    '.sqlr-diff h4{margin:0 0 .25rem;font-size:var(--fs-xs,13px);text-transform:uppercase;letter-spacing:.06em;color:var(--text-muted,#b0a28b)}',
    '.sqlr-diff pre{margin:0;padding:.5rem .7rem;background:#0e0c0a;border:1px solid var(--border,#4a3f33);border-radius:8px;font-family:var(--f-mono,monospace);font-size:var(--fs-xs,13px);color:var(--text,#f4eee3);overflow-x:auto;white-space:pre}',
    '.sqlr-diff-n{padding:0 .9rem .6rem;color:var(--text-dim,#d2c8b8);font-size:var(--fs-sm,14px)}'
  ].join('\n');

  if (!document.getElementById('sqlr-stile')) {
    var tag = document.createElement('style');
    tag.id = 'sqlr-stile';
    tag.textContent = CSS;
    document.head.appendChild(tag);
  }

  /* Motore + database in un hook: { stato: 'caricamento'|'pronto'|'errore', db(), ricrea(), versione } */
  function useDatabase(seed, opzioni) {
    var st = useState({ stato: 'caricamento', versione: 0, errore: '' });
    var s = st[0], setS = st[1];
    var dbRef = useRef(null), SQLRef = useRef(null);
    var seedKey = typeof seed === 'string' ? seed : JSON.stringify(seed);
    var qo = !!(opzioni && opzioni.queryOnly);

    function apri() {
      if (dbRef.current) { try { dbRef.current.close(); } catch (e) { /* già chiuso */ } }
      dbRef.current = creaDb(SQLRef.current, seed, { queryOnly: qo });
    }
    useEffect(function () {
      var vivo = true;
      caricaMotore().then(function (SQL) {
        if (!vivo) return;
        SQLRef.current = SQL;
        try { apri(); setS({ stato: 'pronto', versione: 1, errore: '' }); }
        catch (e) { setS({ stato: 'errore', versione: 0, errore: e.message }); }
      }, function (e) { if (vivo) setS({ stato: 'errore', versione: 0, errore: e.message }); });
      return function () {
        vivo = false;
        if (dbRef.current) { try { dbRef.current.close(); } catch (e) { /* già chiuso */ } dbRef.current = null; }
      };
    }, [seedKey, qo]);

    return {
      stato: s.stato, errore: s.errore, versione: s.versione,
      db: function () { return dbRef.current; },
      SQL: function () { return SQLRef.current; },
      ricrea: function () { apri(); setS(function (x) { return { stato: x.stato, errore: x.errore, versione: x.versione + 1 }; }); },
      cambiato: function () { setS(function (x) { return { stato: x.stato, errore: x.errore, versione: x.versione + 1 }; }); }
    };
  }

  function formatta(v) {
    if (v === null || v === undefined) return { t: 'NULL', c: 'null' };
    if (typeof v === 'number') return { t: String(v), c: 'num' };
    if (typeof v === 'object' && v.length !== undefined) return { t: '[BLOB ' + v.length + ' byte]', c: 'vuota' };
    if (v === '') return { t: '""', c: 'vuota' };
    return { t: String(v), c: '' };
  }

  function TabellaRisultato(p) {
    var max = p.maxRows, tot = p.ris.righe.length, mostrate = p.ris.righe.slice(0, max);
    return h('div', null,
      h('div', { className: 'sqlr-cap', role: 'status' },
        tot + (tot === 1 ? ' riga' : ' righe') + (tot > max ? ' (mostrate le prime ' + max + ')' : '') +
        ' · ' + p.ris.colonne.length + (p.ris.colonne.length === 1 ? ' colonna' : ' colonne')),
      h('div', { className: 'sqlr-scroll', tabIndex: 0, role: 'region', 'aria-label': 'Risultato della query' },
        h('table', { className: 'sqlr-table' },
          h('thead', null, h('tr', null, p.ris.colonne.map(function (c, i) { return h('th', { key: i, scope: 'col' }, c); }))),
          h('tbody', null, tot === 0
            ? h('tr', null, h('td', { colSpan: p.ris.colonne.length, className: 'vuota' }, 'Nessuna riga.'))
            : mostrate.map(function (r, i) {
              return h('tr', { key: i }, r.map(function (v, j) { var f = formatta(v); return h('td', { key: j, className: f.c }, f.t); }));
            })))));
  }

  /* Pannello schema: tabelle e colonne, PK sottolineata, FK in corsivo (notazione del corso). */
  function ElencoSchema(p) {
    var tabelle;
    try { tabelle = schemaDi(p.db); } catch (e) { tabelle = []; }
    return h('aside', { className: 'sqlr-schema', 'aria-label': 'Schema del database' },
      h('h4', null, 'Schema'),
      tabelle.length === 0 ? h('p', { className: 'legenda' }, 'Nessuna tabella: il database è vuoto.') :
        h('ul', null, tabelle.map(function (t) {
          return h('li', { key: t.nome },
            h('b', null, t.nome), '(',
            t.colonne.map(function (c, i) {
              var el = c.pk ? h('u', { title: 'Chiave primaria' }, c.nome) : c.fk ? h('i', { title: 'Chiave esterna verso ' + c.fk }, c.nome) : c.nome;
              return h(React.Fragment, { key: i }, i ? ', ' : '', h('span', { title: c.tipo || undefined }, el));
            }), ')');
        })),
      h('p', { className: 'legenda' }, h('u', null, 'sottolineato'), ' = chiave primaria, ', h('i', null, 'corsivo'), ' = chiave esterna.'));
  }

  /* SchemaPanel{db}: db = nome del seed (apre un database proprio) */
  function SchemaPanel(p) {
    var d = useDatabase(p.db || 'vuoto');
    if (d.stato === 'caricamento') return h('div', { className: 'sqlr-schema' }, 'Caricamento…');
    if (d.stato === 'errore') return h('div', { className: 'sqlr-box err' }, h('strong', null, 'Errore'), d.errore);
    return h(ElencoSchema, { db: d.db(), versione: d.versione });
  }

  /* SqlRunner: editor + Esegui (Ctrl+Invio) + Ripristina + risultati + confronto con il risultato atteso (impronta, mai la query). */
  function SqlRunner(p) {
    var maxRows = p.maxRows || 50;
    var d = useDatabase(p.db || 'suonami', { queryOnly: p.queryOnly });
    var iniziale = p.sql || '';
    var t = useState(function () { return caricaStato(p.id, iniziale); }), testo = t[0], setTesto = t[1];
    var r = useState(null), res = r[0], setRes = r[1];
    var v = useState(null), verdetto = v[0], setVerdetto = v[1];
    var sc = useState(!!p.showSchema), schemaOn = sc[0], setSchemaOn = sc[1];
    var taRef = useRef(null);
    var righeTesto = Math.min(14, Math.max(3, String(testo).split('\n').length));

    function esegui() {
      if (d.stato !== 'pronto' || !d.db()) return;
      if (!String(testo).trim()) { setRes({ vuoto: true }); setVerdetto(null); return; }
      var out = eseguiScript(d.db(), testo);
      setRes(out);
      d.cambiato();
      if (p.check && !out.errore) {
        try { setVerdetto(verificaCheck(d.SQL(), p.db || 'suonami', testo, p.check, { queryOnly: false })); }
        catch (e) { setVerdetto({ ok: false, motivo: e.message }); }
      } else setVerdetto(null);
    }
    function ripristina() { d.ricrea(); setRes(null); setVerdetto(null); }
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); esegui(); }
    }
    function cambia(e) { setTesto(e.target.value); salvaStato(p.id, e.target.value); }
    function testoIniziale() { setTesto(iniziale); salvaStato(p.id, iniziale); setRes(null); setVerdetto(null); }

    var corpo;
    if (d.stato === 'caricamento') corpo = h('div', { className: 'sqlr-out', role: 'status' }, 'Caricamento del motore SQL…');
    else if (d.stato === 'errore') corpo = h('div', { className: 'sqlr-out' },
      h('div', { className: 'sqlr-box err', role: 'alert' }, h('strong', null, 'Motore SQL non disponibile'),
        'Non riesco a caricare l\'esecutore (serve la connessione a internet la prima volta). ',
        h('code', null, d.errore)));
    else corpo = null;

    var uscita = [];
    if (res && res.vuoto) uscita.push(h('div', { key: 'v', className: 'sqlr-box info' }, h('strong', null, 'Nessuna istruzione'), 'Scrivi una query nell\'editor e premi Esegui.'));
    if (res && !res.vuoto) {
      res.messaggi.forEach(function (m, i) { uscita.push(h('div', { key: 'm' + i, className: 'sqlr-msg ok' }, m.testo)); });
      res.risultati.forEach(function (x, i) {
        uscita.push(h(TabellaRisultato, { key: 'r' + i, ris: x, maxRows: maxRows }));
      });
      if (res.errore) uscita.push(h('div', { key: 'e', className: 'sqlr-box err', role: 'alert' },
        h('strong', null, 'Errore SQL' + (res.nIstruzioni > 1 || res.messaggi.length + res.risultati.length > 0 ? ' (istruzione ' + res.errore.istruzione + ')' : '')),
        h('div', null, res.errore.it),
        h('div', { style: { marginTop: '.3rem' } }, 'Messaggio originale: ', h('code', null, res.errore.originale))));
      if (!res.errore && !res.messaggi.length && !res.risultati.length) uscita.push(h('div', { key: 'n', className: 'sqlr-box info' }, h('strong', null, 'Nessun risultato'), 'L\'istruzione non ha prodotto righe.'));
    }
    if (verdetto && !verdetto.errore) {
      uscita.push(verdetto.ok
        ? h('div', { key: 'ok', className: 'sqlr-box ok', role: 'status' }, h('strong', null, '✓ Corretto'), 'Il risultato coincide con quello atteso.')
        : h('div', { key: 'no', className: 'sqlr-box no', role: 'status' }, h('strong', null, '≠ Diverso dal risultato atteso'), verdetto.motivo + (verdetto.interno ? '' : ' Rivedi la query e riprova.')));
    }

    return h('div', { className: 'sqlr' },
      h('div', { className: 'sqlr-head' }, h('span', null, p.title || 'SQL'), h('span', null, 'SQLite · database «' + (p.db || 'suonami') + '»')),
      h('div', { className: cls('sqlr-main', schemaOn && d.stato === 'pronto' && 'con-schema') },
        h('div', { style: { minWidth: 0 } },
          h('textarea', {
            ref: taRef, className: 'sqlr-editor', value: testo, onChange: cambia, onKeyDown: onKey,
            readOnly: !!p.readOnly, spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off', rows: righeTesto,
            style: p.height ? { minHeight: p.height } : undefined,
            'aria-label': p.title ? 'Editor SQL: ' + p.title : 'Editor SQL'
          }),
          h('div', { className: 'sqlr-bar' },
            h('button', { className: 'sqlr-btn primary', onClick: esegui, disabled: d.stato !== 'pronto', title: 'Esegui (Ctrl+Invio)' }, '▶ Esegui'),
            h('button', { className: 'sqlr-btn', onClick: ripristina, disabled: d.stato !== 'pronto', title: 'Ricrea il database dai dati iniziali' }, 'Ripristina database'),
            !p.readOnly && testo !== iniziale ? h('button', { className: 'sqlr-btn ghost', onClick: testoIniziale }, 'Testo iniziale') : null,
            h('button', { className: 'sqlr-btn ghost', onClick: function () { setSchemaOn(!schemaOn); }, 'aria-pressed': schemaOn }, 'Schema'),
            h('span', { className: 'sqlr-sugg' }, 'Ctrl+Invio per eseguire')),
          corpo,
          h('div', { className: 'sqlr-out', 'aria-live': 'polite' }, uscita)),
        schemaOn && d.stato === 'pronto' ? h(ElencoSchema, { db: d.db(), versione: d.versione }) : null));
  }

  /* MySQLDiff{sqlite, mysql, note}: unico modo di mostrare differenze di dialetto. */
  function MySQLDiff(p) {
    return h('aside', { className: 'sqlr-diff', 'aria-label': 'Differenze MySQL' },
      h('div', { className: 'sqlr-diff-h' }, h('span', { 'aria-hidden': true }, '⇄'), 'Differenze MySQL'),
      h('div', { className: 'sqlr-diff-c' },
        h('div', null, h('h4', null, 'SQLite'), h('pre', null, p.sqlite)),
        h('div', null, h('h4', null, 'MySQL'), h('pre', null, p.mysql))),
      p.note ? h('div', { className: 'sqlr-diff-n' }, p.note) : null);
  }

  /* SqlExercise{n, text, db, check, hints[], sql, id}: consegna + suggerimenti + esecutore con
     confronto. La soluzione non e' nella pagina: sta in docente/ (vedi CONVENZIONI.md). */
  function SqlExercise(p) {
    var hints = p.hints || [];
    return h('section', { className: 'sqlr-es', 'aria-label': 'Esercizio' + (p.n ? ' ' + p.n : '') },
      h('div', { className: 'sqlr-es-t' }, h('span', null, 'Esercizio' + (p.n ? ' ' + p.n : '')), p.title ? h('span', null, p.title) : null),
      h('p', { className: 'sqlr-es-testo' }, p.text),
      hints.map(function (t, i) {
        return h('details', { key: i }, h('summary', null, 'Suggerimento ' + (hints.length > 1 ? (i + 1) : '')), h('p', { className: 'hint' }, t));
      }),
      h(SqlRunner, { db: p.db || 'suonami', sql: p.sql || '', check: p.check, id: p.id, maxRows: p.maxRows, showSchema: p.showSchema, title: p.title }),
      p.check ? h('p', { className: 'hint' }, 'Il controllo guarda il risultato: puoi scrivere la query in un altro modo.') : null);
  }

  var comp = { SqlRunner: SqlRunner, SchemaPanel: SchemaPanel, MySQLDiff: MySQLDiff, SqlExercise: SqlExercise };
  radice.SqlUI = comp;
  radice.UI = radice.UI || {};
  Object.keys(comp).forEach(function (k) { radice.UI[k] = comp[k]; });
})(typeof window !== 'undefined' ? window : globalThis);
