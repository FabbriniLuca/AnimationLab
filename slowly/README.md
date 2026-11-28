# Slowly · studio del bradipo

Nuovo set aggiunto ad AnimationLab, indipendente da Ohana. Tutti i precedenti modelli, animazioni, cataloghi e renderer sono conservati. L’unica modifica a un file preesistente è il collegamento **Slowly · bradipo 3D** nella pagina iniziale.

## Aprire e provare

1. Scaricare il repository aggiornato e avviare `AVVIA.cmd` dalla cartella principale.
2. Aprire **http://127.0.0.1:8770/slowly/** oppure seguire il nuovo collegamento nella pagina principale.
3. Scegliere una delle undici animazioni. Usare Riproduci/Pausa, Ricomincia, Ripeti e la barra temporale per esaminare il movimento.
4. Confrontare frontale, tre quarti, profilo e retro. Trascinare il modello per ruotarlo; usare la rotella per lo zoom.
5. Attivare **Contesto desktop** per vedere la simulazione del promemoria soft. I pulsanti nel fumetto cambiano il gesto dimostrativo: non avviano timer o notifiche Windows.

Il server locale serve solo i file dal disco. Non sono richiesti account, servizi di generazione, CDN, microfono, audio o connessioni esterne. Aprire direttamente il file con `file://` non è supportato dai moduli JavaScript; usare il server locale.

## Riferimento e fedeltà

`references/sloth-approved.png` è una copia esatta della **prima immagine fornita**: determina aspetto, colori e proporzioni. La seconda, `desktop-reference.png`, definisce soltanto il contesto di interazione; il suo personaggio schematico non sostituisce il bradipo approvato. Gli hash delle copie sono registrati in `references/sha256.json`.

La prima immagine è un raster frontale, non un modello 3D né un rig. Questo set è quindi una **nuova ricostruzione geometrica da valutare**, con testa e corpo marroni, maschera crema, zone scure intorno agli occhi, occhi lucidi, sorriso e unghie chiare. Profilo, retro e parti nascoste sono interpretazioni semplici. Non si dichiara un’identità esatta con il render di riferimento, né un’approvazione già ottenuta per il nuovo modello.

La geometria è reale e ruotabile, costruita localmente da `sloth-model.js`; il personaggio non è una fotografia deformata o un cartellone piano. Braccia e gomiti hanno superfici continue; volto e occhi hanno elementi separati; la tazza segue la mano destra e rimane assente nelle altre clip.

## Le undici clip

| ID | Durata del ciclo/gesto | Comportamento |
|---|---:|---|
| idle | 6 s, loop | Seduto, respiro e battito degli occhi |
| walk | 4 s, loop | Passi alternati, spostamento lungo il bordo e cambio direzione |
| appear | 2 s | Risale dal bordo inferiore con le braccia sollevate |
| wave | 2 s | Saluta con la mano destra |
| eye_rest | 3 s | Porta le mani agli occhi e li chiude |
| stretch | 4 s | Alza le braccia e si inclina ai lati |
| drink | 4 s | Porta una tazza salvia alla bocca e la abbassa |
| sleep | 6 s, loop | Seduto, occhi chiusi, testa inclinata e respiro lento |
| celebrate | 2 s | Braccia aperte e un piccolo saltello |
| disappear | 2 s | Scende sotto il bordo inferiore |
| impatient | 3 s | Testa inclinata e leggero picchiettio del piede |

Le durate dei gesti sono quelle richieste. I loop hanno una durata scelta per lo studio. Nessuna clip è una copia o modifica di quelle Ohana. Gli ID sono volutamente uguali al vocabolario di Slowly, ma isolati in `slowly/sloth-clips.js`.

**Movimento ridotto:** una posa significativa e immobile per ciascuna clip, senza spostamenti, salto, respiro o battito intermittente. La preferenza di sistema è riconosciuta all’apertura; il controllo locale consente di cambiarla. Questo studio non modifica le preferenze Ohana.

## Sprite pronti e download

`sprites/` contiene già le undici sequenze prerenderizzate, **456 fotogrammi totali**, oltre a `idle-frame.png` come anteprima statica. Non serve esportarle di nuovo per provarle nel laboratorio.

`animation-manifest.json` contiene durate, loop, numero di fotogrammi, righe e nomi dei file. Tutti gli atlanti:

- PNG RGBA trasparenti, 12 fotogrammi al secondo.
- Celle 256 × 256 pixel; 8 colonne; lettura da sinistra a destra, dall’alto in basso.
- Camera frontale, intensità 1, movimento ridotto disattivato, nessuna ombra o sfondo nella texture.
- L’ultimo fotogramma dei loop non duplica il primo; i gesti singoli includono la posa finale.
- Le celle in eccesso dell’ultima riga sono trasparenti e non vanno riprodotte.

Lo studio permette di scaricare un fotogramma PNG trasparente da 512 × 512 pixel, rigenerare l’atlante della clip selezionata e scaricare il manifest. Le viste e il playback vengono ripristinati dopo l’esportazione. Gli atlanti hanno camera frontale fissa; il PNG singolo conserva la posa corrente ma usa anch’esso camera frontale. La rigenerazione degli atlanti usa sempre le impostazioni standard dichiarate nel manifest, anche se si stanno provando intensità e movimento ridotto diversi.

**Per Slowly WPF:** gli sprite sono pronti per un adattatore di riproduzione che selezioni la cella corretta nel PNG. Non sono un GLB con clip incorporate, un file Blender o una GIF. L’MVP Windows della chat usa ancora `StaticMascotSource`: questa aggiunta ad AnimationLab non installa automaticamente le animazioni nell’eseguibile WPF. Il codice 3D e le sequenze trasparenti restano entrambi disponibili per il passo successivo.

## Test ripetibili

Test della logica e della geometria, senza pacchetti esterni, dalla cartella principale:

```powershell
node slowly/verify.mjs
node verify.cjs
node verify-animations3d.mjs
```

Il test di conservazione richiede la storia Git e il commit iniziale registrato in `baseline-commit.txt`; in una copia scaricata come ZIP senza `.git` quella specifica verifica non può essere eseguita. I vecchi runner Ohana rigenerano i loro rapporti: non è necessario salvare tali file modificati per usare Slowly.

Per il test browser automatizzato, installare le sole dipendenze di sviluppo del nuovo set (la prima installazione richiede rete):

```powershell
npm install --prefix slowly
node slowly/verify-browser.cjs
```

Il runner usa Google Chrome installato, avvia un server locale temporaneo e si chiude al termine. Rigenera sprite, manifest, catture e rapporto all’interno di `slowly/`. Non modifica modelli o animazioni Ohana. Il normale utilizzo del laboratorio non richiede Node, npm o Playwright.

Risultati effettivi e limiti: `VERIFICATION.md`.
