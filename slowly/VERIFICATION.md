# Verifiche del nuovo set Slowly

Eseguito il 28 novembre 2026 su Windows x64, con Node e Google Chrome installato in modalità headless. Il browser ha renderizzato realmente le scene Three.js tramite WebGL; non si presume che il rendering sia stato accelerato dalla GPU fisica anziché da software.

## Nuovo motore e geometria

**16/16 test passati**, rapporto `verification.json`. Verificati gli undici ID e le durate, 101 campioni per ogni clip con trasformazioni e vertici finiti, determinismo dopo cambi clip e scorrimento, continuità degli estremi dei loop, fine dei gesti, movimento ridotto immobile, respiro e battito occhi, passi alternati, comparsa/scomparsa, sollevamento mano, mani agli occhi, tazza vincolata alla mano, sonno, salto, piede impaziente e input invalidi.

Il test di conservazione confronta i blob di tutti i file preesistenti con il commit `f5c40d98a60ca96ca274e3a87ea60eb265808efb`, usando la normalizzazione Git delle terminazioni di riga. L’unica differenza ammessa è il collegamento aggiunto in `index.html`. File binari dei modelli e degli asset preesistenti conservati identici.

## Browser, esportazione e interazione

**13/13 test passati**, rapporto `browser-verification.json`:

- Undici clip selezionabili con fotogrammi WebGL diversi fra istanti campionati.
- Gesti singoli fermati al termine, ripetizione opzionale e scorrimento manuale.
- Movimento ridotto statico anche cambiando il tempo.
- Quattro viste, ripristino camera e simulazione del desktop con rinvio.
- Download PNG RGBA, esportazione dei **11 atlanti / 456 fotogrammi** e manifest coerente.
- Ripristino di tempo e stato di riproduzione dopo ogni export.
- Layout mobile senza scorrimento orizzontale a 390 px.
- Pagina Ohana originale ancora avviabile con catalogo di 48 clip e nuovo collegamento.
- Nessun errore JavaScript e nessuna richiesta di rete esterna durante il test.

Catture reali delle undici pose, della simulazione desktop e della vista mobile in `captures/`. Esaminati visivamente frontale, saluto, occhi, stretching, tazza e contesto desktop durante l’implementazione. Le catture documentano il risultato, ma non rappresentano un’approvazione dell’utente sulla fedeltà al render originale.

## Regressioni Ohana

Runner esistenti eseguiti senza modifiche al loro codice: **37/37 test 2D** e **20/20 test 3D**, rapporti copiati rispettivamente in `regression-ohana-2d.json` e `regression-ohana-3d.json`. I rapporti originali nella cartella principale sono stati conservati come nel commit iniziale.

## Limiti delle verifiche

Non sono stati eseguiti un test sul desktop WPF con questi sprite, un collaudo su altri browser/GPU o una prova di fedeltà da viste originali posteriori/laterali, che non sono state fornite. Non è stato eseguito un deploy pubblico. L’ambiente di test non riproduce lock/suspend o monitor multipli del programma Windows: questo intervento riguarda il nuovo laboratorio delle animazioni.
