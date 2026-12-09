-- Torneo di e-sport dell'istituto: caso secondario per esercizi e verifiche
-- Dialetto: SQLite 3.35+ (sql.js 1.x, DB Browser for SQLite). Dati: torneo-dati.sql (comune ai due dialetti).
-- Uso: sqlite3 torneo.db < torneo-sqlite.sql && sqlite3 torneo.db < torneo-dati.sql

PRAGMA foreign_keys = ON;

CREATE TABLE persona (
  id_persona    INTEGER PRIMARY KEY,
  nome          TEXT NOT NULL,
  cognome       TEXT NOT NULL,
  data_nascita  TEXT NOT NULL            -- 'AAAA-MM-GG'
);

-- SQUADRA e GIOCATORE si riferiscono a vicenda (FA_PARTE e CAPITANO): riferimento circolare.
-- id_capitano e' NULL fino a quando i giocatori non sono inseriti (poi si fa UPDATE, vedi torneo-dati.sql).
-- SQLite accetta il riferimento in avanti a "giocatore"; in MySQL la FK si aggiunge dopo con ALTER TABLE.
-- Regola aziendale: il capitano e' un giocatore di quella stessa squadra.
CREATE TABLE squadra (
  nome         TEXT PRIMARY KEY,
  classe       TEXT NOT NULL,
  id_capitano  INTEGER UNIQUE REFERENCES giocatore(id_persona) ON DELETE SET NULL
);

-- Generalizzazione PERSONA -> GIOCATORE / ARBITRO, parziale e SOVRAPPOSTA: la stessa persona
-- puo' comparire in entrambe le tabelle. Ristrutturata con "sostituzione con relazioni".
-- FA_PARTE: GIOCATORE (0,1) - SQUADRA (3,6), attributo "ruolo" (NULL se il giocatore non ha squadra).
-- Regola aziendale: una squadra ha da 3 a 6 giocatori (si controlla con trigger o query di verifica).
CREATE TABLE giocatore (
  id_persona  INTEGER PRIMARY KEY REFERENCES persona(id_persona) ON DELETE CASCADE,
  nickname    TEXT NOT NULL UNIQUE,
  squadra     TEXT REFERENCES squadra(nome) ON DELETE SET NULL ON UPDATE CASCADE,
  ruolo       TEXT
);

CREATE TABLE arbitro (
  id_persona  INTEGER PRIMARY KEY REFERENCES persona(id_persona) ON DELETE CASCADE,
  livello     INTEGER NOT NULL CHECK (livello BETWEEN 1 AND 3)
);

CREATE TABLE torneo (
  edizione     INTEGER PRIMARY KEY CHECK (edizione >= 1),
  gioco        TEXT NOT NULL,
  data_inizio  TEXT NOT NULL
);

-- N:N con attributi: SQUADRA (0,N) - TORNEO (2,N). Minimo 2 squadre per torneo: regola aziendale.
CREATE TABLE iscrizione (
  squadra          TEXT NOT NULL REFERENCES squadra(nome) ON UPDATE CASCADE,
  edizione         INTEGER NOT NULL REFERENCES torneo(edizione) ON DELETE CASCADE,
  data_iscrizione  TEXT NOT NULL,
  quota_pagata     REAL NOT NULL DEFAULT 0 CHECK (quota_pagata >= 0),
  PRIMARY KEY (squadra, edizione)
);

-- Identificatore esterno: una partita e' identificata dal numero DENTRO il suo torneo.
-- IN_CASA e IN_TRASFERTA: due relazioni con la stessa squadra in ruoli diversi (due FK, due nomi).
-- Niente ON UPDATE CASCADE su casa/ospite: sono nel CHECK (in MySQL darebbe errore 3823).
-- punti NULL = partita non ancora giocata.
-- Regole aziendali: le due squadre sono iscritte al torneo; l'arbitro non gioca in nessuna delle due.
CREATE TABLE partita (
  edizione      INTEGER NOT NULL REFERENCES torneo(edizione) ON DELETE CASCADE,
  numero        INTEGER NOT NULL CHECK (numero >= 1),
  data_ora      TEXT NOT NULL,            -- 'AAAA-MM-GG hh:mm:ss'
  casa          TEXT NOT NULL REFERENCES squadra(nome),
  ospite        TEXT NOT NULL REFERENCES squadra(nome),
  punti_casa    INTEGER CHECK (punti_casa >= 0),
  punti_ospite  INTEGER CHECK (punti_ospite >= 0),
  id_arbitro    INTEGER NOT NULL REFERENCES arbitro(id_persona),
  PRIMARY KEY (edizione, numero),
  CHECK (casa <> ospite),
  CHECK ((punti_casa IS NULL) = (punti_ospite IS NULL))
);

CREATE INDEX idx_giocatore_squadra ON giocatore(squadra);
CREATE INDEX idx_partita_casa ON partita(casa);
CREATE INDEX idx_partita_ospite ON partita(ospite);
CREATE INDEX idx_partita_arbitro ON partita(id_arbitro);
CREATE INDEX idx_iscrizione_edizione ON iscrizione(edizione);
