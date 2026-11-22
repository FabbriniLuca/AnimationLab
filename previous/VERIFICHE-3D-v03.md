# Verifiche 0.3.0

## Laboratorio e preset

35 controlli automatici superati, zero fallimenti, massimo un ciclo requestAnimationFrame pendente. `verification-automated.json` distingue i test in simulazione DOM/Canvas dalla prova reale nel browser. I sorgenti 2D `model.js`, `characters.js`, `catalog.js` sono identici al laboratorio iniziale. Le 48 clip, scene, regolazioni e audio locale sono conservati.

Verificate migrazione preset v1/v2, camera/luci/visibilità v3 e rifiuto dei campi non validi. L'audio è verificato nel simulatore per sostituzione/rimozione file e arresto della bocca; non si dichiara un nuovo ascolto nel browser.

## Geometria

Audit Blender sulle mesh valutate: scocca con una sola componente connessa, zero bordi aperti, zero bordi non manifold, nessun volume invertito o coordinata non finita. Per le curve chiuse le coincidenze dei terminali sono saldate nella sola copia di audit a 1e-6. GLB: 73.246 triangoli, 38 primitive, normali unitarie, indici validi, nessuna immagine esterna, skin o animazione. Rapporti in `models/geometry-audit.json` e `models/glb-audit.json`.

## Browser reale

Viste frontale, tre quarti, profilo e retro salvate in `captures-3d`. Display quasi a filo verificato di profilo; scocca continua osservata su entrambi i lati. Nascondendo gli inserti menta rimangono i solchi reali: `incavi-senza-inserti.jpg`. Provati zoom, luce, esposizione, griglia, pivot e ripristino.

Confronto: entrambi i Canvas A/B misurano 160×160 pixel CSS. Saluto 3D dichiara che mostra solo la posa neutra. Luma dichiara che non dispone di modello 3D. Cinque cicli completi 2D/3D sui due pannelli: al massimo due contesti, uscita nella scheda Posa e livelli con 15 creati/15 rilasciati e zero riferimenti al modello. Nessun errore console. Nell'anteprima ferma il contatore render resta 24 fra osservazioni distinte.

Sospensione della scheda verificata nel test automatico del ciclo condiviso; non è stata forzata una sospensione del sistema operativo. Gestione errore caricamento e perdita contesto presenti nel codice; non si dichiara una perdita GPU reale durante il collaudo.

## Fedeltà visiva

Materiali lisci, riflessi locali morbidi, scocca unica, quattro colori, nodi/tracciati incisi, display ribassato, mani e piedi ricostruiti. Il riferimento resta accanto alla ricostruzione. Non è un'identità pixel per pixel: mani, riflessi e raccordi dei colori restano interpretazioni geometriche. Il retro non mostrato dal riferimento continua semplicemente i quattro colori. Nessuna clip 3D è dichiarata pronta.
