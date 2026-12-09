-- Car pooling: dati di esempio (inventati), uguali a quelli della simulazione 2017. Vale per SQLite e MySQL.

-- Generato da genera_dati_carpooling.py: non modificare a mano. Ordine compatibile con le chiavi esterne.

INSERT INTO utente (id_utente, cognome, nome, email, telefono, password_hash) VALUES
  (1, 'Bartolini', 'Anita', 'anita.bartolini@esempio.it', '3331000001', '$2y$10$hashdiprova01'),
  (2, 'Gambetti', 'Raffaele', 'raffaele.gambetti@esempio.it', '3331000002', '$2y$10$hashdiprova02'),
  (3, 'Lazzarini', 'Cecilia', 'cecilia.lazzarini@esempio.it', '3331000003', '$2y$10$hashdiprova03'),
  (4, 'Nanni', 'Tiziano', 'tiziano.nanni@esempio.it', '3331000004', '$2y$10$hashdiprova04'),
  (5, 'Ercolani', 'Emilia', 'emilia.ercolani@esempio.it', '3331000005', '$2y$10$hashdiprova05'),
  (6, 'Zanotti', 'Flavio', 'flavio.zanotti@esempio.it', '3331000006', '$2y$10$hashdiprova06'),
  (7, 'Isolani', 'Gloria', 'gloria.isolani@esempio.it', '3331000007', '$2y$10$hashdiprova07'),
  (8, 'Mengozzi', 'Ivan', 'ivan.mengozzi@esempio.it', '3331000008', '$2y$10$hashdiprova08'),
  (9, 'Fabbrini', 'Lidia', 'lidia.fabbrini@esempio.it', '3331000009', '$2y$10$hashdiprova09'),
  (10, 'Ottaviani', 'Manuel', 'manuel.ottaviani@esempio.it', '3331000010', '$2y$10$hashdiprova10');

INSERT INTO autista (id_utente, num_patente, scadenza_patente, foto) VALUES
  (1, 'RN1234567A', '2031-04-30', 'foto/1.jpg'),
  (2, 'RN2345678B', '2029-09-15', NULL),
  (3, 'BO3456789C', '2033-01-20', 'foto/3.jpg'),
  (4, 'PU4567890D', '2030-06-01', 'foto/4.jpg');

INSERT INTO passeggero (id_utente, tipo_documento, num_documento) VALUES
  (1, 'carta identita', 'CA10000AA'),
  (4, 'patente', 'PU4567890D'),
  (5, 'carta identita', 'CA10005AE'),
  (6, 'passaporto', 'YA1000006'),
  (7, 'carta identita', 'CA10007AG'),
  (8, 'carta identita', 'CA10008AH'),
  (9, 'patente', 'FO9876543Z'),
  (10, 'carta identita', 'CA10010AL');

INSERT INTO automobile (targa, marca, modello, colore, posti, id_autista) VALUES
  ('EZ789PQ', 'Toyota', 'Yaris', 'rossa', 4, 2),
  ('FA123KL', 'Fiat', 'Panda', 'bianca', 4, 1),
  ('FC321RS', 'Peugeot', '308', 'blu', 4, 3),
  ('GB456MN', 'Volkswagen', 'Golf', 'grigia', 4, 1),
  ('GD654TU', 'Dacia', 'Sandero', 'nera', 4, 4);

INSERT INTO viaggio (id_viaggio, citta_partenza, citta_arrivo, data_ora_partenza, durata_min, contributo, soste, bagagli, animali, aperto, targa) VALUES
  (1, 'Rimini', 'Bologna', '2027-01-20 07:30', 80, 8, 0, 1, 0, 1, 'FA123KL'),
  (2, 'Rimini', 'Bologna', '2027-01-20 08:15', 85, 7.5, 1, 1, 1, 1, 'EZ789PQ'),
  (3, 'Rimini', 'Bologna', '2027-01-20 17:00', 80, 8, 0, 0, 0, 0, 'FC321RS'),
  (4, 'Rimini', 'Bologna', '2027-01-21 07:30', 80, 8, 0, 1, 0, 1, 'FA123KL'),
  (5, 'Cesena', 'Milano', '2026-10-03 06:00', 210, 22, 1, 1, 0, 0, 'GB456MN'),
  (6, 'Rimini', 'Firenze', '2026-10-10 09:00', 150, 15, 1, 1, 0, 0, 'EZ789PQ'),
  (7, 'Bologna', 'Rimini', '2026-11-05 18:00', 80, 8, 0, 1, 0, 0, 'FC321RS'),
  (8, 'Pesaro', 'Roma', '2026-11-20 07:00', 260, 25, 1, 1, 1, 0, 'GD654TU');

INSERT INTO prenotazione (codice, data_ora, stato, id_viaggio, id_passeggero) VALUES
  (101, '2026-09-20 10:00', 'accettata', 5, 5),
  (102, '2026-09-21 11:00', 'accettata', 5, 6),
  (103, '2026-09-22 12:00', 'rifiutata', 5, 7),
  (104, '2026-10-01 09:00', 'accettata', 6, 5),
  (105, '2026-10-02 09:30', 'accettata', 6, 8),
  (106, '2026-11-01 08:00', 'accettata', 7, 6),
  (107, '2026-11-02 08:00', 'accettata', 7, 9),
  (108, '2026-11-10 20:00', 'accettata', 8, 1),
  (109, '2026-11-11 20:00', 'accettata', 8, 10),
  (110, '2026-12-01 10:00', 'accettata', 1, 5),
  (111, '2026-12-02 10:00', 'in attesa', 1, 6),
  (112, '2026-12-03 10:00', 'in attesa', 1, 8),
  (113, '2026-12-03 11:00', 'in attesa', 1, 7),
  (114, '2026-12-04 12:00', 'accettata', 2, 9),
  (115, '2026-12-05 12:00', 'accettata', 3, 10);

INSERT INTO feedback (codice_prenotazione, destinatario, voto, giudizio, data) VALUES
  (101, 'autista', 5, 'Puntuale, guida tranquilla', '2026-10-04'),
  (101, 'passeggero', 4, 'Gentile, cinque minuti di ritardo', '2026-10-04'),
  (102, 'autista', 4, NULL, '2026-10-05'),
  (102, 'passeggero', 2, 'In ritardo di venti minuti', '2026-10-04'),
  (104, 'autista', 5, 'Viaggio perfetto', '2026-10-11'),
  (104, 'passeggero', 5, NULL, '2026-10-11'),
  (105, 'passeggero', 3, 'Bagaglio più grande del previsto', '2026-10-11'),
  (106, 'autista', 3, 'Musica troppo alta', '2026-11-06'),
  (106, 'passeggero', 4, NULL, '2026-11-06'),
  (107, 'passeggero', 5, 'Puntualissima', '2026-11-06'),
  (108, 'autista', 4, 'Auto pulita', '2026-11-21'),
  (108, 'passeggero', 5, NULL, '2026-11-21'),
  (109, 'passeggero', 4, NULL, '2026-11-22');
