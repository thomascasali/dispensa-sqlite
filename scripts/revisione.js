/* Modalità revisione delle slide: solo in locale (file://), mai nel sito pubblicato.
   Si carica dal piccolo caricatore nella <head> di ogni slide.html, che parte solo se
   location.protocol è 'file:'. Il sito pubblicato non contiene scripts/, quindi non lo vede.

   Uso: aprire argomento-N/slide.html con doppio clic, premere «Revisione» in basso.
   Si clicca su un testo e lo si corregge; a fine giro «Copia elenco» e si incolla
   l'elenco a Claude, che applica le modifiche al sorgente, verifica e pubblica.
   Le correzioni restano nel browser (localStorage) finché non si svuota l'elenco. */
(function () {
  'use strict';
  if (location.protocol !== 'file:') return;

  var FILE = decodeURIComponent(location.pathname).replace(/\\/g, '/').split('/').slice(-2).join('/');
  var KEY = 'revisione:' + FILE;
  var SEL = '.slide-content h1, .slide-content h2, .slide-content h3, .slide-content h4, .slide-content p, ' +
    '.slide-content li, .slide-content td, .slide-content th, .slide-content .tag, .slide-content strong.t, ' +
    '.slide-content .node b, .slide-content .node span, .slide-content pre, .notes-panel p';
  var on = false, open = true;
  var orig = new WeakMap();

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{"edits":[],"notes":[]}'); } catch (e) { return { edits: [], notes: [] }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* senza memoria: l'elenco vale finché la pagina resta aperta */ } }
  var st = load(); st.edits = st.edits || []; st.notes = st.notes || [];
  var PT = (function () { var d = document.createElement('div'); try { d.contentEditable = 'plaintext-only'; return d.contentEditable === 'plaintext-only'; } catch (e) { return false; } })();

  function slideNo() {
    var c = document.querySelector('.counter'), n = c ? parseInt(c.textContent, 10) : NaN; /* il guscio usa replaceState: niente hashchange */
    if (!(n > 0)) n = parseInt((location.hash || '#1').slice(1), 10);
    return n > 0 ? n : 1;
  }
  function norm(t) { return (t || '').replace(/ /g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
  function kind(el) {
    if (el.closest('.notes-panel')) return 'note per chi parla';
    if (el.matches('.tag')) return 'etichetta';
    if (el.matches('strong.t')) return 'titolo del riquadro';
    if (el.closest('.box')) return 'riquadro';
    if (el.closest('.card')) return el.matches('h4') ? 'titolo della scheda' : 'scheda';
    if (el.closest('.node')) return 'riquadro del diagramma';
    var t = el.tagName;
    if (t === 'H1' || t === 'H2') return 'titolo';
    if (t === 'H3' || t === 'H4') return 'sottotitolo';
    if (t === 'LI') return 'punto elenco';
    if (t === 'TD' || t === 'TH') return 'cella della tabella';
    if (t === 'PRE') return 'riquadro da copiare';
    return 'paragrafo';
  }
  function editable(el) { return !el.closest('button, a, .rev-ui') && !el.querySelector(SEL.replace(/\.slide-content |\.notes-panel /g, '')); }

  /* --- applicare e togliere la modalità sui testi della slide visibile --- */
  function mark() {
    document.querySelectorAll(SEL).forEach(function (el) {
      if (!editable(el)) return;
      if (on) {
        if (!orig.has(el)) {
          orig.set(el, norm(el.textContent));
          var hit = st.edits.filter(function (x) { return x.slide === slideNo() && x.prima === orig.get(el); })[0];
          if (hit) {
            /* si riscrive solo un testo semplice: sotto nodi con figli React si segna e basta */
            if (el.childNodes.length === 1 && el.firstChild.nodeType === 3) el.firstChild.nodeValue = hit.dopo;
            el.classList.add('rev-done');
          }
        }
        el.setAttribute('contenteditable', PT ? 'plaintext-only' : 'true');
        el.setAttribute('spellcheck', 'true');
        el.classList.add('rev-ed');
      } else {
        el.removeAttribute('contenteditable');
        el.classList.remove('rev-ed');
      }
    });
  }

  document.addEventListener('focusout', function (e) {
    var el = e.target;
    if (!on || !el.classList || !el.classList.contains('rev-ed') || !orig.has(el)) return;
    var prima = orig.get(el), dopo = norm(el.textContent), n = slideNo();
    st.edits = st.edits.filter(function (x) { return !(x.slide === n && x.prima === prima); });
    if (dopo !== prima) { st.edits.push({ slide: n, cosa: kind(el), prima: prima, dopo: dopo }); el.classList.add('rev-done'); }
    else el.classList.remove('rev-done');
    st.edits.sort(function (a, b) { return a.slide - b.slide; });
    save(); refresh();
  });

  /* le frecce e lo spazio non devono cambiare slide mentre si scrive */
  window.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.isContentEditable || (t.closest && t.closest('.rev-ui')))) {
      e.stopPropagation();
      if (e.key === 'Escape' && t.isContentEditable) t.blur();
    }
  }, true);

  /* --- elenco da copiare --- */
  function short(p, d) {
    if (p.length <= 180 && d.length <= 180) return ['  prima: ' + p, '  dopo:  ' + d];
    var i = 0; while (i < p.length && p[i] === d[i]) i++;
    var j = 0; while (j < p.length - i && j < d.length - i && p[p.length - 1 - j] === d[d.length - 1 - j]) j++;
    var a = Math.max(0, i - 40), pe = p.length - j, de = d.length - j;
    var cut = function (s, end) { return (a > 0 ? '…' : '') + s.slice(a, Math.min(s.length, end + 40)) + (end + 40 < s.length ? '…' : ''); };
    return ['  prima: ' + cut(p, pe), '  dopo:  ' + cut(d, de)];
  }
  function text() {
    var d = new Date(), out = ['Correzioni — ' + FILE + ' (' + d.toLocaleDateString('it-IT') + ')', ''];
    var all = st.edits.map(function (x) { return { n: x.slide, r: ['Slide ' + x.slide + ' · ' + x.cosa].concat(short(x.prima, x.dopo)) }; })
      .concat(st.notes.map(function (x) { return { n: x.slide, r: ['Slide ' + x.slide + ' · nota', '  ' + x.testo] }; }))
      .sort(function (a, b) { return a.n - b.n; });
    all.forEach(function (x) { out = out.concat(x.r, ['']); });
    if (!all.length) out.push('(nessuna correzione)');
    return out.join('\n');
  }
  function copy(btn) {
    var t = text(), ok = function () { btn.textContent = 'Copiato'; say('Elenco copiato'); setTimeout(function () { btn.textContent = 'Copia elenco'; }, 1500); };
    var fall = function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { if (document.execCommand('copy')) ok(); else say('Copia non riuscita: seleziona il testo a mano'); } catch (e) {} a.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fall); else fall();
  }

  /* --- interfaccia --- */
  var css = document.createElement('style');
  css.textContent =
    '.rev-ed{outline:1px dashed var(--border,#2f8f68);outline-offset:2px;cursor:text}' +
    '.rev-ed:hover,.rev-ed:focus{outline:2px solid var(--accent-2,#ffd866)}' +
    '.rev-done{outline:2px solid var(--info,#8cd0ff)!important}' +
    '.rev-btn{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:1000;min-height:44px;padding:0 16px;border-radius:8px;border:1px solid var(--accent-2,#ffd866);background:var(--panel,#06201a);color:var(--accent-2,#ffd866);font-family:var(--sans,system-ui,sans-serif);font-weight:600;font-size:16px;cursor:pointer}' +
    '.rev-btn[aria-pressed=true]{background:var(--accent-2,#ffd866);color:var(--bg,#000c0a)}' +
    '.rev-panel{position:fixed;right:12px;top:64px;z-index:1000;width:min(380px,calc(100vw - 24px));max-height:calc(100vh - 150px);overflow:auto;background:var(--panel,#06201a);border:1px solid var(--accent-2,#ffd866);border-radius:8px;padding:10px 12px;color:var(--text,#e6f5ec);font-family:var(--sans,system-ui,sans-serif);font-size:15px}' +
    '.rev-panel h3{font-family:var(--cond,system-ui,sans-serif);text-transform:uppercase;letter-spacing:.08em;color:var(--accent-2,#ffd866);font-size:17px;margin:0 0 6px;display:flex;justify-content:space-between;align-items:center}' +
    '.rev-panel button{min-height:36px;padding:0 10px;margin:4px 6px 0 0;border-radius:6px;border:1px solid var(--border,#2f8f68);background:var(--panel-2,#0a2a22);color:var(--text,#e6f5ec);font:inherit;cursor:pointer}' +
    '.rev-panel button:hover,.rev-panel button:focus-visible{border-color:var(--accent-2,#ffd866);outline:none}' +
    '.rev-panel textarea{width:100%;min-height:54px;margin-top:6px;background:var(--bg,#000c0a);color:var(--text,#e6f5ec);border:1px solid var(--border,#2f8f68);border-radius:6px;font:inherit;padding:6px}' +
    '.rev-panel ol{padding-left:20px;margin:6px 0}.rev-panel li{margin:0 0 8px;font-size:15px;max-width:none}.rev-panel .p{color:var(--muted,#a9c9b8)}.rev-panel .d{color:var(--info,#8cd0ff)}' +
    '.rev-panel .x{min-height:28px;padding:0 8px;margin-left:4px}.rev-panel .help{color:var(--muted,#a9c9b8);font-size:14px;margin:4px 0}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.className = 'rev-btn rev-ui'; btn.type = 'button'; btn.textContent = '✎ Revisione';
  btn.title = 'Modalità revisione (solo in locale)'; btn.setAttribute('aria-pressed', 'false');
  var panel = document.createElement('div');
  panel.className = 'rev-panel rev-ui'; panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', 'Correzioni'); panel.hidden = true;

  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function items() {
    return st.edits.map(function (x, i) {
      return '<li>Slide ' + x.slide + ' · ' + esc(x.cosa) + ' <button class="x" data-e="' + i + '" aria-label="Togli la correzione della slide ' + x.slide + '">✕</button><br><span class="p">' +
        esc(x.prima.slice(0, 90)) + (x.prima.length > 90 ? '…' : '') + '</span><br><span class="d">' + esc(x.dopo.slice(0, 90)) + (x.dopo.length > 90 ? '…' : '') + '</span></li>';
    }).concat(st.notes.map(function (x, i) {
      return '<li>Slide ' + x.slide + ' · nota <button class="x" data-n="' + i + '" aria-label="Togli la nota della slide ' + x.slide + '">✕</button><br><span class="d">' + esc(x.testo) + '</span></li>';
    })).join('');
  }
  function say(t) { var l = panel.querySelector('.live'); if (l) { l.textContent = ''; setTimeout(function () { l.textContent = t; }, 50); } }
  /* aggiorna solo contatori ed elenco: i pulsanti del pannello restano gli stessi, così un clic non va perso */
  function refresh() {
    var n = st.edits.length + st.notes.length;
    btn.textContent = '✎ Revisione' + (n ? ' (' + n + ')' : '');
    var c = panel.querySelector('.cnt'); if (c) c.textContent = n;
    var ol = panel.querySelector('ol'); if (ol) ol.innerHTML = items();
  }
  function render() {
    panel.hidden = !on;
    if (on) panel.innerHTML = '<h3><span>Correzioni (<span class="cnt"></span>)</span><button class="t" aria-expanded="' + open + '">' + (open ? 'Riduci' : 'Apri') + '</button></h3>' +
      '<p class="live" aria-live="polite" style="position:absolute;left:-9999px"></p>' +
      (open ? '<p class="help">Clicca su un testo della slide e correggilo; Esc o un clic fuori lo registra. Le correzioni in azzurro sono salvate. I testi dentro gli schemi e i pulsanti non si modificano: usa una nota.</p>' +
        '<textarea class="nt" aria-label="Nota sulla slide aperta" placeholder="Nota sulla slide ' + slideNo() + ' (es. «togli questa slide», «accorcia il riquadro»)"></textarea>' +
        '<button class="an">Aggiungi nota</button><button class="cp">Copia elenco</button><button class="sv">Svuota</button>' +
        '<ol></ol>' : ''); /* l'elenco sta sotto i pulsanti: quando cresce non li sposta durante un clic */
    refresh();
  }
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('t')) { open = !open; render(); return; }
    if (b.dataset.e) { st.edits.splice(+b.dataset.e, 1); save(); refresh(); say('Correzione tolta'); return; }
    if (b.dataset.n) { st.notes.splice(+b.dataset.n, 1); save(); refresh(); say('Nota tolta'); return; }
    if (b.classList.contains('an')) { var v = panel.querySelector('.nt').value.trim(); if (v) { st.notes.push({ slide: slideNo(), testo: v }); save(); var ta = panel.querySelector('.nt'); ta.value = ''; ta.focus(); refresh(); say('Nota aggiunta'); } return; }
    if (b.classList.contains('cp')) { copy(b); return; }
    if (b.classList.contains('sv') && confirm('Svuotare l\'elenco delle correzioni di ' + FILE + '?')) { st = { edits: [], notes: [] }; save(); location.reload(); }
  });
  btn.addEventListener('click', function () { on = !on; btn.setAttribute('aria-pressed', String(on)); mark(); render(); });

  function start() {
    document.body.appendChild(btn); document.body.appendChild(panel); render();
    new MutationObserver(function () { if (on) { mark(); var nt = panel.querySelector('.nt'); if (nt) nt.placeholder = 'Nota sulla slide ' + slideNo() + ' (es. «togli questa slide», «accorcia il riquadro»)'; } }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
