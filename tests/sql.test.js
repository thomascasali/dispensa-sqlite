/* sql.test.js — test dell'esecutore SQL e dei seed.
   Uso (da sql/):   node scripts/genera-seed.js && node --test tests/sql.test.js

   Cosa verifica
   1. i seed (assets/db/*.js, generati da sql/*.sql) si caricano e Suonami ha i conteggi del PIANO §B.4;
   2. il nucleo di assets/sqlrunner.js: esecuzione di piu' istruzioni, errori in italiano, confronto con la
      soluzione, sola lettura;
   3. esercizi: le pagine servite non contengono soluzioni ma impronte `check`; se c'e' docente/soluzioni.json
      (non versionata) ogni soluzione deve eseguire, dare almeno una riga (salvo `"vuoto": true`) e corrispondere
      all'impronta nella pagina (si aggiorna con scripts/impronte.js); senza il file questi controlli si saltano;
   4. la vetrina da file:// con Playwright (si salta se playwright non e' installato).
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RADICE = path.resolve(__dirname, '..');
const initSqlJs = require('sql.js');
require(path.join(RADICE, 'assets', 'sqlrunner.js')); // con package.json di sql/ 'type: module' viene caricato come ESM: il nucleo si prende dal globale
const Core = globalThis.SqlRunnerCore;

/* ---- seed: eseguiti in un contesto isolato, come farebbe il browser ---- */
const SEED = {};
{
  const dir = path.join(RADICE, 'assets', 'db');
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js')).sort()) {
    vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  }
  Object.assign(SEED, ctx.window.SEED);
  globalThis.SEED = SEED; // creaDb legge i seed per nome da window.SEED (qui globalThis)
}

let SQL;
test.before(async () => {
  SQL = await initSqlJs();
  Core.impostaMotore(SQL);
});

const conta = (db, t) => db.exec('SELECT count(*) FROM ' + t)[0].values[0][0];
const valore = (db, q) => db.exec(q)[0].values[0][0];

/* ======================================================================= 1. seed */

test('seed: ci sono i database del piano e hanno DDL', () => {
  assert.ok(SEED.suonami, 'manca il seed suonami');
  assert.ok(SEED.biblioteca, 'manca il seed biblioteca (P3)');
  for (const [nome, s] of Object.entries(SEED)) {
    assert.ok(s.ddl && s.ddl.includes('CREATE TABLE'), nome + ': DDL vuoto');
  }
});

test('seed: ogni database si crea con DDL e dati, senza violazioni di chiavi esterne', () => {
  for (const nome of Object.keys(SEED)) {
    const db = Core.creaDb(SQL, nome);
    try {
      assert.equal(valore(db, 'PRAGMA foreign_keys'), 1, nome + ': chiavi esterne spente');
      const fk = db.exec('PRAGMA foreign_key_check');
      assert.equal(fk.length, 0, nome + ': violazioni FK ' + JSON.stringify(fk));
      assert.equal(valore(db, 'PRAGMA integrity_check'), 'ok');
    } finally { db.close(); }
  }
});

test('Suonami: conteggi del PIANO §B.4 e casi limite', () => {
  const db = Core.creaDb(SQL, 'suonami');
  const attesi = { genere: 14, artista: 24, solista: 16, gruppo: 8, membro: 14, album: 21, brano: 42, comprende: 45, utente: 25, segue: 32, playlist: 12, contiene: 38, ascolta: 41 };
  for (const [t, n] of Object.entries(attesi)) assert.equal(conta(db, t), n, 'righe in ' + t);
  assert.equal(valore(db, 'SELECT count(*) FROM brano'), 42);
  assert.equal(valore(db, "SELECT titolo FROM brano ORDER BY durata_sec DESC LIMIT 1"), 'Blue Rimini');
  assert.equal(valore(db, 'SELECT max(durata_sec) FROM brano'), 412);
  assert.equal(valore(db, 'SELECT count(DISTINCT id_brano) FROM comprende'), 42);
  assert.equal(valore(db, 'SELECT count(*) FROM comprende WHERE id_album = 21'), 3);
  assert.equal(valore(db, 'SELECT count(*) FROM utente WHERE id_utente NOT IN (SELECT id_utente FROM ascolta)'), 6);
  assert.equal(valore(db, 'SELECT count(*) FROM utente WHERE id_utente NOT IN (SELECT id_utente FROM playlist)'), 14);
  assert.equal(valore(db, 'SELECT count(*) FROM playlist WHERE pubblica = 0'), 2);
  db.close();
});

test('Suonami: le FK sono attive (cancellare un artista con album e\' rifiutato)', () => {
  const db = Core.creaDb(SQL, 'suonami');
  const r = Core.eseguiScript(db, 'DELETE FROM artista WHERE id_artista IN (SELECT id_artista FROM album)');
  assert.ok(r.errore);
  assert.match(r.errore.originale, /FOREIGN KEY constraint failed/);
  db.close();
});

test('seed: la generazione e\' aggiornata (genera-seed --check)', () => {
  const { spawnSync } = require('child_process');
  const r = spawnSync(process.execPath, [path.join(RADICE, 'scripts', 'genera-seed.js'), '--check', '--no-sync'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

/* ============================================================== 2. nucleo dell'esecutore */

test('eseguiScript: piu\' istruzioni, messaggi e risultati', () => {
  const db = Core.creaDb(SQL, 'vuoto');
  const r = Core.eseguiScript(db, 'CREATE TABLE t (a INTEGER); INSERT INTO t VALUES (1),(2),(3); UPDATE t SET a = a + 1 WHERE a > 1; SELECT * FROM t ORDER BY a;');
  assert.equal(r.errore, null);
  assert.equal(r.messaggi.length, 3);
  assert.match(r.messaggi[1].testo, /INSERT: 3 righe interessate/);
  assert.match(r.messaggi[2].testo, /UPDATE: 2 righe interessate/);
  assert.deepEqual(r.ultimo.righe, [[1], [3], [4]]);
  db.close();
});

test('eseguiScript: una SELECT senza righe conserva le colonne', () => {
  const db = Core.creaDb(SQL, 'suonami');
  const r = Core.eseguiScript(db, 'SELECT nome_arte, paese FROM artista WHERE 1 = 0');
  assert.deepEqual(r.ultimo.colonne, ['nome_arte', 'paese']);
  assert.equal(r.ultimo.righe.length, 0);
  db.close();
});

test('errori tradotti in italiano, con messaggio originale', () => {
  const db = Core.creaDb(SQL, 'suonami');
  const casi = [
    ['SELEC * FROM artista', /Errore di sintassi vicino a «SELEC»/, /syntax error/],
    ['SELECT * FROM artisti', /La tabella «artisti» non esiste/, /no such table/],
    ['SELECT nome FROM artista', /La colonna «nome» non esiste/, /no such column/],
    ["INSERT INTO utente (username, email, data_nascita, data_iscrizione) VALUES ('giulia_b', 'x@y.it', '2000-01-01', '2024-01-01')", /UNIQUE|chiave primaria/, /UNIQUE constraint failed: utente\.username/],
    ["INSERT INTO utente (username, email, data_nascita, data_iscrizione, piano) VALUES ('nuovo', 'n@y.it', '2000-01-01', '2024-01-01', 'gold')", /CHECK/, /CHECK constraint failed/],
    ["INSERT INTO artista (nome_arte, paese) VALUES (NULL, 'IT')", /non può essere NULL/, /NOT NULL constraint failed: artista\.nome_arte/],
    ['INSERT INTO album (titolo, anno, id_artista) VALUES (\'X\', 2020, 999)', /chiave esterna/, /FOREIGN KEY constraint failed/],
    ['SELECT count(*) FROM brano WHERE count(*) > 1', /Funzione di aggregazione/, /misuse of aggregate/],
    ['SELECT * FROM (SELECT', /Istruzione incompleta|Errore di sintassi/, /incomplete input|syntax error/],
    ['CREATE TABLE artista (a)', /esiste già/, /already exists/],
    ["INSERT INTO genere VALUES ('x')", /colonne ma hai indicato 1 valor/, /table genere has 3 columns but 1 values were supplied/],
    ['SELECT foo(1)', /La funzione «foo» non esiste/, /no such function/]
  ];
  for (const [sql, it, orig] of casi) {
    const r = Core.eseguiScript(db, sql);
    assert.ok(r.errore, 'atteso errore per: ' + sql);
    assert.match(r.errore.it, it, sql);
    assert.match(r.errore.originale, orig, sql);
  }
  db.close();
});

test('errore in mezzo allo script: le istruzioni precedenti restano eseguite', () => {
  const db = Core.creaDb(SQL, 'vuoto');
  const r = Core.eseguiScript(db, 'CREATE TABLE t (a); INSERT INTO t VALUES (1); SELECT * FROM nessuna;');
  assert.equal(r.errore.istruzione, 3);
  assert.equal(r.messaggi.length, 2);
  assert.equal(conta(db, 't'), 1);
  db.close();
});

test('sola lettura (queryOnly): le modifiche sono rifiutate, le SELECT no', () => {
  const db = Core.creaDb(SQL, 'suonami', { queryOnly: true });
  assert.equal(Core.eseguiScript(db, 'SELECT count(*) FROM brano').errore, null);
  const r = Core.eseguiScript(db, 'DELETE FROM brano');
  assert.match(r.errore.it, /sola lettura/);
  db.close();
});

test('Ripristina: un database nuovo dal seed torna ai dati iniziali', () => {
  let db = Core.creaDb(SQL, 'suonami');
  Core.eseguiScript(db, 'DELETE FROM ascolta; DELETE FROM contiene');
  assert.equal(conta(db, 'ascolta'), 0);
  db.close();
  db = Core.creaDb(SQL, 'suonami');
  assert.equal(conta(db, 'ascolta'), 41);
  db.close();
});

test('schemaDi: tabelle, PK e FK di Suonami', () => {
  const db = Core.creaDb(SQL, 'suonami');
  const s = Core.schemaDi(db);
  assert.equal(s.length, 13);
  const brano = s.find((t) => t.nome === 'brano');
  assert.deepEqual(brano.colonne.filter((c) => c.pk).map((c) => c.nome), ['id_brano']);
  assert.equal(brano.colonne.find((c) => c.nome === 'genere').fk, 'genere');
  db.close();
});

/* ===================================================================== confronto */

const verifica = (stud, sol) => Core.verifica(SQL, 'suonami', stud, sol);

test('confronto: risultato uguale con scritture diverse, nomi di colonna ignorati', () => {
  const sol = 'SELECT titolo FROM brano WHERE esplicito = 1';
  assert.equal(verifica('SELECT b.titolo AS t FROM brano b WHERE b.esplicito <> 0', sol).ok, true);
});

test('confronto: righe in ordine diverso valgono solo senza ORDER BY nella soluzione', () => {
  const asc = 'SELECT titolo FROM brano ORDER BY durata_sec';
  const desc = 'SELECT titolo FROM brano ORDER BY durata_sec DESC';
  assert.equal(verifica(desc, 'SELECT titolo FROM brano').ok, true);
  const r = verifica(desc, asc);
  assert.equal(r.ok, false);
  assert.match(r.motivo, /ordine/);
});

test('confronto: motivi di errore comprensibili', () => {
  const sol = 'SELECT titolo, durata_sec FROM brano WHERE durata_sec > 300';
  assert.match(verifica('SELECT titolo FROM brano WHERE durata_sec > 300', sol).motivo, /1 colonna, ne servono 2/);
  assert.match(verifica('SELECT titolo, durata_sec FROM brano', sol).motivo, /righe, ne servono/);
  assert.match(verifica('SELECT titolo, durata_sec + 1 FROM brano WHERE durata_sec > 300', sol).motivo, /valori sono diversi/);
  assert.match(verifica('DELETE FROM segue', sol).motivo, /non produce un risultato/);
});

test('confronto: istruzioni di modifica si confrontano sullo stato finale', () => {
  const sol = "UPDATE utente SET piano = 'premium' WHERE id_utente = 3";
  assert.equal(verifica("UPDATE utente SET piano = 'premium' WHERE id_utente IN (3)", sol).ok, true);
  assert.equal(verifica("UPDATE utente SET piano = 'premium' WHERE id_utente = 2", sol).ok, false);
  assert.equal(verifica('SELECT 1', sol).ok, false);
});

test('confronto: DDL confrontato su tabelle, colonne e tipi', () => {
  const sol = 'CREATE TABLE x (a INTEGER PRIMARY KEY, b TEXT NOT NULL)';
  assert.equal(verifica('create table x (a integer primary key, b text not null)', sol).ok, true);
  assert.equal(verifica('CREATE TABLE x (a INTEGER PRIMARY KEY, b TEXT)', sol).ok, false);
  assert.equal(verifica('CREATE TABLE y (a INTEGER PRIMARY KEY, b TEXT NOT NULL)', sol).ok, false);
});

test('confronto: i numeri reali si confrontano con tolleranza', () => {
  assert.equal(verifica('SELECT avg(durata_sec) FROM brano', 'SELECT sum(durata_sec) * 1.0 / count(*) FROM brano').ok, true);
});

/* ============================================ 3. esercizi: impronte e soluzioni del docente */

const { trovaCheck, trovaHtml, JSON_SOLUZIONI } = require(path.join(RADICE, 'scripts', 'impronte.js'));

const pagine = trovaHtml(RADICE, []);
const sorgenti = pagine.map((f) => ({ file: path.relative(RADICE, f).replace(/\\/g, '/'), src: fs.readFileSync(f, 'utf8') }));
const checks = sorgenti.flatMap(({ file, src }) => trovaCheck(src).map((c) => ({ file, obj: c.obj, testo: c.testo })));

test('estrattore: riconosce `check` in JSX e in proprieta\' di oggetto', () => {
  const src = '<SqlExercise check={{"k":"r","c":1,"t":{"x":{"n":1}},"i":"a"}} />\n{ n: 3, check: {"k":"s","i":"es-3"}, text: "x" }';
  const r = trovaCheck(src);
  assert.equal(r.length, 2);
  assert.equal(r[0].obj.i, 'a'); assert.equal(r[0].obj.t.x.n, 1);
  assert.equal(r[1].obj.i, 'es-3');
});

test('impronte: il confronto accetta il risultato giusto e rifiuta quello sbagliato (senza la soluzione)', () => {
  const sol = "SELECT titolo FROM brano WHERE esplicito = 1 ORDER BY durata_sec DESC;";
  const c = Core.calcolaCheck(SQL, 'suonami', sol);
  assert.equal(Core.verificaCheck(SQL, 'suonami', sol.toLowerCase(), c).ok, true);
  const v = Core.verificaCheck(SQL, 'suonami', 'SELECT titolo FROM brano WHERE esplicito = 1 ORDER BY durata_sec;', c);
  assert.equal(v.ok, false); assert.match(v.motivo, /ordine/);
  assert.match(Core.verificaCheck(SQL, 'suonami', 'SELECT titolo FROM brano;', c).motivo, /42 righe, ne servono 6/);
  const st = Core.calcolaCheck(SQL, 'suonami', "UPDATE utente SET piano = 'premium' WHERE id_utente = 3;");
  assert.equal(Core.verificaCheck(SQL, 'suonami', "UPDATE utente SET piano = 'premium' WHERE id_utente = 3;", st).ok, true);
  assert.equal(Core.verificaCheck(SQL, 'suonami', "UPDATE utente SET piano = 'free' WHERE id_utente = 3;", st).ok, false);
});

test('pagine servite: nessuna soluzione e nessun check malformato (' + checks.length + ' esercizi con impronta)', () => {
  for (const { file, src } of sorgenti) {
    assert.ok(!/\b(solution|expected)\s*[:=]/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), file + ': contiene una `solution`/`expected`: le soluzioni stanno in docente/');
    assert.ok(!/Mostra soluzione/.test(src), file + ': mostra una soluzione');
  }
  const viste = new Set();
  for (const c of checks) {
    assert.ok(c.obj && (c.obj.k === 'r' || c.obj.k === 's') && c.obj.i, c.file + ': check non valido ' + c.testo.slice(0, 60));
    const k = c.file + '#' + c.obj.i;
    assert.ok(!viste.has(k), 'check duplicato ' + k);
    viste.add(k);
  }
  const runner = fs.readFileSync(path.join(RADICE, 'assets', 'sqlrunner.js'), 'utf8');
  assert.ok(!/Mostra soluzione|p\.solution|p\.expected/.test(runner), 'sqlrunner.js non deve rendere soluzioni');
});

/* Le soluzioni stanno in docente/soluzioni.json (non versionata): in CI manca e questi test si saltano con avviso. */
const haSoluzioni = fs.existsSync(JSON_SOLUZIONI);
if (!haSoluzioni) console.warn('AVVISO: docente/soluzioni.json assente, controllo delle soluzioni saltato (cartella non versionata).');
const soluzioni = haSoluzioni ? JSON.parse(fs.readFileSync(JSON_SOLUZIONI, 'utf8')) : [];

test('soluzioni del docente: ' + soluzioni.length + ' voci, una per ogni check delle pagine', { skip: haSoluzioni ? false : 'docente/soluzioni.json assente (non versionata)' }, () => {
  const chiavi = new Set(soluzioni.map((v) => v.chiave));
  assert.equal(chiavi.size, soluzioni.length, 'chiavi duplicate in soluzioni.json');
  for (const c of checks) assert.ok(chiavi.has(c.file + '#' + c.obj.i), c.file + ' ' + c.obj.i + ': manca la soluzione in docente/soluzioni.json');
  assert.equal(soluzioni.length, checks.length, 'soluzioni e check non corrispondono');
});

for (const v of soluzioni) {
  test('soluzione: ' + v.chiave + ' :: ' + v.sql.replace(/\s+/g, ' ').slice(0, 60), () => {
    assert.ok(SEED[v.db] || v.db === 'vuoto', 'database «' + v.db + '» senza seed');
    const db = Core.creaDb(SQL, v.db);
    try {
      const r = Core.eseguiScript(db, v.sql);
      assert.equal(r.errore, null, r.errore && (r.errore.originale + ' (istruzione ' + r.errore.istruzione + ')'));
      if (r.ultimo && !v.vuoto) assert.ok(r.ultimo.righe.length >= 1, 'la soluzione non restituisce righe (se e\' voluto: "vuoto": true)');
    } finally { db.close(); }
    const atteso = Core.calcolaCheck(SQL, v.db, v.sql);
    atteso.i = v.id;
    const pagina = checks.find((c) => c.file === v.file && c.obj && c.obj.i === v.id);
    assert.ok(pagina, 'nessun check in ' + v.file);
    assert.equal(pagina.testo, JSON.stringify(atteso), 'impronta non aggiornata: node scripts/impronte.js');
    assert.equal(Core.verificaCheck(SQL, v.db, v.sql, atteso).ok, true, 'la soluzione non supera il proprio controllo');
  });
}

/* =============================================================== 4. vetrina (Playwright) */

let playwright = null;
try { playwright = require('playwright'); } catch (e) { /* non installato */ }

test('vetrina da file://: SELECT count(*) FROM brano -> 42, errori, confronto, ripristino', { skip: playwright ? false : 'playwright non installato (npm install in sql/tests)', timeout: 120000 }, async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errori = [];
    page.on('pageerror', (e) => errori.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|favicon/.test(m.text())) errori.push('console: ' + m.text()); });
    await page.goto('file:///' + path.join(RADICE, 'tests', 'runner-vetrina.html').replace(/\\/g, '/'));
    const runner = (titolo) => page.locator('.sqlr', { has: page.locator('textarea[aria-label="Editor SQL: ' + titolo + '"]') });
    const esegui = async (titolo) => {
      const r = runner(titolo);
      await r.getByRole('button', { name: /Esegui/ }).waitFor({ state: 'visible', timeout: 60000 });
      await page.waitForFunction((t) => {
        const b = [...document.querySelectorAll('.sqlr')].find((x) => x.querySelector('textarea[aria-label="Editor SQL: ' + t + '"]'));
        return b && !b.querySelector('.sqlr-btn.primary').disabled;
      }, titolo, { timeout: 60000 });
      await r.getByRole('button', { name: /Esegui/ }).click();
      return r;
    };

    // 1. il criterio di P2
    let r = await esegui('conta brani');
    await r.locator('.sqlr-table td').first().waitFor();
    assert.equal((await r.locator('.sqlr-table td').first().innerText()).trim(), '42');
    assert.ok(await r.locator('.sqlr-schema').isVisible(), 'schema a lato');

    // 2. piu' risultati, NULL e vuota distinti, maxRows
    r = await esegui('piu risultati');
    assert.equal(await r.locator('.sqlr-table').count(), 2);
    assert.match(await r.locator('.sqlr-out').innerText(), /mostrate le prime 5/);
    assert.equal(await r.locator('td.null').first().innerText(), 'NULL');
    assert.equal(await r.locator('td.vuota', { hasText: '""' }).count(), 1);

    // 3. errore in italiano
    r = await esegui('errore sintassi');
    const err = await r.locator('.sqlr-box.err').innerText();
    assert.match(err, /Errore di sintassi vicino a «SELEC»/);
    assert.match(err, /near "SELEC": syntax error/);

    // 4. violazione di FK, poi ripristino
    r = await esegui('violazione fk');
    assert.match(await r.locator('.sqlr-box.err').innerText(), /chiave esterna/);
    await r.locator('textarea').fill('DELETE FROM ascolta; SELECT count(*) AS n FROM ascolta;');
    await r.locator('textarea').press('Control+Enter'); // scorciatoia
    assert.equal((await r.locator('.sqlr-table td').first().innerText()).trim(), '0');
    await r.getByRole('button', { name: 'Ripristina database' }).click();
    assert.equal(await r.locator('.sqlr-out').innerText(), '', 'il risultato sparisce al ripristino');
    await r.locator('textarea').fill('SELECT count(*) AS n FROM ascolta;');
    await r.getByRole('button', { name: /Esegui/ }).click();
    assert.equal((await r.locator('.sqlr-table td').first().innerText()).trim(), '41');

    // 5. esercizio: sbagliato, poi giusto
    const es1 = page.locator('section.sqlr-es', { hasText: 'brani espliciti' });
    await es1.locator('textarea').fill('SELECT titolo FROM brano WHERE esplicito = 1;');
    await es1.getByRole('button', { name: /Esegui/ }).click();
    assert.match(await es1.locator('.sqlr-box.no').innerText(), /diverso/i);
    await es1.locator('textarea').fill('SELECT titolo FROM brano WHERE esplicito = 1 ORDER BY durata_sec DESC;');
    await es1.getByRole('button', { name: /Esegui/ }).click();
    assert.match(await es1.locator('.sqlr-box.ok').innerText(), /corretto/i);
    assert.equal(await es1.locator('details', { hasText: 'Mostra soluzione' }).count(), 0, 'la soluzione non deve essere servita');

    // 6. esercizio di modifica
    const es2 = page.locator('section.sqlr-es', { hasText: 'piano premium' });
    await es2.locator('textarea').fill("UPDATE utente SET piano = 'premium' WHERE id_utente = 3;");
    await es2.getByRole('button', { name: /Esegui/ }).click();
    assert.match(await es2.locator('.sqlr-box.ok').innerText(), /corretto/i);

    // 7. sola lettura
    r = await esegui('sola lettura');
    assert.equal((await r.locator('.sqlr-table td').first().innerText()).trim().length > 0, true);
    assert.equal(await r.locator('textarea').getAttribute('readonly'), '');
    await r.getByRole('button', { name: 'Schema' }).click();
    assert.ok(await r.locator('.sqlr-schema').isVisible());

    // 8. database vuoto e DDL
    r = await esegui('database vuoto');
    assert.match(await r.locator('.sqlr-schema').innerText(), /prova\(id, nome\)/);
    assert.equal(await r.locator('.sqlr-table tbody tr').count(), 2);

    // 9-10. pannello schema, MySQLDiff
    await page.locator('.sqlr-schema', { hasText: 'artista(' }).first().waitFor();
    assert.ok(await page.locator('.sqlr-diff').isVisible());

    assert.deepEqual(errori, []);

    // nessun overflow orizzontale a 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, 'overflow orizzontale di ' + over + 'px a 390 px');
  } finally { await browser.close(); }
});
