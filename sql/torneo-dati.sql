-- Torneo e-sport: dati di esempio (inventati). Generato da genera_dati_torneo.py: non modificare a mano.

-- Vale per SQLite e MySQL. Ordine di inserimento compatibile con le chiavi esterne.

INSERT INTO persona (id_persona, nome, cognome, data_nascita) VALUES
  (1, 'Anita', 'Isolani', '2010-10-03'),
  (2, 'Brando', 'Neri', '2008-05-19'),
  (3, 'Cecilia', 'Urbinati', '2007-02-26'),
  (4, 'Damiano', 'Vecchi', '2010-02-16'),
  (5, 'Emilia', 'Gambetti', '2008-04-02'),
  (6, 'Flavio', 'Ravaioli', '2007-05-19'),
  (7, 'Gloria', 'Piazza', '2007-09-01'),
  (8, 'Ivan', 'Ferrini', '2007-10-05'),
  (9, 'Lidia', 'Ercolani', '2009-08-01'),
  (10, 'Manuel', 'Vandelli', '2008-01-01'),
  (11, 'Nadia', 'Zanotti', '2009-11-12'),
  (12, 'Osvaldo', 'Rinaldi', '2009-09-13'),
  (13, 'Paola', 'Bonvicini', '2010-08-07'),
  (14, 'Raffaele', 'Tamburini', '2010-08-06'),
  (15, 'Stella', 'Lombardini', '2010-05-08'),
  (16, 'Tiziano', 'Mengozzi', '2007-08-23'),
  (17, 'Valeria', 'Lazzarini', '2009-11-22'),
  (18, 'Walter', 'Bartolini', '2008-04-12'),
  (19, 'Zaira', 'Ottaviani', '2008-02-26'),
  (20, 'Arianna', 'Del Prete', '2007-05-16'),
  (21, 'Bruno', 'Giorgetti', '2010-03-22'),
  (22, 'Carola', 'Fabbrini', '2009-08-24'),
  (23, 'Dante', 'Marchetti', '2008-05-23'),
  (24, 'Erica', 'Pasolini', '2010-05-12'),
  (25, 'Fulvio', 'Nanni', '2008-10-17'),
  (26, 'Greta', 'Casadei', '2010-11-17'),
  (27, 'Ilario', 'Albertini', '1980-12-07'),
  (28, 'Jessica', 'Caravita', '1987-03-21'),
  (29, 'Livio', 'Spadoni', '2008-03-05'),
  (30, 'Mirella', 'Dondini', '2009-10-10');

-- Le squadre si inseriscono senza capitano (riferimento circolare con giocatore).

INSERT INTO squadra (nome, classe, id_capitano) VALUES
  ('Cyber Delfini', '5AINF', NULL),
  ('Gli Overclock', '4AINF', NULL),
  ('Kernel Panic', '5BINF', NULL),
  ('Bug Hunters', '3AINF', NULL),
  ('Null Pointer', '4BINF', NULL),
  ('Ctrl Alt Vinci', '5CINF', NULL),
  ('Sudo Squad', '3BINF', NULL),
  ('Pixel Ribelli', '4CINF', NULL);

INSERT INTO giocatore (id_persona, nickname, squadra, ruolo) VALUES
  (1, 'Nimbus', 'Cyber Delfini', 'attaccante'),
  (2, 'Zeta', 'Cyber Delfini', 'difensore'),
  (3, 'Orbita', 'Cyber Delfini', 'supporto'),
  (4, 'Fenice', 'Gli Overclock', 'attaccante'),
  (5, 'Tuono', 'Gli Overclock', 'difensore'),
  (6, 'Mirage', 'Gli Overclock', 'supporto'),
  (7, 'NeonFox', 'Kernel Panic', 'attaccante'),
  (8, 'xKiwi', 'Kernel Panic', 'difensore'),
  (9, 'Vortex', 'Kernel Panic', 'supporto'),
  (10, 'Drago99', 'Bug Hunters', 'attaccante'),
  (11, 'Lince', 'Bug Hunters', 'difensore'),
  (12, 'Rapido', 'Bug Hunters', 'supporto'),
  (13, 'Blitz', 'Null Pointer', 'attaccante'),
  (14, 'Turbo', 'Null Pointer', 'difensore'),
  (15, 'Quasar', 'Null Pointer', 'supporto'),
  (16, 'Ghibli', 'Null Pointer', 'stratega'),
  (17, 'Onda', 'Ctrl Alt Vinci', 'attaccante'),
  (18, 'Vela', 'Ctrl Alt Vinci', 'difensore'),
  (19, 'Cobalto', 'Ctrl Alt Vinci', 'supporto'),
  (20, 'Glitch', 'Sudo Squad', 'attaccante'),
  (21, 'Echo', 'Sudo Squad', 'difensore'),
  (22, 'Falco', 'Sudo Squad', 'supporto'),
  (23, 'Bolide', 'Pixel Ribelli', 'attaccante'),
  (24, 'Scintilla', 'Pixel Ribelli', 'difensore'),
  (25, 'Saetta', 'Pixel Ribelli', 'supporto'),
  (26, 'Pixie', 'Pixel Ribelli', 'stratega');

-- Ora che i giocatori esistono si assegnano i capitani.

UPDATE squadra SET id_capitano = 1 WHERE nome = 'Cyber Delfini';
UPDATE squadra SET id_capitano = 4 WHERE nome = 'Gli Overclock';
UPDATE squadra SET id_capitano = 7 WHERE nome = 'Kernel Panic';
UPDATE squadra SET id_capitano = 10 WHERE nome = 'Bug Hunters';
UPDATE squadra SET id_capitano = 13 WHERE nome = 'Null Pointer';
UPDATE squadra SET id_capitano = 17 WHERE nome = 'Ctrl Alt Vinci';
UPDATE squadra SET id_capitano = 20 WHERE nome = 'Sudo Squad';
UPDATE squadra SET id_capitano = 23 WHERE nome = 'Pixel Ribelli';

INSERT INTO arbitro (id_persona, livello) VALUES
  (27, 3),
  (28, 2),
  (5, 1),
  (20, 1);

INSERT INTO torneo (edizione, gioco, data_inizio) VALUES
  (1, 'Kart Rush', '2023-03-06'),
  (2, 'Pixel Arena', '2024-03-04'),
  (3, 'Kart Rush', '2025-03-03'),
  (4, 'Pixel Arena', '2026-11-16');

INSERT INTO iscrizione (squadra, edizione, data_iscrizione, quota_pagata) VALUES
  ('Bug Hunters', 1, '2023-02-06', 10.0),
  ('Cyber Delfini', 1, '2023-02-18', 10.0),
  ('Gli Overclock', 1, '2023-02-16', 10.0),
  ('Kernel Panic', 1, '2023-02-13', 10.0),
  ('Bug Hunters', 2, '2024-02-15', 12.0),
  ('Cyber Delfini', 2, '2024-02-17', 12.0),
  ('Gli Overclock', 2, '2024-02-04', 12.0),
  ('Kernel Panic', 2, '2024-02-11', 12.0),
  ('Null Pointer', 2, '2024-02-14', 12.0),
  ('Bug Hunters', 3, '2025-02-18', 6.0),
  ('Ctrl Alt Vinci', 3, '2025-02-13', 12.0),
  ('Cyber Delfini', 3, '2025-02-13', 12.0),
  ('Gli Overclock', 3, '2025-02-15', 12.0),
  ('Kernel Panic', 3, '2025-02-18', 12.0),
  ('Null Pointer', 3, '2025-02-14', 12.0),
  ('Bug Hunters', 4, '2026-10-23', 15.0),
  ('Ctrl Alt Vinci', 4, '2026-11-02', 15.0),
  ('Cyber Delfini', 4, '2026-10-24', 15.0),
  ('Gli Overclock', 4, '2026-11-04', 15.0),
  ('Kernel Panic', 4, '2026-11-06', 15.0),
  ('Null Pointer', 4, '2026-11-05', 15.0),
  ('Pixel Ribelli', 4, '2026-10-25', 0.0),
  ('Sudo Squad', 4, '2026-11-06', 0.0);

INSERT INTO partita (edizione, numero, data_ora, casa, ospite, punti_casa, punti_ospite, id_arbitro) VALUES
  (1, 1, '2023-03-06 14:30:00', 'Cyber Delfini', 'Gli Overclock', 3, 20, 27),
  (1, 2, '2023-03-07 14:00:00', 'Cyber Delfini', 'Bug Hunters', 13, 8, 27),
  (1, 3, '2023-03-13 15:30:00', 'Gli Overclock', 'Kernel Panic', 12, 16, 20),
  (1, 4, '2023-03-14 14:00:00', 'Kernel Panic', 'Cyber Delfini', 6, 4, 27),
  (1, 5, '2023-03-20 14:30:00', 'Gli Overclock', 'Bug Hunters', 20, 10, 28),
  (1, 6, '2023-03-21 15:00:00', 'Bug Hunters', 'Kernel Panic', 4, 22, 27),
  (2, 1, '2024-03-04 14:30:00', 'Null Pointer', 'Gli Overclock', 14, 6, 20),
  (2, 2, '2024-03-05 14:00:00', 'Null Pointer', 'Cyber Delfini', 10, 6, 27),
  (2, 3, '2024-03-11 15:30:00', 'Null Pointer', 'Kernel Panic', 18, 4, 28),
  (2, 4, '2024-03-12 14:00:00', 'Kernel Panic', 'Cyber Delfini', 12, 7, 27),
  (2, 5, '2024-03-18 14:30:00', 'Bug Hunters', 'Null Pointer', 14, 4, 28),
  (2, 6, '2024-03-19 15:00:00', 'Kernel Panic', 'Gli Overclock', 6, 20, 27),
  (2, 7, '2024-03-25 14:30:00', 'Bug Hunters', 'Gli Overclock', 18, 20, 28),
  (2, 8, '2024-03-26 14:00:00', 'Kernel Panic', 'Bug Hunters', 2, 7, 28),
  (2, 9, '2024-04-01 15:30:00', 'Cyber Delfini', 'Gli Overclock', 14, 25, 27),
  (2, 10, '2024-04-02 14:00:00', 'Cyber Delfini', 'Bug Hunters', 12, 23, 5),
  (3, 1, '2025-03-03 14:30:00', 'Cyber Delfini', 'Ctrl Alt Vinci', 19, 8, 5),
  (3, 2, '2025-03-04 14:00:00', 'Ctrl Alt Vinci', 'Null Pointer', 15, 9, 28),
  (3, 3, '2025-03-10 15:30:00', 'Kernel Panic', 'Cyber Delfini', 21, 20, 27),
  (3, 4, '2025-03-11 14:00:00', 'Kernel Panic', 'Gli Overclock', 5, 22, 20),
  (3, 5, '2025-03-17 14:30:00', 'Kernel Panic', 'Bug Hunters', 25, 16, 27),
  (3, 6, '2025-03-18 15:00:00', 'Kernel Panic', 'Ctrl Alt Vinci', 24, 4, 5),
  (3, 7, '2025-03-24 14:30:00', 'Ctrl Alt Vinci', 'Gli Overclock', 20, 15, 28),
  (3, 8, '2025-03-25 14:00:00', 'Kernel Panic', 'Null Pointer', 6, 10, 28),
  (4, 1, '2026-11-16 14:30:00', 'Bug Hunters', 'Kernel Panic', 11, 10, 27),
  (4, 2, '2026-11-17 14:00:00', 'Ctrl Alt Vinci', 'Pixel Ribelli', 1, 2, 27),
  (4, 3, '2026-11-23 15:30:00', 'Sudo Squad', 'Bug Hunters', 14, 2, 5),
  (4, 4, '2026-11-24 14:00:00', 'Gli Overclock', 'Ctrl Alt Vinci', 15, 24, 28),
  (4, 5, '2026-12-14 14:00:00', 'Gli Overclock', 'Pixel Ribelli', NULL, NULL, 27),
  (4, 6, '2026-12-15 14:00:00', 'Kernel Panic', 'Ctrl Alt Vinci', NULL, NULL, 28);
