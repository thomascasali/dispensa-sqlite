/* ==========================================================================
   er.js — diagrammi E/R (notazione classica italiana, stile Atzeni) e schema logico.

   Componenti React (JS puro, niente JSX), registrati in window.ER, window.Rel e window.UI:
     <ER model={...} view={{x,y,w,h}} highlight={[id]} steps={[[id]]} step={n}
         showCardinality showAttributes height caption dim />
         model = parte "concettuale" del formato .schemio.json (PIANO §E.2).
     <Rel tables={[...]} highlight={[id]} arrows />     tables = parte "logico.tabelle".
   Funzioni pure (usabili anche in Node, vedi tests/er.test.js):
     ER.valida(model)            elenco di errori (stringhe); vuoto = modello valido
     ER.layout(model)            geometria completa (forme, attributi, rami, generalizzazioni)
     ER.svg(layout, opzioni)     stringa SVG autonoma (con il suo <style>)
     ER.collisioni(layout)       elenco di sovrapposizioni (figure, etichette, linee)
     ER.logicoDa(tabelle)        righe di testo "TABELLA(pk, attr, fk)" (solo per verifiche)

   Posizioni: entità e relazioni hanno x,y (centro). Gli attributi non hanno coordinate: il layout li
   dispone da solo attorno al proprietario, evitando le sovrapposizioni. Campi facoltativi del formato
   (ignorati da chi non li conosce):  entita/relazione.lato = "n"|"e"|"s"|"w"  forza il lato degli attributi.

   Id degli elementi evidenziabili / rivelabili a passi:
     entità e relazioni: il loro id · attributo: "entita.attributo" · tutti gli attributi: "entita.*"
     ramo: "relazione:entita" (o "relazione:ruolo" se ci sono ruoli) · generalizzazione: il suo id.
   Evidenziare una relazione evidenzia anche i suoi rami e le cardinalità.

   Colori: solo token di style.css (--er-*, --accent, --bg ...), con valori di ripiego identici.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ misura del testo */
  var FS = 15;               // attributi
  var FS_ENT = 18, FS_REL = 14, FS_CARD = 14;
  var NARROW = { i: .26, l: .26, j: .27, I: .3, t: .36, f: .33, r: .38, '.': .26, ',': .26, ':': .26, ';': .26,
    '!': .28, '|': .26, "'": .2, '(': .34, ')': .34, ' ': .27, '-': .4, '_': .5, '/': .36 };
  function tw(s, size, bold) {
    var w = 0;
    s = String(s);
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i), e = NARROW[c];
      if (e === undefined) {
        if (c === 'm') e = .88; else if (c === 'M') e = .92; else if (c === 'w') e = .78; else if (c === 'W') e = 1;
        else if (c >= 'A' && c <= 'Z') e = .68; else if (c >= '0' && c <= '9') e = .6; else e = .57;
      }
      w += e;
    }
    return w * size * (bold ? 1.08 : 1) + 1;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function f1(n) { return Math.round(n * 10) / 10; }

  /* ------------------------------------------------------------------ geometria */
  function rectPoly(cx, cy, w, h) { return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]; }
  function diamondPoly(cx, cy, w, h) { return [[cx, cy - h / 2], [cx + w / 2, cy], [cx, cy + h / 2], [cx - w / 2, cy]]; }
  function ellPoly(cx, cy, rx, ry, n) {
    var p = []; n = n || 24;
    for (var i = 0; i < n; i++) { var a = 2 * Math.PI * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return p;
  }
  function area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; }
  function centroid(p) { var x = 0, y = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; }
  function shrink(p, d) {
    var c = centroid(p);
    return p.map(function (q) {
      var dx = q[0] - c[0], dy = q[1] - c[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = Math.max(0, l - d) / l; return [c[0] + dx * k, c[1] + dy * k];
    });
  }
  function satHit(P, Q) {
    var ps = [P, Q];
    for (var k = 0; k < 2; k++) {
      var poly = ps[k];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length];
        var nx = b[1] - a[1], ny = -(b[0] - a[0]);
        var mn1 = 1e9, mx1 = -1e9, mn2 = 1e9, mx2 = -1e9, j, d;
        for (j = 0; j < P.length; j++) { d = P[j][0] * nx + P[j][1] * ny; if (d < mn1) mn1 = d; if (d > mx1) mx1 = d; }
        for (j = 0; j < Q.length; j++) { d = Q[j][0] * nx + Q[j][1] * ny; if (d < mn2) mn2 = d; if (d > mx2) mx2 = d; }
        if (mx1 <= mn2 + 1e-9 || mx2 <= mn1 + 1e-9) return false;
      }
    }
    return true;
  }
  // Cyrus-Beck: parametri [t0,t1] del segmento a-b dentro il poligono convesso, o null.
  function clip(a, b, poly) {
    var s = area(poly) > 0 ? 1 : -1, t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1];
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length], ex = q[0] - p[0], ey = q[1] - p[1];
      var g0 = s * (ex * (a[1] - p[1]) - ey * (a[0] - p[0])), g1 = s * (ex * dy - ey * dx);
      if (Math.abs(g1) < 1e-12) { if (g0 < 0) return null; continue; }
      var t = -g0 / g1;
      if (g1 > 0) { if (t > t0) t0 = t; } else { if (t < t1) t1 = t; }
      if (t0 > t1) return null;
    }
    return [t0, t1];
  }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function dist(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }
  function unit(a, b) { var l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  function segHitsPoly(a, b, sp) { var c = clip(a, b, sp); return !!c && c[1] - c[0] > 1e-6; }
  function orient(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
  function segsCross(a, b, c, d) {   // incrocio proprio (non il semplice contatto degli estremi)
    var o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
    var e = 0.5 * Math.max(dist(a, b), dist(c, d)) * 0.02;
    return ((o1 > e && o2 < -e) || (o1 < -e && o2 > e)) && ((o3 > e && o4 < -e) || (o3 < -e && o4 > e));
  }
  function bboxOf(pts) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; });
    return { x0: x0, y0: y0, x1: x1, y1: y1 };
  }

  /* ------------------------------------------------------------------ modello */
  function cardMax(m) { return m === undefined || m === null ? '' : String(m); }
  function cardTxt(min, max) { return '(' + min + ',' + cardMax(max) + ')'; }
  function attrCardSuffix(a) { var c = a.card || '1,1'; return c === '1,1' ? '' : ' (' + c + ')'; }

  function indice(model) {
    var I = { ent: {}, rel: {}, attr: {}, gen: {} };
    (model.entita || []).forEach(function (e) {
      I.ent[e.id] = e;
      (function visita(lista, owner) { (lista || []).forEach(function (a) { I.attr[a.id] = { a: a, owner: owner }; visita(a.componenti, owner); }); })(e.attributi, e.id);
    });
    (model.relazioni || []).forEach(function (r) {
      I.rel[r.id] = r;
      (function visita(lista, owner) { (lista || []).forEach(function (a) { I.attr[a.id] = { a: a, owner: owner }; visita(a.componenti, owner); }); })(r.attributi, r.id);
    });
    (model.generalizzazioni || []).forEach(function (g) { I.gen[g.id] = g; });
    return I;
  }
  function figlioDi(model, id) {
    return (model.generalizzazioni || []).some(function (g) { return (g.figlie || []).indexOf(id) >= 0; });
  }
  // componenti dell'identificatore: { attrs:[id], rels:[id] }
  function idComps(e) {
    if (e.identificatore) return { attrs: (e.identificatore.attributi || []).slice(), rels: (e.identificatore.esterni || []).slice() };
    return { attrs: (e.attributi || []).filter(function (a) { return a.id_interno; }).map(function (a) { return a.id; }), rels: [] };
  }

  /* ------------------------------------------------------------------ validazione */
  function valida(model) {
    var err = [];
    if (!model || typeof model !== 'object') return ['Il modello concettuale manca o non è un oggetto.'];
    var ids = {};
    function nuovoId(id, dove) {
      if (!id || typeof id !== 'string') { err.push(dove + ': id mancante'); return; }
      if (ids[id]) err.push('Id duplicato: "' + id + '" (' + dove + ')');
      ids[id] = true;
    }
    var ents = model.entita || [], rels = model.relazioni || [], gens = model.generalizzazioni || [];
    if (!ents.length) err.push('Nessuna entità.');
    function num(v) { return typeof v === 'number' && isFinite(v); }
    function controllaAttr(lista, owner, prof) {
      (lista || []).forEach(function (a) {
        nuovoId(a.id, 'attributo di ' + owner);
        if (!a.nome) err.push('Attributo ' + a.id + ': nome mancante');
        if (a.id && a.id.indexOf(owner + '.') !== 0) err.push('Attributo ' + a.id + ': l\'id deve iniziare con "' + owner + '."');
        if (a.card !== undefined && !/^[01],(1|N)$/.test(a.card)) err.push('Attributo ' + a.id + ': card "' + a.card + '" non valida (ammesse 1,1 0,1 1,N 0,N)');
        if (a.componenti) {
          if (!a.componenti.length) err.push('Attributo composto ' + a.id + ': componenti vuoti');
          if (prof >= 1) err.push('Attributo ' + a.id + ': i composti annidati non sono supportati');
          controllaAttr(a.componenti, owner, prof + 1);
        }
      });
    }
    ents.forEach(function (e) {
      nuovoId(e.id, 'entità');
      if (!e.nome) err.push('Entità ' + e.id + ': nome mancante');
      if (!num(e.x) || !num(e.y)) err.push('Entità ' + e.id + ': coordinate x,y mancanti');
      controllaAttr(e.attributi, e.id, 0);
    });
    var I = indice(model);
    rels.forEach(function (r) {
      nuovoId(r.id, 'relazione');
      if (!r.nome) err.push('Relazione ' + r.id + ': nome mancante');
      if (!num(r.x) || !num(r.y)) err.push('Relazione ' + r.id + ': coordinate x,y mancanti');
      controllaAttr(r.attributi, r.id, 0);
      var rami = r.rami || [];
      if (rami.length < 2) err.push('Relazione ' + r.id + ': servono almeno 2 rami (ne ha ' + rami.length + ')');
      var perEnt = {};
      rami.forEach(function (b) {
        if (!I.ent[b.entita]) err.push('Relazione ' + r.id + ': ramo verso entità inesistente "' + b.entita + '"');
        perEnt[b.entita] = (perEnt[b.entita] || 0) + 1;
        if (!(b.min === 0 || b.min === 1 || (typeof b.min === 'number' && b.min >= 0))) err.push('Relazione ' + r.id + ': min non valido');
        if (!(b.max === 1 || b.max === 'N' || (typeof b.max === 'number' && b.max >= 1))) err.push('Relazione ' + r.id + ': max non valido ("' + b.max + '")');
        if (num(b.min) && num(b.max) && b.min > b.max) err.push('Relazione ' + r.id + ': min > max');
      });
      rami.forEach(function (b) {
        if (perEnt[b.entita] > 1 && !b.ruolo) err.push('Relazione ' + r.id + ': relazione ricorsiva su "' + b.entita + '": ogni ramo deve avere il ruolo');
      });
    });
    gens.forEach(function (g) {
      nuovoId(g.id, 'generalizzazione');
      if (!I.ent[g.padre]) err.push('Generalizzazione ' + g.id + ': padre inesistente "' + g.padre + '"');
      if (!g.figlie || !g.figlie.length) err.push('Generalizzazione ' + g.id + ': nessuna figlia');
      (g.figlie || []).forEach(function (f) { if (!I.ent[f]) err.push('Generalizzazione ' + g.id + ': figlia inesistente "' + f + '"'); if (f === g.padre) err.push('Generalizzazione ' + g.id + ': il padre è anche figlia'); });
    });
    ents.forEach(function (e) {
      var ic = e.identificatore, ereditato = figlioDi(model, e.id);
      var comps = idComps(e);
      if (!comps.attrs.length && !comps.rels.length && !ereditato) err.push('Entità ' + e.id + ': nessun identificatore');
      if (ereditato && (comps.attrs.length || comps.rels.length)) err.push('Entità ' + e.id + ': è figlia di una generalizzazione e eredita l\'identificatore: non deve averne uno proprio');
      comps.attrs.forEach(function (a) { if (!I.attr[a] || I.attr[a].owner !== e.id) err.push('Entità ' + e.id + ': l\'identificatore usa l\'attributo "' + a + '" che non le appartiene'); });
      comps.rels.forEach(function (r) {
        var R = I.rel[r];
        if (!R) { err.push('Entità ' + e.id + ': identificatore esterno su relazione inesistente "' + r + '"'); return; }
        if (!(R.rami || []).some(function (b) { return b.entita === e.id; })) err.push('Entità ' + e.id + ': la relazione identificante "' + r + '" non la collega');
      });
      if (ic && ic.attributi && ic.attributi.length === 1 && !(ic.esterni && ic.esterni.length)) {
        var A = I.attr[ic.attributi[0]];
        if (A && A.a.id_interno !== true) err.push('Entità ' + e.id + ': l\'attributo identificatore "' + A.a.id + '" deve avere id_interno:true');
      }
    });
    return err;
  }

  /* ------------------------------------------------------------------ layout */
  var U = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] };
  var V = { e: [0, 1], w: [0, 1], n: [1, 0], s: [1, 0] };
  var SIDES = ['e', 'w', 'n', 's'];
  var EPS = 1.2;

  function mkPoly(id, kind, poly, group, extra) {
    var r = { id: id, kind: kind, poly: poly, sp: shrink(poly, EPS), group: group };
    if (extra) for (var k in extra) r[k] = extra[k];
    return r;
  }
  function mkSeg(id, kind, a, b, group, extra) {
    var r = { id: id, kind: kind, a: a, b: b, group: group };
    if (extra) for (var k in extra) r[k] = extra[k];
    return r;
  }
  function boxPoly(cx, cy, w, h) { return rectPoly(cx, cy, w, h); }

  function layout(model) {
    var L = { ents: [], rels: [], branches: [], gens: [], attrs: [], bridges: [], polys: [], segs: [], avvisi: [], model: model };
    var entMap = {}, relMap = {};
    var I = indice(model);

    (model.entita || []).forEach(function (e) {
      var w = Math.max(112, tw(e.nome, FS_ENT, true) + 36), h = 46;
      var o = { kind: 'ent', id: e.id, nome: e.nome, x: e.x, y: e.y, w: w, h: h, src: e, poly: rectPoly(e.x, e.y, w, h) };
      entMap[e.id] = o; L.ents.push(o);
      L.polys.push(mkPoly(e.id, 'ent', o.poly, e.id));
    });
    (model.relazioni || []).forEach(function (r) {
      var w = Math.max(112, tw(r.nome, FS_REL, true) * 1.36 + 10), h = 66;
      var o = { kind: 'rel', id: r.id, nome: r.nome, x: r.x, y: r.y, w: w, h: h, src: r, poly: diamondPoly(r.x, r.y, w, h) };
      relMap[r.id] = o; L.rels.push(o);
      L.polys.push(mkPoly(r.id, 'rel', o.poly, r.id));
    });

    /* ---- rami entità-relazione */
    L.rels.forEach(function (R) {
      var rami = R.src.rami || [], count = {}, seen = {};
      rami.forEach(function (b) { count[b.entita] = (count[b.entita] || 0) + 1; });
      var usati = {};
      rami.forEach(function (b) {
        var E = entMap[b.entita]; if (!E) return;
        var n = count[b.entita], j = seen[b.entita] || 0; seen[b.entita] = j + 1;
        var u = unit([E.x, E.y], [R.x, R.y]), p = [-u[1], u[0]];
        var o = (j - (n - 1) / 2) * (n > 1 ? 30 : 0), o2 = o * 0.45;
        var A = [E.x + p[0] * o, E.y + p[1] * o], B = [R.x + p[0] * o2, R.y + p[1] * o2];
        var cE = clip(A, B, E.poly), cR = clip(A, B, R.poly);
        if (!cE || !cR) { A = [E.x, E.y]; B = [R.x, R.y]; cE = clip(A, B, E.poly); cR = clip(A, B, R.poly); }
        var P1 = lerp(A, B, cE[1]), P2 = lerp(A, B, cR[0]);
        var bid = R.id + ':' + (b.ruolo || b.entita);
        if (usati[bid]) bid += '#' + j;
        usati[bid] = true;
        var br = { id: bid, rel: R.id, ent: E.id, a: P1, b: P2, min: b.min, max: b.max, ruolo: b.ruolo || null, card: null, role: null };
        L.branches.push(br);
        L.segs.push(mkSeg(bid, 'branch', P1, P2, R.id, { ent: E.id, rel: R.id }));
      });
    });

    /* ---- generalizzazioni (geometria) */
    (model.generalizzazioni || []).forEach(function (g) {
      var P = entMap[g.padre]; if (!P) return;
      var ch = (g.figlie || []).map(function (f) { return entMap[f]; }).filter(Boolean);
      if (!ch.length) return;
      var G = { id: g.id, src: g, padre: g.padre, figlie: ch.map(function (c) { return c.id; }), lines: [], tip: null, dir: null, shaftB: null, J: null, label: null, tot: !!g.totale && ch.length > 1, labelText: null };
      if (ch.length === 1) {
        var c = ch[0], cs = clip([c.x, c.y], [P.x, P.y], c.poly), cp = clip([c.x, c.y], [P.x, P.y], P.poly);
        var a = lerp([c.x, c.y], [P.x, P.y], cs[1]), tip = lerp([c.x, c.y], [P.x, P.y], cp[0]);
        G.lines.push({ a: a, b: tip, figlia: c.id }); G.tip = tip; G.dir = unit(a, tip); G.shaftA = a;
        L.segs.push(mkSeg(g.id + ':' + c.id, 'gen', a, tip, g.id, { ent: [c.id, P.id] }));
        G.single = true;
      } else {
        var cc = [0, 0]; ch.forEach(function (c) { cc[0] += c.x / ch.length; cc[1] += c.y / ch.length; });
        var d = unit([P.x, P.y], cc), far = [P.x + d[0] * 3000, P.y + d[1] * 3000];
        var exitD = clip([P.x, P.y], far, P.poly)[1] * 3000;
        var dmin = 1e9; ch.forEach(function (c) { dmin = Math.min(dmin, dist([P.x, P.y], [c.x, c.y]) - Math.max(c.h / 2, 18)); });
        var gap = Math.min(64, Math.max(30, (dmin - exitD) * 0.5));
        var J = [P.x + d[0] * (exitD + gap), P.y + d[1] * (exitD + gap)];
        G.J = J;
        ch.forEach(function (c) {
          var cs = clip([c.x, c.y], J, c.poly), a = lerp([c.x, c.y], J, cs[1]);
          G.lines.push({ a: a, b: J, figlia: c.id });
          L.segs.push(mkSeg(g.id + ':' + c.id, 'gen', a, J, g.id, { ent: [c.id] }));
        });
        var cp2 = clip(J, [P.x, P.y], P.poly), tip2 = lerp(J, [P.x, P.y], cp2[0]);
        G.tip = tip2; G.dir = unit(J, tip2); G.shaftA = J;
        L.segs.push(mkSeg(g.id + ':padre', 'gen', J, tip2, g.id, { ent: [P.id] }));
        G.labelText = '(' + (g.totale ? 't' : 'p') + ',' + (g.esclusiva ? 'e' : 's') + ')';
      }
      // punta della freccia (triangolo)
      var bs = [G.tip[0] - G.dir[0] * 17, G.tip[1] - G.dir[1] * 17], nn = [-G.dir[1], G.dir[0]];
      G.head = [G.tip, [bs[0] + nn[0] * 9, bs[1] + nn[1] * 9], [bs[0] - nn[0] * 9, bs[1] - nn[1] * 9]];
      L.polys.push(mkPoly(g.id + ':punta', 'genhead', G.head, g.id));
      L.gens.push(G);
    });

    /* ---- etichette: cardinalità e ruoli dei rami, etichetta delle generalizzazioni */
    function conta(poly, segsEsclusi) {
      var n = 0, sp = shrink(poly, 1);
      L.polys.forEach(function (o) { if (satHit(sp, o.sp)) n++; });
      L.segs.forEach(function (s) { if (segsEsclusi && segsEsclusi.indexOf(s.id) >= 0) return; if (segHitsPoly(s.a, s.b, sp)) n++; });
      return n;
    }
    function piazzaVicino(a, b, w, h, ts, id, kind, group) {
      var u = unit(a, b), n = [u[1], -u[0]];
      if (n[1] > 0 || (n[1] === 0 && n[0] < 0)) n = [-n[0], -n[1]];
      var off = Math.abs(n[0]) * w / 2 + Math.abs(n[1]) * h / 2 + 3, best = null;
      for (var i = 0; i < ts.length; i++) {
        for (var s = 0; s < 2; s++) {
          var sg = s ? -1 : 1;
          var c = [a[0] + u[0] * ts[i] + n[0] * sg * off, a[1] + u[1] * ts[i] + n[1] * sg * off];
          var poly = boxPoly(c[0], c[1], w, h), k = conta(poly);
          if (!best || k < best.k) best = { c: c, k: k, poly: poly };
          if (k === 0) { i = ts.length; break; }
        }
      }
      if (best.k) L.avvisi.push('Etichetta ' + id + ' sovrapposta (' + best.k + ')');
      L.polys.push(mkPoly(id, kind, best.poly, group));
      return { x: best.c[0], y: best.c[1], w: w, h: h };
    }
    var TS = [8, 14, 20, 28, 36, 46, 58, 72];
    // prima le cardinalità (vicino all'entità), poi i ruoli (sul segmento)
    var compEsterne = {};
    (model.entita || []).forEach(function (e) { (idComps(e).rels).forEach(function (r) { compEsterne[r + ':' + e.id] = true; }); });
    L.branches.forEach(function (br) {
      var txt = cardTxt(br.min, br.max), w = tw(txt, FS_CARD, true) + 6, h = 18;
      var ts = TS.map(function (t) { return t + (compEsterne[br.rel + ':' + br.ent] ? 56 : 0); });
      br.card = piazzaVicino(br.a, br.b, w, h, ts, br.id + '#card', 'card', br.rel);
      br.card.text = txt;
    });
    L.branches.forEach(function (br) {
      if (!br.ruolo) return;
      var w = tw(br.ruolo, FS_CARD, false) + 12, h = 20, best = null;
      [.5, .56, .44, .62, .38, .68, .32, .74].forEach(function (f) {
        if (best && best.k === 0) return;
        var c = lerp(br.a, br.b, f), poly = boxPoly(c[0], c[1], w, h), k = conta(poly, [br.id]);
        if (!best || k < best.k) best = { c: c, k: k, poly: poly };
      });
      if (best.k) L.avvisi.push('Ruolo ' + br.id + ' sovrapposto (' + best.k + ')');
      L.polys.push(mkPoly(br.id + '#ruolo', 'ruolo', best.poly, br.rel));
      br.role = { x: best.c[0], y: best.c[1], w: w, h: h, text: br.ruolo };
    });
    L.gens.forEach(function (G) {
      if (!G.labelText) return;
      var w = tw(G.labelText, FS_CARD, true) + 6;
      G.label = piazzaVicino(G.shaftA, G.tip, w, 18, [4, 10, 16, 24, 32], G.id + '#etichetta', 'genlabel', G.id);
      G.label.text = G.labelText;
    });

    /* ---- attributi */
    var cx = 0, cy = 0, nsh = 0;
    L.ents.concat(L.rels).forEach(function (o) { cx += o.x; cy += o.y; nsh++; });
    var centro = [cx / Math.max(1, nsh), cy / Math.max(1, nsh)];

    function toNode(a, owner) {
      var n = { id: a.id, nome: a.nome, card: a.card, text: a.nome + attrCardSuffix(a), src: a, filled: false };
      if (a.componenti && a.componenti.length) n.comp = a.componenti.map(function (c) { return toNode(c, owner); });
      return n;
    }
    function slotAlong(n, horiz) {
      var lw = tw(n.text, FS) + 6;
      if (!n.comp) return horiz ? 26 : Math.max(lw + 14, 40);
      var m = n.comp.length;
      if (horiz) return Math.max(32, m * 26);
      var tot = 0; n.comp.forEach(function (c) { tot += slotAlong(c, false); });
      return Math.max(tw(n.text, FS) + 38, tot);
    }

    function costruisci(owner, nodes, side, D0, shift) {
      var horiz = side === 'e' || side === 'w', u = U[side], v = V[side];
      var ext = horiz ? owner.w / 2 : owner.h / 2;
      function W(a, b) { return [owner.x + u[0] * (ext + a) + v[0] * b, owner.y + u[1] * (ext + a) + v[1] * b]; }
      var out = { polys: [], segs: [], draw: [], stems: {} };
      var slots = nodes.map(function (n) { return slotAlong(n, horiz); });
      var total = 0; slots.forEach(function (s) { total += s; }); total += 4 * (nodes.length - 1);
      var cur = -total / 2 + shift, bs = [];
      nodes.forEach(function (n, i) { bs.push(cur + slots[i] / 2); cur += slots[i] + 4; });
      var maxAbs = 0; bs.forEach(function (b) { maxAbs = Math.max(maxAbs, Math.abs(b)); });
      var half = horiz ? owner.h / 2 - 9 : owner.w / 2 - 14;
      var scale = (owner.kind === 'ent' && maxAbs > half) ? half / maxAbs : 1;

      function leaf(n, aC, b, S, parentId) {
        var C = W(aC, b), r = 7;
        out.segs.push(mkSeg(n.id, 'stem', S, C, owner.id, { attr: n.id }));
        out.polys.push(mkPoly(n.id + '#c', 'attrc', ellPoly(C[0], C[1], r + 1, r + 1, 10), owner.id, { attr: n.id }));
        var lw = tw(n.text, FS) + 6, a1 = aC + r + 4, Cb, tx, anchor;
        if (horiz) { Cb = W(a1 + lw / 2, b); anchor = side === 'e' ? 'start' : 'end'; tx = side === 'e' ? Cb[0] - lw / 2 + 3 : Cb[0] + lw / 2 - 3; }
        else { Cb = W(a1 + 9, b); anchor = 'middle'; tx = Cb[0]; }
        out.polys.push(mkPoly(n.id + '#t', 'attrt', boxPoly(Cb[0], Cb[1], lw, 18), owner.id, { attr: n.id }));
        out.draw.push({ t: 'attr', id: n.id, owner: owner.id, parent: parentId || null, cx: C[0], cy: C[1], r: r, S: S,
          text: n.nome, suffix: attrCardSuffix(n.src), tx: tx, ty: Cb[1] + 5, anchor: anchor, node: n });
        out.stems[n.id] = { a: S, b: C };
      }
      function nodo(n, aNear, b, S) {
        if (!n.comp) { leaf(n, aNear, b, S); return; }
        var rx = tw(n.text, FS) / 2 + 14, ry = 14, hf = horiz ? rx : ry;
        var N = W(aNear, b), Ce = W(aNear + hf, b);
        out.segs.push(mkSeg(n.id, 'stem', S, N, owner.id, { attr: n.id }));
        out.polys.push(mkPoly(n.id + '#e', 'attre', ellPoly(Ce[0], Ce[1], rx, ry, 24), owner.id, { attr: n.id }));
        out.draw.push({ t: 'comp', id: n.id, owner: owner.id, cx: Ce[0], cy: Ce[1], rx: rx, ry: ry, S: S, N: N, text: n.nome, suffix: attrCardSuffix(n.src), node: n });
        out.stems[n.id] = { a: S, b: N };
        var cs = n.comp.map(function (c) { return slotAlong(c, horiz); }), tot = 0;
        cs.forEach(function (s) { tot += s; }); tot += 4 * (cs.length - 1);
        var cur2 = b - tot / 2, aCh = aNear + 2 * hf + 32, ep = ellPoly(Ce[0], Ce[1], rx, ry, 48);
        n.comp.forEach(function (c, i) {
          var bc = cur2 + cs[i] / 2; cur2 += cs[i] + 4;
          var Cc = W(aCh, bc), t = clip(Ce, Cc, ep)[1], Sc = lerp(Ce, Cc, t);
          leaf(c, aCh, bc, Sc, n.id);
        });
      }
      nodes.forEach(function (n, i) {
        var b = bs[i], near = W(D0, b), S;
        if (owner.kind === 'ent') S = W(0, b * scale);
        else { var t = clip([owner.x, owner.y], near, owner.poly)[1]; S = lerp([owner.x, owner.y], near, t); }
        nodo(n, D0, b, S);
      });
      return out;
    }

    function conflitti(res) {
      var n = 0, i, j;
      for (i = 0; i < res.polys.length; i++) {
        var P = res.polys[i];
        for (j = 0; j < L.polys.length; j++) if (satHit(P.sp, L.polys[j].sp)) n++;
        for (j = 0; j < L.segs.length; j++) if (segHitsPoly(L.segs[j].a, L.segs[j].b, P.sp)) n++;
      }
      for (i = 0; i < res.segs.length; i++) {
        var s = res.segs[i];
        for (j = 0; j < L.polys.length; j++) if (segHitsPoly(s.a, s.b, L.polys[j].sp)) n++;
        for (j = 0; j < L.segs.length; j++) if (segsCross(s.a, s.b, L.segs[j].a, L.segs[j].b)) n++;
      }
      return n;
    }

    // ordina i nodi: gli attributi dell'identificatore composto stanno vicini, dal lato della relazione identificante
    function ordina(owner, nodes, side, shift) {
      var comps = owner.kind === 'ent' ? idComps(owner.src) : { attrs: [], rels: [] };
      var idn = [], altri = [];
      nodes.forEach(function (n) { (comps.attrs.indexOf(n.id) >= 0 ? idn : altri).push(n); });
      if (!idn.length || !altri.length) return nodes;
      var v = V[side], push = 0;
      comps.rels.forEach(function (rid) {
        var br = L.branches.filter(function (b) { return b.rel === rid && b.ent === owner.id; })[0];
        if (br) push += (br.a[0] - owner.x) * v[0] + (br.a[1] - owner.y) * v[1];
      });
      return push - (shift || 0) > 8 ? altri.concat(idn) : idn.concat(altri);   // il gruppo di attributi è spostato di shift: gli identificatori stanno dal lato della relazione
    }

    var ordineOwner = L.ents.concat(L.rels).map(function (o) {
      var nn = (o.src.attributi || []).length, ww = 0;
      (o.src.attributi || []).forEach(function (a) { ww += tw(a.nome, FS); });
      return { o: o, w: nn * 100 + ww + dist([o.x, o.y], centro) / 100 };
    }).sort(function (a, b) { return b.w - a.w; });

    ordineOwner.forEach(function (rec) {
      var owner = rec.o, attrs = owner.src.attributi || [];
      if (!attrs.length) return;
      var nodes = attrs.map(function (a) { return toNode(a, owner.id); });
      var forced = owner.src.lato && U[owner.src.lato] ? [owner.src.lato] : SIDES;
      var best = null;
      function prova(spec, groups) {
        var res = { polys: [], segs: [], draw: [], stems: {} };
        groups.forEach(function (g) {
          var r = costruisci(owner, ordina(owner, g.nodes, g.side, spec.shift), g.side, spec.D, spec.shift);
          res.polys = res.polys.concat(r.polys); res.segs = res.segs.concat(r.segs); res.draw = res.draw.concat(r.draw);
          for (var k in r.stems) res.stems[k] = r.stems[k];
        });
        var k = conflitti(res), cost = k * 10000 + (spec.D - 30) * 0.8 + Math.abs(spec.shift) * 0.4 + spec.pen;
        if (!best || cost < best.cost) best = { cost: cost, k: k, res: res, spec: spec };
        return k === 0;
      }
      var Ds = [30, 44, 60, 80, 110], shifts = [0, 20, -20, 40, -40, 70, -70, 100, -100, 130, -130, 160, -160];
      forced.forEach(function (side) {
        var u = U[side], dir = unit([owner.x, owner.y], centro);
        var toward = Math.max(0, u[0] * dir[0] + u[1] * dir[1]);
        var pen = toward * 14 + ((side === 'n' || side === 's') ? 3 : 0);
        if (owner.kind === 'ent') idComps(owner.src).rels.forEach(function (rid) {   // gli attributi dell'identificatore non stiano dal lato opposto alla relazione identificante
          L.branches.forEach(function (b) { if (b.rel === rid && b.ent === owner.id) { var ub = unit([owner.x, owner.y], b.a); var dp = u[0] * ub[0] + u[1] * ub[1]; if (dp < -0.4) pen += 60; else if (dp < 0.4 && Math.abs(ub[1]) > Math.abs(ub[0]) && idComps(owner.src).attrs.length) pen += 80; } });   // relazione in verticale: gli attributi di fianco farebbero tagliare l'angolo dell'entità al segmento dell'identificatore
        });
        Ds.forEach(function (D) { shifts.forEach(function (sh) { prova({ D: D, shift: sh, pen: pen }, [{ side: side, nodes: nodes }]); }); });
      });
      if (best.k > 0 && nodes.length > 1) {
        var h = Math.ceil(nodes.length / 2), g1 = nodes.slice(0, h), g2 = nodes.slice(h);
        forced.forEach(function (s1) { forced.forEach(function (s2) {
          if (s1 === s2) return;
          Ds.forEach(function (D) { [0, 20, -20, 40, -40].forEach(function (sh) { prova({ D: D, shift: sh, pen: 30 }, [{ side: s1, nodes: g1 }, { side: s2, nodes: g2 }]); }); });
        }); });
      }
      if (best.k > 0) L.avvisi.push('Attributi di ' + owner.id + ' sovrapposti (' + best.k + ')');
      best.res.polys.forEach(function (p) { L.polys.push(p); });
      best.res.segs.forEach(function (s) { L.segs.push(s); });
      best.res.draw.forEach(function (d) { L.attrs.push(d); });
      owner.stems = best.res.stems;
    });

    /* ---- identificatori composti (segmento che taglia i collegamenti e termina con pallino pieno) */
    L.ents.forEach(function (E) {
      var comps = idComps(E.src), tot = comps.attrs.length + comps.rels.length;
      var attrNodes = L.attrs.filter(function (d) { return d.owner === E.id && comps.attrs.indexOf(d.id) >= 0; });
      if (tot <= 1) {
        attrNodes.forEach(function (d) { d.filled = true; });
        return;
      }
      var items = [];
      comps.attrs.forEach(function (aid) { if (E.stems && E.stems[aid]) items.push({ kind: 'attr', id: aid, a: E.stems[aid].a, b: E.stems[aid].b }); });
      comps.rels.forEach(function (rid) {
        var br = L.branches.filter(function (b) { return b.rel === rid && b.ent === E.id; })[0];
        if (br) items.push({ kind: 'rel', id: rid, a: br.a, b: br.b, bid: br.id });
      });
      if (!items.length) return;
      var ang = function (p) { return Math.atan2(p[1] - E.y, p[0] - E.x); };
      var best = null;
      for (var dd = 26; dd <= 120; dd += 4) {
        var pts = items.map(function (it) { var l = dist(it.a, it.b), t = Math.min(dd, l * (it.kind === 'attr' ? 0.5 : 0.7)) / (l || 1); return lerp(it.a, it.b, t); });
        // ordine: attributi per angolo, poi relazioni
        var order = items.map(function (it, i) { return { it: it, p: pts[i] }; }).sort(function (x, y) {
          if (x.it.kind !== y.it.kind) return x.it.kind === 'attr' ? -1 : 1;
          return ang(x.p) - ang(y.p);
        });
        // gli attributi su lati diversi: ordine angolare continuo (evita salti)
        var poly = order.map(function (o) { return o.p; });
        var line = [], k;
        if (poly.length === 1) {
          var u = unit(order[0].it.a, order[0].it.b), nn = [-u[1], u[0]];
          line = [[poly[0][0] - nn[0] * 11, poly[0][1] - nn[1] * 11], [poly[0][0] + nn[0] * 11, poly[0][1] + nn[1] * 11]];
        } else {
          var d0 = unit(poly[1], poly[0]), d1 = unit(poly[poly.length - 2], poly[poly.length - 1]);
          var inizio = comps.rels.length ? 7 : 15, fine = comps.rels.length ? 13 : 7;   // solo attributi: il pallino sta all'inizio (estremo libero)
          line = [[poly[0][0] + d0[0] * inizio, poly[0][1] + d0[1] * inizio]].concat(poly).concat([[poly[poly.length - 1][0] + d1[0] * fine, poly[poly.length - 1][1] + d1[1] * fine]]);
        }
        k = 0;
        var memb = {}; order.forEach(function (o) { memb[o.it.kind === 'attr' ? o.it.id : o.it.bid] = true; });
        var Ep = shrink(E.poly, -7);
        for (var i = 0; i < line.length - 1; i++) {
          if (segHitsPoly(line[i], line[i + 1], Ep)) k++;
          L.polys.forEach(function (P) { if (P.id !== E.id && segHitsPoly(line[i], line[i + 1], P.sp) && !(P.kind === 'card' && false)) k++; });
          L.segs.forEach(function (S) { var sid = S.kind === 'stem' ? S.attr : S.id; if (!memb[sid] && segsCross(line[i], line[i + 1], S.a, S.b)) k++; });
        }
        var dot = comps.rels.length || line.length < 3 ? line[line.length - 1] : line[0];
        L.polys.forEach(function (P) { if (satHit(shrink(ellPoly(dot[0], dot[1], 5, 5, 8), 0.5), P.sp)) k++; });
        if (!best || k < best.k) best = { k: k, line: line, dot: dot, members: memb };
        if (k === 0) break;
      }
      if (best.k) L.avvisi.push('Identificatore di ' + E.id + ' attraversa altri elementi (' + best.k + ')');
      L.bridges.push({ id: E.id + '#id', owner: E.id, line: best.line, dot: best.dot, members: best.members, attrs: comps.attrs, rels: comps.rels });
      for (var q = 0; q < best.line.length - 1; q++) L.segs.push(mkSeg(E.id + '#id' + q, 'bridge', best.line[q], best.line[q + 1], E.id, { members: best.members }));
      L.polys.push(mkPoly(E.id + '#iddot', 'iddot', ellPoly(best.dot[0], best.dot[1], 5, 5, 8), E.id));
    });

    L.entMap = entMap; L.relMap = relMap; L.index = I;
    L.bbox = calcolaBox(L, true);
    return L;
  }

  function calcolaBox(L, conAttr) {
    var pts = [];
    function addPoly(p) { p.forEach(function (q) { pts.push(q); }); }
    L.ents.concat(L.rels).forEach(function (o) { addPoly(o.poly); });
    L.branches.forEach(function (b) { if (b.card) addPoly(boxPoly(b.card.x, b.card.y, b.card.w, b.card.h)); if (b.role) addPoly(boxPoly(b.role.x, b.role.y, b.role.w, b.role.h)); });
    L.gens.forEach(function (g) { addPoly(g.head); if (g.label) addPoly(boxPoly(g.label.x, g.label.y, g.label.w, g.label.h)); g.lines.forEach(function (l) { pts.push(l.a); }); });
    if (conAttr) {
      L.polys.forEach(function (p) { if (p.kind === 'attrc' || p.kind === 'attrt' || p.kind === 'attre' || p.kind === 'iddot') addPoly(p.poly); });
    }
    var b = bboxOf(pts);
    return { x: b.x0 - 14, y: b.y0 - 14, w: b.x1 - b.x0 + 28, h: b.y1 - b.y0 + 28 };
  }

  /* ------------------------------------------------------------------ verifica sovrapposizioni */
  function collisioni(L) {
    var out = [], i, j, P = L.polys, S = L.segs;
    for (i = 0; i < P.length; i++) for (j = i + 1; j < P.length; j++) {
      if (satHit(P[i].sp, P[j].sp)) out.push('Sovrapposizione: ' + P[i].id + ' (' + P[i].kind + ') con ' + P[j].id + ' (' + P[j].kind + ')');
    }
    for (i = 0; i < S.length; i++) for (j = 0; j < P.length; j++) {
      var s = S[i], p = P[j];
      if (s.kind === 'branch' && p.kind === 'ruolo' && p.id === s.id + '#ruolo') continue;   // il ruolo sta sul suo segmento
      if (s.kind === 'bridge' && p.id === s.group + '#iddot') continue;
      if (s.kind === 'stem' && p.attr === s.attr) continue;            // il gambo tocca il suo pallino
      if (s.kind === 'gen' && p.kind === 'genhead' && p.group === s.group) continue;   // l'asta arriva alla punta
      if (segHitsPoly(s.a, s.b, p.sp)) out.push('Linea ' + s.id + ' (' + s.kind + ') attraversa ' + p.id + ' (' + p.kind + ')');
    }
    for (i = 0; i < S.length; i++) for (j = i + 1; j < S.length; j++) {
      var a = S[i], b = S[j];
      if (a.kind === 'bridge' && (a.members[b.kind === 'stem' ? b.attr : b.id])) continue;
      if (b.kind === 'bridge' && (b.members[a.kind === 'stem' ? a.attr : a.id])) continue;
      if (a.kind === 'bridge' && b.kind === 'bridge') continue;
      if (segsCross(a.a, a.b, b.a, b.b)) out.push('Linee che si incrociano: ' + a.id + ' e ' + b.id);
    }
    return out;
  }

  /* ------------------------------------------------------------------ SVG */
  var CSS = [
    '.er-svg{display:block;width:100%;height:auto;background:var(--bg,#15120f);border-radius:12px;font-family:var(--f-text,"Public Sans",system-ui,sans-serif)}',
    '.er-svg text{fill:var(--er-text,#f4eee3);font-size:15px}',
    '.er-svg .er-box{fill:var(--er-fill,#1e1a15);stroke-width:2.6}',
    '.er-svg .er-ent .er-box{stroke:var(--er-entita,#78b8da)}',
    '.er-svg .er-rel .er-box{stroke:var(--er-relazione,#d9a441)}',
    '.er-svg .er-ent text{font-weight:700;font-size:18px;text-anchor:middle;letter-spacing:.02em}',
    '.er-svg .er-rel text{font-weight:700;font-size:14px;text-anchor:middle}',
    '.er-svg .er-ln{stroke:var(--er-attributo,#d2c8b8);stroke-width:2;fill:none}',
    '.er-svg .er-stem{stroke:var(--er-attributo,#d2c8b8);stroke-width:1.8;fill:none}',
    '.er-svg .er-dot{fill:var(--er-fill,#1e1a15);stroke:var(--er-attributo,#d2c8b8);stroke-width:2}',
    '.er-svg .er-dot.er-pieno{fill:var(--er-id,#f4eee3);stroke:var(--er-id,#f4eee3)}',
    '.er-svg .er-idline{stroke:var(--er-id,#f4eee3);stroke-width:2.2;fill:none}',
    '.er-svg .er-iddot{fill:var(--er-id,#f4eee3);stroke:var(--er-id,#f4eee3);stroke-width:1}',
    '.er-svg .er-attr text{fill:var(--er-text,#f4eee3);font-size:15px}',
    '.er-svg .er-attr .er-sfx{fill:var(--text-dim,#d2c8b8);font-size:14px}',
    '.er-svg .er-ell{fill:var(--er-fill,#1e1a15);stroke:var(--er-attributo,#d2c8b8);stroke-width:2}',
    '.er-svg .er-ell-t{text-anchor:middle}',
    '.er-svg .er-card text{font-size:14px;font-weight:700;text-anchor:middle;fill:var(--er-text,#f4eee3)}',
    '.er-svg .er-ruolo rect{fill:var(--bg,#15120f)}',
    '.er-svg .er-ruolo text{font-size:14px;font-style:italic;text-anchor:middle;fill:var(--text-dim,#d2c8b8)}',
    '.er-svg .er-gen .er-gl{stroke:var(--er-gen,#c8a0e2);stroke-width:2.4;fill:none}',
    '.er-svg .er-gen .er-head{stroke:var(--er-gen,#c8a0e2);stroke-width:2.4;stroke-linejoin:round;fill:var(--er-gen,#c8a0e2)}',
    '.er-svg .er-gen .er-head.er-vuota{fill:var(--bg,#15120f)}',
    '.er-svg .er-gen text{font-size:14px;font-weight:700;text-anchor:middle;fill:var(--er-gen,#c8a0e2)}',
    '.er-svg .er-dim{opacity:.55}',
    '.er-svg .er-hl .er-box{stroke:var(--accent-alt,#f0c169);stroke-width:4.4;fill:#47381f;fill:color-mix(in srgb,var(--accent,#d9a441) 22%,var(--er-fill,#1e1a15))}',
    '.er-svg .er-hl{filter:drop-shadow(0 0 5px rgba(240,193,105,.7))}',
    '.er-svg .er-hl .er-ln,.er-svg .er-hl .er-stem,.er-svg .er-hl .er-gl{stroke:var(--accent-alt,#f0c169);stroke-width:3.6}',
    '.er-svg .er-hl .er-head{stroke:var(--accent-alt,#f0c169);fill:var(--accent-alt,#f0c169)}',
    '.er-svg .er-hl .er-head.er-vuota{fill:var(--bg,#15120f)}',
    '.er-svg .er-hl .er-dot{stroke:var(--accent-alt,#f0c169);stroke-width:3.4}',
    '.er-svg .er-hl .er-dot.er-pieno{fill:var(--accent-alt,#f0c169)}',
    '.er-svg .er-hl .er-ell{stroke:var(--accent-alt,#f0c169);stroke-width:3.4;fill:#47381f;fill:color-mix(in srgb,var(--accent,#d9a441) 22%,var(--er-fill,#1e1a15))}',
    '.er-svg .er-hl text{font-weight:700}',
    '.er-svg .er-hl .er-ruolo rect,.er-svg .er-hl.er-ruolo rect{fill:var(--bg,#15120f)}',
    '.er-svg .er-hl.er-card text,.er-svg .er-hl .er-card text{fill:var(--accent-alt,#f0c169)}'
  ].join('');

  function attrVisible(vis, d) {
    if (!vis) return true;
    if (vis.attrs[d.id] || vis.attrs[d.owner + '.*']) return true;
    if (d.parent && (vis.attrs[d.parent])) return true;
    return false;
  }

  function svg(L, o) {
    o = o || {};
    var model = L.model;
    var showAttr = o.showAttributes !== false, showCard = o.showCardinality !== false;
    var hlList = o.highlight || [], hl = {};
    hlList.forEach(function (k) { hl[k] = true; });
    var anyHl = hlList.length > 0, dim = o.dim !== false && anyHl;
    var vis = null;
    if (o.visible) {   // { ids: {id:true}, } — passi
      vis = { ids: o.visible, attrs: o.visible };
    }
    function isHlAttr(d) { return !!(hl[d.id] || hl[d.owner + '.*'] || (d.parent && hl[d.parent])); }
    function visEnt(id) { return !vis || !!vis.ids[id]; }
    function cls(base, on, extra) { return base + (on ? ' er-hl' : (dim ? ' er-dim' : '')) + (extra ? ' ' + extra : ''); }
    var view = o.view || (showAttr ? L.bbox : calcolaBox(L, false));
    var parts = [];
    var titolo = o.title || 'Diagramma E/R';
    var desc = L.ents.map(function (e) { return e.nome; }).join(', ');
    parts.push('<svg class="er-svg" xmlns="http://www.w3.org/2000/svg" viewBox="' + f1(view.x) + ' ' + f1(view.y) + ' ' + f1(view.w) + ' ' + f1(view.h) + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(titolo + '. Entità: ' + desc + '.') + '"' + (o.styleAttr ? ' style="' + o.styleAttr + '"' : '') + '>');
    parts.push('<style>' + CSS + '</style>');

    // generalizzazioni
    L.gens.forEach(function (G) {
      var gv = !vis || (vis.ids[G.id] && visEnt(G.padre) && G.figlie.some(visEnt));
      if (!gv) return;
      var on = !!hl[G.id];
      parts.push('<g class="' + cls('er-gen', on) + '" data-er-id="' + esc(G.id) + '">');
      G.lines.forEach(function (l) { if (vis && !visEnt(l.figlia)) return; parts.push('<line class="er-gl" x1="' + f1(l.a[0]) + '" y1="' + f1(l.a[1]) + '" x2="' + f1(l.b[0]) + '" y2="' + f1(l.b[1]) + '"/>'); });
      if (!G.single) parts.push('<line class="er-gl" x1="' + f1(G.shaftA[0]) + '" y1="' + f1(G.shaftA[1]) + '" x2="' + f1(G.tip[0]) + '" y2="' + f1(G.tip[1]) + '"/>');
      parts.push('<polygon class="er-head' + (G.tot ? '' : ' er-vuota') + '" points="' + G.head.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"/>');
      if (G.label) parts.push('<text x="' + f1(G.label.x) + '" y="' + f1(G.label.y + 5) + '">' + esc(G.label.text) + '</text>');
      parts.push('</g>');
    });
    // rami
    L.branches.forEach(function (b) {
      if (vis && !(visEnt(b.rel) && visEnt(b.ent))) return;
      var on = !!(hl[b.rel] || hl[b.id]);
      parts.push('<g class="' + cls('er-branch', on) + '" data-er-id="' + esc(b.id) + '">');
      parts.push('<line class="er-ln" x1="' + f1(b.a[0]) + '" y1="' + f1(b.a[1]) + '" x2="' + f1(b.b[0]) + '" y2="' + f1(b.b[1]) + '"/>');
      if (b.role) parts.push('<g class="er-ruolo"><rect x="' + f1(b.role.x - b.role.w / 2) + '" y="' + f1(b.role.y - b.role.h / 2) + '" width="' + f1(b.role.w) + '" height="' + f1(b.role.h) + '"/><text x="' + f1(b.role.x) + '" y="' + f1(b.role.y + 5) + '">' + esc(b.role.text) + '</text></g>');
      if (showCard) parts.push('<g class="er-card"><text x="' + f1(b.card.x) + '" y="' + f1(b.card.y + 5) + '">' + esc(b.card.text) + '</text></g>');
      parts.push('</g>');
    });
    // attributi e identificatori
    if (showAttr) {
      L.attrs.forEach(function (d) {
        if (!visEnt(d.owner)) return;
        if (!attrVisible(vis && vis.attrs ? { attrs: vis.attrs } : null, d)) return;
        var on = isHlAttr(d) || false;
        var owner = L.entMap[d.owner] || L.relMap[d.owner];
        var filled = d.filled || false;
        if (d.t === 'comp') {
          parts.push('<g class="' + cls('er-attr', on) + '" data-er-id="' + esc(d.id) + '"><line class="er-stem" x1="' + f1(d.S[0]) + '" y1="' + f1(d.S[1]) + '" x2="' + f1(d.N[0]) + '" y2="' + f1(d.N[1]) + '"/>' +
            '<ellipse class="er-ell" cx="' + f1(d.cx) + '" cy="' + f1(d.cy) + '" rx="' + f1(d.rx) + '" ry="' + f1(d.ry) + '"/>' +
            '<text class="er-ell-t" x="' + f1(d.cx) + '" y="' + f1(d.cy + 5) + '" text-anchor="middle">' + esc(d.text) + (d.suffix ? '<tspan class="er-sfx">' + esc(d.suffix) + '</tspan>' : '') + '</text></g>');
          return;
        }
        parts.push('<g class="' + cls('er-attr', on) + '" data-er-id="' + esc(d.id) + '"><line class="er-stem" x1="' + f1(d.S[0]) + '" y1="' + f1(d.S[1]) + '" x2="' + f1(d.cx) + '" y2="' + f1(d.cy) + '"/>' +
          '<circle class="er-dot' + (filled ? ' er-pieno' : '') + '" cx="' + f1(d.cx) + '" cy="' + f1(d.cy) + '" r="' + d.r + '"/>' +
          '<text x="' + f1(d.tx) + '" y="' + f1(d.ty) + '" text-anchor="' + d.anchor + '">' + esc(d.text) + (d.suffix ? '<tspan class="er-sfx">' + esc(d.suffix) + '</tspan>' : '') + '</text></g>');
      });
      L.bridges.forEach(function (B) {
        if (!visEnt(B.owner)) return;
        var okAttr = B.attrs.every(function (a) { return !vis || vis.attrs[a] || vis.attrs[B.owner + '.*']; });
        var okRel = B.rels.every(function (r) { return !vis || vis.ids[r]; });
        if (!okAttr || !okRel) return;
        var on = !!hl[B.owner] || B.attrs.some(function (a) { return hl[a]; });
        parts.push('<g class="' + cls('er-bridge', on) + '"><polyline class="er-idline" points="' + B.line.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"/><circle class="er-iddot" cx="' + f1(B.dot[0]) + '" cy="' + f1(B.dot[1]) + '" r="5.5"/></g>');
      });
    }
    // figure (sopra le linee)
    L.ents.forEach(function (e) {
      if (!visEnt(e.id)) return;
      var on = !!hl[e.id];
      parts.push('<g class="' + cls('er-ent', on) + '" data-er-id="' + esc(e.id) + '"><rect class="er-box" x="' + f1(e.x - e.w / 2) + '" y="' + f1(e.y - e.h / 2) + '" width="' + f1(e.w) + '" height="' + f1(e.h) + '" rx="3"/><text x="' + f1(e.x) + '" y="' + f1(e.y + 6) + '">' + esc(e.nome) + '</text></g>');
    });
    L.rels.forEach(function (r) {
      if (!visEnt(r.id)) return;
      var on = !!hl[r.id];
      parts.push('<g class="' + cls('er-rel', on) + '" data-er-id="' + esc(r.id) + '"><polygon class="er-box" stroke-linejoin="round" points="' + r.poly.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"/><text x="' + f1(r.x) + '" y="' + f1(r.y + 5) + '">' + esc(r.nome) + '</text></g>');
    });
    parts.push('</svg>');
    return parts.join('');
  }

  /* ------------------------------------------------------------------ componente React: ER */
  var CSS_UI = [
    '.er-fig{margin:0;position:relative}',
    '.er-fig .er-holder{position:relative}',
    '.er-fig figcaption{margin-top:.5em;font-size:var(--fs-sm,15px);color:var(--text-muted,#b0a28b);text-align:center}',
    '.er-ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;margin-top:.6em}',
    '.er-btn{min-height:44px;min-width:44px;padding:0 16px;border-radius:10px;border:1.5px solid var(--border,#4a3f33);background:var(--bg-light,#29231d);color:var(--text,#f4eee3);cursor:pointer;font-size:var(--fs-sm,15px);font-weight:600}',
    '.er-btn:hover{border-color:var(--accent,#d9a441)}',
    '.er-btn[disabled]{opacity:.45;cursor:default}',
    '.er-passo{font-size:var(--fs-sm,15px);color:var(--text-dim,#d2c8b8)}',
    '.er-zoom-btn{display:none;margin-top:.6em}',
    '@media (max-width:600px){.er-zoom-btn{display:inline-flex;align-items:center;justify-content:center}}',
    '.er-over{position:fixed;inset:0;z-index:1000;background:var(--bg,#15120f);display:flex;flex-direction:column}',
    '.er-over-bar{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid var(--border,#4a3f33)}',
    '.er-over-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}',
    '.er-over-body .er-svg{width:max(900px,160vw);max-width:none;height:auto}',
    '.rel-wrap{position:relative;overflow-x:auto;padding:4px 0}',
    '.rel-rows{position:relative;font-family:var(--f-mono,"IBM Plex Mono",ui-monospace,monospace);font-size:var(--fs-sm,15px);line-height:1.5;white-space:nowrap;color:var(--text,#f4eee3)}',
    '.rel-row{padding:6px 0 15px}',
    '.rel-nome{font-weight:700;color:var(--er-entita,#78b8da);letter-spacing:.02em}',
    '.rel-c{padding:1px 3px;border-radius:4px}',
    '.rel-c.pk{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px}',
    '.rel-c.fk{font-style:italic}',
    '.rel-c.hl,.rel-nome.hl{background:color-mix(in srgb,var(--accent,#d9a441) 28%,var(--bg-card,#1e1a15));outline:2px solid var(--accent-alt,#f0c169);font-weight:700}',
    '.rel-svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}',
    '.rel-svg path{fill:none;stroke:var(--info-t,#78b8da);stroke-width:1.8}',
    '.rel-svg .rel-ah{fill:var(--info-t,#78b8da);stroke:none}'
  ].join('');
  var cssOk = false;
  function iniettaCss() {
    if (cssOk || typeof document === 'undefined') return;
    cssOk = true;
    var s = document.createElement('style'); s.setAttribute('data-er', '1'); s.textContent = CSS_UI; document.head.appendChild(s);
  }

  function ER(p) {
    var R = global.React, h = R.createElement;
    iniettaCss();
    var model = p.model;
    var L = R.useMemo(function () { return layout(model); }, [model]);
    var st = R.useState(typeof p.step === 'number' ? p.step : 0), k = st[0], setK = st[1];
    var zs = R.useState(false), zoom = zs[0], setZoom = zs[1];
    var steps = p.steps && p.steps.length ? p.steps : null;
    var idx = typeof p.step === 'number' ? p.step : k;
    var last = steps ? steps.length - 1 : 0;
    var ref = R.useRef({ idx: idx, last: last });
    ref.current = { idx: idx, last: last };
    var gestore = R.useMemo(function () {
      return {
        avanti: function () { var r = ref.current; if (!steps || typeof p.step === 'number' || r.idx >= r.last) return false; setK(r.idx + 1); return true; },
        indietro: function () { var r = ref.current; if (!steps || typeof p.step === 'number' || r.idx <= 0) return false; setK(r.idx - 1); return true; }
      };
    }, [!!steps, p.step]);
    if (global.Deck && global.Deck.usaPassi) global.Deck.usaPassi(gestore);
    R.useEffect(function () { if (typeof p.step === 'number') setK(p.step); }, [p.step]);

    var opts = { showCardinality: p.showCardinality !== false, showAttributes: p.showAttributes !== false, view: p.view, dim: p.dim, title: p.caption || p.title };
    var hl = (p.highlight || []).slice();
    if (steps) {
      var vis = {}, i;
      for (i = 0; i <= idx; i++) steps[i].forEach(function (id) { vis[id] = true; });
      opts.visible = vis;
      // evidenzia gli id del passo corrente (se non c'è già un highlight esplicito)
      if (!p.highlight) { hl = steps[idx].slice(); opts.dim = p.dim === true; }
    }
    opts.highlight = hl;
    if (p.height) opts.styleAttr = 'height:' + (typeof p.height === 'number' ? p.height + 'px' : p.height);
    var markup = svg(L, opts);
    var big = svg(L, Object.assign({}, opts, { styleAttr: null }));

    var ctl = steps && typeof p.step !== 'number' ? h('div', { className: 'er-ctl' },
      h('button', { type: 'button', className: 'er-btn', disabled: idx <= 0, onClick: function () { setK(Math.max(0, idx - 1)); } }, '← Indietro'),
      h('span', { className: 'er-passo', 'aria-live': 'polite' }, 'Passo ' + (idx + 1) + ' di ' + steps.length),
      h('button', { type: 'button', className: 'er-btn', disabled: idx >= last, onClick: function () { setK(Math.min(last, idx + 1)); } }, 'Avanti →')) : null;
    return h('figure', { className: 'er-fig' + (p.className ? ' ' + p.className : ''), style: p.style },
      h('div', { className: 'er-holder', dangerouslySetInnerHTML: { __html: markup } }),
      p.caption ? h('figcaption', null, p.caption) : null,
      ctl,
      h('div', { style: { textAlign: 'center' } }, h('button', { type: 'button', className: 'er-btn er-zoom-btn', onClick: function () { setZoom(true); } }, 'Ingrandisci')),
      zoom ? h('div', { className: 'er-over', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Diagramma ingrandito' },
        h('div', { className: 'er-over-bar' }, h('span', { className: 'er-passo' }, 'Scorri per spostarti'),
          h('button', { type: 'button', className: 'er-btn', onClick: function () { setZoom(false); } }, 'Chiudi')),
        h('div', { className: 'er-over-body', dangerouslySetInnerHTML: { __html: big } })) : null);
  }

  /* ------------------------------------------------------------------ Rel: schema logico */
  function logicoDa(tabelle) {
    return (tabelle || []).map(function (t) {
      var fk = {}; (t.fk || []).forEach(function (f) { f.colonne.forEach(function (c) { fk[c] = true; }); });
      return t.nome.toUpperCase() + '(' + t.colonne.map(function (c) { return ((t.pk || []).indexOf(c.nome) >= 0 ? '_' + c.nome + '_' : c.nome) + (fk[c.nome] ? '*' : ''); }).join(', ') + ')';
    });
  }

  function Rel(p) {
    var R = global.React, h = R.createElement;
    iniettaCss();
    var tabelle = p.tables || [], hlSet = {};
    (p.highlight || []).forEach(function (x) { hlSet[x] = true; });
    var arrows = p.arrows !== false;
    var wrap = R.useRef(null);
    var ps = R.useState({ paths: [], pad: 20 }), geom = ps[0], setGeom = ps[1];

    function misura() {
      var w = wrap.current; if (!w || !arrows) return;
      var base = w.querySelector('.rel-rows'); if (!base) return;
      var br = base.getBoundingClientRect(), paths = [], lanes = [];
      var maxR = 0;
      tabelle.forEach(function (t) { var row = base.querySelector('[data-row="' + t.nome + '"]'); if (row) { var rr = row.firstChild.getBoundingClientRect ? row.getBoundingClientRect() : null; var span = row.querySelector('.rel-fine'); if (span) maxR = Math.max(maxR, span.getBoundingClientRect().right - br.left); } });
      var jobs = [];
      tabelle.forEach(function (t) {
        var rowEl = base.querySelector('[data-row="' + t.nome + '"]'); if (!rowEl) return;
        (t.fk || []).forEach(function (f, fi) {
          var cs = f.colonne.map(function (c) { return base.querySelector('[data-c="' + t.nome + '.' + c + '"]'); }).filter(Boolean);
          var dst = base.querySelector('[data-row="' + f.tabella + '"] .rel-fine');
          if (!cs.length || !dst) return;
          var r0 = cs[0].getBoundingClientRect(), r1 = cs[cs.length - 1].getBoundingClientRect(), rd = dst.getBoundingClientRect();
          var xs = (r0.left + r1.right) / 2 - br.left, ys = Math.max(r0.bottom, r1.bottom) - br.top;
          jobs.push({ xs: xs, ys: ys, xd: rd.right - br.left + 4, yd: (rd.top + rd.bottom) / 2 - br.top, ti: fi, src: t.nome, dst: f.tabella });
        });
      });
      jobs.forEach(function (j, n) {
        var lo = Math.min(j.ys, j.yd), hi = Math.max(j.ys, j.yd), lane = 0;
        while (lanes[lane] && lanes[lane].some(function (iv) { return !(hi < iv[0] - 6 || lo > iv[1] + 6); })) lane++;
        (lanes[lane] = lanes[lane] || []).push([lo, hi]);
        j.lane = lane;
      });
      var offs = {};
      jobs.forEach(function (j) {
        var o = offs[j.src] = (offs[j.src] || 0) + 1, dy = 3 + o * 3;
        var lx = maxR + 22 + j.lane * 13, y1 = j.ys + dy;
        var d = 'M' + f1(j.xs) + ',' + f1(j.ys) + ' V' + f1(y1) + ' H' + f1(lx) + ' V' + f1(j.yd) + ' H' + f1(j.xd + 8);
        paths.push({ d: d, ah: 'M' + f1(j.xd) + ',' + f1(j.yd) + ' l9,-5 v10 z' });
      });
      var nl = lanes.length, pad = arrows ? Math.max(20, maxR + 22 + nl * 13 + 14 - (base.getBoundingClientRect().width)) : 20;
      var tot = { paths: paths, pad: Math.ceil(maxR + 22 + nl * 13 + 14), w: Math.ceil(br.width), h: Math.ceil(br.height) };
      if (JSON.stringify(tot) !== JSON.stringify(geom)) setGeom(tot);
    }
    R.useLayoutEffect(misura);
    R.useEffect(function () {
      function r() { misura(); }
      window.addEventListener('resize', r);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(r);
      return function () { window.removeEventListener('resize', r); };
    }, []);

    var rows = tabelle.map(function (t) {
      var fkc = {}; (t.fk || []).forEach(function (f) { f.colonne.forEach(function (c) { fkc[c] = true; }); });
      var tag = hlSet[t.nome] || hlSet[t.nome.toUpperCase()];
      var kids = [h('span', { key: 'n', className: 'rel-nome' + (tag ? ' hl' : '') }, t.nome.toUpperCase()), '('];
      t.colonne.forEach(function (c, i) {
        var pk = (t.pk || []).indexOf(c.nome) >= 0, fk = !!fkc[c.nome], on = hlSet[t.nome + '.' + c.nome];
        if (i) kids.push(', ');
        kids.push(h('span', { key: c.nome, 'data-c': t.nome + '.' + c.nome, className: 'rel-c' + (pk ? ' pk' : '') + (fk ? ' fk' : '') + (on ? ' hl' : ''), title: c.tipo + (c.null ? ', può essere NULL' : '') }, c.nome));
      });
      kids.push(h('span', { key: 'f', className: 'rel-fine' }, ')'));
      return h('div', { key: t.nome, className: 'rel-row', 'data-row': t.nome }, kids);
    });
    return h('figure', { className: 'rel-fig', style: Object.assign({ margin: 0 }, p.style) },
      h('div', { className: 'rel-wrap scrollx', ref: wrap, role: 'group', 'aria-label': 'Schema logico: ' + logicoDa(tabelle).join('; ') },
        h('div', { className: 'rel-rows', style: { paddingRight: arrows ? geom.pad : 0 } }, rows,
          arrows && geom.paths.length ? h('svg', { className: 'rel-svg', width: geom.w || 10, height: geom.h || 10, 'aria-hidden': 'true' },
            geom.paths.map(function (q, i) { return h('g', { key: i }, h('path', { d: q.d }), h('path', { className: 'rel-ah', d: q.ah })); })) : null)),
      p.caption ? h('figcaption', { style: { textAlign: 'center', marginTop: '.5em', color: 'var(--text-muted,#b0a28b)', fontSize: 'var(--fs-sm,15px)' } }, p.caption) : null);
  }

  /* ------------------------------------------------------------------ esportazione */
  ER.valida = valida; ER.layout = layout; ER.svg = svg; ER.collisioni = collisioni; ER.logicoDa = logicoDa;
  ER.testo = { larghezza: tw }; ER.versione = 1; ER.Rel = Rel;

  if (typeof module !== 'undefined' && module.exports) module.exports = ER;
  if (typeof window !== 'undefined') {
    window.ER = ER; window.Rel = Rel;
    window.UI = window.UI || {};
    window.UI.ER = ER; window.UI.Rel = Rel;
  }
})(typeof window !== 'undefined' ? window : globalThis);
