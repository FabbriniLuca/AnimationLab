# Aggiornamento 2.0 — verifiche finali

Il laboratorio esistente è stato esteso a 48 clip, senza sostituire il renderer originale né le funzioni audio, scene e persistenza. `model.js` è identico byte per byte a `previous/model-v1.js`.

- **30 controlli automatici superati**, 0 fallimenti: risultato completo in `verification-automated.json`. Ambiente Node con DOM/Canvas simulati, distinto dal browser reale.
- Due set (Ohana e Luma demo), tre dettagli; tutte le combinazioni provate su pose comuni e sugli oggetti. Cache limitata a 72 superfici e un solo RAF, anche dopo 100 riavvii/cambi rapidi.
- Verificati matematicamente DPR 1 / 1,5 / 2; Canvas fisico pari a dimensione CSS × DPR. Nel browser reale disponibile il DPR era 1: non si dichiara una prova su monitor fisico DPR 2.
- Nel browser reale, tre riquadri neutri misurati **160×160 CSS** ciascuno, tutti con Canvas 160×160 al DPR disponibile; griglie di disegno 128×112 (originale), 128×128 e 256×256.
- Confronto visivo della posa, saluto, corsetta e salto; salto corretto dopo aver rilevato un taglio della sommità. Controllo della posa al punto alto con intensità 1,5.
- Presa / risposta / smartphone riposto controllati in più posizioni del cursore, senza residui. Scrittura smartphone e tre postazioni controllate nel browser. **Retro di smartphone, portatile e monitor verso lo spettatore, schermi verso Ohana.** Mani parzialmente occluse dalla scocca del dispositivo.
- A/B con Ohana e Luma nella stessa clip: nessun arto, circuito, telefono, computer o arredo inventato per Luma. Screenshot `captures-v2/07-personaggi-diversi-fallback.jpg`.
- Preset v1 importato nel browser: entrambi i dettagli passano ad `current`. Preset v2 importato: Ohana fine / Luma molto fine, versioni e note conservate. Esportazione v2 scaricata e controllata. Importazione non valida rifiutata con messaggio.
- WAV locale sintetico 6 s: riproduzione effettiva misurata (`paused=false`, `currentTime=0.128`), pausa (`paused=true`) e rimozione; console senza errori o warning durante le letture effettuate.
- Vista stretta richiesta 390×844: area utile 375 px, larghezza scorrevole 375 px. Rendering a 48 px, movimento ridotto e dettaglio della mano (Canvas 96 px) verificati. Il confronto a tre immagini scorre **dentro** il suo riquadro quando serve, senza allargare la pagina.
- Sequenze Messaggio, Al computer e Arbitro avviate e interrotte nel browser; tutte e sette le sequenze completate e interrotte nel controllore automatico.
- Le prove ulteriori sono state eseguite sulla porta locale 8768 per lasciare all’utente l’anteprima 8767. Nessun servizio remoto, CDN, API AI, microfono o invio di messaggi; CSP locale conservata.

Le nuove immagini sono in `captures-v2/`; `captures/` resta la documentazione storica della v1. Le prove visive sono screenshot reali. Non sono una valutazione percettiva con utenti, un profiler o una certificazione di fedeltà artistica. Le 7 clip aggiunte e 28 clip precedenti restano preliminari. La pausa in background e la stabilità del singolo RAF sono provate nel controllore simulato, non con sospensione fisica dell’OS. Nessuna matrice multi-browser o smartphone fisici.

La sezione successiva documenta le prove storiche della versione precedente; i dati correnti sono quelli dell’aggiornamento qui sopra.

---

# Verifiche storiche v1 — 19 novembre 2026

## Browser reale

Eseguito nel browser integrato dell’ambiente, su Windows, aprendo il prototipo mediante server Python vincolato a `127.0.0.1:8766`.

| Verifica | Esito / prova |
| --- | --- |
| Avvio locale | Pagina, JS, CSS e riferimenti caricati dal server locale. |
| Risorse esterne | Sorgenti senza CDN, fetch, WebSocket o API; script e asset dichiarati locali. CSP `connect-src 'none'` e `default-src 'self'`. Nessun collegamento remoto necessario al funzionamento. Non è stata registrata una traccia HAR di rete. |
| Posa neutra | Confronto visivo reale con proposta 03; piedi resi più visibili dopo il primo confronto. Vedi `captures/01-posa-neutra.jpg`. Non equivale ad approvazione artistica o a identità pixel per pixel. |
| Selezione e pausa | Saluto selezionato, fermato e portato a una posa con cursore; confronto A/B acquisito. |
| Espressione indipendente | Cambiata in Curiosa durante la clip senza cambiare ID. |
| Ripetizione disattivata | Il Saluto arriva a fine e mostra “in pausa”. |
| Preferiti, note, scelta B | Salvati, esportati e reimportati; letti dal DOM i valori ripristinati. I dati di prova sono stati poi ripristinati ai default. |
| JSON invalido | File con schema/versione errati rifiutato con messaggio; scelte correnti conservate. |
| Audio locale | WAV sintetico mono, 16 kHz, durata 6 s: caricamento, avvio effettivo (`paused=false`, `currentTime>0`), pausa (`paused=true`) e rimozione. Nessun microfono. Analisi implementata con RMS; qualità percettiva del legame audio/bocca da rifinire. |
| 48 px e schermo stretto | Test a viewport richiesta 390×844; area utile misurata 375 px, larghezza scorrevole 375 px: nessun overflow orizzontale. Movimento ridotto e modalità senza arti attivati. |
| 96 e 160 px | Impostazioni selezionabili; posa a 160 px e ingrandita controllata visivamente. Per 96 px controllo del rendering e della selezione, non studio percettivo su device. |
| Livelli | Scocca corallo disattivata e ripristinata; griglia e ancoraggi attivati/disattivati. |
| Scene | Home, Chat testuale e Arbitro avviati e fotografati. Chat fotografata durante Elaborazione, poi interrotta con ritorno in attesa. Chat vocale: copertura della sequenza temporale nel test automatico. |
| Reset | Finestra di conferma interna verificata: Annulla, nuova apertura, Conferma, messaggio di ripristino. |
| Console | Nessun errore o warning applicativo nelle letture della console effettuate durante le prove. |

Le immagini sono screenshot effettivi del browser. `03-mobile-48px.jpg` documenta la modalità senza arti/ridotta; le altre documentano confronto e scene. Alcune immagini sono state scattate prima delle piccole correzioni finali alla conferma di reset e al dettaglio delle dita. `01` e `02` sono aggiornate alla geometria finale.

## Controlli automatici

Comando ripetibile, senza dipendenze:

```powershell
node verify.cjs
```

Esito nel file `verification-automated.json`. Il test usa una VM Node con DOM/canvas simulati: **non viene presentato come test browser**. Verifica geometria numerica su 21 posizioni per ciascuna delle 41 clip e delle due varianti, metadati, diversità delle quattro coppie A/B richieste, 100 selezioni/riavvii rapidi, singolo RAF pendente, conservazione del tempo al cambio volto, ritorno al riposo, Ripeti anche sulle clip cicliche, movimento ridotto senza lampeggio, sospensione e ripresa, confronto 30/60 fps, JSON valido e invalido, completamento/arresto delle quattro scene, interruzione scena da clip, revoca URL audio e conferma di reset.

`node --check` è stato eseguito sui tre sorgenti JavaScript. Tutti i file sono locali; non è stata installata alcuna dipendenza.

## Limiti della verifica

- `file://` non verificato: il browser di prova vieta questo protocollo. È documentato l’avvio con HTTP locale.
- Pausa in background, assenza di accumulo di RAF e indipendenza 30/60 fps verificati nel controllore simulato; non con profiler prestazioni o sospensione reale del browser/OS.
- Non è stata misurata la comprensibilità dei gesti su persone o su smartphone fisici. A 48 px i gesti con dita sono preliminari e hanno una vista ingrandita di supporto.
- Un solo browser reale, nessuna matrice Safari/Firefox/iOS, nessuna prova su codec diversi dal WAV usato.
- La fedeltà della mascotte e la qualità delle clip richiedono la valutazione di Luca; non si presume approvazione in base ai test tecnici.
- Nessuna integrazione Flutter o modifica all’app, nessun backend, APK, workflow GitHub, merge o deploy.
