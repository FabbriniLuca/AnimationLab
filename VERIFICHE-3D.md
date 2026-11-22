# Verifiche v07

37 test del laboratorio e 20 delle animazioni 3D superati, zero fallimenti. Le lunghezze fisse sono aggiornate a 0,49 per segmento, portata massima 0,94; nessuna scala dinamica delle geometrie.

Nuovi controlli: presa e riposizione mantengono un solo punto di attacco, la mano sinistra ferma, presa rigida e orientamento costante del telefono. La traiettoria sale senza inversioni e scende nel verso opposto. La piega del gomito è campionata in 1.000 posizioni per verificarne la continuità, senza inversioni durante presa e riposizione. Nelle tre pose al computer, polsi e gomiti hanno escursioni misurabili: almeno 0,13 unità per i polsi e 0,025 per i gomiti. Le mani raggiungono i bersagli senza allungare i segmenti.

Nel browser: confrontate due fasi della digitazione sulla sedia, visualizzazione frontale alla scrivania, inizio/metà/fine della presa e percorso di riposizione. Schermate in `captures-v07`. Restano validi i controlli precedenti sulla base 3D e sul laboratorio 2D, riportati nello storico seguente.

---

# Verifiche v06 — bracciotti morbidi

37 test del laboratorio e 17 delle animazioni 3D superati, zero fallimenti. I due controlli aggiuntivi campionano i gesti per verificare lunghezze dei segmenti sempre uguali a 0,42 unità, geometrie senza scala dinamica e portata massima di 0,80 unità. Le pose di smartphone e portatile raggiungono i propri bersagli senza doverli allontanare dalla mano o allungare il braccio.

Nel browser sono stati controllati messaggi, chiamata, presa e riposizione, portatile sul divano, indicazione in alto e applauso. Le braccia hanno ora volumi pieni, raccordi arrotondati e gesti raccolti. Nessun errore console. Schermate in `captures-v06`.

La mascotte GLB/Blender è invariata, base 0.5.0. Il laboratorio 2D e il catalogo sono conservati. I risultati precedenti sul modello sono riportati qui sotto come controlli della base invariata.

---

# Verifiche 0.5.0 — rotondità, animazioni e dispositivi

## Controlli sul laboratorio

37 test superati, zero fallimenti, massimo un requestAnimationFrame pendente. Includono 48 clip 2D, scene, audio locale, preferiti, regolazioni, import/export, vecchi preset e migrazione dal modello 0.4 a 0.5 preservando renderer e camera. `model.js`, `characters.js`, `catalog.js` restano identici al laboratorio originale. Rapporto: `verification-automated.json`, in simulazione DOM/Canvas (non browser).

## Movimenti e oggetti

15 test aggiuntivi superati caricando il GLB reale con Three.js in Node. Campionate tutte le 29 clip, varianti A/B, intensità 0/1/1.5 e più posizioni temporali. Verificati occhi centrati, mano e polso, ritorno neutro, scorrimento deterministico, istanze indipendenti, maschere, movimento ridotto, salto e piedi alternati, parlato e chiusura della bocca in pausa.

I test verificano che la presa termini nella stessa posizione della telefonata e che la riposizione rimuova il dispositivo. La normale dello schermo smartphone punta verso Ohana; quella del portatile è orientata verso il volto, nelle tre sedute. Cambiare clip non lascia dispositivi precedenti. Le geometrie proprie vengono liberate senza disporre le geometrie condivise della mascotte. Un modello privo di mani/volto non inventa arti, telefono, computer o bocca. Rapporto: `verification-animations3d.json`. Si tratta di controlli geometrici e funzionali, distinti dal collaudo GPU.

## Geometria della mascotte

Audit Blender: scocca unica, una componente connessa, zero bordi aperti o non manifold, nessun volume invertito e coordinate finite. Dimensioni complessive circa 4,00×2,25×3,77, con arti; diametro frontale della scocca 3,40. Il GLB contiene 73.142 triangoli e 38 primitive, normali unitarie, indici validi e zero risorse esterne. Nessuna clip incorporata: animazioni e oggetti sono definiti nei sorgenti del laboratorio. Rapporti in `models/geometry-audit.json` e `models/glb-audit.json`.

## Browser reale

Controllati nuovo profilo, smartphone per messaggi, chiamata, presa e riposizione, portatile su sedia/divano/scrivania, pensiero, salto e movimento ridotto. Le schermate correnti sono in `captures-v05` e mostrano A a tre quarti e B frontale con la stessa animazione. Schermi rivolti al personaggio: il pubblico vede prevalentemente il retro dei dispositivi. Dopo la riposizione del telefono, dispositivo e collegamenti temporanei non restano nella scena.

Controllati anche rilascio delle viste, avvisi per clip non implementate e assenza di errori console. Dopo i passaggi ripetuti, uscendo dallo studio risultano nove contesti creati e nove rilasciati, zero contesti attivi e zero riferimenti al modello. Un controllo automatico aggiuntivo garantisce che i comandi della camera nello studio agiscano su un pannello 3D visibile anziché sull’ispettore nascosto. L'audio locale mantiene i controlli precedenti e viene verificato nel simulatore; non si dichiara un nuovo ascolto umano del file o una sincronizzazione fonetica.

## Limiti

29 clip 3D implementate, 19 ancora solo 2D con avviso. Digitazione e messaggi sono movimenti stilizzati delle mani, senza rig articolato delle dita. Sorgente Blender e GLB contengono la mascotte neutra; dispositivi, arredi e movimenti sono procedurali JavaScript nel laboratorio. Non viene dichiarata un'esportazione delle scene animate in GLB/Blender. Nessuna integrazione, merge o deploy.
