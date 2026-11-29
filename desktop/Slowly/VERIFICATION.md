# Slowly 0.3 — verifiche del 29 novembre 2026

## Ambiente e compilazione

Windows x64, SDK .NET 10.0.404, runtime Desktop 10.0.15. Blender 5.0 / EEVEE per rig, azioni native e PNG. Build Release senza avvisi o errori (`build-results.txt`); pubblicazione self-contained x64 (`publish-results.txt`). Non richiede Unreal o un browser aperto.

## Motore e compagnia

**59/59 test passati**, `test-results.txt`. Motore pause, coalescenza, snooze, impostazioni, regia e selezione fotogrammi; sequenza di compagnia, chiusura oggetti, priorità di pause/inattività/promemoria, attività disabilitate, personalità, reset dopo trascinamento e clock monotono. Nessuna attesa reale nei test del motore.

## App Windows effettiva

**19/19 verifiche passate**, `windows-smoke-results.txt`: HWND WPF reale, overlay visibile senza focus, stili nativi, DPI disponibile e recupero da coordinate fuori schermo, viste IT/EN, manifest v3, tutti gli **829 PNG** decodificati, differenze fra fotogrammi e trasparenza. Nella vera finestra impostazioni: disattivazione della compagnia, modifica di una regola, rifiuto input invalido, callback anteprima/pausa e ripristino della finestra ridotta a icona. Persistenza JSON delle opzioni di compagnia.

**11/11 verifiche passate**, `companion-windows-results.txt`: ciclo di 55 secondi con il vero dispatcher WPF, senza clock simulato. Profilo isolato con Vivace, velocità 1.5, promemoria disattivati e soglia inattività alta. Osservate apertura/lettura/chiusura libro, sguardo intorno, apertura/digitazione/chiusura portatile e camminata. Misurati spostamento fisico della finestra (>15 pixel), ritorno alla posizione iniziale e assenza di acquisizione del primo piano. Le prove non modificano il profilo normale.

Ripetizione: `--smoke-test --data-dir CARTELLA --smoke-report FILE` per il controllo iniziale; `--companion-check --background --data-dir CARTELLA --smoke-report FILE` per il ciclo reale. Quest’ultimo richiede un profilo come sopra, sessione disponibile e puntatore lontano dalla mascotte. Entrambi usano istanze isolate e terminano con codice non zero in caso di errore. Non usare il profilo personale per questi controlli.

## Rig e modello esportato

**7/7 verifiche passate** in AnimationLab `slowly/animated-v3/verification.json`: 18 sequenze complete, fotogrammi della dimensione prevista, anteprime realmente diverse per ogni clip, 18 azioni native animate nel GLB, conservazione degli asset precedenti, audit dei pesi/deformazioni, assenza di errori browser. Il GLB è caricato e riprodotto in Chrome reale.

Le due braccia sono superfici chiuse e separate, con soli pesi omero/avambraccio. L’audit Blender valuta **834 campioni completi**, controllando coordinate finite e rapporto di lunghezza degli spigoli rispetto al riposo (massimo 2.03; minimo 0.134; rifiuta >4 o <0.10). Il test browser verifica anche la geometria realmente deformata nel GLB su **544 campioni di braccio**, per escludere arti collassati o esplosi dopo l’esportazione. Questi controlli non costituiscono un’approvazione estetica.

Gli hash dei modelli, delle immagini e di tutti i file di animazione v2 già nel commit `639cb18` coincidono. I nuovi file sono in `animated-v3`; nell’app le nuove sequenze sono in `Assets/Companion`, mentre `Assets/Animations` conserva le 464 precedenti.

## Prove ancora da svolgere

- Passaggi fisici fra monitor con DPI diversi e scollegamento del monitor.
- Blocco/sblocco, sospensione/ripresa e disconnessione remota reali: il motore è verificato con eventi simulati, senza bloccare o sospendere il PC dell’utente.
- Una giornata intera di lavoro, consumi e un secondo PC pulito.
- Avvio automatico al successivo accesso Windows: presente ma non provato riavviando o disconnettendo il PC.

Queste prove non sono dichiarate eseguite.
