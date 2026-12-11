/* ==========================================================================
   deck.js — guscio della presentazione + componenti condivisi (JS puro, niente JSX).
   File canonico in dbms/assets/: sql/assets/deck.js è una copia scritta da scripts/sync-kit.js.
   Richiede React 18 e ReactDOM 18 già caricati (window.React, window.ReactDOM).
   Funziona anche aperto da file://.

   API
     Deck.mount(slides, opzioni)     monta la presentazione in #root
     Deck.imposta({prefisso, corso}) per le pagine che non usano mount (esercizi, simulazioni)
     window.UI                       componenti riusabili (anche nelle pagine singole)
     UI.render(elemento, selettore)  monta una pagina singola (esercizi, simulazioni)
     UI.salva(chiave, v) / UI.carica(chiave, predefinito)   localStorage sicuro (try/catch)

   Slide: { sezione, titolo, contenuto, note, copertina?, senzaTitolo?, sottotitolo? }
     - contenuto: funzione () => elemento React (può usare hook: è montata come componente)
     - titolo: se presente, il guscio disegna <h2 class="slide-title"> sopra il contenuto
     - copertina: true -> slide di apertura standard (numero, nome, sottotitolo); se c'è
       anche `contenuto`, viene aggiunto sotto
     - note: stringa oppure array di paragrafi (pannello con il tasto N). Obbligatorie su ogni slide.
   Opzioni: { modulo, nome, sottotitolo, indice: '../index.html',
              corso: 'dbms' | 'sql'   (default 'dbms'),
              prefisso: 'dbms:'       (prefisso del localStorage; default corso + ':') }

   DOM per la modalità revisione (scripts/revisione.js, solo da file://): la sezione della slide
   ha classi `slide slide-content slide-enter`, il contatore `count counter`, le note stanno in
   `aside.notes-panel` con un <p> per paragrafo.

   Componenti (window.UI, props in inglese, testi in italiano)
     Ereditati: Box Glow Chip Grid Card Btn Field Table Flow CompareTwo ActivityBadge Kbd Steps Code
     Basi di dati: Quiz CommandBox Esercizio DataTable Dict FD Algebra Traccia
   I componenti E/R (ER, Rel) stanno in er.js; quelli SQL (SqlRunner...) in sqlrunner.js.
   ========================================================================== */
(function () {
  'use strict';
  var React = window.React, ReactDOM = window.ReactDOM;
  var h = React.createElement;
  // Marchio DBcampus: percorso di assets/brand/ da link.js (o, in mancanza, da dove sta questo script).
  var BRAND = (window.LINK && window.LINK.brand) || ((document.currentScript && document.currentScript.src || '').replace(/[^\/]*(\?.*)?$/, '') + 'brand/');
  var DBCAMPUS = (window.LINK && window.LINK.schemio && window.LINK.schemio.home) || 'https://dbcampus.com/';
  function ParteDi(p) {   // «parte di DBcampus»: simbolo (variante scura, il tema è scuro) + testo, link al sito
    return h('a', { className: 'parte-di' + (p && p.className ? ' ' + p.className : ''), href: DBCAMPUS, target: '_blank', rel: 'noopener',
        title: 'DBcampus: editor E/R, schema logico e SQL', 'aria-label': 'Parte di DBcampus' },
      h('img', { src: BRAND + 'mark-dark.svg', alt: '', width: 20, height: 20 }),
      (p && p.solo) ? null : h('span', null, 'Parte di ', h('b', null, 'DBcampus')));
  }
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useLayoutEffect = React.useLayoutEffect;

  /* ------------------------------------------------------------- utilità */

  var PREFISSO = 'dbms:';
  var CORSO = 'dbms';
  function imposta(o) {
    o = o || {};
    if (o.corso) { CORSO = o.corso; PREFISSO = o.corso + ':'; }
    if (o.prefisso) PREFISSO = o.prefisso;
  }
  function salva(chiave, valore) { try { localStorage.setItem(PREFISSO + chiave, JSON.stringify(valore)); } catch (e) { /* storage non disponibile */ } }
  function carica(chiave, predefinito) {
    try {
      var v = localStorage.getItem(PREFISSO + chiave);
      return v === null ? predefinito : JSON.parse(v);
    } catch (e) { return predefinito; }
  }
  function cls() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function fermaClick(e) { e.stopPropagation(); }

  /* Registro dei "passi" interni a una slide (righe di codice, stepper): le frecce/spazio
     li avanzano prima di cambiare slide. Ogni handler: { avanti(): bool, indietro(): bool }. */
  var gestoriPassi = [];
  function usaPassi(gestore) {
    useEffect(function () {
      gestoriPassi.push(gestore);
      return function () { var i = gestoriPassi.indexOf(gestore); if (i >= 0) gestoriPassi.splice(i, 1); };
    }, [gestore]);
  }
  function consumaPasso(verso) {
    for (var i = 0; i < gestoriPassi.length; i++) if (gestoriPassi[i][verso]()) return true;
    return false;
  }

  /* ------------------------------------------------------------ componenti */

  // <Box type="info|warn|danger|tip|success" title="...">  (il tipo si legge anche dal simbolo)
  var SIMBOLO_BOX = { info: ['ℹ', 'Informazione'], warn: ['⚠', 'Attenzione'], danger: ['✖', 'Pericolo'], tip: ['★', 'Suggerimento'], success: ['✔', 'Corretto'] };
  function Box(p) {
    var tipo = p.type || 'info', sim = SIMBOLO_BOX[tipo] || SIMBOLO_BOX.info;
    return h('div', { className: cls('box', tipo !== 'info' ? tipo : '', p.className) },
      h('div', { className: 'box-title' }, h('span', { className: 'box-ic', 'aria-hidden': true }, sim[0]), h('span', { className: 'sr-only' }, sim[1] + ': '), p.title || null),
      h('div', { className: 'box-body' }, p.children));
  }
  function Glow(p) { return h('div', { className: cls('glow', p.className) }, h('div', null, p.children)); }
  // <Chip color="info|success|danger|warn|purple">testo</Chip>
  function Chip(p) { return h('span', { className: cls('chip', p.color, p.className) }, p.children); }
  // <Grid cols={3} min="..."> figli in colonne (su smartphone una colonna sola; keep2 le mantiene a 2)
  function Grid(p) {
    var st = Object.assign({ '--cols': p.cols || 2 }, p.gap ? { gap: p.gap } : null, p.style);
    return h('div', { className: cls('grid', p.stretch && 'stretch', p.keep2 && 'keep2', p.className), style: st }, p.children);
  }
  function Card(p) { return h('div', { className: cls('card', p.tone && 'top-' + p.tone, p.light && 'light', p.className), style: p.style }, p.children); }
  function Btn(p) {
    var q = Object.assign({}, p, { className: cls('btn', p.variant, p.small && 'sm', p.className), type: p.type || 'button' });
    delete q.variant; delete q.small;
    return h('button', q, p.children);
  }
  // <Field label="Chiave"><input className="input" .../></Field>
  function Field(p) {
    return h('div', { className: cls('field', p.className), style: p.style },
      p.label ? h('label', { htmlFor: p.htmlFor }, p.label) : null, p.children);
  }
  function Kbd(p) { return h('kbd', null, p.children); }

  // <Table head={['A','B']} rows={[[1,2]]} mono center hlRow={0} />
  function Table(p) {
    return h('div', { className: 'scrollx' },
      h('table', { className: cls('table', p.mono && 'mono', p.center && 'center') },
        p.head ? h('thead', null, h('tr', null, p.head.map(function (c, i) { return h('th', { key: i }, c); }))) : null,
        h('tbody', null, (p.rows || []).map(function (r, i) {
          return h('tr', { key: i, className: p.hlRow === i ? 'hl-row' : '' }, r.map(function (c, j) { return h('td', { key: j }, c); }));
        }))));
  }

  // <Flow steps={[{icon,label,sub,color}]} /> catena di blocchi con frecce
  function Flow(p) {
    var out = [];
    p.steps.forEach(function (s, i) {
      out.push(h('div', { key: 'f' + i, className: 'flow-item', style: s.color ? { borderTopColor: s.color } : null },
        s.icon ? h('span', { className: 'ic', 'aria-hidden': true }, s.icon) : null,
        h('b', null, s.label), s.sub ? h('span', { className: 's' }, s.sub) : null));
      if (i < p.steps.length - 1) out.push(h('div', { key: 'a' + i, className: 'flow-arrow', 'aria-hidden': true }, '→'));
    });
    return h('div', { className: 'flow' }, out);
  }

  // <CompareTwo left={{title,icon,color,points:[]}} right={...} />
  function CompareTwo(p) {
    return h('div', { className: 'compare' }, [p.left, p.right].map(function (c, i) {
      return h('div', { key: i, className: 'card', style: { borderTop: '4px solid ' + (c.color || 'var(--accent)') } },
        h('div', { className: 'ct', style: { color: (c.color || 'var(--accent)').replace(/var\(--(success|danger|info|warn|purple)\)/, 'var(--$1-t)') } }, (c.icon ? c.icon + ' ' : '') + c.title),
        h('ul', null, c.points.map(function (t, j) { return h('li', { key: j }, t); })));
    }));
  }

  // <ActivityBadge href="../simulazione.html" label="Apri la simulazione" icon="..." />
  function ActivityBadge(p) {
    return h('a', { href: p.href, target: p.stesso ? undefined : '_blank', rel: 'noopener', onClick: fermaClick, className: 'activity' },
      h('span', { 'aria-hidden': true }, p.icon || '📄'), h('span', null, p.label), h('span', { 'aria-hidden': true }, '↗'));
  }

  /* -------- Steps: stepper avanti/indietro. steps = [{ title, content }] ; mode 'single' | 'cumulative' */
  function Steps(p) {
    var st = useState(p.start || 0), n = st[0], setN = st[1];
    var tot = p.steps.length, ref = useRef({});
    ref.current.avanti = function () { if (p.keys === false || n >= tot - 1) return false; setN(n + 1); return true; };
    ref.current.indietro = function () { if (p.keys === false || n <= 0) return false; setN(n - 1); return true; };
    usaPassi(ref.current);
    var cumul = p.mode === 'cumulative';
    var carte = (cumul ? p.steps.slice(0, n + 1) : [p.steps[n]]).map(function (s, i) {
      var idx = cumul ? i : n;
      return h('div', { key: idx, className: cls('step-card', cumul && idx < n && 'past') },
        s.title ? h('h3', null, s.title) : null, h('div', null, s.content));
    });
    return h('div', { className: 'steps' },
      h('div', { className: 'row-between' },
        h('div', { className: 'steps-dots', role: 'group', 'aria-label': 'Passi' }, p.steps.map(function (s, i) {
          return h('button', { key: i, type: 'button', className: cls('dot', i < n && 'done', i === n && 'now'), 'aria-label': 'Passo ' + (i + 1), 'aria-current': i === n ? 'step' : undefined, onClick: function () { setN(i); } });
        })),
        h('span', { className: 'mono small muted' }, 'Passo ' + (n + 1) + ' di ' + tot)),
      carte,
      h('div', { className: 'row' },
        h(Btn, { onClick: function () { setN(Math.max(0, n - 1)); }, disabled: n === 0 }, '← Indietro'),
        h(Btn, { variant: 'primary', onClick: function () { setN(Math.min(tot - 1, n + 1)); }, disabled: n === tot - 1 }, 'Avanti →'),
        n > 0 ? h(Btn, { variant: 'ghost', onClick: function () { setN(0); } }, '↺ Da capo') : null));
  }

  /* -------- Code: codice con evidenziazione (sql, php) e rivelazione riga per riga.
     <Code code={`...`} lang="sql" title="suonami.sql" reveal explain={['spiega riga 1', ...]} highlight={[3,4]} /> */
  var PHP_KW = 'function|return|if|else|elseif|foreach|for|while|as|echo|array|true|false|null|new|use|class|public|private|static|const|declare|namespace|require|require_once|include|fn|match|and|or|break|continue|isset|empty|print|try|catch|throw';
  var SQL_KW = 'select|distinct|from|where|group|by|having|order|asc|desc|limit|offset|join|inner|left|right|full|outer|cross|natural|on|using|as|and|or|not|in|exists|between|like|is|null|case|when|then|else|end|union|all|intersect|except|insert|into|values|update|set|delete|create|table|view|index|unique|trigger|database|drop|alter|add|column|rename|to|primary|key|foreign|references|check|default|constraint|autoincrement|auto_increment|integer|int|text|varchar|real|numeric|boolean|date|datetime|enum|cascade|restrict|no|action|pragma|begin|commit|rollback|transaction|with|recursive|over|partition|grant|revoke|privileges|use|if|true|false|before|after|for|each|row|new|old|replace|temporary|savepoint';
  var LINGUE = {
    php: {
      re: function () { return new RegExp('(\\/\\/.*|#.*)|(\\/\\*.*?\\*\\/)|("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\')|(\\$[A-Za-z_]\\w*)|(<\\?php|\\?>)|\\b(' + PHP_KW + ')\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Za-z_]\\w*)(?=\\()', 'g'); },
      classi: [null, 'tk-c', 'tk-c', 'tk-s', 'tk-v', 'tk-k', 'tk-k', 'tk-n', 'tk-f']
    },
    sql: {
      re: function () { return new RegExp('(--.*)|(\\/\\*.*?\\*\\/)|(\'(?:[^\']|\'\')*\'|"(?:[^"]|"")*")|\\b(' + SQL_KW + ')\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Za-z_]\\w*)(?=\\()', 'gi'); },
      classi: [null, 'tk-c', 'tk-c', 'tk-s', 'tk-k', 'tk-n', 'tk-f']
    }
  };

  function evidenzia(riga, lang, stato) {
    var cfg = LINGUE[lang];
    if (!cfg) return [riga];
    if (stato.blocco) {
      var fine = riga.indexOf('*/');
      if (fine < 0) return [h('span', { key: 0, className: 'tk-c' }, riga)];
      stato.blocco = false;
      return [h('span', { key: 0, className: 'tk-c' }, riga.slice(0, fine + 2))].concat(evidenzia(riga.slice(fine + 2), lang, stato));
    }
    var re = cfg.re(), out = [], ult = 0, m, k = 0;
    while ((m = re.exec(riga)) !== null) {
      if (m.index > ult) out.push(riga.slice(ult, m.index));
      var gi = 1; while (gi < cfg.classi.length && m[gi] === undefined) gi++;
      out.push(h('span', { key: 't' + k++, className: cfg.classi[gi] }, m[0]));
      ult = m.index + m[0].length;
      if (m[0].length === 0) re.lastIndex++;
    }
    var resto = riga.slice(ult), ap = resto.indexOf('/*');
    if (ap >= 0 && resto.indexOf('*/', ap) < 0) {
      stato.blocco = true;
      out.push(resto.slice(0, ap)); out.push(h('span', { key: 'b', className: 'tk-c' }, resto.slice(ap)));
    } else if (resto) out.push(resto);
    return out;
  }

  function Code(p) {
    var righe = String(p.code).replace(/\n$/, '').split('\n'), lang = p.lang || 'sql';
    var vuota = function (i) { return !righe[i] || !righe[i].trim(); };
    var st = useState(p.reveal ? { cur: -1, shown: 0 } : { cur: -1, shown: righe.length }), s = st[0], setS = st[1];
    var avanza = function () {
      var i = s.shown; while (i < righe.length && vuota(i)) i++;
      if (i >= righe.length) { setS({ cur: s.cur, shown: righe.length }); return; }
      var sh = i + 1; while (sh < righe.length && vuota(sh)) sh++;
      setS({ cur: i, shown: sh });
    };
    var indietro = function () {
      var i = s.cur - 1; while (i >= 0 && vuota(i)) i--;
      if (i < 0) { setS({ cur: -1, shown: 0 }); return; }
      setS({ cur: i, shown: i + 1 });
    };
    var finito = s.shown >= righe.length && (s.cur >= 0 || !p.reveal);
    var ref = useRef({});
    ref.current.avanti = function () { if (!p.reveal || p.keys === false || s.shown >= righe.length) return false; avanza(); return true; };
    ref.current.indietro = function () { if (!p.reveal || p.keys === false || s.cur < 0) return false; indietro(); return true; };
    usaPassi(ref.current);

    var stato = { blocco: false }, evid = p.highlight || [];
    var corpo = righe.map(function (r, i) {
      var visibile = i < s.shown;
      return h('div', { key: i, className: cls('code-line', evid.indexOf(i + 1) >= 0 && 'hl', p.reveal && i === s.cur && 'cur', !visibile && 'off'), 'aria-hidden': visibile ? undefined : true },
        h('span', { className: 'n' }, i + 1), h('span', null, evidenzia(r, lang, stato)));
    });
    var spiega = p.explain && s.cur >= 0 ? (Array.isArray(p.explain) ? p.explain[s.cur] : p.explain[s.cur + 1]) : null;
    return h('div', { className: cls('code', p.className) },
      p.title ? h('div', { className: 'code-head' }, h('span', null, p.title), h('span', null, lang.toUpperCase())) : null,
      h('pre', { className: 'code-body', tabIndex: 0 }, corpo),
      p.reveal ? h('div', { className: 'code-explain', 'aria-live': 'polite' },
        s.cur < 0 ? 'Premi «Prossima riga» (o la freccia destra) per rivelare il codice una riga alla volta.' : (spiega || '')) : null,
      p.reveal ? h('div', { className: 'code-ctrl' },
        h(Btn, { small: true, onClick: indietro, disabled: s.cur < 0 }, '← Riga precedente'),
        h(Btn, { small: true, variant: 'primary', onClick: avanza, disabled: finito }, 'Prossima riga →'),
        h(Btn, { small: true, variant: 'ghost', onClick: function () { setS({ cur: righe.length - 1, shown: righe.length }); } }, 'Mostra tutto'),
        h('span', { className: 'mono xs muted' }, Math.max(0, s.cur + 1) + ' / ' + righe.length)) : null);
  }

  /* -------- Pagina singola (esercizi, simulazioni, anche da smartphone):
     <Pagina titolo="..." indietro="slide.html" indietroEtichetta="Modulo 1">...</Pagina> */
  function Pagina(p) {
    return h('div', null,
      h('div', { className: 'bg-texture' }),
      h('div', { className: cls('page', p.largo && 'wide') },
        h('div', { className: 'page-head' },
          p.indietro ? h('a', { href: p.indietro }, '← ' + (p.indietroEtichetta || 'Indietro')) : null,
          h('h1', null, p.titolo),
          h(ParteDi, { className: 'in-page' })),
        p.children));
  }
  function render(elemento, selettore) {
    ReactDOM.createRoot(document.querySelector(selettore || '#root')).render(elemento);
  }

  /* ------------------------------------------------------------ componenti delle basi di dati */

  /* -------- Quiz: domanda di comprensione con feedback immediato.
     <Quiz question="..." options={['a','b','c']} correct={1} explanation="Perché..." />
     `explanation` può essere una stringa o un array con una spiegazione per ogni opzione. */
  function Quiz(p) {
    var st = useState(null), sel = st[0], setSel = st[1];
    var fatto = sel !== null, giusta = fatto && sel === p.correct;
    var spieg = Array.isArray(p.explanation) ? p.explanation[sel] : p.explanation;
    return h('div', { className: cls('quiz', p.className) },
      h('p', { className: 'q' }, p.question),
      h('div', { className: 'opts', role: 'group', 'aria-label': 'Risposte possibili' }, p.options.map(function (o, i) {
        var ok = fatto && i === p.correct, ko = fatto && sel === i && i !== p.correct;
        return h('button', { key: i, type: 'button', className: cls('opt', ok && 'ok', ko && 'ko'), disabled: fatto, 'aria-pressed': sel === i,
          onClick: function () { setSel(i); } },
          h('span', { className: 'lt' }, 'ABCDEF'.charAt(i)), h('span', null, o),
          ok ? h('span', { className: 'mk', 'aria-label': 'risposta corretta' }, '✓') : (ko ? h('span', { className: 'mk', 'aria-label': 'risposta sbagliata' }, '✗') : null));
      })),
      h('div', { className: 'fb', 'aria-live': 'polite' }, fatto ? [
        h('strong', { key: 's' }, giusta ? 'Corretto. ' : 'Non proprio. '),
        spieg ? h('span', { key: 'e' }, spieg) : null,
        h('div', { key: 'r', className: 'mt' }, h(Btn, { small: true, variant: 'ghost', onClick: function () { setSel(null); } }, 'Riprova'))] : null));
  }

  /* -------- CommandBox: riquadro con tasto Copia (standard MATERIALI-DIDATTICI-COPIA-INCOLLA).
     <CommandBox cmd="sqlite3 suonami.db" label="Apri il database" kind="code|text" /> */
  function copiaTesto(txt, fine) {
    var ripiego = function () {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = txt; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (e) { ok = false; }
      fine(ok ? 'ok' : 'fail');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(function () { fine('ok'); }, ripiego);
    else ripiego();
  }
  function CommandBox(p) {
    var st = useState('idle'), stato = st[0], setStato = st[1], timer = useRef(null);
    useEffect(function () { return function () { clearTimeout(timer.current); }; }, []);
    var fine = function (s) { setStato(s); clearTimeout(timer.current); timer.current = setTimeout(function () { setStato('idle'); }, s === 'ok' ? 1500 : 2500); };
    var cmd = String(p.cmd).replace(/\s+$/, '');
    return h('div', { className: cls('cmdbox', p.className), onClick: fermaClick },
      p.label ? h('div', { className: 'cmdbox-label' }, p.label) : null,
      h('div', { className: 'cmdbox-row' },
        h('pre', { className: cls('cmdbox-pre', p.kind === 'text' && 'text'), tabIndex: 0, 'aria-label': p.label || 'Comando' }, cmd),
        h('button', { type: 'button', className: cls('copy-btn', stato === 'ok' && 'ok'), 'aria-label': 'Copia: ' + (p.label || cmd.slice(0, 40)),
          onClick: function (e) { e.stopPropagation(); copiaTesto(cmd, fine); } },
          stato === 'ok' ? 'Copiato' : (stato === 'fail' ? 'Copia a mano' : 'Copia'))));
  }

  /* -------- Esercizio: consegna, suggerimenti a scomparsa, soluzione a passi (solo esercizi svolti).
     <Esercizio title="..." text="..." hints={['...']} solution={<p>..</p>} steps={[{title, content}]} /> */
  function Esercizio(p) {
    var hs = useState(0), nHint = hs[0], setHint = hs[1];
    var ss = useState(false), sol = ss[0], setSol = ss[1];
    var hints = p.hints || [], haSoluzione = !!(p.solution || (p.steps && p.steps.length));
    return h('div', { className: cls('esercizio', p.className) },
      p.title ? h('div', { className: 'es-title' }, p.title) : null,
      h('div', { className: 'stack' }, typeof p.text === 'string' ? h('p', null, p.text) : p.text),
      nHint > 0 ? h('ul', { className: 'hints', 'aria-live': 'polite' }, hints.slice(0, nHint).map(function (t, i) {
        return h('li', { key: i }, h('b', null, 'Suggerimento ' + (i + 1) + '. '), t);
      })) : null,
      h('div', { className: 'row' },
        hints.length ? h(Btn, { small: true, disabled: nHint >= hints.length, onClick: function () { setHint(nHint + 1); } },
          nHint >= hints.length ? 'Suggerimenti finiti' : 'Suggerimento ' + (nHint + 1) + ' di ' + hints.length) : null,
        haSoluzione ? h(Btn, { small: true, variant: sol ? 'ghost' : 'primary', 'aria-expanded': sol, onClick: function () { setSol(!sol); } }, sol ? 'Nascondi la soluzione' : 'Mostra la soluzione') : null),
      sol ? h('div', { className: 'soluzione' }, p.solution || null, p.steps && p.steps.length ? h(Steps, { steps: p.steps }) : null) : null);
  }

  /* -------- DataTable: istanza di relazione.
     <DataTable columns={['id','nome']} rows={[[1,'Ada']]} caption="UTENTE" pk={['id']} fk={[]} nullAs="NULL"
                highlightRows={[0]} highlightCols={['nome']} />
     pk/fk/highlightCols accettano nomi di colonna o indici. null/undefined -> NULL in riquadro tratteggiato;
     la stringa vuota si vede come '' (sono due cose diverse). */
  function DataTable(p) {
    var cols = p.columns || [];
    var indici = function (lista) { return (lista || []).map(function (x) { return typeof x === 'number' ? x : cols.indexOf(x); }); };
    var pk = indici(p.pk), fk = indici(p.fk), hc = indici(p.highlightCols), hr = p.highlightRows || [];
    var nullo = p.nullAs || 'NULL';
    var cella = function (v) {
      if (v === null || v === undefined) return h('span', { className: 'nulla', title: 'valore NULL' }, nullo);
      if (v === '') return h('span', { className: 'vuota', title: 'stringa vuota (non è NULL)' }, "''");
      if (v === true) return 'true';
      if (v === false) return 'false';
      return v;
    };
    return h('div', { className: cls('dtable-wrap', p.className) },
      h('div', { className: 'scrollx' },
        h('table', { className: 'table dtable' },
          p.caption ? h('caption', null, p.caption) : null,
          h('thead', null, h('tr', null, cols.map(function (c, j) {
            return h('th', { key: j, scope: 'col', className: cls(pk.indexOf(j) >= 0 && 'pk', fk.indexOf(j) >= 0 && 'fk', hc.indexOf(j) >= 0 && 'hl-col') },
              c, pk.indexOf(j) >= 0 ? h('span', { className: 'sr-only' }, ' (chiave primaria)') : null, fk.indexOf(j) >= 0 ? h('span', { className: 'sr-only' }, ' (chiave esterna)') : null);
          }))),
          h('tbody', null, (p.rows || []).map(function (r, i) {
            return h('tr', { key: i, className: hr.indexOf(i) >= 0 ? 'hl-row' : '' }, r.map(function (v, j) {
              return h('td', { key: j, className: cls(fk.indexOf(j) >= 0 && 'fk', hc.indexOf(j) >= 0 && 'hl-col') }, cella(v));
            }));
          })))),
      (pk.length || fk.length) && p.legend !== false ? h('div', { className: 'dtable-legend' },
        [pk.length ? 'Sottolineato: chiave primaria.' : null, fk.length ? 'Corsivo: chiave esterna.' : null].filter(Boolean).join(' ')) : null);
  }

  // <Dict rows={[{name, type, description, constraints}]} />  dizionario dei dati
  function Dict(p) {
    return h('div', { className: cls('scrollx', p.className) },
      h('table', { className: 'table dict' },
        p.caption ? h('caption', { className: 'sr-only' }, p.caption) : null,
        h('thead', null, h('tr', null, ['Nome', 'Tipo', 'Descrizione', 'Vincoli'].map(function (c, i) { return h('th', { key: i, scope: 'col' }, c); }))),
        h('tbody', null, (p.rows || []).map(function (r, i) {
          return h('tr', { key: i }, h('td', null, r.name), h('td', { className: 'tipo' }, r.type), h('td', null, r.description), h('td', null, r.constraints || '—'));
        }))));
  }

  // <FD left={['id_album','numero']} right={['id_brano']} note="..." />  dipendenza funzionale A, B → C
  function FD(p) {
    var l = (p.left || []).join(', '), r = (p.right || []).join(', ');
    return h('span', { className: cls(p.className) },
      h('span', { className: 'fd', role: 'img', 'aria-label': l + ' determina ' + r },
        h('span', { className: 'lato', 'aria-hidden': true }, l), h('span', { className: 'freccia', 'aria-hidden': true }, '→'), h('span', { className: 'lato', 'aria-hidden': true }, r)),
      p.note ? h('span', { className: 'fd-nota' }, p.note) : null);
  }

  /* -------- Algebra: espressione (σ π ⋈ ∪ − ρ in Unicode), risultato e SQL equivalente a scomparsa.
     <Algebra expr="π titolo (σ esplicito=1 (BRANO))" result={{columns, rows, caption}} sql="SELECT ..." /> */
  function Algebra(p) {
    var st = useState(false), mostra = st[0], setMostra = st[1];
    return h('div', { className: cls('algebra', p.className) },
      h('div', { className: 'algebra-expr', role: 'math', 'aria-label': p.label || p.expr }, p.expr),
      p.result ? h(DataTable, p.result) : null,
      p.sql ? h('div', { className: 'stack' },
        h('div', null, h(Btn, { small: true, variant: 'ghost', 'aria-expanded': mostra, onClick: function () { setMostra(!mostra); } }, mostra ? 'Nascondi l\'SQL equivalente' : 'Mostra l\'SQL equivalente')),
        mostra ? h(Code, { code: p.sql, lang: 'sql', title: 'SQL equivalente', keys: false }) : null) : null);
  }

  /* -------- Traccia: estratto di una traccia ministeriale con link al PDF ufficiale.
     <Traccia year={2017} code="I044" title="Car pooling" excerpt="..." href="https://..." /> */
  function Traccia(p) {
    var testo = Array.isArray(p.excerpt) ? p.excerpt : [p.excerpt];
    return h('div', { className: cls('traccia', p.className) },
      h('div', { className: 'tr-head' }, 'Traccia ministeriale · ' + p.year + (p.code ? ' · ' + p.code : '')),
      p.title ? h('div', { className: 'tr-title' }, p.title) : null,
      h('blockquote', null, testo.map(function (t, i) { return h('p', { key: i }, t); })),
      p.href ? h('div', null, h(ActivityBadge, { href: p.href, label: 'Apri la traccia ufficiale (PDF)', icon: '📄' })) : null);
  }

  /* ------------------------------------------------------------- icone */
  function icona(figure, size) {
    return h('svg', { width: size || 20, height: size || 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, figure);
  }
  var IcSx = function () { return icona(h('polyline', { points: '15 18 9 12 15 6' })); };
  var IcDx = function () { return icona(h('polyline', { points: '9 18 15 12 9 6' })); };
  var IcNote = function () { return icona([h('path', { key: 1, d: 'M4 4h16v12H8l-4 4z' }), h('line', { key: 2, x1: 7.5, y1: 8.5, x2: 16.5, y2: 8.5 }), h('line', { key: 3, x1: 7.5, y1: 12, x2: 13, y2: 12 })], 19); };
  var IcExp = function () { return icona([h('polyline', { key: 1, points: '9 3 3 3 3 9' }), h('polyline', { key: 2, points: '15 3 21 3 21 9' }), h('polyline', { key: 3, points: '9 21 3 21 3 15' }), h('polyline', { key: 4, points: '15 21 21 21 21 15' })], 19); };
  var IcCol = function () { return icona([h('polyline', { key: 1, points: '4 9 9 9 9 4' }), h('polyline', { key: 2, points: '20 9 15 9 15 4' }), h('polyline', { key: 3, points: '4 15 9 15 9 20' }), h('polyline', { key: 4, points: '20 15 15 15 15 20' })], 19); };
  var IcLista = function () { return icona([h('line', { key: 1, x1: 8, y1: 6, x2: 21, y2: 6 }), h('line', { key: 2, x1: 8, y1: 12, x2: 21, y2: 12 }), h('line', { key: 3, x1: 8, y1: 18, x2: 21, y2: 18 }), h('line', { key: 4, x1: 3, y1: 6, x2: 3.01, y2: 6 }), h('line', { key: 5, x1: 3, y1: 12, x2: 3.01, y2: 12 }), h('line', { key: 6, x1: 3, y1: 18, x2: 3.01, y2: 18 })], 19); };

  /* ------------------------------------------------------------- guscio */

  var BASE_PX = 17, MIN_PX = 11, LARGHEZZA_RIF = 1366, ALTEZZA_RIF = 768;
  function eMobile() { return window.innerWidth <= 900; }
  /* Il carattere parte in proporzione alla LARGHEZZA della finestra (la slide riempie lo schermo); poi adatta() lo riduce
     finché il contenuto entra in altezza, e lo aumenta (fino a CRESCITA_MAX) se avanza spazio. */
  var CRESCITA_MAX = 1.25;
  function zoomBase() { return Math.min(2.4, Math.max(1, window.innerWidth / LARGHEZZA_RIF)); }
  function daHash(tot) {
    var n = parseInt((window.location.hash || '').replace('#', ''), 10);
    return isNaN(n) ? 0 : Math.max(0, Math.min(tot - 1, n - 1));
  }

  function CorpoSlide(p) { return p.fn ? p.fn(h) : null; }

  function Guscio(props) {
    var slides = props.slides, opts = props.opts || {}, tot = slides.length;
    var st = useState(function () { return daHash(tot); }), cur = st[0], setCur = st[1];
    var nt = useState(false), notesOn = nt[0], setNotesOn = nt[1];
    var ix = useState(false), indexOn = ix[0], setIndexOn = ix[1];
    var fs = useState(false), isFs = fs[0], setIsFs = fs[1];
    var sz = useState(0), setSize = sz[1];
    var stageRef = useRef(null), slideRef = useRef(null), touch = useRef(null);
    var s = slides[cur], mobile = eMobile();
    var fsOk = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);

    var vai = function (n) { setCur(Math.max(0, Math.min(tot - 1, n))); };
    var avanti = function () { if (consumaPasso('avanti')) return; setCur(function (c) { return Math.min(c + 1, tot - 1); }); };
    var indietro = function () { if (consumaPasso('indietro')) return; setCur(function (c) { return Math.max(c - 1, 0); }); };
    var tutto = function () {
      try {
        var el = document.documentElement;
        if (!(document.fullscreenElement || document.webkitFullscreenElement)) {
          var rq = el.requestFullscreen || el.webkitRequestFullscreen;
          if (rq) { var pr = rq.call(el); if (pr && pr.catch) pr.catch(function () {}); }
        } else {
          var ex = document.exitFullscreen || document.webkitExitFullscreen;
          if (ex) { var pe = ex.call(document); if (pe && pe.catch) pe.catch(function () {}); }
        }
      } catch (e) { /* API non supportata */ }
    };

    /* tastiera */
    var fnRef = useRef({});
    fnRef.current = { avanti: avanti, indietro: indietro, tutto: tutto, vai: vai };
    useEffect(function () {
      var onKey = function (e) {
        var t = e.target, tag = (t && t.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var f = fnRef.current;
        if (e.key === 'Escape') { setIndexOn(false); return; }
        if ((e.key === ' ' || e.key === 'Enter') && (tag === 'BUTTON' || tag === 'A')) return;
        if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); f.avanti(); }
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); f.indietro(); }
        else if (e.key === 'Home') { f.vai(0); }
        else if (e.key === 'End') { f.vai(tot - 1); }
        else if (e.key === 'n' || e.key === 'N') setNotesOn(function (v) { return !v; });
        else if (e.key === 'f' || e.key === 'F') f.tutto();
        else if (e.key === 'i' || e.key === 'I') setIndexOn(function (v) { return !v; });
      };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, []);

    /* schermo intero, ridimensionamento, hash */
    useEffect(function () {
      var onFs = function () { setIsFs(!!(document.fullscreenElement || document.webkitFullscreenElement)); };
      var onRes = function () { setSize(window.innerWidth * 10000 + window.innerHeight); };
      var onHash = function () { setCur(daHash(tot)); };
      document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
      window.addEventListener('resize', onRes); window.addEventListener('hashchange', onHash);
      return function () {
        document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs);
        window.removeEventListener('resize', onRes); window.removeEventListener('hashchange', onHash);
      };
    }, []);
    useEffect(function () {
      try { window.history.replaceState(null, '', '#' + (cur + 1)); } catch (e) { try { window.location.hash = String(cur + 1); } catch (e2) { /* niente */ } }
      var titolo = (opts.modulo !== undefined && opts.modulo !== '' ? 'Modulo ' + opts.modulo + ' — ' : '') + (opts.nome || '');
      document.title = titolo + (s.titolo ? ' · ' + s.titolo : '') + ' — Dispensa ' + (CORSO === 'sql' ? 'SQL' : 'DBMS');
      if (mobile && stageRef.current) window.scrollTo(0, 0);
    }, [cur]);

    /* adattamento: su desktop la slide deve stare nello schermo senza scroll.
       Si parte dalla dimensione di riferimento (scalata sullo schermo) e si riduce il
       font-size della radice finché il contenuto entra. */
    var adatta = function () {
      var root = document.documentElement, st = stageRef.current, sl = slideRef.current;
      if (!st || !sl) return;
      if (eMobile()) { root.style.fontSize = '16px'; return; }
      var z = zoomBase(), base = BASE_PX * z, px = base;
      var entra = function (margine) { return sl.getBoundingClientRect().height <= st.clientHeight * (margine || 1) - 2 && sl.scrollWidth <= sl.clientWidth + 1; };
      root.style.fontSize = px + 'px';
      if (entra(0.9)) {   // crescita solo con un po' di margine: editor e font che arrivano dopo non devono far scorrere
        var tetto = base * CRESCITA_MAX;
        for (var g = 0; g < 8 && px * 1.04 <= tetto; g++) {
          root.style.fontSize = (px * 1.04) + 'px';
          if (!entra(0.9)) { root.style.fontSize = px + 'px'; break; }
          px *= 1.04;
        }
        return;
      }
      for (var i = 0; i < 24; i++) {
        px = Math.max(MIN_PX, px * 0.95);
        root.style.fontSize = px + 'px';
        if (entra(0.97) || px <= MIN_PX) break;
      }
    };
    useLayoutEffect(adatta, [cur, notesOn, mobile, sz[0]]);
    useEffect(function () {
      if (typeof ResizeObserver === 'undefined' || !slideRef.current) return;
      var raf = 0, ro = new ResizeObserver(function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(adatta); });
      ro.observe(slideRef.current);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(adatta);
      return function () { ro.disconnect(); cancelAnimationFrame(raf); };
    }, [cur]);

    /* swipe e click ai bordi */
    var onTouchStart = function (e) {
      if (e.target.closest && e.target.closest('input,textarea,select,.scrollx,.code-body,[data-noswipe]')) { touch.current = null; return; }
      var t = e.changedTouches[0]; touch.current = { x: t.clientX, y: t.clientY };
    };
    var onTouchEnd = function (e) {
      var o = touch.current; touch.current = null; if (!o) return;
      var t = e.changedTouches[0], dx = t.clientX - o.x, dy = t.clientY - o.y;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 55) { if (dx < 0) avanti(); else indietro(); }
    };
    var onStageClick = function (e) {
      if (e.target !== stageRef.current) return;                  // solo il bordo vuoto, mai il contenuto
      var r = stageRef.current.getBoundingClientRect();
      if (e.clientX > r.left + r.width / 2) avanti(); else indietro();
    };

    var dove = (opts.modulo !== undefined && opts.modulo !== '' ? 'Modulo ' + opts.modulo + ' — ' : '') + (opts.nome || '') + (s.sezione ? ' · ' + s.sezione : '');
    var contenuto;
    if (s.copertina) {
      contenuto = h('div', { className: 'cover' },
        opts.modulo !== undefined && opts.modulo !== '' ? h('div', { className: 'num' }, 'Modulo ' + opts.modulo) : null,
        h('h1', null, s.titolo || opts.nome),
        (s.sottotitolo || opts.sottotitolo) ? h('p', { className: 'lead' }, s.sottotitolo || opts.sottotitolo) : null,
        h(ParteDi, { className: 'in-cover' }),
        s.contenuto ? h(CorpoSlide, { fn: s.contenuto }) : null);
    } else {
      contenuto = h(React.Fragment, null,
        s.titolo && !s.senzaTitolo ? h('h2', { className: 'slide-title' }, s.titolo) : null,
        h(CorpoSlide, { fn: s.contenuto }));
    }
    var note = Array.isArray(s.note) ? s.note : (s.note ? [s.note] : []);
    var notesH = notesOn && !mobile ? '34vh' : '0px';

    return h('div', { className: 'deck', style: { '--notes-h': notesH } },
      h('div', { className: 'bg-texture' }),
      h('header', { className: 'topbar' },
        h('div', { className: 'left' },
          h('a', { className: 'back', href: opts.indice || '../index.html' }, '← Indice'),
          h('span', { className: 'hide-mobile', style: { color: 'var(--border)' }, 'aria-hidden': true }, '|'),
          h('span', { className: 'where', title: dove }, dove)),
        h('div', { className: 'right' },
          h(ParteDi, { solo: true, className: 'in-topbar' }),
          h('span', { className: 'count counter', 'aria-label': 'Slide ' + (cur + 1) + ' di ' + tot }, (cur + 1) + ' / ' + tot),
          h('div', { className: 'progress', 'aria-hidden': true }, h('div', { style: { width: ((cur + 1) / tot * 100) + '%' } })))),
      h('main', { className: 'stage', ref: stageRef, onClick: onStageClick, onTouchStart: onTouchStart, onTouchEnd: onTouchEnd },
        h('section', { className: 'slide slide-content slide-enter', key: cur, ref: slideRef, 'aria-label': s.titolo || opts.nome }, contenuto)),
      notesOn ? h('aside', { className: 'notes-panel', 'aria-label': 'Note per chi parla' },
        h('strong', null, 'Note per chi parla'), ' — ' + dove,
        note.length ? note.map(function (t, i) { return h('p', { key: i }, t); }) : h('p', null, '(nessuna nota per questa slide)')) : null,
      h('footer', { className: 'bottombar' },
        h('div', { className: 'btn-group' },
          h('button', { className: 'icon-btn', onClick: indietro, disabled: cur === 0, 'aria-label': 'Slide precedente', title: 'Slide precedente (←)' }, h(IcSx)),
          h('button', { className: 'icon-btn', onClick: avanti, disabled: cur === tot - 1, 'aria-label': 'Slide successiva', title: 'Slide successiva (→)' }, h(IcDx))),
        h('div', { className: 'btn-group' },
          h('button', { className: 'icon-btn', onClick: function () { setIndexOn(true); }, 'aria-label': 'Elenco slide (I)', title: 'Elenco slide (I)' }, h(IcLista)),
          h('button', { className: cls('icon-btn', notesOn && 'active'), onClick: function () { setNotesOn(function (v) { return !v; }); }, 'aria-label': 'Note per chi parla (N)', title: 'Note per chi parla (N)', 'aria-pressed': notesOn }, h(IcNote)),
          fsOk ? h('button', { className: cls('icon-btn', isFs && 'active'), onClick: tutto, 'aria-label': 'Schermo intero (F)', title: 'Schermo intero (F)', 'aria-pressed': isFs }, isFs ? h(IcCol) : h(IcExp)) : null)),
      indexOn ? h('div', { className: 'overlay', onClick: function () { setIndexOn(false); } },
        h('div', { className: 'overlay-box', role: 'dialog', 'aria-modal': true, 'aria-label': 'Elenco delle slide', onClick: fermaClick },
          h('div', { className: 'overlay-head' }, h('span', null, 'Slide del modulo'),
            h('button', { className: 'btn ghost', onClick: function () { setIndexOn(false); }, autoFocus: true }, 'Chiudi (Esc)')),
          h('ul', { className: 'overlay-list' }, slides.map(function (x, i) {
            return h('li', { key: i }, h('button', { className: i === cur ? 'now' : '', onClick: function () { vai(i); setIndexOn(false); } },
              h('span', { className: 'num' }, i + 1), h('span', null, x.titolo || opts.nome), h('span', { className: 'sec' }, x.sezione || '')));
          })))) : null);
  }

  /* ------------------------------------------------------------- esportazione */

  function mount(slides, opts) {
    if (opts) imposta({ corso: opts.corso, prefisso: opts.prefisso });
    window.Deck.slides = slides;
    var el = document.querySelector((opts && opts.contenitore) || '#root');
    ReactDOM.createRoot(el).render(h(Guscio, { slides: slides, opts: opts || {} }));
  }

  window.Deck = { mount: mount, imposta: imposta, h: h, usaPassi: usaPassi, salva: salva, carica: carica, slides: null };
  window.UI = {
    h: h, Box: Box, Glow: Glow, Chip: Chip, Grid: Grid, Card: Card, Btn: Btn, Field: Field, Kbd: Kbd, Table: Table,
    Flow: Flow, CompareTwo: CompareTwo, ActivityBadge: ActivityBadge, Steps: Steps, Code: Code,
    Quiz: Quiz, CommandBox: CommandBox, Esercizio: Esercizio, DataTable: DataTable, Dict: Dict, FD: FD, Algebra: Algebra, Traccia: Traccia,
    ParteDi: ParteDi, Pagina: Pagina, render: render, salva: salva, carica: carica, cls: cls
  };
})();
