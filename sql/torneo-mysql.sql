-- Torneo di e-sport dell'istituto: caso secondario per esercizi e verifiche
-- Dialetto: MySQL 8.0.16+ (CHECK applicati), InnoDB, utf8mb4. Dati: torneo-dati.sql (comune ai due dialetti).
-- Uso: mysql -u root -p < torneo-mysql.sql && mysql -u root -p torneo < torneo-dati.sql

DROP DATABASE IF EXISTS torneo;
CREATE DATABASE torneo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE torneo;

CREATE TABLE persona (
  id_persona    INT AUTO_INCREMENT PRIMARY KEY,
  nome          VARCHAR(50) NOT NULL,
  cognome       VARCHAR(50) NOT NULL,
  data_nascita  DATE NOT NULL
) ENGINE=InnoDB;

-- Riferimento circolare SQUADRA <-> GIOCATORE (FA_PARTE e CAPITANO): la FK di id_capitano
-- si aggiunge con ALTER TABLE dopo aver creato "giocatore". id_capitano e' NULL finche' i giocatori
-- non sono inseriti (poi si fa UPDATE, vedi torneo-dati.sql).
CREATE TABLE squadra (
  nome         VARCHAR(40) PRIMARY KEY,
  classe       VARCHAR(10) NOT NULL,
  id_capitano  INT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE giocatore (
  id_persona  INT PRIMARY KEY,
  nickname    VARCHAR(30) NOT NULL UNIQUE,
  squadra     VARCHAR(40) NULL,
  ruolo       VARCHAR(30) NULL,
  FOREIGN KEY (id_persona) REFERENCES persona(id_persona) ON DELETE CASCADE,
  FOREIGN KEY (squadra) REFERENCES squadra(nome) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

ALTER TABLE squadra
  ADD CONSTRAINT fk_squadra_capitano
  FOREIGN KEY (id_capitano) REFERENCES giocatore(id_persona) ON DELETE SET NULL;

CREATE TABLE arbitro (
  id_persona  INT PRIMARY KEY,
  livello     TINYINT NOT NULL CHECK (livello BETWEEN 1 AND 3),
  FOREIGN KEY (id_persona) REFERENCES persona(id_persona) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE torneo (
  edizione     INT PRIMARY KEY CHECK (edizione >= 1),
  gioco        VARCHAR(60) NOT NULL,
  data_inizio  DATE NOT NULL
) ENGINE=InnoDB;

CREATE TABLE iscrizione (
  squadra          VARCHAR(40) NOT NULL,
  edizione         INT NOT NULL,
  data_iscrizione  DATE NOT NULL,
  quota_pagata     DECIMAL(6,2) NOT NULL DEFAULT 0 CHECK (quota_pagata >= 0),
  PRIMARY KEY (squadra, edizione),
  FOREIGN KEY (squadra) REFERENCES squadra(nome) ON UPDATE CASCADE,
  FOREIGN KEY (edizione) REFERENCES torneo(edizione) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Niente ON UPDATE CASCADE su casa/ospite: sono nel CHECK (errore 3823, come per "segue" di Suonami).
-- punti NULL = partita non ancora giocata.
CREATE TABLE partita (
  edizione      INT NOT NULL,
  numero        SMALLINT NOT NULL CHECK (numero >= 1),
  data_ora      DATETIME NOT NULL,
  casa          VARCHAR(40) NOT NULL,
  ospite        VARCHAR(40) NOT NULL,
  punti_casa    SMALLINT NULL CHECK (punti_casa >= 0),
  punti_ospite  SMALLINT NULL CHECK (punti_ospite >= 0),
  id_arbitro    INT NOT NULL,
  PRIMARY KEY (edizione, numero),
  CHECK (casa <> ospite),
  CHECK ((punti_casa IS NULL) = (punti_ospite IS NULL)),
  FOREIGN KEY (edizione) REFERENCES torneo(edizione) ON DELETE CASCADE,
  FOREIGN KEY (casa) REFERENCES squadra(nome),
  FOREIGN KEY (ospite) REFERENCES squadra(nome),
  FOREIGN KEY (id_arbitro) REFERENCES arbitro(id_persona)
) ENGINE=InnoDB;

-- InnoDB crea da solo un indice per ogni FK: gli indici espliciti di SQLite qui non servono.
