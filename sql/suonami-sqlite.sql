-- Suonami: piattaforma di streaming musicale (caso di studio unico)
-- Dialetto: SQLite 3.35+ (sql.js 1.x, DB Browser for SQLite). Dati: dati.sql (comune ai due dialetti).
-- Uso: sqlite3 suonami.db < suonami-sqlite.sql && sqlite3 suonami.db < dati.sql

PRAGMA foreign_keys = ON;

-- Generalizzazione ARTISTA -> SOLISTA / GRUPPO (totale, esclusiva):
-- ristrutturata con "sostituzione con relazioni" (tre tabelle, PK delle figlie = FK verso il padre).
-- Totalita' ed esclusivita' non si esprimono con vincoli di tabella: si controllano con trigger (modulo SQL 7).

CREATE TABLE genere (
  nome          TEXT PRIMARY KEY,
  descrizione   TEXT,
  genere_padre  TEXT REFERENCES genere(nome) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE artista (
  id_artista  INTEGER PRIMARY KEY,
  nome_arte   TEXT NOT NULL UNIQUE,
  paese       TEXT NOT NULL DEFAULT 'IT' CHECK (length(paese) = 2)
);

CREATE TABLE solista (
  id_artista    INTEGER PRIMARY KEY REFERENCES artista(id_artista) ON DELETE CASCADE,
  nome          TEXT NOT NULL,
  cognome       TEXT NOT NULL,
  data_nascita  TEXT            -- 'AAAA-MM-GG'
);

CREATE TABLE gruppo (
  id_artista       INTEGER PRIMARY KEY REFERENCES artista(id_artista) ON DELETE CASCADE,
  anno_formazione  INTEGER NOT NULL CHECK (anno_formazione BETWEEN 1950 AND 2100)
);

CREATE TABLE membro (
  id_solista  INTEGER NOT NULL REFERENCES solista(id_artista) ON DELETE CASCADE,
  id_gruppo   INTEGER NOT NULL REFERENCES gruppo(id_artista) ON DELETE CASCADE,
  dal         INTEGER NOT NULL,           -- anno di ingresso
  al          INTEGER,                    -- anno di uscita, NULL = ancora nel gruppo
  ruolo       TEXT NOT NULL,
  PRIMARY KEY (id_solista, id_gruppo),
  CHECK (al IS NULL OR al >= dal)
);

CREATE TABLE album (
  id_album    INTEGER PRIMARY KEY,
  titolo      TEXT NOT NULL,
  anno        INTEGER NOT NULL CHECK (anno BETWEEN 1950 AND 2100),
  tipo        TEXT NOT NULL DEFAULT 'album' CHECK (tipo IN ('album', 'EP', 'singolo')),
  id_artista  INTEGER NOT NULL REFERENCES artista(id_artista) ON DELETE RESTRICT
);

-- Un brano esiste anche senza un album (singolo, playlist) e puo' stare in piu' album: ha un identificatore interno.
CREATE TABLE brano (
  id_brano    INTEGER PRIMARY KEY,
  titolo      TEXT NOT NULL,
  durata_sec  INTEGER NOT NULL CHECK (durata_sec > 0),
  esplicito   INTEGER NOT NULL DEFAULT 0 CHECK (esplicito IN (0, 1)),
  genere      TEXT NOT NULL REFERENCES genere(nome) ON UPDATE CASCADE
);

-- N:N tra ALBUM e BRANO con la posizione della traccia. Ogni album ha almeno un brano e ogni brano sta
-- in almeno un album: la cardinalita' minima (1,N) non si esprime con vincoli di tabella (trigger o applicazione).
CREATE TABLE comprende (
  id_album  INTEGER NOT NULL REFERENCES album(id_album) ON DELETE CASCADE,
  id_brano  INTEGER NOT NULL REFERENCES brano(id_brano) ON DELETE CASCADE,
  numero    INTEGER NOT NULL CHECK (numero >= 1),
  PRIMARY KEY (id_album, id_brano),
  UNIQUE (id_album, numero)       -- in un album due tracce non hanno lo stesso numero
);

CREATE TABLE utente (
  id_utente        INTEGER PRIMARY KEY,
  username         TEXT NOT NULL UNIQUE,
  email            TEXT NOT NULL UNIQUE,
  data_nascita     TEXT NOT NULL,
  data_iscrizione  TEXT NOT NULL,
  piano            TEXT NOT NULL DEFAULT 'free' CHECK (piano IN ('free', 'premium', 'studenti'))
);

-- Relazione ricorsiva N:N con ruoli (seguace, seguito).
-- Solo ON DELETE CASCADE: in MySQL una colonna usata in un CHECK non puo' avere ON UPDATE CASCADE
-- ne' ON DELETE SET NULL (errore 3823); ON DELETE CASCADE invece e' ammesso.
CREATE TABLE segue (
  id_seguace  INTEGER NOT NULL REFERENCES utente(id_utente) ON DELETE CASCADE,
  id_seguito  INTEGER NOT NULL REFERENCES utente(id_utente) ON DELETE CASCADE,
  dal         TEXT NOT NULL,
  PRIMARY KEY (id_seguace, id_seguito),
  CHECK (id_seguace <> id_seguito)
);

CREATE TABLE playlist (
  id_playlist     INTEGER PRIMARY KEY,
  nome            TEXT NOT NULL,
  pubblica        INTEGER NOT NULL DEFAULT 1 CHECK (pubblica IN (0, 1)),
  data_creazione  TEXT NOT NULL,
  id_utente       INTEGER NOT NULL REFERENCES utente(id_utente) ON DELETE CASCADE,
  UNIQUE (id_utente, nome)
);

-- N:N con attributi tra PLAYLIST e BRANO.
CREATE TABLE contiene (
  id_playlist    INTEGER NOT NULL REFERENCES playlist(id_playlist) ON DELETE CASCADE,
  id_brano       INTEGER NOT NULL REFERENCES brano(id_brano) ON DELETE CASCADE,
  posizione      INTEGER NOT NULL CHECK (posizione >= 1),
  data_aggiunta  TEXT NOT NULL,
  PRIMARY KEY (id_playlist, id_brano),
  UNIQUE (id_playlist, posizione)
);

-- N:N con attributi tra UTENTE e BRANO.
CREATE TABLE ascolta (
  id_utente       INTEGER NOT NULL REFERENCES utente(id_utente) ON DELETE CASCADE,
  id_brano        INTEGER NOT NULL REFERENCES brano(id_brano) ON DELETE CASCADE,
  n_ascolti       INTEGER NOT NULL DEFAULT 1 CHECK (n_ascolti >= 1),
  ultimo_ascolto  TEXT NOT NULL,          -- 'AAAA-MM-GG hh:mm:ss'
  mi_piace        INTEGER NOT NULL DEFAULT 0 CHECK (mi_piace IN (0, 1)),
  PRIMARY KEY (id_utente, id_brano)
);

CREATE INDEX idx_album_artista ON album(id_artista);
CREATE INDEX idx_brano_genere ON brano(genere);
CREATE INDEX idx_comprende_brano ON comprende(id_brano);
CREATE INDEX idx_ascolta_brano ON ascolta(id_brano);
