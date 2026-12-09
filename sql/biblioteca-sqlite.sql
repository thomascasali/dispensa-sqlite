-- Biblioteca scolastica: caso secondario per esercizi e verifiche
-- Dialetto: SQLite 3.35+ (sql.js 1.x, DB Browser for SQLite). Dati: biblioteca-dati.sql (comune ai due dialetti).
-- Uso: sqlite3 biblioteca.db < biblioteca-sqlite.sql && sqlite3 biblioteca.db < biblioteca-dati.sql

PRAGMA foreign_keys = ON;

-- LIBRO: l'opera (identificata dall'ISBN). SEGUITO_DI e' una ricorsiva 1:1: "precedente" e' il libro di cui
-- questo e' il seguito; UNIQUE garantisce che un libro abbia al massimo un seguito.
-- Regola aziendale: un libro non e' il seguito di se stesso (non si esprime con un CHECK compatibile con MySQL).
CREATE TABLE libro (
  isbn        TEXT PRIMARY KEY CHECK (length(isbn) = 13),
  titolo      TEXT NOT NULL,
  anno        INTEGER NOT NULL CHECK (anno BETWEEN 1800 AND 2100),
  editore     TEXT NOT NULL,
  precedente  TEXT UNIQUE REFERENCES libro(isbn) ON DELETE SET NULL
);

CREATE TABLE autore (
  id_autore  INTEGER PRIMARY KEY,
  nome       TEXT NOT NULL,
  cognome    TEXT NOT NULL
);

-- N:N con attributo: LIBRO (1,N) - AUTORE (1,N); "ordine" = primo, secondo autore...
CREATE TABLE scritto_da (
  isbn       TEXT NOT NULL REFERENCES libro(isbn) ON DELETE CASCADE,
  id_autore  INTEGER NOT NULL REFERENCES autore(id_autore),
  ordine     INTEGER NOT NULL CHECK (ordine >= 1),
  PRIMARY KEY (isbn, id_autore),
  UNIQUE (isbn, ordine)
);

-- Identificatore esterno: una copia e' identificata dal numero DENTRO il suo libro.
CREATE TABLE copia (
  isbn          TEXT NOT NULL REFERENCES libro(isbn) ON DELETE CASCADE,
  numero        INTEGER NOT NULL CHECK (numero >= 1),
  collocazione  TEXT NOT NULL,
  stato         TEXT NOT NULL DEFAULT 'disponibile'
                CHECK (stato IN ('disponibile', 'in_prestito', 'in_riparazione', 'smarrita')),
  PRIMARY KEY (isbn, numero)
);

-- Generalizzazione PERSONA -> STUDENTE / DOCENTE, parziale ed esclusiva (esiste anche il personale ATA).
-- Ristrutturata con "sostituzione con relazioni". L'esclusivita' si controlla con trigger.
CREATE TABLE persona (
  id_persona  INTEGER PRIMARY KEY,
  nome        TEXT NOT NULL,
  cognome     TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE
);

CREATE TABLE studente (
  id_persona  INTEGER PRIMARY KEY REFERENCES persona(id_persona) ON DELETE CASCADE,
  classe      TEXT NOT NULL
);

CREATE TABLE docente (
  id_persona  INTEGER PRIMARY KEY REFERENCES persona(id_persona) ON DELETE CASCADE,
  materia     TEXT NOT NULL
);

-- PRESTITO e' un'ENTITA' (reificazione): la stessa persona puo' prendere piu' volte la stessa copia.
-- RICEVE: PERSONA (0,N) - PRESTITO (1,1)   RIGUARDA: COPIA (0,N) - PRESTITO (1,1)
-- data_restituzione NULL = copia ancora fuori.
CREATE TABLE prestito (
  id_prestito         INTEGER PRIMARY KEY,
  id_persona          INTEGER NOT NULL REFERENCES persona(id_persona),
  isbn                TEXT NOT NULL,
  numero              INTEGER NOT NULL,
  data_inizio         TEXT NOT NULL,           -- 'AAAA-MM-GG'
  data_fine_prevista  TEXT NOT NULL,
  data_restituzione   TEXT,
  FOREIGN KEY (isbn, numero) REFERENCES copia(isbn, numero),
  CHECK (data_fine_prevista >= data_inizio),
  CHECK (data_restituzione IS NULL OR data_restituzione >= data_inizio)
);

CREATE INDEX idx_prestito_persona ON prestito(id_persona);
CREATE INDEX idx_prestito_copia ON prestito(isbn, numero);
CREATE INDEX idx_scritto_da_autore ON scritto_da(id_autore);
