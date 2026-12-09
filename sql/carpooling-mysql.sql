-- Car pooling: schema della simulazione di seconda prova 2017 (Informatica, I044), per la dispensa SQL (S13)
-- e per la simulazione dbms/simulazioni/2017-car-pooling.html (stesso schema, stessi dati).
-- Dialetto: MySQL 8.0.16+ (CHECK applicati), InnoDB, utf8mb4. Dati: carpooling-dati.sql (comune ai due dialetti).
-- Uso: mysql -u root -p < carpooling-mysql.sql && mysql -u root -p carpooling < carpooling-dati.sql
-- Ipotesi aggiuntive: vedi carpooling-sqlite.sql.

DROP DATABASE IF EXISTS carpooling;
CREATE DATABASE carpooling CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE carpooling;

CREATE TABLE utente (
  id_utente      INT AUTO_INCREMENT PRIMARY KEY,
  cognome        VARCHAR(60) NOT NULL,
  nome           VARCHAR(60) NOT NULL,
  email          VARCHAR(120) NOT NULL UNIQUE,
  telefono       VARCHAR(20) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE autista (
  id_utente         INT PRIMARY KEY,
  num_patente       VARCHAR(20) NOT NULL UNIQUE,
  scadenza_patente  DATE NOT NULL,
  foto              VARCHAR(255),
  FOREIGN KEY (id_utente) REFERENCES utente(id_utente) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE passeggero (
  id_utente       INT PRIMARY KEY,
  tipo_documento  ENUM('carta identita', 'patente', 'passaporto') NOT NULL,
  num_documento   VARCHAR(20) NOT NULL,
  FOREIGN KEY (id_utente) REFERENCES utente(id_utente) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE automobile (
  targa       CHAR(7) PRIMARY KEY,
  marca       VARCHAR(40) NOT NULL,
  modello     VARCHAR(40) NOT NULL,
  colore      VARCHAR(20) NOT NULL,
  posti       TINYINT NOT NULL CHECK (posti BETWEEN 1 AND 8),
  id_autista  INT NOT NULL,
  FOREIGN KEY (id_autista) REFERENCES autista(id_utente)
) ENGINE=InnoDB;

CREATE TABLE viaggio (
  id_viaggio         INT AUTO_INCREMENT PRIMARY KEY,
  citta_partenza     VARCHAR(60) NOT NULL,
  citta_arrivo       VARCHAR(60) NOT NULL,
  data_ora_partenza  DATETIME NOT NULL,
  durata_min         INT NOT NULL CHECK (durata_min > 0),
  contributo         DECIMAL(6,2) NOT NULL CHECK (contributo >= 0),
  soste              BOOLEAN NOT NULL DEFAULT FALSE,
  bagagli            BOOLEAN NOT NULL DEFAULT TRUE,
  animali            BOOLEAN NOT NULL DEFAULT FALSE,
  aperto             BOOLEAN NOT NULL DEFAULT TRUE,
  targa              CHAR(7) NOT NULL,
  CHECK (citta_partenza <> citta_arrivo),
  FOREIGN KEY (targa) REFERENCES automobile(targa),
  INDEX idx_viaggio_tratta (citta_partenza, citta_arrivo, data_ora_partenza)
) ENGINE=InnoDB;

CREATE TABLE prenotazione (
  codice         INT AUTO_INCREMENT PRIMARY KEY,
  data_ora       DATETIME NOT NULL,
  stato          ENUM('in attesa', 'accettata', 'rifiutata') NOT NULL DEFAULT 'in attesa',
  id_viaggio     INT NOT NULL,
  id_passeggero  INT NOT NULL,
  UNIQUE (id_viaggio, id_passeggero),
  FOREIGN KEY (id_viaggio) REFERENCES viaggio(id_viaggio),
  FOREIGN KEY (id_passeggero) REFERENCES passeggero(id_utente)
) ENGINE=InnoDB;

CREATE TABLE feedback (
  codice_prenotazione  INT NOT NULL,
  destinatario         ENUM('autista', 'passeggero') NOT NULL,
  voto                 TINYINT NOT NULL CHECK (voto BETWEEN 1 AND 5),
  giudizio             TEXT,
  data                 DATE NOT NULL,
  PRIMARY KEY (codice_prenotazione, destinatario),
  FOREIGN KEY (codice_prenotazione) REFERENCES prenotazione(codice) ON DELETE CASCADE
) ENGINE=InnoDB;
