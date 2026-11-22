# Ohana — bracciotti morbidi, base 3D 0.5.0

Avvia `AVVIA.cmd`, apri http://127.0.0.1:8770/ e aggiorna la pagina. Scegli 3D nei pannelli A/B oppure usa i pulsanti sopra l'anteprima. Il laboratorio è interamente locale, con librerie incluse: nessuna API AI, CDN, account o servizio a pagamento.

## Revisione v07 — proporzioni intermedie e gesti semplici

Le braccia hanno proporzioni intermedie: più lunghe e meno piene della v06, conservando forme arrotondate e segmenti di lunghezza fissa. Ogni segmento misura 0,49 unità; la portata massima è 0,94. Lo stile è definito in `arms3d.js` e registrato nei manifest come `balanced-fixed-length`, versione 2.1.

Al computer i gomiti sono più esterni e le mani si alternano con sollevamenti più visibili e piccoli spostamenti sulla tastiera. Il movimento interessa anche gli avambracci, visibili ai lati del coperchio; la variante B rallenta per una pausa di lettura con passaggi morbidi. Sedia, divano e scrivania usano lo stesso gesto adattato all'altezza del piano. Lo schermo resta rivolto a Ohana.

Presa e riposizione del telefono usano soltanto il braccio destro, con un attacco fisso vicino al fianco. Una sola traiettoria porta la mano dalla posizione bassa a quella della chiamata; il percorso inverso la riabbassa. Telefono e mano conservano lo stesso scostamento e l'orientamento del dispositivo non cambia durante il tragitto. Il telefono scompare soltanto quando è tornato al fianco. Non ci sono cambi di presa o movimenti del braccio sinistro.

La base della mascotte resta 0.5.0 e i preset sono compatibili. Le versioni precedenti v05/v06 restano nei pacchetti separati. Le nuove prove sono in `captures-v07`.

## Profilo

La scocca è stata ricostruita con maggiore profondità su fronte e retro, seguendo il nuovo riferimento `assets/approved-profile-v05.png`. La profondità totale passa da circa 1,62 a 2,25 unità, mantenendo larghezza e altezza. Il display e il suo incavo sono stati riallineati alla nuova superficie per conservarli quasi a filo. I circuiti vengono scavati nuovamente nella geometria, non sovrapposti come tubi esterni.

`GEO_Shell_Continuous` rimane una sola mesh chiusa con quattro regioni di materiale, senza una giunzione fra metà anteriori e posteriori. Le normali seguono le superfici arrotondate e mantengono le pareti degli incavi. Il retro continua i quattro colori: il riferimento non ne mostra la disposizione completa. Materiali lisci, luci e riflessi morbidi locali; l'ombra a terra è una gradazione procedurale approssimata, non un calcolo completo di occlusione globale.

Le precedenti versioni native sono conservate nei pacchetti ZIP locali; questa repository include il modello corrente. Le precedenti immagini si trovano nelle rispettive cartelle; le prove correnti sono in `captures-v05`.

## Animazioni disponibili

29 clip 3D:

- Presenza e conversazione: attesa, battito occhi, saluto, sguardo a sinistra/destra, ascolto, cenno di comprensione, elaborazione, parlato, interruzione.
- Gesti e movimento: quattro direzioni, presentazione con mano aperta, camminata, corsetta, salto di gioia, inchino, applauso, soddisfazione e perplessità.
- Smartphone: prende, risponde, rimette via, scrive messaggi.
- Portatile: scrive sulla sedia, sul divano, alla scrivania.

L'elenco autorevole con ID e durate è `animation-capabilities.json`, generato dalle definizioni di `animations3d.js`. Le voci disponibili sono contrassegnate 3D nella libreria. Le altre 19 clip mostrano un avviso esplicito e la neutra: non vengono dichiarate implementate. Le 48 clip 2D restano disponibili.

Pausa, ripetizione, velocità, intensità, posizione e movimento ridotto usano la regia esistente. A/B condivide il tempo e mantiene trasformazioni indipendenti; le varianti differiscono dove previsto, per esempio nell'ampiezza del saluto e nelle pause di lettura al portatile. La versione 3D usa tempo continuo anche quando il 2D avanza per pose pixel. Il parlato 3D segue l'audio locale tramite l'analisi già presente; senza audio usa un ritmo simulato. La vista grande nella scheda Modello 3D neutro è un ispettore della base ferma.

## Oggetti e posture

`props3d.js` costruisce smartphone, portatile, sedia, divano, scrivania e collegamenti delle braccia con geometria locale modificabile. Nessuna immagine del personaggio viene usata al posto di una mesh.

Lo smartphone ha scocca, fotocamera, schermo e semplici segni dell'interfaccia. Lo schermo è orientato verso Ohana anche durante i messaggi; dalla vista frontale si vede soprattutto il retro. Presa e riposizione condividono la stessa posizione di telefonata. Le mani seguono i dispositivi; digitazione e piccole pause sono sincronizzate. Il portatile ha tastiera, touchpad, coperchio e schermo rivolto al personaggio. Le tre sedute hanno arredi distinti. Cambiare clip o tornare alla neutra rimuove gli oggetti precedenti.

Le braccia sono collegamenti corti e arrotondati di lunghezza fissa, usati nelle pose che avvicinano le mani al volto o agli oggetti. Non è un rig umano con dita articolate: messaggi e digitazione sono gesti stilizzati delle mani. Le maschere del laboratorio possono nascondere smartphone, computer, arredi, arti e collegamenti.

## File e modifiche

- `models/ohana-neutral.blend`: sorgente della mascotte, materiali, parti, pivot e riferimento incluso.
- `models/ohana-neutral.glb`: base neutra usata nel browser.
- `animations3d.js`: movimenti delle parti semantiche e curve temporali.
- `props3d.js`: dispositivi, arredi e forme morbide delle braccia.
- `arms3d.js`: piega, lunghezze fisse e limite di portata dei bracciotti.
- `viewer3d.js`: caricamento, camere, luce e adattatore verso il laboratorio.
- `models/model-manifest.json`, `animation-capabilities.json`: versione e capacità.

**GLB e Blender contengono la mascotte neutra, senza clip incorporate e senza gli oggetti creati a runtime.** Le animazioni e gli oggetti funzionano nel laboratorio e sono consegnati nei sorgenti JavaScript. Per usarli in un programma esterno occorre convertirli in geometria e keyframe; tale esportazione non è dichiarata pronta.

La mappa semantica conserva `CTRL_Body`, `CTRL_Hand_L/R`, `CTRL_Foot_L/R`, occhi, bocca, sopracciglia, circuiti e ancoraggi futuri. Le regioni di colore sono materiali della scocca continua; nascondere la regione blu non nasconde le scarpe. Importare una PNG non crea automaticamente un personaggio 3D a livelli o animabile.

Per ricostruire la mascotte con Blender 5.0: `blender --background --python tools/generate_model.py`. Poi eseguire `node build-3d-manifest.mjs` e `python tools/verify_glb.py`. `tools/audit_model.py` verifica le mesh tramite Blender. Non servono download o installazioni per usare il laboratorio.

## Ciclo e compatibilità

Three.js 0.180.0 è fornito in `vendor` con licenza. Nessun secondo requestAnimationFrame: il 3D riceve il tick del motore esistente. Le istanze condividono le geometrie della mascotte, mentre oggetti, trasformazioni e risorse proprie sono indipendenti. Si disegna quando cambia la posa o la vista, fino a due contesti, DPR massimo 2. Alla chiusura di una vista si rilasciano dispositivi, geometrie proprie, materiali, texture, riflessi, controlli e renderer; il modello condiviso si rilascia all'ultimo utilizzatore. Una scheda nascosta non continua ad avanzare.

I preset mantengono schema v3: personaggio, risoluzione pixel e renderer A/B restano separati. `view3d` conserva versione, luci, parti e camere. I preset precedenti migrano ai valori compatibili senza perdere note o preferiti; le versioni del modello da 0.1 a 0.4 sono riconosciute e aggiornate a 0.5. Lo schema rifiuta valori non validi prima dell'applicazione. Luma non dispone di un modello 3D e mostra il proprio avviso.

Controlli: `node verify.cjs`, `node verify-animations3d.mjs`, audit della geometria e prove browser descritte in `VERIFICHE-3D.md`.
