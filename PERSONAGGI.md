# Set grafici e varianti di dettaglio

Aggiornamento 2.0 del laboratorio esistente. Il motore delle 41 animazioni originali è conservato; sono state aggiunte sette clip per telefono, messaggi e computer. Non ci sono API, compilazione, dipendenze remote o integrazioni nell’app.

## Uso

In ciascuna vista A/B scegli separatamente **Personaggio** e **Dettaglio**. I due pannelli condividono il tempo della stessa clip. Per confrontare soltanto i disegni, seleziona anche la stessa interpretazione (A oppure B) nei due pannelli. Per confrontare la regia, puoi mantenere interpretazioni diverse.

Il riquadro “Attuale, fine, molto fine” mostra sempre lo stesso personaggio di A, la stessa interpretazione e la stessa posa nei tre dettagli. Il comando Dimensione cambia tutti i riquadri insieme. La posa neutra è disponibile anche nel confronto con il riferimento originale. La modalità pixel conserva il campionamento a 12 pose/s; la modalità fluida varia il tempo continuamente ma mantiene la rasterizzazione sulla griglia logica scelta.

**Ohana** conserva colori, quattro regioni, circuiti, volto e piccoli arti, senza torso. **Luma · dimostrazione** è una mascotte geometrica di prova, senza mani, piedi, schermo o circuiti: non è una proposta alternativa per l’identità Ohana. Serve a provare il contratto del motore e le parti opzionali. Non inventa arti o telefono per eseguire una clip: mostra soltanto espressione e spostamento compatibili.

## Tre risoluzioni, tre responsabilità distinte

| Aspetto | Comportamento |
| --- | --- |
| Disegno attuale Ohana | `model.js` originale invariato, 128×112; collocato a y=8 in un riquadro 128×128 senza stiramento. La silhouette effettiva usa molti meno pixel, con gradini grandi. |
| Disegno fine | Geometrie nuove 128×128: curve campionate in righe intere, contorno sottile, mani/dita, piedi con suola, occhi arrotondati e circuiti con terminali e bordi. |
| Disegno molto fine | Geometrie dedicate 256×256, più nodi di curvatura, glifi delle dita distinti, bordi e piccoli riflessi su occhi, schermo, piedi e circuiti. Non ingrandisce il bitmap fine. |
| Dimensione visiva | Quadrato CSS comune: 48, 96, 160 o 240 px; anche il vecchio disegno usa lo stesso quadrato, centrato. Il corpo occupa circa il 70% del riquadro. |
| Risoluzione fisica | Canvas quadrato `round(dimensione CSS × devicePixelRatio)` per lato, ricalcolato anche al ridimensionamento della finestra. Esempio: 160 px CSS e DPR 2 producono 320×320 pixel fisici. |

Il renderer costruisce prima l’arte su una superficie logica, poi la trasferisce sul Canvas fisico con interpolazione disattivata. Nessun filtro converte una foto o un disegno generico in pixel art. Posizioni e raccordi sono arrotondati sulla griglia logica; non vengono applicate rotazioni arbitrarie. La versione 256 conserva le masse principali: i dettagli non devono diventare decorazioni rumorose a 48 px. A dimensioni inferiori alla griglia il campionamento elimina inevitabilmente parte dei dettagli; il confronto reale resta il criterio di scelta. Per un’ispezione dei pixel usa anche 240 px e la posa ingrandita.

Il renderer mantiene una cache limitata a 72 superfici, senza timer aggiuntivi. La griglia e gli ancoraggi sono diagnostici. Nello studio la riga a tre risoluzioni si può nascondere per ridurre il lavoro di disegno.

## Contratto di un set

`characters.js` contiene il registro `OhanaCharacters`. `character-sets.json` ne offre la descrizione esportata senza funzioni o geometrie interne. Ogni set dichiara:

- `id`, `version`, `name`, `palette`;
- `variants`, con dimensioni logiche e nome del dettaglio;
- `layers`: ID semantici e nomi leggibili dei livelli;
- `anchors`, distinti per dettaglio, e `proportions`, che specifica riquadro, corpo e terreno;
- `poses`, `gestures`, oggetti opzionali e `capabilities`;
- `fallbacks`: come trattare un volto o gesto non supportato e come omettere circuiti, arti e oggetti assenti.

La posa comune ricevuta dal motore ha questi canali:

```js
{
  x: 0, y: 0, squash: 0,
  leftLift: 0, rightLift: 0,
  leftHand: [0, 0], rightHand: [0, 0],
  hand: 'rest', face: 'neutral', look: 0, blink: 1, mouth: 0,
  effect: 'none', effectPhase: 0, alpha: 1,
  phone: 0 // 0 assente, 1 presente; valori intermedi per comparsa/riporre
}
```

Le coordinate di movimento sono nell’unità semantica 128×128; il set le converte nella propria griglia e usa i suoi ancoraggi. `adaptPose` elimina i comandi delle parti non supportate. Gli interruttori dei livelli sono una maschera per ID: non causano la creazione di elementi mancanti. Gli interruttori non disponibili in entrambi i set correnti sono disabilitati. Il nuovo livello `phone` funziona anche nel disegno Ohana precedente, aggiunto dal compositore senza modificare il renderer originale.

## Aggiungere un nuovo set locale

1. Duplica il **contratto** di Luma, non il motore delle clip. Scegli un ID univoco e una versione semantica.
2. Definisci palette, proporzioni, livelli e ancoraggi in `characters.js`. Le capacità assenti devono essere `false`; `gestures` deve contenere soltanto pose effettivamente disegnabili. Per una mascotte senza arti usa `hands:false`, `feet:false`; senza circuiti usa `circuits:false`. Senza telefono usa `phone:false`.
3. Definisci `current`, `fine`, `very-fine` con dimensioni logiche esplicite e disegni originali per i dettagli che vuoi confrontare. Mantieni riquadro e ingombro coerenti. Il solo resize di un’immagine non costituisce una nuova variante.
4. Registra il set mediante `OhanaCharacters.register({...})`. Per un set aggiuntivo fornisci `render(canvas, pose, options, variant)`: disegna i livelli dichiarati su `canvas.width × canvas.height`, rispettando `options.layers`, `limbs`, `handOrder` e i fallback. La posa ricevuta è già adattata alle capacità. Usa rettangoli interi / rasterizzazione senza antialiasing.
5. Aggiungi l’ID ai due selettori Personaggio in `index.html`. La validazione dei preset legge gli ID dal registro. Se aggiungi nuovi livelli al contratto, aggiungili anche all’unione/default dei livelli in `app.js` e allo schema JSON.
6. Rigenera la descrizione dei set e lo schema JSON; aggiungi una prova che esegua le clip comuni con questo set e controlla visivamente volto, contorni e gesti nelle dimensioni reali.

Le geometrie di Ohana fine e molto fine sono nei due oggetti `fine` e `ultra`: percorsi per regioni, schermo, mano, piede, occhi e circuiti. È possibile correggere questi oggetti senza cambiare i tempi e la regia di `poseFor` in `app.js`. Gli anchor degli oggetti personalizzati devono essere rispettati dal renderer del set.

**Importare una PNG non ricostruisce livelli, ancoraggi o gesti.** Non è stato introdotto un importatore PNG. I riferimenti originali rimangono immagini per il confronto.

## Preset v2 e compatibilità

Lo schema esportato è `ohana-agent-lab`, `version:2`. La chiave di localStorage resta `ohana-agent-lab.v1` per leggere e migrare le scelte precedenti senza cancellarle. Il suffisso storico della chiave non è la versione del documento JSON.

Alle impostazioni esistenti si aggiungono:

```json
{
  "characterA": "ohana", "characterVersionA": "2.0.0", "resolutionA": "fine",
  "characterB": "ohana", "characterVersionB": "2.0.0", "resolutionB": "very-fine",
  "qualityCompare": true
}
```

Il documento conserva preferiti, note e vecchie scelte A/B. `looks` associa alla clip la scelta grafica memorizzata quando scegli A o B:

```json
{
  "greet": {"id":"ohana","version":"2.0.0","resolution":"fine","interpretation":"a"}
}
```

“Applica scelta grafica salvata ad A” recupera questa scelta. Esporta include entrambe le viste correnti oltre alle scelte per clip. Importa valida tutto prima di modificare i dati. ID/versioni/dettagli sconosciuti vengono rifiutati con un messaggio; non sostituiti silenziosamente.

I file v1 sono accettati: impostazioni, note, preferiti e scelte rimangono; il set predefinito è Ohana con dettaglio **attuale in entrambe le viste**, per conservare l’aspetto precedente. `previous/preset-v1.json` è un esempio importabile. `example-choices.json` è il nuovo esempio v2. Il vecchio renderer selezionabile è identico al file `previous/model-v1.js`; l’intero laboratorio originale è anche nello ZIP v1 consegnato separatamente.

## Telefono

Nella categoria **Telefono** trovi quattro clip preliminari:

| ID | Durata | Comportamento |
| --- | --- | --- |
| `phone-pick` | 3,2 s | Raggiunge il telefono, lo prende e lo porta accanto al volto; a fine clip mantiene la presa. |
| `phone-answer` | 4 s, ciclica | Telefono tenuto nella mano, volto attento e bocca con risposta temporale simulata. |
| `phone-away` | 2,6 s | Abbassa e ripone l’oggetto, quindi ritorna al riposo. |
| `phone-type` | 4 s, ciclica | Tiene lo smartphone davanti a sé e digita un messaggio con l’altra mano; bocca chiusa. |

In **Contesti simulati → Telefono** trovi la sequenza completa, interrompibile. L’oggetto è un livello separato e segue l’ancora della mano destra. Nascondendo quel livello o la mano, anche l’oggetto viene omesso. Il telefono non appare su Luma: è un fallback dichiarato. Con movimento ridotto si usano pose statiche di presa / oggetto riposto. Un cambio clip cancella l’oggetto e la bocca; non rimangono residui grafici.

Non avviene alcuna chiamata reale e non vengono usati telefono, rubrica, microfono o servizi. La clip telefono usa una risposta simulata; l’audio locale mantiene il suo funzionamento precedente nella clip Parlato. Le mani e la presa del telefono restano da approvare artisticamente, soprattutto a 48 px.


## Scrittura, arredi e orientamento degli schermi

Le clip `type-chair` (4 s), `type-sofa` (4,6 s) e `type-desk` (4 s) sono preliminari e cicliche. Le prime due usano un portatile sulle ginocchia; la terza monitor e tastiera alla scrivania. I livelli `chair`, `sofa`, `desk`, `computer` restano separati dal personaggio e dalle mani. Le capacità `computer` e `seating` evitano di inventare questi elementi per Luma.

**Gli schermi sono rivolti verso Ohana.** Nella scrittura vediamo il retro del portatile / monitor e il retro con fotocamera dello smartphone. La tastiera sta dal lato del personaggio; le mani sono disegnate prima della scocca posteriore dello schermo, che ne nasconde correttamente una parte. Lo smartphone nasconde il dito che tocca la faccia lontana dello schermo; la mano che sostiene il dispositivo resta visibile sul bordo. Nessuna conversazione reale o messaggio viene trasmesso.

Le sequenze **Messaggio** e **Al computer** si aggiungono alle quattro originali e a Telefono, per un totale di sette contesti dimostrativi. Il passaggio scrittura → smartphone riposto parte dalla posizione di scrittura, senza riportare prima il dispositivo all’orecchio.

L’ampiezza verticale dei salti è stata rifinita per non tagliare il personaggio nel riquadro, anche all’intensità massima: 11/12 unità nelle due interpretazioni del salto, con escursione verticale limitata al valore nominale e squash moderato. Intensità e altre componenti restano regolabili; preparazione, azione, assestamento e ombra sono conservati.

Tutte le 41 clip originali restano selezionabili. Le 7 nuove clip sono **preliminari**, specialmente la leggibilità delle dita, la postura seduta e gli oggetti a 48 px. Il laboratorio serve a valutarle prima di una rifinitura artistica. Le geometrie del disegno attuale sono preservate byte per byte; la regia del laboratorio è stata estesa, non duplicata per ciascun set.
