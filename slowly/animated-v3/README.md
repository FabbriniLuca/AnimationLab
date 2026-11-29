# Slowly 0.3 — compagnia durante il lavoro

Revisione aggiunta al modello esistente: conserva intatti i modelli e tutte le animazioni precedenti. Non usa Unreal o servizi online.

Apri `AVVIA.cmd` nella cartella principale e visita `http://127.0.0.1:8770/slowly/animated-v3/`. Il collegamento è anche nella pagina iniziale di AnimationLab. Vista desktop: stessi PNG dell’app WPF. Vista 3D: GLB con vere azioni native e rotazione libera.

## Novità

- Braccia continue e chiuse, separate dal busto, con pesi esclusivi omero/avambraccio. Artigli solidali alla mano; soluzione IK senza inversioni arbitrarie e con obiettivi limitati alla portata.
- 18 clip: le undici iniziali corrette, più read, read_enter, read_exit, typing, typing_enter, typing_exit, look_around. Libro e portatile sono geometria del rig. I loop di lavoro durano 8 secondi, le transizioni 2, lo sguardo 6.
- 829 fotogrammi RGBA 256×256, 12 fps; cinque loop senza duplicato finale. 834 campioni di rig comprendono gli estremi.
- Nell’app Windows: personalità Tranquillo/Equilibrato/Vivace, attività selezionabili e piccoli passi vicino alla posizione scelta. Solo durante lavoro disponibile, in Sempre visibile. Promemoria e pause hanno priorità. Movimento ridotto disattiva la compagnia.

## File e riproducibilità

`slowly-companion-v3.blend`: modello, rig e azioni. `slowly-companion-v3.glb`: azioni native esportate. `animation-manifest.json`: sequenze desktop. `rig-audit.json`: controlli su tutti i campioni prima dell’export.

`create_animations.py` ricostruisce la superficie dalla geometria del generatore statico `../lookdev/create_model.py`, in memoria, senza eseguirne salvataggi/esportazioni e senza toccarne i file. Aggiunge braccia, rig, oggetti e azioni, poi esporta esclusivamente in questa cartella. Blender 5.0: `blender -b --python slowly/animated-v3/create_animations.py`. `-- --preview` genera solo due immagini per clip e non esporta GLB/Blend; non è un set completo.

Test browser: dalla root, `npm install --prefix slowly`, poi `node slowly/animated-v3/verify-browser.cjs`. Serve Chrome. Include controllo dei PNG, clip native, vertici deformati delle braccia e conservazione degli asset precedenti. Risultati reali in `verification.json`. Questi controlli geometrici non sono un giudizio estetico.

Sorgenti WPF e istruzioni in `../../desktop/Slowly/README.md`.
