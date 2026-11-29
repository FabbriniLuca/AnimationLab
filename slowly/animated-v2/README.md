# Il modello attuale, animato

Il modello morbido della proposta 02 ha ora un rig e **11 animazioni native**. I file precedenti non sono sostituiti.

Avviare `AVVIA.cmd` dalla cartella principale e aprire `http://127.0.0.1:8770/slowly/animated-v2/`.

- La vista desktop mostra le stesse sequenze PNG trasparenti usate da Slowly WPF.
- La vista 3D carica il nuovo GLB e riproduce le vere clip dell’armatura; si può ruotare con il mouse.
- `slowly-animated-v2.blend` contiene geometria, materiali, armatura e azioni modificabili in Blender 5.
- `slowly-animated-v2.glb` contiene tutte le undici clip, comprese articolazioni, occhi e tazza.
- `animation-manifest.json` descrive le sequenze di **464 PNG**, 256 × 256, a 12 fps. Le otto clip singole includono il fotogramma finale; i tre loop escludono il duplicato iniziale.

Le sequenze sono state renderizzate realmente con Blender 5 / EEVEE usando lo stesso modello. Non occorre tenere Blender, Unreal o il browser aperti per usare l’app Windows.

I sorgenti dell’app Windows configurabile sono in [`desktop/Slowly`](../../desktop/Slowly/README.md). Il pacchetto pronto da avviare è consegnato nella chat.

Verifiche effettive: `verification.json`, 5/5 controlli su completezza dei PNG, cambiamento dei fotogrammi di ciascuna sequenza, undici clip native del GLB effettivamente animate, conservazione di tutti i modelli/animazioni precedenti e assenza di errori browser. Per ripetere il test: installare le dipendenze di sviluppo con `npm install --prefix slowly`, quindi `node slowly/animated-v2/verify-browser.cjs` dalla cartella principale. Serve Google Chrome installato. Il normale utilizzo non richiede npm.

`create_animations.py` ricrea il rig a partire da `../lookdev/slowly-soft-v2.blend`, esporta i file e i fotogrammi. Il parametro `-- --preview` renderizza soltanto due campioni per clip. Non sovrascrive il modello statico o gli asset della prima versione.
