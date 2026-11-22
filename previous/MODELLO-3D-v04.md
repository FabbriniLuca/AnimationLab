# Ohana — modello 0.4.0 e prime animazioni

Avvia `AVVIA.cmd` e apri http://127.0.0.1:8770/ . Seleziona **Modello 3D neutro**. Tutto è incluso localmente; non sono richiesti account, API, servizi AI, CDN o pagamenti. Per aprire il GLB serve il piccolo server locale; il doppio clic su index.html non garantisce il caricamento del modello.

## Calotta superiore e animazioni

La revisione 0.4.0 arrotonda la calotta indicata nello screenshot, ampliandone localmente il profilo anteriore e posteriore verso la sommità, senza allargare il display o dividere la scocca. Il precedente modello 0.3.0 è in `models/previous/rounded-v03`.

Sono disponibili tre animazioni procedurali locali: **Attesa tranquilla** (respiro e oscillazione lievi), **Battito occhi** e **Saluto** (solleva, agita e riabbassa la mano). Premi i pulsanti “Prova … 3D” sopra l’anteprima, oppure seleziona 3D nei pannelli A/B e una delle tre clip dalla libreria. Pausa, ricomincia, posizione, velocità, intensità, ripetizione e movimento ridotto usano la stessa regia del 2D. Il tempo 3D resta continuo anche con il movimento pixel del 2D.

`animations3d.js` contiene le curve e la mappa di controllo delle parti. Gli occhi si chiudono attorno al loro centro; mano e polso si muovono insieme. Le due viste hanno trasformazioni indipendenti e condividono soltanto geometria e tempo. La vista grande nella scheda Modello 3D neutro resta un ispettore della posa neutra.

Le animazioni sono definite dal laboratorio: **il GLB e il file Blender contengono la base neutra, senza clip incorporate o rig scheletrico**. Portare i movimenti in un altro programma richiede convertirli in keyframe. Non viene dichiarata un’animazione GLB esportabile già pronta.

## Aspetto e riferimento

La tavola approvata è in `assets/approved-3d-board.png`. La ricostruzione geometrica segue silhouette, quattro colori, volto e disposizione dei circuiti della tavola. Il retro, non visibile nel riferimento, continua le quattro regioni cromatiche. Non è una scansione e non si dichiara identica all'immagine: restano differenze nella forma delle mani, nei riflessi e nei raccordi dei colori.

`GEO_Shell_Continuous` è una sola mesh chiusa che comprende fronte, bordo e retro, con quattro regioni di materiale. Non esiste una giunzione equatoriale fra due metà. Le separazioni fra colori sono scanalature superficiali. I circuiti sono sottrazioni booleane reali nella scocca: gli inserti menta sono sotto la superficie esterna. Nascondendo “Circuiti e nodi” gli incavi rimangono. Il display ha una cavità vera e una cornice molto sottile quasi a filo. Le normali della pelle sono regolarizzate senza cancellare le pareti degli incavi.

I materiali sono uniformi e lisci, senza rumore o texture fotografiche. La resa nel browser usa luci locali, riflessi di pannelli da studio generati localmente ed esposizione regolabile. L'ombra di contatto è una gradazione procedurale approssimata; non è un calcolo completo di occlusione globale. Non viene usata un'immagine del personaggio al posto della geometria.

## File modificabili

- `models/ohana-neutral.blend`: sorgente completo, parti, materiali, ancoraggi e riferimento incluso.
- `models/ohana-neutral.glb`: modello per il browser, senza camere, luci di Blender o oggetti di costruzione.
- `models/model-manifest.json`: versione, dimensioni e mappatura semantica.
- `tools/generate_model.py`: costruzione riproducibile con Blender 5.0, senza download.
- `tools/surface_normals.py`: regolarizzazione delle normali esterne.
- `tools/audit_model.py`: controllo delle mesh valutate e della chiusura della scocca.
- `models/previous/`: precedente modello a disco, conservato come riferimento; non caricato dall'anteprima corrente.

Per rigenerare dalla cartella del laboratorio: `blender --background --python tools/generate_model.py`. Facoltativo `-- --render` per un render di controllo Blender. Il browser ha luci proprie: il suo risultato è quello da valutare nell'interfaccia.

## Parti e adattatore

`CTRL_Body` controlla il corpo; `Face_Screen`, `Face_Eyes`, `Face_Mouth`, `Face_Brows`, `Circuits_Mint` e `Limb_Connections` separano i componenti. `CTRL_Hand_L/R` e `CTRL_Foot_L/R` hanno pivot indipendenti. Le regioni corallo, turchese, lavanda e blu sono materiali della mesh continua: la visibilità viene applicata soltanto alle primitive della scocca, senza nascondere accidentalmente le scarpe blu.

`ANCHOR_Prop_Hand_L/R`, `ANCHOR_Computer` e `ANCHOR_Clothing_Front/Back` sono punti predisposti. Non costituiscono un rig, un sistema abiti o animazioni già realizzate. Non sono stati aggiunti indumenti o accessori.

`viewer3d.js` espone l'adattatore neutro `Ohana3D` e la mappa semantica. Usa Three.js **0.180.0**, fornito in `vendor` con licenza. L'adattatore non interpreta le coordinate pixel 2D e non crea un secondo ciclo di animazione: riceve il tick già esistente. Le geometrie del GLB sono condivise fra le viste attive; le trasformazioni animate appartengono alle singole istanze. Uscendo dalla vista si rilasciano controlli, listener, geometrie proprie, texture, riflessi, renderer e contesto WebGL; il modello condiviso si libera quando non ha più utilizzatori. Si disegna quando cambia la vista o la posa, fino a due contesti, DPR massimo 2. Una scheda nascosta non continua a disegnare.

## Comandi e compatibilità

Frontale, tre quarti, profilo e retro sono camere, non pose animate. Rotazione libera con trascinamento, zoom, luce, esposizione, sfondo, griglia, pivot e visibilità sono regolabili. Il pulsante di confronto imposta 2D e 3D neutri; i pannelli mantengono la stessa dimensione esterna senza deformare il modello. La proiezione 3D ortografica conserva proporzioni e scala.

**Tre delle 48 clip sono implementate in 3D: `idle`, `blink`, `greet`.** Selezionando una delle altre clip, il pannello dichiara esplicitamente che mostra la sola posa neutra. Luma non dispone di un modello 3D e mostra il relativo avviso. Le animazioni smartphone e computer rimangono nel motore 2D esistente.

I preset v3 salvano `settings.rendererA/B` separatamente da personaggio e risoluzione pixel. `view3d` conserva modello/versione, luci, parti e camere A/B/N. I preset v1/v2 migrano a 2D e ricevono valori 3D compatibili, mantenendo note, preferiti e scelte. I valori sconosciuti o fuori intervallo sono rifiutati prima dell'applicazione. Le versioni 0.1/0.2/0.3 vengono riconosciute e aggiornate alla geometria 0.4. La precedente versione a disco resta disponibile nei file.

Importare una PNG non crea automaticamente geometria 3D, parti semantiche o un personaggio animabile. L'aggiunta di un altro modello richiede sorgente, mappa delle parti, capacità e fallback espliciti.

## Verifiche

`node verify.cjs` esegue i controlli sul laboratorio e sulla migrazione dei preset; il rapporto indica che si tratta di una simulazione DOM/Canvas, non di un browser. L'audit Blender è in `models/geometry-audit.json`. Le schermate reali del browser sono in `captures-3d`. La verifica manuale è descritta in `VERIFICHE-3D.md`.

Per verificare i movimenti sul vero GLB: `node verify-animations3d.mjs`. I controlli comprendono campionamento, centro degli occhi, mano/polso, ritorno neutro, pausa, riduzione del movimento e indipendenza A/B.
