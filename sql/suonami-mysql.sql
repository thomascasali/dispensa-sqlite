-- Suonami: piattaforma di streaming musicale (caso di studio unico)
-- Dialetto: MySQL 8.0.16+ (CHECK applicati), InnoDB, utf8mb4. Dati: dati.sql (comune ai due dialetti).
-- Uso: mysql -u root -p < suonami-mysql.sql && mysql -u root -p suonami < dati.sql

DROP DATABASE IF EXISTS suonami;
CREATE DATABASE suonami CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE suonami;

CREATE TABLE genere (
  nome          VARCHAR(40) PRIMARY KEY,
  descrizione   VARCHAR(200),
  genere_padre  VARCHAR(40),
  FOREIGN KEY (genere_padre) REFERENCES genere(nome) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE artista (
  id_artista  INT AUTO_INCREMENT PRIMARY KEY,
  nome_arte   VARCHAR(80) NOT NULL UNIQUE,
  paese       CHAR(2) NOT NULL DEFAULT 'IT'
) ENGINE=InnoDB;

CREATE TABLE solista (
  id_artista    INT PRIMARY KEY,
  nome          VARCHAR(50) NOT NULL,
  cognome       VARCHAR(50) NOT NULL,
  data_nascita  DATE,
  FOREIGN KEY (id_artista) REFERENCES artista(id_artista) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE gruppo (
  id_artista       INT PRIMARY KEY,
  anno_formazione  SMALLINT NOT NULL CHECK (anno_formazione BETWEEN 1950 AND 2100),
  FOREIGN KEY (id_artista) REFERENCES artista(id_artista) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE membro (
  id_solista  INT NOT NULL,
  id_gruppo   INT NOT NULL,
  dal         SMALLINT NOT NULL,
  al          SMALLINT NULL,
  ruolo       VARCHAR(40) NOT NULL,
  PRIMARY KEY (id_solista, id_gruppo),
  CHECK (al IS NULL OR al >= dal),
  FOREIGN KEY (id_solista) REFERENCES solista(id_artista) ON DELETE CASCADE,
  FOREIGN KEY (id_gruppo)  REFERENCES gruppo(id_artista)  ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE album (
  id_album    INT AUTO_INCREMENT PRIMARY KEY,
  titolo      VARCHAR(100) NOT NULL,
  anno        SMALLINT NOT NULL CHECK (anno BETWEEN 1950 AND 2100),
  tipo        ENUM('album', 'EP', 'singolo') NOT NULL DEFAULT 'album',
  id_artista  INT NOT NULL,
  FOREIGN KEY (id_artista) REFERENCES artista(id_artista) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE brano (
  id_brano    INT AUTO_INCREMENT PRIMARY KEY,
  titolo      VARCHAR(100) NOT NULL,
  durata_sec  SMALLINT NOT NULL CHECK (durata_sec > 0),
  esplicito   BOOLEAN NOT NULL DEFAULT FALSE,
  genere      VARCHAR(40) NOT NULL,
  FOREIGN KEY (genere) REFERENCES genere(nome) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- N:N tra ALBUM e BRANO con la posizione della traccia. Il minimo (1,N) di entrambi i lati
-- non si esprime con vincoli di tabella (trigger o applicazione).
CREATE TABLE comprende (
  id_album  INT NOT NULL,
  id_brano  INT NOT NULL,
  numero    SMALLINT NOT NULL CHECK (numero >= 1),
  PRIMARY KEY (id_album, id_brano),
  UNIQUE (id_album, numero),
  FOREIGN KEY (id_album) REFERENCES album(id_album) ON DELETE CASCADE,
  FOREIGN KEY (id_brano) REFERENCES brano(id_brano) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE utente (
  id_utente        INT AUTO_INCREMENT PRIMARY KEY,
  username         VARCHAR(30) NOT NULL UNIQUE,
  email            VARCHAR(100) NOT NULL UNIQUE,
  data_nascita     DATE NOT NULL,
  data_iscrizione  DATE NOT NULL,
  piano            ENUM('free', 'premium', 'studenti') NOT NULL DEFAULT 'free'
) ENGINE=InnoDB;

-- In MySQL una colonna usata in un CHECK non puo' avere ON UPDATE CASCADE ne' ON DELETE SET NULL
-- (errore 3823, verificato su 8.4); ON DELETE CASCADE e' ammesso.
CREATE TABLE segue (
  id_seguace  INT NOT NULL,
  id_seguito  INT NOT NULL,
  dal         DATE NOT NULL,
  PRIMARY KEY (id_seguace, id_seguito),
  CHECK (id_seguace <> id_seguito),
  FOREIGN KEY (id_seguace) REFERENCES utente(id_utente) ON DELETE CASCADE,
  FOREIGN KEY (id_seguito) REFERENCES utente(id_utente) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE playlist (
  id_playlist     INT AUTO_INCREMENT PRIMARY KEY,
  nome            VARCHAR(60) NOT NULL,
  pubblica        BOOLEAN NOT NULL DEFAULT TRUE,
  data_creazione  DATE NOT NULL,
  id_utente       INT NOT NULL,
  UNIQUE (id_utente, nome),
  FOREIGN KEY (id_utente) REFERENCES utente(id_utente) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE contiene (
  id_playlist    INT NOT NULL,
  id_brano       INT NOT NULL,
  posizione      SMALLINT NOT NULL CHECK (posizione >= 1),
  data_aggiunta  DATE NOT NULL,
  PRIMARY KEY (id_playlist, id_brano),
  UNIQUE (id_playlist, posizione),
  FOREIGN KEY (id_playlist) REFERENCES playlist(id_playlist) ON DELETE CASCADE,
  FOREIGN KEY (id_brano) REFERENCES brano(id_brano) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ascolta (
  id_utente       INT NOT NULL,
  id_brano        INT NOT NULL,
  n_ascolti       INT NOT NULL DEFAULT 1 CHECK (n_ascolti >= 1),
  ultimo_ascolto  DATETIME NOT NULL,
  mi_piace        BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id_utente, id_brano),
  FOREIGN KEY (id_utente) REFERENCES utente(id_utente) ON DELETE CASCADE,
  FOREIGN KEY (id_brano) REFERENCES brano(id_brano) ON DELETE CASCADE
) ENGINE=InnoDB;

-- InnoDB crea da solo un indice per ogni FK: gli indici espliciti di SQLite qui non servono.
