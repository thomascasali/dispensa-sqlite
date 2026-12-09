# 🔐 PROMPT: Setup Dispensa Crittografia Interattiva

## 📋 CONTESTO PROGETTO

Devo creare una dispensa interattiva sulla **Crittografia** simile al progetto `dispensa-sqlite`.

**Obiettivo:** Sistemare file esistenti, organizzare slide, configurare build e pubblicare su GitHub Pages.

**Stack Tecnologico Richiesto:**
- Frontend: React 18 + TypeScript
- Styling: Tailwind CSS 4.0 alpha
- Build Tool: Vite 5.4
- Deploy: GitHub Pages con GitHub Actions automatico
- Icons: Lucide React

**Riferimento Architettura:** Usa come modello il progetto `D:\Github\dispensa-sqlite`

---

## 🎯 TASK PRINCIPALI

### 1️⃣ ANALISI E SETUP INIZIALE

**Azioni richieste:**
- Analizza i file forniti nella directory del progetto crittografia
- Identifica la struttura attuale e i file esistenti
- Crea un file `context.md` documentando lo stato iniziale
- Verifica dipendenze e package.json

**Domande da risolvere:**
- Quanti file slide esistono?
- Quale struttura hanno?
- Ci sono file di configurazione (vite.config, tailwind.config)?
- Esiste già un package.json?

---

### 2️⃣ ORGANIZZAZIONE SLIDE

**Requisiti:**
- Organizza le slide in modo pedagogico e logico
- Crea file separati per categoria in `src/data/slides/`:
  - `introSlides.jsx` - Introduzione al corso
  - `theorySlides.jsx` - Teoria crittografia di base
  - `symmetricSlides.jsx` - Crittografia simmetrica (DES, AES, ecc.)
  - `asymmetricSlides.jsx` - Crittografia asimmetrica (RSA, ECC, ecc.)
  - `hashSlides.jsx` - Funzioni hash (MD5, SHA, ecc.)
  - `practiceSlides.jsx` - Esempi pratici e progetti
  - `advancedSlides.jsx` - Argomenti avanzati (PKI, SSL/TLS, blockchain, ecc.)

**CRITICO - Evita errori:**
- ✅ **ID UNIVOCI:** Ogni slide DEVE avere un ID unico (no duplicati!)
- ✅ **Sequenza logica:** ID progressivi 1, 2, 3... N
- ✅ **Categoria coerente:** Ogni slide ha categoria corretta (intro, theory, practice, advanced)
- ✅ **Dark theme:** Applica tema scuro uniforme a TUTTE le slide

**Schema slide standard:**
```javascript
{
  id: 1,
  title: "Titolo Slide",
  category: "intro", // intro | theory | symmetric | asymmetric | hash | practice | advanced
  content: (
    <div className="space-y-6">
      {/* Contenuto con dark theme */}
    </div>
  )
}
```

---

### 3️⃣ COMPONENTI E STRUTTURA

**File da creare/sistemare:**

```
src/
├── components/
│   ├── Dashboard.jsx       # Dashboard con navigazione e statistiche
│   └── SlideViewer.jsx     # Visualizzatore slide con controlli
├── data/
│   ├── slides.jsx          # Aggregatore principale
│   └── slides/
│       ├── introSlides.jsx
│       ├── theorySlides.jsx
│       ├── symmetricSlides.jsx
│       ├── asymmetricSlides.jsx
│       ├── hashSlides.jsx
│       ├── practiceSlides.jsx
│       └── advancedSlides.jsx
├── App.tsx                 # Main app con routing slide
├── types.d.ts             # Dichiarazioni TypeScript per .jsx
└── main.tsx               # Entry point
```

**Dashboard Requirements:**
- Navigazione rapida alle sezioni principali
- Statistiche progetto (n° slide, categorie, durata stimata)
- Pulsanti quick-start:
  - "Inizia dall'inizio" → Slide 1
  - "Crittografia Simmetrica" → Prima slide symmetric
  - "Crittografia Asimmetrica" → Prima slide asymmetric
  - "Progetti Pratici" → Prima slide practice
  - "Congratulazioni" → Ultima slide

**Implementa funzione mapping corretta:**
```javascript
// In slides.jsx
export const getSlidePosition = (slideId) =>
  slides.findIndex(slide => slide.id === slideId);

// In Dashboard.jsx
onClick={() => onGoToSlide(getSlidePosition(slide.id))}
```

---

### 4️⃣ DESIGN SYSTEM

**Tema Colori Uniforme (Dark Theme):**

```css
/* Backgrounds per categoria */
.intro      → bg-gradient-to-br from-blue-900/50 to-blue-800/50 border-blue-700
.theory     → bg-gradient-to-br from-indigo-900/50 to-indigo-800/50 border-indigo-700
.symmetric  → bg-gradient-to-br from-green-900/50 to-green-800/50 border-green-700
.asymmetric → bg-gradient-to-br from-purple-900/50 to-purple-800/50 border-purple-700
.hash       → bg-gradient-to-br from-yellow-900/50 to-yellow-800/50 border-yellow-700
.practice   → bg-gradient-to-br from-orange-900/50 to-orange-800/50 border-orange-700
.advanced   → bg-gradient-to-br from-red-900/50 to-red-800/50 border-red-700

/* Text colors */
text-{color}-300  /* Titoli */
text-gray-300     /* Corpo testo */
text-gray-400     /* Sottotitoli */
```

**IMPORTANTE:** Verifica che TUTTE le slide abbiano lo stesso stile dark theme!

---

### 5️⃣ CONFIGURAZIONE BUILD E DEPLOY

**File di configurazione richiesti:**

**vite.config.ts:**
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/dispensa-crittografia/', // SOSTITUISCI con nome repo
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})
```

**package.json scripts:**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

**.github/workflows/deploy.yml:**
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm install
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: './dist'

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/deploy-pages@v4
        id: deployment
```

---

### 6️⃣ VALIDAZIONE E TESTING

**Checklist pre-deploy:**

```bash
# 1. Build locale
npm install
npm run build

# 2. Preview locale
npm run preview

# 3. Verifica manuale:
- [ ] Tutte le slide si caricano correttamente
- [ ] Nessun ID duplicato (CRITICO!)
- [ ] Dashboard mostra statistiche corrette
- [ ] Navigazione rapida funziona (tutti i pulsanti)
- [ ] Dark theme applicato su tutte le slide
- [ ] TypeScript build senza errori
- [ ] Responsive design funziona (mobile + desktop)
```

**Controllo ID duplicati:**
```bash
# Cerca ID duplicati nei file slide
Get-Content src/data/slides/*.jsx | Select-String "id: \d+" |
  Group-Object | Where-Object Count -gt 1
```

---

### 7️⃣ PUBBLICAZIONE GITHUB

**Step pubblicazione:**

1. **Crea repository GitHub:**
   - Nome: `dispensa-crittografia`
   - Visibilità: Public
   - Branch principale: `main`

2. **Push codice:**
   ```bash
   git init
   git add .
   git commit -m "🚀 Initial commit: Dispensa Crittografia setup"
   git branch -M main
   git remote add origin https://github.com/USERNAME/dispensa-crittografia.git
   git push -u origin main
   ```

3. **Configura GitHub Pages:**
   - Repository → Settings → Pages
   - Source: **GitHub Actions**
   - Attendi workflow completion
   - URL sarà: `https://USERNAME.github.io/dispensa-crittografia/`

4. **Verifica deployment:**
   - Controlla GitHub Actions tab per build status
   - Testa URL live dopo deploy
   - Verifica tutte le funzionalità online

---

### 8️⃣ DOCUMENTAZIONE

**Crea README.md pubblico:**

```markdown
# 🔐 Dispensa Crittografia Interattiva

Materiale didattico interattivo sulla **Crittografia** per corso di sicurezza informatica.

## 🚀 Live Demo
**[Visualizza Dispensa →](https://USERNAME.github.io/dispensa-crittografia/)**

## 📚 Contenuti
- Crittografia Simmetrica (DES, AES, ChaCha20)
- Crittografia Asimmetrica (RSA, ECC, Diffie-Hellman)
- Funzioni Hash (MD5, SHA-family, BLAKE)
- PKI e Certificati Digitali
- SSL/TLS e Protocolli Sicuri
- Progetti Pratici

## 🛠️ Tecnologie
React 18 • TypeScript • Tailwind CSS • Vite

## 📖 Utilizzo
Clicca sul link demo sopra per iniziare!

---
**Docente:** [Nome] | **Istituto:** [Nome Scuola]
```

**Crea context.md interno:**
- Documenta architettura progetto
- Elenca tutte le slide con ID e categoria
- Workflow di sviluppo e deploy
- Problemi risolti e soluzioni

---

## 🚨 PROBLEMI COMUNI DA EVITARE

### ❌ ID DUPLICATI (CRITICO!)
**Problema:** React crash con pagina bianca
**Soluzione:** Verifica ID univoci con script di controllo

### ❌ Navigazione Dashboard Errata
**Problema:** Click su pulsante porta a slide sbagliata
**Soluzione:** Usa `getSlidePosition(slideId)` invece di `slideId - 1`

### ❌ Theme Inconsistente
**Problema:** Alcune slide chiare, altre scure
**Soluzione:** Applica dark theme a TUTTE le slide sistematicamente

### ❌ TypeScript Build Errors
**Problema:** Build fallisce con errori TS
**Soluzione:**
- Aggiungi `types.d.ts` per imports .jsx
- Specifica tipi parametri: `(index: number)`
- Import corretto useState: `import { useState } from 'react'`

### ❌ Deploy Non Funziona
**Problema:** GitHub Pages mostra 404
**Soluzione:**
- Verifica `base` in vite.config corrisponde a nome repo
- Controlla GitHub Pages settings → Source = "GitHub Actions"
- Aspetta completamento workflow (1-2 minuti)

---

## ✅ DELIVERABLES FINALI

**Cosa consegnare:**

1. ✅ **Codice sorgente** organizzato e funzionante
2. ✅ **Build production** ottimizzato (< 500KB)
3. ✅ **GitHub repository** pubblico configurato
4. ✅ **GitHub Pages** live e accessibile
5. ✅ **GitHub Actions** workflow attivo
6. ✅ **README.md** documentazione utente
7. ✅ **context.md** documentazione tecnica
8. ✅ **Nessun errore** TypeScript/Build
9. ✅ **Nessun ID duplicato** validato
10. ✅ **Responsive design** testato

---

## 📊 METRICHE QUALITÀ

**Target da raggiungere:**
- Build size: < 500KB (gzipped < 150KB)
- Performance: Caricamento < 200ms
- Lighthouse Score: > 90
- TypeScript: 0 errori
- Mobile Responsive: ✅ Completo
- Browser Support: Chrome, Firefox, Safari, Edge

---

## 🎯 WORKFLOW OPERATIVO

**Sequenza ottimale:**

1. **ANALISI** (10 min)
   - Scansiona file esistenti
   - Conta slide e identifica contenuti
   - Crea context.md iniziale

2. **ORGANIZZAZIONE** (30 min)
   - Separa slide per categoria
   - Assegna ID univoci progressivi
   - Verifica nessun duplicato

3. **STYLING** (20 min)
   - Applica dark theme uniforme
   - Verifica design system coerente
   - Test responsive

4. **COMPONENTI** (30 min)
   - Dashboard con navigazione
   - SlideViewer con controlli
   - Aggregatore slides.jsx

5. **BUILD & TEST** (15 min)
   - npm install
   - npm run build
   - npm run preview
   - Test navigazione completo

6. **DEPLOY** (15 min)
   - Push GitHub
   - Configura Actions
   - Verifica live URL

7. **DOCUMENTAZIONE** (10 min)
   - README.md pubblico
   - context.md aggiornato
   - Commit finale

**Tempo totale stimato: ~2 ore**

---

## 💡 SUGGERIMENTI AGGIUNTIVI

**Contenuti specifici crittografia:**
- Esempi codice cifre (Caesar, Vigenère)
- Diagrammi algoritmi (AES rounds, RSA flow)
- Tabelle comparazione (algoritmi, key sizes)
- Code snippets pratici (Python/JavaScript)
- Quiz interattivi opzionali
- Link risorse esterne (NIST, RFC)

**Esempi pratici suggeriti:**
- Cifratura Caesar interattiva
- Generazione chiavi RSA
- Calcolo hash SHA-256
- Verifica firma digitale
- Handshake SSL/TLS simulato

---

## 📞 SUPPORTO E RISORSE

**Se incontri problemi:**

1. **Build errors:** Controlla console e fix TypeScript
2. **Deploy fallito:** Verifica GitHub Actions logs
3. **Pagina bianca:** Ispeziona browser console (probabilmente ID duplicati)
4. **Navigazione errata:** Controlla mapping getSlidePosition()

**Comandi debug utili:**
```bash
# Verifica build
npm run build -- --debug

# Test locale
npm run preview

# Controlla git status
git status

# Log GitHub Actions
gh run list
gh run view [RUN_ID]
```

---

## 🎓 RISULTATO ATTESO

**Alla fine avrai:**
- ✅ Dispensa crittografia interattiva completa
- ✅ Pubblicata su GitHub Pages e accessibile online
- ✅ Deploy automatico con GitHub Actions
- ✅ Codice organizzato e manutenibile
- ✅ Documentazione completa
- ✅ Pronta per essere usata dagli studenti

**URL finale esempio:**
`https://USERNAME.github.io/dispensa-crittografia/`

---

**🔐 BUON LAVORO CON LA DISPENSA CRITTOGRAFIA!**

*Usa questo progetto `dispensa-sqlite` come riferimento tecnico*
*Mantieni la stessa qualità e attenzione ai dettagli*
*Documenta tutto nel context.md durante lo sviluppo*

---

## 📝 NOTA PER CLAUDE CODE

Quando lavori su questo progetto:
- Usa il `TodoWrite` tool per tracciare i task
- Segui l'ordine sequenziale del workflow
- Valida ID univoci PRIMA del commit
- Testa build locale PRIMA del push
- Documenta ogni problema risolto nel context.md
- Mantieni commits atomici e descrittivi

**Commit message format:**
```
🚀 Initial setup
🔧 Fix TypeScript errors
🎨 Apply dark theme uniformly
🐛 Fix dashboard navigation
📝 Update documentation
✅ Production ready
```
