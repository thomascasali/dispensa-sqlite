#!/usr/bin/env node
/* genera-seed.js — genera i seed JavaScript dei database a partire dagli script SQL.

   Perche': da file:// il browser non permette fetch() di file locali, quindi i dati
   di esempio devono stare in un <script>. Questo script crea assets/db/<nome>.js:

       window.SEED = window.SEED || {};
       SEED.suonami = { ddl: "...", dati: "..." };

   Fonte: sql/*.sql (copie di docs/caso-studio/ nel repo di lavoro; nel repo pubblico
   la cartella docs/ non c'e' e si usano le copie gia' presenti).
   Convenzione dei nomi, per ogni database <nome>:
       <nome>-sqlite.sql          DDL (obbligatorio)
       <nome>-dati.sql            dati (per Suonami: dati.sql)
   Gli script MySQL (<nome>-mysql.sql) sono solo copiati, non entrano nei seed.

   Uso:   node scripts/genera-seed.js            sincronizza (se c'e' docs/caso-studio) e genera
          node scripts/genera-seed.js --check    non scrive: esce 1 se i seed non sono aggiornati
          node scripts/genera-seed.js --check --no-sync   confronta solo sql/ e assets/db/ (senza docs/)
   Nessuno modifica a mano assets/db/*.js: si rigenerano con questo script. */
'use strict';
const fs = require('fs');
const path = require('path');

const RADICE = path.resolve(__dirname, '..');
const DIR_SQL = path.join(RADICE, 'sql');
const DIR_DB = path.join(RADICE, 'assets', 'db');
const SORGENTE = path.resolve(RADICE, '..', 'docs', 'caso-studio');
const soloControllo = process.argv.includes('--check');
const senzaSync = process.argv.includes('--no-sync'); // non copia da docs/caso-studio (usato dal test)

let differenze = 0;

function scrivi(file, contenuto) {
  const esiste = fs.existsSync(file);
  if (esiste && fs.readFileSync(file, 'utf8') === contenuto) return false;
  differenze++;
  if (soloControllo) { console.log('DA AGGIORNARE: ' + path.relative(RADICE, file)); return true; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contenuto);
  console.log((esiste ? 'aggiornato  ' : 'creato      ') + path.relative(RADICE, file));
  return true;
}

/* 1. sincronizza gli .sql dalla cartella del caso di studio, se presente */
if (!senzaSync && fs.existsSync(SORGENTE)) {
  for (const f of fs.readdirSync(SORGENTE).filter((x) => x.endsWith('.sql')).sort()) {
    scrivi(path.join(DIR_SQL, f), fs.readFileSync(path.join(SORGENTE, f), 'utf8'));
  }
} else if (!senzaSync) {
  console.log('(docs/caso-studio non trovata: uso gli script gia\' presenti in sql/)');
}

/* 2. un seed per ogni <nome>-sqlite.sql che abbia i dati */
const nomi = fs.existsSync(DIR_SQL)
  ? fs.readdirSync(DIR_SQL).filter((f) => /-sqlite\.sql$/.test(f)).map((f) => f.replace(/-sqlite\.sql$/, '')).sort()
  : [];
if (!nomi.length) { console.error('Nessun *-sqlite.sql in sql/'); process.exit(1); }

let generati = 0;
for (const nome of nomi) {
  const fileDdl = path.join(DIR_SQL, nome + '-sqlite.sql');
  const fileDati = [nome + '-dati.sql', nome === 'suonami' ? 'dati.sql' : null]
    .filter(Boolean).map((f) => path.join(DIR_SQL, f)).find((f) => fs.existsSync(f));
  const ddl = fs.readFileSync(fileDdl, 'utf8').replace(/\r\n/g, '\n');
  const dati = fileDati ? fs.readFileSync(fileDati, 'utf8').replace(/\r\n/g, '\n') : '';
  if (!fileDati) console.log('attenzione: ' + nome + ' senza file dati (seed con solo DDL)');
  const js =
    '/* GENERATO da scripts/genera-seed.js a partire da sql/' + path.basename(fileDdl) +
    (fileDati ? ' e sql/' + path.basename(fileDati) : '') + '. Non modificare a mano. */\n' +
    'window.SEED = window.SEED || {};\n' +
    'window.SEED[' + JSON.stringify(nome) + '] = ' +
    JSON.stringify({ ddl, dati }, null, 2) + ';' + String.fromCharCode(10);
  scrivi(path.join(DIR_DB, nome + '.js'), js);
  generati++;
}

console.log(generati + ' seed (' + nomi.join(', ') + '); ' +
  (differenze ? differenze + ' file ' + (soloControllo ? 'da aggiornare' : 'scritti') : 'tutto aggiornato'));
if (soloControllo && differenze) process.exit(1);
