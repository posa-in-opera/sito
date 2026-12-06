# posainopera.eu

Sito di Posa in Opera Srl: montaggio scale a Milano, in Lombardia e in tutta Italia per cantieri complessi.

## Come è fatto

- **Astro** genera pagine HTML statiche: veloci, sicure (niente database né server da aggiornare) e facili da indicizzare.
- **Netlify** pubblica il sito e riceve le richieste del modulo (Netlify Forms).
- **Pages CMS** (pagescms.org) è il pannello per aggiungere lavori, cambiare dati aziendali e domande frequenti senza toccare il codice.

## Modificare i contenuti

1. Vai su pagescms.org, accedi con GitHub e apri il repository `posa-in-opera/sito`.
2. **Lavori**: aggiungi titolo, tipo di scala, provincia, una riga di racconto e la foto. Mai l'indirizzo del cliente.
3. **Dati azienda**: telefono, WhatsApp, partita IVA. Appena inserisci il numero WhatsApp, tutti i pulsanti del sito lo usano.
4. **Domande frequenti**: le risposte compaiono sul sito e nei dati letti da Google e dagli assistenti AI.

Ogni salvataggio ripubblica il sito in un paio di minuti. Sul piano gratuito di Netlify ogni pubblicazione consuma crediti: meglio raccogliere più modifiche in una sessione.

## Configurazione su Netlify (una volta sola)

1. Nuovo sito da Git → repository `posa-in-opera/sito`. Comando e cartella si leggono da `netlify.toml`.
2. **Forms → abilita il rilevamento dei moduli** (form detection), poi ripubblica.
3. **Forms → Notifiche → email** a `montaggi@posainopera.eu` per il modulo `richiesta-montaggio`.
4. **Domini**: aggiungi `posainopera.eu` e `www.posainopera.eu`, poi su GoDaddy cambia solo i record indicati da Netlify (A/ALIAS e CNAME). **Non toccare i record MX**: la posta resta com'è.

## Sviluppo

```bash
npm install
npm run dev        # anteprima locale
npm run build      # genera dist/
npm run check      # controlli: CSP, SEO di base, link interni, accessibilità minima
node scripts/genera-immagini.mjs   # rigenera icone e immagine social (solo se cambiano logo o foto)
```

## Sicurezza

- **Il repository è pubblico** (il piano gratuito di Netlify non pubblica repository privati di un'organizzazione): non inserire mai password, chiavi, dati di clienti o documenti interni.

- Content Security Policy rigida in `netlify.toml`: niente script, stili o risorse esterne. Non aggiungere stili `style="..."` né script in linea: `npm run check` li segnala.
- Caratteri ospitati sul sito (nessuna chiamata a Google Fonts), nessun tracciamento, nessun cookie di profilazione.
- Modulo con campo trappola anti-spam e filtro spam di Netlify; le foto vengono ridotte nel browser prima dell'invio (limite Netlify: 8 MB per invio).
