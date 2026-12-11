/* Generato da tests/er.test.js --genera-caso a partire da docs/caso-studio/*.schemio.json. Non modificare a mano.
   window.CASO = { suonami, biblioteca, torneo }: ognuno nel formato §E.2 (concettuale + logico). */
window.CASO = {
 "suonami": {
  "formato": "schemio",
  "versione": 1,
  "nome": "Suonami",
  "descrizione": "Piattaforma di streaming musicale (caso di studio unico)",
  "concettuale": {
   "entita": [
    {
     "id": "genere",
     "nome": "GENERE",
     "x": 400,
     "y": 150,
     "attributi": [
      {
       "id": "genere.nome",
       "nome": "nome",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "genere.descrizione",
       "nome": "descrizione",
       "card": "0,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "genere.nome"
      ]
     }
    },
    {
     "id": "artista",
     "nome": "ARTISTA",
     "x": 1280,
     "y": 480,
     "attributi": [
      {
       "id": "artista.id_artista",
       "nome": "id_artista",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "artista.nome_arte",
       "nome": "nome_arte",
       "card": "1,1"
      },
      {
       "id": "artista.paese",
       "nome": "paese",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "artista.id_artista"
      ]
     }
    },
    {
     "id": "solista",
     "nome": "SOLISTA",
     "x": 1120,
     "y": 700,
     "attributi": [
      {
       "id": "solista.nome",
       "nome": "nome",
       "card": "1,1"
      },
      {
       "id": "solista.cognome",
       "nome": "cognome",
       "card": "1,1"
      },
      {
       "id": "solista.data_nascita",
       "nome": "data_nascita",
       "card": "0,1"
      }
     ]
    },
    {
     "id": "gruppo",
     "nome": "GRUPPO",
     "x": 1440,
     "y": 700,
     "attributi": [
      {
       "id": "gruppo.anno_formazione",
       "nome": "anno_formazione",
       "card": "1,1"
      }
     ]
    },
    {
     "id": "album",
     "nome": "ALBUM",
     "x": 1280,
     "y": 150,
     "attributi": [
      {
       "id": "album.id_album",
       "nome": "id_album",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "album.titolo",
       "nome": "titolo",
       "card": "1,1"
      },
      {
       "id": "album.anno",
       "nome": "anno",
       "card": "1,1"
      },
      {
       "id": "album.tipo",
       "nome": "tipo",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "album.id_album"
      ]
     }
    },
    {
     "id": "brano",
     "nome": "BRANO",
     "x": 840,
     "y": 150,
     "attributi": [
      {
       "id": "brano.id_brano",
       "nome": "id_brano",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "brano.titolo",
       "nome": "titolo",
       "card": "1,1"
      },
      {
       "id": "brano.durata_sec",
       "nome": "durata_sec",
       "card": "1,1"
      },
      {
       "id": "brano.esplicito",
       "nome": "esplicito",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "brano.id_brano"
      ]
     }
    },
    {
     "id": "utente",
     "nome": "UTENTE",
     "x": 560,
     "y": 520,
     "attributi": [
      {
       "id": "utente.id_utente",
       "nome": "id_utente",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "utente.username",
       "nome": "username",
       "card": "1,1"
      },
      {
       "id": "utente.email",
       "nome": "email",
       "card": "1,1"
      },
      {
       "id": "utente.data_nascita",
       "nome": "data_nascita",
       "card": "1,1"
      },
      {
       "id": "utente.data_iscrizione",
       "nome": "data_iscrizione",
       "card": "1,1"
      },
      {
       "id": "utente.piano",
       "nome": "piano",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "utente.id_utente"
      ]
     }
    },
    {
     "id": "playlist",
     "nome": "PLAYLIST",
     "x": 1000,
     "y": 520,
     "attributi": [
      {
       "id": "playlist.id_playlist",
       "nome": "id_playlist",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "playlist.nome",
       "nome": "nome",
       "card": "1,1"
      },
      {
       "id": "playlist.pubblica",
       "nome": "pubblica",
       "card": "1,1"
      },
      {
       "id": "playlist.data_creazione",
       "nome": "data_creazione",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "playlist.id_playlist"
      ]
     }
    }
   ],
   "relazioni": [
    {
     "id": "sottogenere_di",
     "nome": "SOTTOGENERE_DI",
     "x": 120,
     "y": 150,
     "attributi": [],
     "rami": [
      {
       "entita": "genere",
       "min": 0,
       "max": 1,
       "ruolo": "figlio"
      },
      {
       "entita": "genere",
       "min": 0,
       "max": "N",
       "ruolo": "padre"
      }
     ]
    },
    {
     "id": "appartiene",
     "nome": "APPARTIENE",
     "x": 620,
     "y": 150,
     "attributi": [],
     "rami": [
      {
       "entita": "brano",
       "min": 1,
       "max": 1
      },
      {
       "entita": "genere",
       "min": 0,
       "max": "N"
      }
     ]
    },
    {
     "id": "comprende",
     "nome": "COMPRENDE",
     "x": 1060,
     "y": 150,
     "attributi": [
      {
       "id": "comprende.numero",
       "nome": "numero",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "album",
       "min": 1,
       "max": "N"
      },
      {
       "entita": "brano",
       "min": 1,
       "max": "N"
      }
     ]
    },
    {
     "id": "pubblica",
     "nome": "PUBBLICA",
     "x": 1280,
     "y": 320,
     "attributi": [],
     "rami": [
      {
       "entita": "artista",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "album",
       "min": 1,
       "max": 1
      }
     ]
    },
    {
     "id": "membro_di",
     "nome": "MEMBRO_DI",
     "x": 1280,
     "y": 870,
     "attributi": [
      {
       "id": "membro_di.dal",
       "nome": "dal",
       "card": "1,1"
      },
      {
       "id": "membro_di.al",
       "nome": "al",
       "card": "0,1"
      },
      {
       "id": "membro_di.ruolo",
       "nome": "ruolo",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "solista",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "gruppo",
       "min": 1,
       "max": "N"
      }
     ]
    },
    {
     "id": "ascolta",
     "nome": "ASCOLTA",
     "x": 700,
     "y": 340,
     "attributi": [
      {
       "id": "ascolta.n_ascolti",
       "nome": "n_ascolti",
       "card": "1,1"
      },
      {
       "id": "ascolta.ultimo_ascolto",
       "nome": "ultimo_ascolto",
       "card": "1,1"
      },
      {
       "id": "ascolta.mi_piace",
       "nome": "mi_piace",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "utente",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "brano",
       "min": 0,
       "max": "N"
      }
     ]
    },
    {
     "id": "contiene",
     "nome": "CONTIENE",
     "x": 980,
     "y": 340,
     "attributi": [
      {
       "id": "contiene.posizione",
       "nome": "posizione",
       "card": "1,1"
      },
      {
       "id": "contiene.data_aggiunta",
       "nome": "data_aggiunta",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "playlist",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "brano",
       "min": 0,
       "max": "N"
      }
     ]
    },
    {
     "id": "crea",
     "nome": "CREA",
     "x": 780,
     "y": 520,
     "attributi": [],
     "rami": [
      {
       "entita": "utente",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "playlist",
       "min": 1,
       "max": 1
      }
     ]
    },
    {
     "id": "segue",
     "nome": "SEGUE",
     "x": 200,
     "y": 520,
     "attributi": [
      {
       "id": "segue.dal",
       "nome": "dal",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "utente",
       "min": 0,
       "max": "N",
       "ruolo": "seguace"
      },
      {
       "entita": "utente",
       "min": 0,
       "max": "N",
       "ruolo": "seguito"
      }
     ]
    }
   ],
   "generalizzazioni": [
    {
     "id": "g_artista",
     "padre": "artista",
     "figlie": [
      "solista",
      "gruppo"
     ],
     "totale": true,
     "esclusiva": true
    }
   ],
   "vincoli": [
    "RV1 Un utente non segue se stesso",
    "RV2 In una playlist due brani non hanno la stessa posizione",
    "RV3 In MEMBRO_DI l'anno di uscita non precede quello di ingresso (al >= dal)",
    "RV4 Il nome di una playlist è unico per lo stesso utente",
    "RV5 Un genere non è sottogenere di sé stesso né di un suo discendente (niente cicli)",
    "RV6 Ogni brano compare in almeno un album (un singolo è un album di tipo singolo)",
    "RV7 In un album due brani non hanno lo stesso numero"
   ]
  },
  "logico": {
   "tabelle": [
    {
     "nome": "genere",
     "colonne": [
      {
       "nome": "nome",
       "tipo": "testo(40)",
       "null": false
      },
      {
       "nome": "descrizione",
       "tipo": "testo(200)",
       "null": true
      },
      {
       "nome": "genere_padre",
       "tipo": "testo(40)",
       "null": true
      }
     ],
     "pk": [
      "nome"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "CASCADE",
       "colonne": [
        "genere_padre"
       ],
       "tabella": "genere",
       "rif": [
        "nome"
       ],
       "onDelete": "SET NULL"
      }
     ],
     "check": []
    },
    {
     "nome": "artista",
     "colonne": [
      {
       "nome": "id_artista",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "nome_arte",
       "tipo": "testo(80)",
       "null": false
      },
      {
       "nome": "paese",
       "tipo": "testo(2)",
       "null": false
      }
     ],
     "pk": [
      "id_artista"
     ],
     "unique": [
      [
       "nome_arte"
      ]
     ],
     "fk": [],
     "check": [
      "length(paese) = 2"
     ]
    },
    {
     "nome": "solista",
     "colonne": [
      {
       "nome": "id_artista",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "nome",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "cognome",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "data_nascita",
       "tipo": "data",
       "null": true
      }
     ],
     "pk": [
      "id_artista"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_artista"
       ],
       "tabella": "artista",
       "rif": [
        "id_artista"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "gruppo",
     "colonne": [
      {
       "nome": "id_artista",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "anno_formazione",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "id_artista"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_artista"
       ],
       "tabella": "artista",
       "rif": [
        "id_artista"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": [
      "anno_formazione BETWEEN 1950 AND 2100"
     ]
    },
    {
     "nome": "membro",
     "colonne": [
      {
       "nome": "id_solista",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "id_gruppo",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "dal",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "al",
       "tipo": "intero",
       "null": true
      },
      {
       "nome": "ruolo",
       "tipo": "testo(60)",
       "null": false
      }
     ],
     "pk": [
      "id_solista",
      "id_gruppo"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_solista"
       ],
       "tabella": "solista",
       "rif": [
        "id_artista"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_gruppo"
       ],
       "tabella": "gruppo",
       "rif": [
        "id_artista"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": [
      "al IS NULL OR al >= dal"
     ]
    },
    {
     "nome": "album",
     "colonne": [
      {
       "nome": "id_album",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "titolo",
       "tipo": "testo(120)",
       "null": false
      },
      {
       "nome": "anno",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "tipo",
       "tipo": "enum(album|EP|singolo)",
       "null": false
      },
      {
       "nome": "id_artista",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "id_album"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_artista"
       ],
       "tabella": "artista",
       "rif": [
        "id_artista"
       ],
       "onDelete": "RESTRICT"
      }
     ],
     "check": [
      "anno BETWEEN 1950 AND 2100"
     ]
    },
    {
     "nome": "brano",
     "colonne": [
      {
       "nome": "id_brano",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "titolo",
       "tipo": "testo(120)",
       "null": false
      },
      {
       "nome": "durata_sec",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "esplicito",
       "tipo": "booleano",
       "null": false
      },
      {
       "nome": "genere",
       "tipo": "testo(40)",
       "null": false
      }
     ],
     "pk": [
      "id_brano"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "CASCADE",
       "colonne": [
        "genere"
       ],
       "tabella": "genere",
       "rif": [
        "nome"
       ],
       "onDelete": "NO ACTION"
      }
     ],
     "check": [
      "durata_sec > 0"
     ]
    },
    {
     "nome": "comprende",
     "colonne": [
      {
       "nome": "id_album",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "id_brano",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "numero",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "id_album",
      "id_brano"
     ],
     "unique": [
      [
       "id_album",
       "numero"
      ]
     ],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_album"
       ],
       "tabella": "album",
       "rif": [
        "id_album"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_brano"
       ],
       "tabella": "brano",
       "rif": [
        "id_brano"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": [
      "numero >= 1"
     ]
    },
    {
     "nome": "utente",
     "colonne": [
      {
       "nome": "id_utente",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "username",
       "tipo": "testo(40)",
       "null": false
      },
      {
       "nome": "email",
       "tipo": "testo(120)",
       "null": false
      },
      {
       "nome": "data_nascita",
       "tipo": "data",
       "null": false
      },
      {
       "nome": "data_iscrizione",
       "tipo": "data",
       "null": false
      },
      {
       "nome": "piano",
       "tipo": "enum(free|premium|studenti)",
       "null": false
      }
     ],
     "pk": [
      "id_utente"
     ],
     "unique": [
      [
       "username"
      ],
      [
       "email"
      ]
     ],
     "fk": [],
     "check": []
    },
    {
     "nome": "segue",
     "colonne": [
      {
       "nome": "id_seguace",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "id_seguito",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "dal",
       "tipo": "data",
       "null": false
      }
     ],
     "pk": [
      "id_seguace",
      "id_seguito"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_seguace"
       ],
       "tabella": "utente",
       "rif": [
        "id_utente"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_seguito"
       ],
       "tabella": "utente",
       "rif": [
        "id_utente"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": [
      "id_seguace <> id_seguito"
     ]
    },
    {
     "nome": "playlist",
     "colonne": [
      {
       "nome": "id_playlist",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "nome",
       "tipo": "testo(80)",
       "null": false
      },
      {
       "nome": "pubblica",
       "tipo": "booleano",
       "null": false
      },
      {
       "nome": "data_creazione",
       "tipo": "data",
       "null": false
      },
      {
       "nome": "id_utente",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "id_playlist"
     ],
     "unique": [
      [
       "id_utente",
       "nome"
      ]
     ],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_utente"
       ],
       "tabella": "utente",
       "rif": [
        "id_utente"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "contiene",
     "colonne": [
      {
       "nome": "id_playlist",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "id_brano",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "posizione",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "data_aggiunta",
       "tipo": "data",
       "null": false
      }
     ],
     "pk": [
      "id_playlist",
      "id_brano"
     ],
     "unique": [
      [
       "id_playlist",
       "posizione"
      ]
     ],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_playlist"
       ],
       "tabella": "playlist",
       "rif": [
        "id_playlist"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_brano"
       ],
       "tabella": "brano",
       "rif": [
        "id_brano"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": [
      "posizione >= 1"
     ]
    },
    {
     "nome": "ascolta",
     "colonne": [
      {
       "nome": "id_utente",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "id_brano",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "n_ascolti",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "ultimo_ascolto",
       "tipo": "dataora",
       "null": false
      },
      {
       "nome": "mi_piace",
       "tipo": "booleano",
       "null": false
      }
     ],
     "pk": [
      "id_utente",
      "id_brano"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_utente"
       ],
       "tabella": "utente",
       "rif": [
        "id_utente"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_brano"
       ],
       "tabella": "brano",
       "rif": [
        "id_brano"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": [
      "n_ascolti >= 1"
     ]
    }
   ]
  }
 },
 "biblioteca": {
  "formato": "schemio",
  "versione": 1,
  "nome": "Biblioteca scolastica",
  "descrizione": "Caso secondario: prestiti di libri nella biblioteca dell'istituto",
  "concettuale": {
   "entita": [
    {
     "id": "libro",
     "nome": "LIBRO",
     "x": 460,
     "y": 170,
     "attributi": [
      {
       "id": "libro.isbn",
       "nome": "isbn",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "libro.titolo",
       "nome": "titolo",
       "card": "1,1"
      },
      {
       "id": "libro.anno",
       "nome": "anno",
       "card": "1,1"
      },
      {
       "id": "libro.editore",
       "nome": "editore",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "libro.isbn"
      ]
     }
    },
    {
     "id": "autore",
     "nome": "AUTORE",
     "x": 60,
     "y": 170,
     "attributi": [
      {
       "id": "autore.id_autore",
       "nome": "id_autore",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "autore.nome",
       "nome": "nome",
       "card": "1,1"
      },
      {
       "id": "autore.cognome",
       "nome": "cognome",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "autore.id_autore"
      ]
     }
    },
    {
     "id": "copia",
     "nome": "COPIA",
     "x": 460,
     "y": 470,
     "attributi": [
      {
       "id": "copia.numero",
       "nome": "numero",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "copia.collocazione",
       "nome": "collocazione",
       "card": "1,1"
      },
      {
       "id": "copia.stato",
       "nome": "stato",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "copia.numero"
      ],
      "esterni": [
       "di"
      ]
     }
    },
    {
     "id": "prestito",
     "nome": "PRESTITO",
     "x": 860,
     "y": 470,
     "attributi": [
      {
       "id": "prestito.id_prestito",
       "nome": "id_prestito",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "prestito.data_inizio",
       "nome": "data_inizio",
       "card": "1,1"
      },
      {
       "id": "prestito.data_fine_prevista",
       "nome": "data_fine_prevista",
       "card": "1,1"
      },
      {
       "id": "prestito.data_restituzione",
       "nome": "data_restituzione",
       "card": "0,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "prestito.id_prestito"
      ]
     }
    },
    {
     "id": "persona",
     "nome": "PERSONA",
     "x": 1260,
     "y": 470,
     "attributi": [
      {
       "id": "persona.id_persona",
       "nome": "id_persona",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "persona.nome",
       "nome": "nome",
       "card": "1,1"
      },
      {
       "id": "persona.cognome",
       "nome": "cognome",
       "card": "1,1"
      },
      {
       "id": "persona.email",
       "nome": "email",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "persona.id_persona"
      ]
     }
    },
    {
     "id": "studente",
     "nome": "STUDENTE",
     "x": 1100,
     "y": 720,
     "attributi": [
      {
       "id": "studente.classe",
       "nome": "classe",
       "card": "1,1"
      }
     ]
    },
    {
     "id": "docente",
     "nome": "DOCENTE",
     "x": 1420,
     "y": 720,
     "attributi": [
      {
       "id": "docente.materia",
       "nome": "materia",
       "card": "1,1"
      }
     ]
    }
   ],
   "relazioni": [
    {
     "id": "scritto_da",
     "nome": "SCRITTO_DA",
     "x": 260,
     "y": 170,
     "attributi": [
      {
       "id": "scritto_da.ordine",
       "nome": "ordine",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "libro",
       "min": 1,
       "max": "N"
      },
      {
       "entita": "autore",
       "min": 1,
       "max": "N"
      }
     ]
    },
    {
     "id": "di",
     "nome": "DI",
     "x": 460,
     "y": 320,
     "attributi": [],
     "rami": [
      {
       "entita": "copia",
       "min": 1,
       "max": 1
      },
      {
       "entita": "libro",
       "min": 1,
       "max": "N"
      }
     ]
    },
    {
     "id": "riguarda",
     "nome": "RIGUARDA",
     "x": 660,
     "y": 470,
     "attributi": [],
     "rami": [
      {
       "entita": "copia",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "prestito",
       "min": 1,
       "max": 1
      }
     ]
    },
    {
     "id": "riceve",
     "nome": "RICEVE",
     "x": 1060,
     "y": 470,
     "attributi": [],
     "rami": [
      {
       "entita": "persona",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "prestito",
       "min": 1,
       "max": 1
      }
     ]
    },
    {
     "id": "seguito_di",
     "nome": "SEGUITO_DI",
     "x": 800,
     "y": 170,
     "attributi": [],
     "rami": [
      {
       "entita": "libro",
       "min": 0,
       "max": 1,
       "ruolo": "seguito"
      },
      {
       "entita": "libro",
       "min": 0,
       "max": 1,
       "ruolo": "precedente"
      }
     ]
    }
   ],
   "generalizzazioni": [
    {
     "id": "g_persona",
     "padre": "persona",
     "figlie": [
      "studente",
      "docente"
     ],
     "totale": false,
     "esclusiva": true
    }
   ],
   "vincoli": [
    "RV1 La data di restituzione non precede la data di inizio",
    "RV2 Una copia non ha due prestiti aperti nello stesso momento",
    "RV3 Un libro non è seguito di sé stesso"
   ]
  },
  "logico": {
   "tabelle": [
    {
     "nome": "libro",
     "colonne": [
      {
       "nome": "isbn",
       "tipo": "testo(13)",
       "null": false
      },
      {
       "nome": "titolo",
       "tipo": "testo(150)",
       "null": false
      },
      {
       "nome": "anno",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "editore",
       "tipo": "testo(80)",
       "null": false
      },
      {
       "nome": "precedente",
       "tipo": "testo(13)",
       "null": true
      }
     ],
     "pk": [
      "isbn"
     ],
     "unique": [
      [
       "precedente"
      ]
     ],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "precedente"
       ],
       "tabella": "libro",
       "rif": [
        "isbn"
       ],
       "onDelete": "SET NULL"
      }
     ],
     "check": []
    },
    {
     "nome": "autore",
     "colonne": [
      {
       "nome": "id_autore",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "nome",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "cognome",
       "tipo": "testo(60)",
       "null": false
      }
     ],
     "pk": [
      "id_autore"
     ],
     "unique": [],
     "fk": [],
     "check": []
    },
    {
     "nome": "scritto_da",
     "colonne": [
      {
       "nome": "isbn",
       "tipo": "testo(13)",
       "null": false
      },
      {
       "nome": "id_autore",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "ordine",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "isbn",
      "id_autore"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "isbn"
       ],
       "tabella": "libro",
       "rif": [
        "isbn"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_autore"
       ],
       "tabella": "autore",
       "rif": [
        "id_autore"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "copia",
     "colonne": [
      {
       "nome": "isbn",
       "tipo": "testo(13)",
       "null": false
      },
      {
       "nome": "numero",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "collocazione",
       "tipo": "testo(20)",
       "null": false
      },
      {
       "nome": "stato",
       "tipo": "testo(20)",
       "null": false
      }
     ],
     "pk": [
      "isbn",
      "numero"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "isbn"
       ],
       "tabella": "libro",
       "rif": [
        "isbn"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "persona",
     "colonne": [
      {
       "nome": "id_persona",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "nome",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "cognome",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "email",
       "tipo": "testo(120)",
       "null": false
      }
     ],
     "pk": [
      "id_persona"
     ],
     "unique": [
      [
       "email"
      ]
     ],
     "fk": [],
     "check": []
    },
    {
     "nome": "studente",
     "colonne": [
      {
       "nome": "id_persona",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "classe",
       "tipo": "testo(10)",
       "null": false
      }
     ],
     "pk": [
      "id_persona"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_persona"
       ],
       "tabella": "persona",
       "rif": [
        "id_persona"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "docente",
     "colonne": [
      {
       "nome": "id_persona",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "materia",
       "tipo": "testo(60)",
       "null": false
      }
     ],
     "pk": [
      "id_persona"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_persona"
       ],
       "tabella": "persona",
       "rif": [
        "id_persona"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "prestito",
     "colonne": [
      {
       "nome": "id_prestito",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "id_persona",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "isbn",
       "tipo": "testo(13)",
       "null": false
      },
      {
       "nome": "numero",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "data_inizio",
       "tipo": "data",
       "null": false
      },
      {
       "nome": "data_fine_prevista",
       "tipo": "data",
       "null": false
      },
      {
       "nome": "data_restituzione",
       "tipo": "data",
       "null": true
      }
     ],
     "pk": [
      "id_prestito"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_persona"
       ],
       "tabella": "persona",
       "rif": [
        "id_persona"
       ],
       "onDelete": "NO ACTION"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "isbn",
        "numero"
       ],
       "tabella": "copia",
       "rif": [
        "isbn",
        "numero"
       ],
       "onDelete": "NO ACTION"
      }
     ],
     "check": []
    }
   ]
  }
 },
 "torneo": {
  "formato": "schemio",
  "versione": 1,
  "nome": "Torneo di e-sport",
  "descrizione": "Caso secondario: torneo di e-sport dell'istituto",
  "concettuale": {
   "entita": [
    {
     "id": "persona",
     "nome": "PERSONA",
     "x": 700,
     "y": 60,
     "attributi": [
      {
       "id": "persona.id_persona",
       "nome": "id_persona",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "persona.nome",
       "nome": "nome",
       "card": "1,1"
      },
      {
       "id": "persona.cognome",
       "nome": "cognome",
       "card": "1,1"
      },
      {
       "id": "persona.data_nascita",
       "nome": "data_nascita",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "persona.id_persona"
      ]
     }
    },
    {
     "id": "giocatore",
     "nome": "GIOCATORE",
     "x": 460,
     "y": 300,
     "attributi": [
      {
       "id": "giocatore.nickname",
       "nome": "nickname",
       "card": "1,1"
      }
     ]
    },
    {
     "id": "arbitro",
     "nome": "ARBITRO",
     "x": 940,
     "y": 300,
     "attributi": [
      {
       "id": "arbitro.livello",
       "nome": "livello",
       "card": "1,1"
      }
     ]
    },
    {
     "id": "squadra",
     "nome": "SQUADRA",
     "x": 160,
     "y": 560,
     "attributi": [
      {
       "id": "squadra.nome",
       "nome": "nome",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "squadra.classe",
       "nome": "classe",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "squadra.nome"
      ]
     }
    },
    {
     "id": "torneo",
     "nome": "TORNEO",
     "x": 160,
     "y": 930,
     "attributi": [
      {
       "id": "torneo.edizione",
       "nome": "edizione",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "torneo.gioco",
       "nome": "gioco",
       "card": "1,1"
      },
      {
       "id": "torneo.data_inizio",
       "nome": "data_inizio",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "torneo.edizione"
      ]
     }
    },
    {
     "id": "partita",
     "nome": "PARTITA",
     "x": 840,
     "y": 800,
     "attributi": [
      {
       "id": "partita.numero",
       "nome": "numero",
       "card": "1,1",
       "id_interno": true
      },
      {
       "id": "partita.data_ora",
       "nome": "data_ora",
       "card": "1,1"
      },
      {
       "id": "partita.punti_casa",
       "nome": "punti_casa",
       "card": "1,1"
      },
      {
       "id": "partita.punti_ospite",
       "nome": "punti_ospite",
       "card": "1,1"
      }
     ],
     "identificatore": {
      "attributi": [
       "partita.numero"
      ],
      "esterni": [
       "giocata_in"
      ]
     }
    }
   ],
   "relazioni": [
    {
     "id": "fa_parte",
     "nome": "FA_PARTE",
     "x": 310,
     "y": 430,
     "attributi": [
      {
       "id": "fa_parte.ruolo",
       "nome": "ruolo",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "giocatore",
       "min": 0,
       "max": 1
      },
      {
       "entita": "squadra",
       "min": 3,
       "max": 6
      }
     ]
    },
    {
     "id": "capitano",
     "nome": "CAPITANO",
     "x": 160,
     "y": 300,
     "attributi": [],
     "rami": [
      {
       "entita": "squadra",
       "min": 1,
       "max": 1
      },
      {
       "entita": "giocatore",
       "min": 0,
       "max": 1
      }
     ]
    },
    {
     "id": "iscrizione",
     "nome": "ISCRIZIONE",
     "x": 160,
     "y": 745,
     "attributi": [
      {
       "id": "iscrizione.data_iscrizione",
       "nome": "data_iscrizione",
       "card": "1,1"
      },
      {
       "id": "iscrizione.quota_pagata",
       "nome": "quota_pagata",
       "card": "1,1"
      }
     ],
     "rami": [
      {
       "entita": "squadra",
       "min": 0,
       "max": "N"
      },
      {
       "entita": "torneo",
       "min": 2,
       "max": "N"
      }
     ]
    },
    {
     "id": "giocata_in",
     "nome": "GIOCATA_IN",
     "x": 520,
     "y": 930,
     "attributi": [],
     "rami": [
      {
       "entita": "partita",
       "min": 1,
       "max": 1
      },
      {
       "entita": "torneo",
       "min": 1,
       "max": "N"
      }
     ]
    },
    {
     "id": "in_casa",
     "nome": "IN_CASA",
     "x": 520,
     "y": 620,
     "attributi": [],
     "rami": [
      {
       "entita": "partita",
       "min": 1,
       "max": 1
      },
      {
       "entita": "squadra",
       "min": 0,
       "max": "N"
      }
     ]
    },
    {
     "id": "in_trasferta",
     "nome": "IN_TRASFERTA",
     "x": 520,
     "y": 780,
     "attributi": [],
     "rami": [
      {
       "entita": "partita",
       "min": 1,
       "max": 1
      },
      {
       "entita": "squadra",
       "min": 0,
       "max": "N"
      }
     ]
    },
    {
     "id": "dirige",
     "nome": "DIRIGE",
     "x": 960,
     "y": 560,
     "attributi": [],
     "rami": [
      {
       "entita": "partita",
       "min": 1,
       "max": 1
      },
      {
       "entita": "arbitro",
       "min": 0,
       "max": "N"
      }
     ]
    }
   ],
   "generalizzazioni": [
    {
     "id": "g_persona",
     "padre": "persona",
     "figlie": [
      "giocatore",
      "arbitro"
     ],
     "totale": false,
     "esclusiva": false
    }
   ],
   "vincoli": [
    "RV1 Le due squadre di una partita sono diverse",
    "RV2 L'arbitro di una partita non gioca in nessuna delle due squadre"
   ]
  },
  "logico": {
   "tabelle": [
    {
     "nome": "persona",
     "colonne": [
      {
       "nome": "id_persona",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "nome",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "cognome",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "data_nascita",
       "tipo": "data",
       "null": false
      }
     ],
     "pk": [
      "id_persona"
     ],
     "unique": [],
     "fk": [],
     "check": []
    },
    {
     "nome": "squadra",
     "colonne": [
      {
       "nome": "nome",
       "tipo": "testo(40)",
       "null": false
      },
      {
       "nome": "classe",
       "tipo": "testo(10)",
       "null": false
      },
      {
       "nome": "id_capitano",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "nome"
     ],
     "unique": [
      [
       "id_capitano"
      ]
     ],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_capitano"
       ],
       "tabella": "giocatore",
       "rif": [
        "id_persona"
       ],
       "onDelete": "NO ACTION"
      }
     ],
     "check": []
    },
    {
     "nome": "giocatore",
     "colonne": [
      {
       "nome": "id_persona",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "nickname",
       "tipo": "testo(30)",
       "null": false
      },
      {
       "nome": "squadra",
       "tipo": "testo(40)",
       "null": true
      },
      {
       "nome": "ruolo",
       "tipo": "testo(30)",
       "null": true
      }
     ],
     "pk": [
      "id_persona"
     ],
     "unique": [
      [
       "nickname"
      ]
     ],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_persona"
       ],
       "tabella": "persona",
       "rif": [
        "id_persona"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "squadra"
       ],
       "tabella": "squadra",
       "rif": [
        "nome"
       ],
       "onDelete": "SET NULL"
      }
     ],
     "check": []
    },
    {
     "nome": "arbitro",
     "colonne": [
      {
       "nome": "id_persona",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "livello",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "id_persona"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_persona"
       ],
       "tabella": "persona",
       "rif": [
        "id_persona"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "torneo",
     "colonne": [
      {
       "nome": "edizione",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "gioco",
       "tipo": "testo(60)",
       "null": false
      },
      {
       "nome": "data_inizio",
       "tipo": "data",
       "null": false
      }
     ],
     "pk": [
      "edizione"
     ],
     "unique": [],
     "fk": [],
     "check": []
    },
    {
     "nome": "iscrizione",
     "colonne": [
      {
       "nome": "squadra",
       "tipo": "testo(40)",
       "null": false
      },
      {
       "nome": "edizione",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "data_iscrizione",
       "tipo": "data",
       "null": false
      },
      {
       "nome": "quota_pagata",
       "tipo": "decimale",
       "null": false
      }
     ],
     "pk": [
      "squadra",
      "edizione"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "squadra"
       ],
       "tabella": "squadra",
       "rif": [
        "nome"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "edizione"
       ],
       "tabella": "torneo",
       "rif": [
        "edizione"
       ],
       "onDelete": "CASCADE"
      }
     ],
     "check": []
    },
    {
     "nome": "partita",
     "colonne": [
      {
       "nome": "edizione",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "numero",
       "tipo": "intero",
       "null": false
      },
      {
       "nome": "data_ora",
       "tipo": "dataora",
       "null": false
      },
      {
       "nome": "casa",
       "tipo": "testo(40)",
       "null": false
      },
      {
       "nome": "ospite",
       "tipo": "testo(40)",
       "null": false
      },
      {
       "nome": "punti_casa",
       "tipo": "intero",
       "null": true
      },
      {
       "nome": "punti_ospite",
       "tipo": "intero",
       "null": true
      },
      {
       "nome": "id_arbitro",
       "tipo": "intero",
       "null": false
      }
     ],
     "pk": [
      "edizione",
      "numero"
     ],
     "unique": [],
     "fk": [
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "edizione"
       ],
       "tabella": "torneo",
       "rif": [
        "edizione"
       ],
       "onDelete": "CASCADE"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "casa"
       ],
       "tabella": "squadra",
       "rif": [
        "nome"
       ],
       "onDelete": "NO ACTION"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "ospite"
       ],
       "tabella": "squadra",
       "rif": [
        "nome"
       ],
       "onDelete": "NO ACTION"
      },
      {
       "onUpdate": "NO ACTION",
       "colonne": [
        "id_arbitro"
       ],
       "tabella": "arbitro",
       "rif": [
        "id_persona"
       ],
       "onDelete": "NO ACTION"
      }
     ],
     "check": [
      "casa <> ospite"
     ]
    }
   ]
  }
 }
};
