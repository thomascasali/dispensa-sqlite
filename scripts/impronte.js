#!/usr/bin/env node
/* impronte.js — aggiorna le impronte `check` delle pagine a partire dalle soluzioni del docente.

   Le pagine pubbliche non contengono la query di soluzione ma solo l'impronta del risultato atteso:
     SqlExercise ... check={{"k":"r", ..., "i":"s07-e1"}}        (slide)
     { n: 17, ..., check: {"k":"r", ..., "i":"es-17"}, ... }     (esercizi/index.html)
   Le soluzioni stanno in docente/soluzioni.json (cartella non versionata), voci
     { chiave: "<file>#<i>", file, id, db, sql, text, vuoto }.

   Uso (da sql/):
     node scripts/impronte.js            riscrive i `check` che non coincidono
     node scripts/impronte.js --check    solo verifica (esce 1 se ce ne sono di diversi); senza docente/ avvisa ed esce 0
   Per aggiungere un esercizio: scrivere in pagina `check={{"i":"nuovo-id"}}` (qualunque contenuto), aggiungere la voce
   a docente/soluzioni.json ed eseguire lo script. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RADICE = path.resolve(__dirname, '..');
const JSON_SOLUZIONI = path.join(RADICE, 'docente', 'soluzioni.json');

/* Oggetti `check` di una pagina: [{a, b, obj}] (a..b = intervallo dell'oggetto JSON nel sorgente). */
function trovaCheck(src) {
  const out = [];
  const re = /\bcheck(?:=\{|:)\s*\{(?=\s*"k")/g;
  let m;
  while ((m = re.exec(src))) {
    const a = m.index + m[0].length - 1;
    let d = 0, i = a;
    for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && --d === 0) break; }
    const b = i + 1;
    let obj = null;
    try { obj = JSON.parse(src.slice(a, b)); } catch (e) { /* oggetto non valido */ }
    out.push({ a, b, obj, testo: src.slice(a, b) });
    re.lastIndex = b;
  }
  return out;
}

function trovaHtml(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!['node_modules', 'docente', '.git'].includes(e.name)) trovaHtml(p, out); }
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function caricaNucleo() {
  const initSqlJs = require('sql.js');
  require(path.join(RADICE, 'assets', 'sqlrunner.js'));
  const ctx = { window: {} };
  vm.createContext(ctx);
  const dir = path.join(RADICE, 'assets', 'db');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js')).sort()) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  globalThis.SEED = ctx.window.SEED;
  return initSqlJs().then((SQL) => { globalThis.SqlRunnerCore.impostaMotore(SQL); return { SQL, Core: globalThis.SqlRunnerCore }; });
}

module.exports = { trovaCheck, trovaHtml, caricaNucleo, JSON_SOLUZIONI, RADICE };

if (require.main === module) {
  const soloVerifica = process.argv.includes('--check');
  if (!fs.existsSync(JSON_SOLUZIONI)) {
    console.warn('docente/soluzioni.json assente: impronte non ricalcolate (le soluzioni non sono nel repository).');
    process.exit(0);
  }
  const voci = JSON.parse(fs.readFileSync(JSON_SOLUZIONI, 'utf8'));
  caricaNucleo().then(({ SQL, Core }) => {
    let diversi = 0, mancanti = 0;
    const perFile = {};
    voci.forEach((v) => { (perFile[v.file] = perFile[v.file] || []).push(v); });
    for (const [file, lista] of Object.entries(perFile)) {
      const p = path.join(RADICE, file);
      let src = fs.readFileSync(p, 'utf8');
      const sost = [];
      for (const v of lista) {
        const atteso = Core.calcolaCheck(SQL, v.db, v.sql);
        atteso.i = v.id;
        const trovato = trovaCheck(src).find((c) => c.obj && c.obj.i === v.id);
        if (!trovato) { console.error('Nessun check con i="' + v.id + '" in ' + file); mancanti++; continue; }
        const nuovo = JSON.stringify(atteso);
        if (nuovo !== trovato.testo) { diversi++; sost.push({ a: trovato.a, b: trovato.b, t: nuovo }); console.log((soloVerifica ? 'diverso: ' : 'aggiornato: ') + file + ' ' + v.id); }
      }
      if (!soloVerifica && sost.length) {
        sost.sort((x, y) => y.a - x.a).forEach((s) => { src = src.slice(0, s.a) + s.t + src.slice(s.b); });
        fs.writeFileSync(p, src);
      }
    }
    console.log(voci.length + ' soluzioni, ' + diversi + (soloVerifica ? ' diverse' : ' aggiornate') + ', ' + mancanti + ' senza check in pagina');
    process.exit(mancanti || (soloVerifica && diversi) ? 1 : 0);
  }).catch((e) => { console.error(e); process.exit(1); });
}
