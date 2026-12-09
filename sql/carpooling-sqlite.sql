-- Car pooling: schema della simulazione di seconda prova 2017 (Informatica, I044), per la dispensa SQL (S13)
-- e per la simulazione dbms/simulazioni/2017-car-pooling.html (stesso schema, stessi dati).
-- Dialetto: SQLite 3.35+ (sql.js 1.x, DB Browser for SQLite). Dati: carpooling-dati.sql (comune ai due dialetti).
-- Uso: sqlite3 carpooling.db < carpooling-sqlite.sql && sqlite3 carpooling.db < carpooling-dati.sql
--
-- Generalizzazione UTENTE -> AUTISTA, PASSEGGERO (totale, sovrapposta): sostituzione con relazioni.
-- Ipotesi aggiuntive (non scritte nella traccia): la prenotazione ha un codice proprio; il feedback e' per
-- (prenotazione, destinatario), quindi autista e passeggero si valutano a vicenda; le citta' sono testo.

PRAGMA foreign_keys = ON;

CREATE TABLE utente (
  id_utente      INTEGER PRIMARY KEY,
  cognome        TEXT NOT NULL,
  nome           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  telefono       TEXT NOT NULL,
  password_hash  TEXT NOT NULL
);

CREATE TABLE autista (
  id_utente         INTEGER PRIMARY KEY REFERENCES utente(id_utente) ON DELETE CASCADE,
  num_patente       TEXT NOT NULL UNIQUE,
  scadenza_patente  TEXT NOT NULL,          -- 'AAAA-MM-GG'
  foto              TEXT                    -- percorso del file, facoltativo
);

CREATE TABLE passeggero (
  id_utente       INTEGER PRIMARY KEY REFERENCES utente(id_utente) ON DELETE CASCADE,
  tipo_documento  TEXT NOT NULL CHECK (tipo_documento IN ('carta identita', 'patente', 'passaporto')),
  num_documento   TEXT NOT NULL
);

CREATE TABLE automobile (
  targa       TEXT PRIMARY KEY,
  marca       TEXT NOT NULL,
  modello     TEXT NOT NULL,
  colore      TEXT NOT NULL,
  posti       INTEGER NOT NULL CHECK (posti BETWEEN 1 AND 8),
  id_autista  INTEGER NOT NULL REFERENCES autista(id_utente)
);

CREATE TABLE viaggio (
  id_viaggio         INTEGER PRIMARY KEY,
  citta_partenza     TEXT NOT NULL,
  citta_arrivo       TEXT NOT NULL,
  data_ora_partenza  TEXT NOT NULL,         -- 'AAAA-MM-GG hh:mm'
  durata_min         INTEGER NOT NULL CHECK (durata_min > 0),
  contributo         REAL NOT NULL CHECK (contributo >= 0),
  soste              INTEGER NOT NULL DEFAULT 0 CHECK (soste IN (0, 1)),
  bagagli            INTEGER NOT NULL DEFAULT 1 CHECK (bagagli IN (0, 1)),
  animali            INTEGER NOT NULL DEFAULT 0 CHECK (animali IN (0, 1)),
  aperto             INTEGER NOT NULL DEFAULT 1 CHECK (aperto IN (0, 1)),
  targa              TEXT NOT NULL REFERENCES automobile(targa),
  CHECK (citta_partenza <> citta_arrivo)
);

CREATE TABLE prenotazione (
  codice         INTEGER PRIMARY KEY,
  data_ora       TEXT NOT NULL,
  stato          TEXT NOT NULL DEFAULT 'in attesa'
                 CHECK (stato IN ('in attesa', 'accettata', 'rifiutata')),
  id_viaggio     INTEGER NOT NULL REFERENCES viaggio(id_viaggio),
  id_passeggero  INTEGER NOT NULL REFERENCES passeggero(id_utente),
  UNIQUE (id_viaggio, id_passeggero)
);

CREATE TABLE feedback (
  codice_prenotazione  INTEGER NOT NULL REFERENCES prenotazione(codice) ON DELETE CASCADE,
  destinatario         TEXT NOT NULL CHECK (destinatario IN ('autista', 'passeggero')),
  voto                 INTEGER NOT NULL CHECK (voto BETWEEN 1 AND 5),
  giudizio             TEXT,
  data                 TEXT NOT NULL,
  PRIMARY KEY (codice_prenotazione, destinatario)
);

CREATE INDEX idx_automobile_autista ON automobile(id_autista);
CREATE INDEX idx_viaggio_tratta ON viaggio(citta_partenza, citta_arrivo, data_ora_partenza);
CREATE INDEX idx_prenotazione_passeggero ON prenotazione(id_passeggero);
