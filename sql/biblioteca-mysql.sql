-- Biblioteca scolastica: caso secondario per esercizi e verifiche
-- Dialetto: MySQL 8.0.16+ (CHECK applicati), InnoDB, utf8mb4. Dati: biblioteca-dati.sql (comune ai due dialetti).
-- Uso: mysql -u root -p < biblioteca-mysql.sql && mysql -u root -p biblioteca < biblioteca-dati.sql

DROP DATABASE IF EXISTS biblioteca;
CREATE DATABASE biblioteca CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE biblioteca;

-- SEGUITO_DI e' una ricorsiva 1:1: "precedente" e' il libro di cui questo e' il seguito; UNIQUE = un solo seguito.
-- Niente CHECK su "precedente": con ON DELETE SET NULL MySQL darebbe errore 3823.
CREATE TABLE libro (
  isbn        CHAR(13) PRIMARY KEY CHECK (CHAR_LENGTH(isbn) = 13),
  titolo      VARCHAR(120) NOT NULL,
  anno        SMALLINT NOT NULL CHECK (anno BETWEEN 1800 AND 2100),
  editore     VARCHAR(60) NOT NULL,
  precedente  CHAR(13) UNIQUE,
  FOREIGN KEY (precedente) REFERENCES libro(isbn) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE autore (
  id_autore  INT AUTO_INCREMENT PRIMARY KEY,
  nome       VARCHAR(50) NOT NULL,
  cognome    VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE scritto_da (
  isbn       CHAR(13) NOT NULL,
  id_autore  INT NOT NULL,
  ordine     TINYINT NOT NULL CHECK (ordine >= 1),
  PRIMARY KEY (isbn, id_autore),
  UNIQUE (isbn, ordine),
  FOREIGN KEY (isbn) REFERENCES libro(isbn) ON DELETE CASCADE,
  FOREIGN KEY (id_autore) REFERENCES autore(id_autore)
) ENGINE=InnoDB;

CREATE TABLE copia (
  isbn          CHAR(13) NOT NULL,
  numero        SMALLINT NOT NULL CHECK (numero >= 1),
  collocazione  VARCHAR(20) NOT NULL,
  stato         ENUM('disponibile', 'in_prestito', 'in_riparazione', 'smarrita') NOT NULL DEFAULT 'disponibile',
  PRIMARY KEY (isbn, numero),
  FOREIGN KEY (isbn) REFERENCES libro(isbn) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE persona (
  id_persona  INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(50) NOT NULL,
  cognome     VARCHAR(50) NOT NULL,
  email       VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE studente (
  id_persona  INT PRIMARY KEY,
  classe      VARCHAR(10) NOT NULL,
  FOREIGN KEY (id_persona) REFERENCES persona(id_persona) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE docente (
  id_persona  INT PRIMARY KEY,
  materia     VARCHAR(60) NOT NULL,
  FOREIGN KEY (id_persona) REFERENCES persona(id_persona) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE prestito (
  id_prestito         INT AUTO_INCREMENT PRIMARY KEY,
  id_persona          INT NOT NULL,
  isbn                CHAR(13) NOT NULL,
  numero              SMALLINT NOT NULL,
  data_inizio         DATE NOT NULL,
  data_fine_prevista  DATE NOT NULL,
  data_restituzione   DATE NULL,
  CHECK (data_fine_prevista >= data_inizio),
  CHECK (data_restituzione IS NULL OR data_restituzione >= data_inizio),
  FOREIGN KEY (id_persona) REFERENCES persona(id_persona),
  FOREIGN KEY (isbn, numero) REFERENCES copia(isbn, numero)
) ENGINE=InnoDB;

-- InnoDB crea da solo un indice per ogni FK: gli indici espliciti di SQLite qui non servono.
