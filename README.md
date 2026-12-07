# La Maga Alchemy — sito web

Sito statico (HTML/CSS/JS scritti a mano, nessun generatore) per il brand
"La Maga Alchemy", ospitato su Netlify.

## Come Magalì aggiorna i contenuti

Magalì può aggiornare da sola, senza scrivere codice e senza un account
GitHub:

- **Collezioni**: nome, descrizione, categoria, foto, "in evidenza"
- **Categorie collezioni**: aggiungere, rinominare, riordinare ed eliminare
  le schede della sezione Collezioni (Mandala, Pezzi Unici, I Chokers, …)
- **Workshop**: testo introduttivo della sezione, e per ogni corso: nome,
  descrizione, durata, numero posti, livello, icona
- **Mercatini & Eventi**: nome evento, data, luogo, note

tramite un pannello di amministrazione visuale all'indirizzo:

```
https://la-maga-alchemy.netlify.app/admin
```

Il pannello è basato su **Decap CMS**, con autenticazione gestita da
**DecapBridge** (gratuito, sostituisce Netlify Identity che è stato
deprecato).

I contenuti vengono salvati in quattro file nel repository:

- `content/categorie.json`
- `content/collezioni.json`
- `content/workshop.json`
- `content/eventi.json`

Il sito li legge automaticamente e genera le card — non serve nessun
passaggio di "build" o pubblicazione separata: appena Magalì salva dal
pannello, il sito si aggiorna.

---

## ⚠️ Passaggi manuali da fare TU (una tantum)

Questi passaggi NON possono essere fatti da Claude: richiedono un account
personale, email, e click su interfacce web di terze parti. Vanno fatti
una sola volta, con calma.

### 1. Account DecapBridge e collegamento del repo ✅ fatto

Il sito è già stato registrato su DecapBridge, collegato al repository
`delphiterhell/lamagaalchemy` (branch `main`), con autenticazione
**Classic** (email/password). Il file [`admin/config.yml`](admin/config.yml)
è già configurato con il Site ID corretto.

### 2. Invita Magalì

1. Sempre dalla dashboard di DecapBridge, nella sezione del sito che hai
   creato, cerca **"Invite user"** / **"Add collaborator"**.
2. Inserisci l'email di Magalì.
3. Magalì riceverà un'email con un link per impostare la password e
   accedere al pannello su `/admin`.

### 3. Verifica su Netlify (di solito non serve nulla)

- L'**Image CDN** di Netlify (usata per ottimizzare le foto caricate da
  Magalì) è **già attiva di default** su tutti i siti Netlify: non serve
  alcuna configurazione aggiuntiva.
- Assicurati solo che il sito sia collegato al repository GitHub e che il
  branch di produzione sia **`main`** (Site settings → Build & deploy →
  Branches).

### 4. Primo test

1. Vai su `https://la-maga-alchemy.netlify.app/admin`.
2. Accedi con le credenziali create da Magalì (o le tue, per testare).
3. Apri **"Collezioni"** o **"Mercatini & Eventi"**, modifica una voce e
   clicca su **"Publish"**.
4. Dopo qualche minuto (tempo di deploy Netlify) la modifica sarà visibile
   sul sito pubblico.

---

## Struttura dei contenuti

### `content/categorie.json`

```json
{
  "categorie": [
    { "nome": "Mandala", "codice": "mandala" },
    { "nome": "I Piccolini", "codice": "piccolini" }
  ]
}
```

- Ogni categoria diventa una scheda della sezione Collezioni, nello stesso
  ordine dell'elenco; la prima è aperta all'arrivo sulla pagina.
- `codice` è il valore salvato nel campo `categoria` dei pezzi: non va
  cambiato dopo la creazione. `nome` si può cambiare liberamente.
- I pezzi con una categoria che non esiste più finiscono nella scheda
  "Altre creazioni", che compare solo in quel caso.

### `content/collezioni.json`

```json
{
  "pezzi": [
    {
      "nome": "Nome del pezzo",
      "categoria": "piccolini",   // un codice di content/categorie.json
      "descrizione": "Testo descrittivo",
      "foto": "/images/uploads/foto.jpg",
      "in_evidenza": false
    }
  ]
}
```

- Se `foto` è vuoto, la card mostra un placeholder grafico "inserisci
  foto" (coerente con lo stile del sito).
- `in_evidenza` è salvato ma per ora non ha ancora un effetto visivo sul
  sito.

### `content/workshop.json`

```json
{
  "intro": "Testo introduttivo mostrato sopra le card",
  "corsi": [
    {
      "nome": "Nome del workshop",
      "descrizione": "Testo descrittivo",
      "durata": "2 ore",
      "posti": "Max 6 persone",
      "livello": "Adatto a tutti",
      "icona": "fire"   // fire | water | earth | air | diamond
    }
  ]
}
```

### `content/eventi.json`

```json
{
  "eventi": [
    {
      "nome": "Nome evento",
      "data": "2026-07-12",
      "luogo": "Piazza ..., Città",
      "note": "Testo opzionale"
    }
  ]
}
```

- Gli eventi vengono mostrati in ordine cronologico.
- Il primo evento con data futura riceve automaticamente l'etichetta
  "Prossimo".

## Note tecniche

- Le foto caricate da Magalì tramite il CMS vengono salvate in
  `images/uploads/` nel repository.
- Le immagini vengono servite tramite **Netlify Image CDN**
  (`/.netlify/images?url=...&w=...&q=...`), quindi anche foto pesanti
  caricate da telefono vengono ottimizzate automaticamente — Magalì non
  deve ridimensionare nulla.
