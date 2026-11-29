# Slowly 0.2 — verifiche del 29 novembre 2026

## Ambiente e build

Windows x64, SDK .NET 10.0.404 e runtime Desktop 10.0.15 nella cartella di lavoro. Blender 5.0 installato usato realmente per rig, animazioni, GLB e render EEVEE. Nessun runtime Unreal necessario all’app.

Build Release riuscita senza avvisi o errori: `build-results.txt`. Pubblicazione Windows x64 self-contained con runtime incluso; il pacchetto finale viene verificato anche avviando direttamente il suo eseguibile.

## Motore, configurazione e regia

**50/50 test passati**: `test-results.txt`. Soglie e durate iniziali, coalescenza, rinvii e scadenza, disabilitazione delle singole regole, configurazione senza cancellare il lavoro, pausa manuale, cancellazione, sessioni locked/suspended simulate, inattività prudente, pausa manuale senza credito, vecchi JSON, backup atomico e preferenze non valide. Anche selezione dei fotogrammi, continuità dei loop, regia comparsa→saluto, rinvio→scomparsa, festeggiamento, movimento ridotto, anteprime e inversione del clock.

## WPF e asset effettivi

**18/18 controlli passati**: `windows-smoke-results.txt`. HWND reale, visibilità, stili nativi, overlay non in primo piano all’avvio, DPI, recupero da coordinate esterne, viste IT/EN, manifest del modello attuale, decodifica di tutti i **464 PNG**, fotogrammi realmente diversi e angoli trasparenti. I controlli della finestra WPF applicano una regola personalizzata, rifiutano input invalidi, avviano callback di anteprima/pausa manuale e verificano persistenza delle nuove preferenze. Verificato anche il ripristino delle impostazioni ridotte a icona quando vengono riaperte.

I test di rendering dimostrano caricamento e assenza di eccezioni, non approvazione estetica. Il controllo del focus riguarda la comparsa iniziale; non certifica ogni combinazione di applicazioni o DPI.

## Prova sull’interfaccia Windows

Eseguita su un profilo di prova isolato in `work/slowly-interaction`: apertura della finestra, navigazione da tastiera, modifica della durata occhi a 5 secondi, Applica con conferma "Impostazioni salvate", anteprima Saluto, avvio della vera pausa occhi e verifica del passaggio da conto alla rovescia a "Prossima pausa … 00:20:00" dopo il completamento. Il profilo normale non è stato usato per questa prova; nel pacchetto il valore iniziale per gli occhi rimane 20 secondi.

## Animazioni native e conservazione

Il nuovo GLB contiene realmente undici clip di armatura: appear, celebrate, disappear, drink, eye_rest, idle, impatient, sleep, stretch, walk, wave. Le sequenze PNG provengono dal medesimo rig e modello; sono escluse copie del primo fotogramma al termine dei loop e inclusi gli estremi dei gesti singoli. I modelli e le animazioni già presenti in AnimationLab restano conservati. L’anteprima web del nuovo set è verificata separatamente nel relativo rapporto.

## Da verificare ancora su hardware e nell’uso prolungato

- Passaggi reali fra monitor con DPI diversi, scollegamento del monitor e cambio principale.
- Blocco/sblocco e sospensione/ripresa reali, disconnessione Remote Desktop: il motore è testato con eventi simulati, senza bloccare o sospendere il PC dell’utente.
- Una giornata intera di lavoro, consumo energetico e su un secondo PC pulito.
- Accesso successivo a Windows con l’opzione di avvio automatico: il relativo codice è presente, ma il PC non è stato riavviato o disconnesso per testarlo.
- Tecnologie assistive diverse dalla navigazione standard della finestra impostazioni. L’overlay senza focus è destinato al puntatore; le azioni equivalenti sono nella finestra impostazioni.

Queste prove non sono dichiarate eseguite.

