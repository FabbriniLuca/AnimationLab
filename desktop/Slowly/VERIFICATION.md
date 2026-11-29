# Slowly 0.4 — verifiche e distribuzione

## Versione inclusa

Windows x64, .NET 10 self-contained. L’eseguibile portatile riporta **0.4.0**. Il pacchetto contiene modalità Lavoro/Studio, Pomodoro configurabile e le schermate Sessione, Generale e Ritmo, senza prove delle animazioni nei menu quotidiani. Gli asset v2/v3 restano invariati.

## Verifiche già eseguite durante lo sviluppo

**74/74 test passati**, `test-results.txt`. Comprendono i 59 controlli precedenti e 15 controlli Pomodoro: valori iniziali 25/5/15 e quattro sessioni, avvio esplicito, scadenze esatte, nessun avanzamento durante l’attesa, pausa lunga ogni quattro sessioni, pausa/ripresa, lock/suspend senza riavvio automatico, modifica dei tempi futuri, azzeramento, validazione, clock negativo, equivalenza dei tick e migrazione/persistenza JSON. Le scadenze complete sono verificate con tempo virtuale.

Build Release senza avvisi o errori (`build-results.txt`) e pubblicazione self-contained (`publish-results.txt`), su Windows x64 con SDK .NET 10.0.404.

**27/27 controlli WPF passati**, `windows-smoke-results.txt`. Finestra nativa e stili senza focus, DPI disponibile, recupero da coordinate fuori schermo, viste IT/EN, decodifica degli 829 PNG e trasparenza. Anche: ripristino della finestra ridotta a icona, configurazione della compagnia e delle pause, assenza dei controlli di anteprima, scelta/salvataggio Studio, modifica e validazione dei tempi Pomodoro, avvio/pausa/azzeramento dai controlli reali, viste di pausa e invito alla sessione successiva, persistenza delle preferenze. Le transizioni complete del Pomodoro in questa prova WPF usano il tempo virtuale del motore.

**11/11 controlli della compagnia passati**, `companion-windows-results.txt`. Ciclo reale di 55 secondi eseguito con la versione 0.4 e un profilo isolato Lavoro: libro, portatile, sguardo e camminata; spostamento della finestra e ritorno alla posizione iniziale senza acquisire il primo piano.

Nell’interfaccia è stato inoltre osservato il passaggio Lavoro → Studio, l’avvio del conto alla rovescia da 25:00, Metti in pausa, Riprendi e il ritorno a Lavoro. Il controllo manuale è stato poi interrotto dall’utente con Esc. Non è stata attesa una sessione Pomodoro intera di 25 minuti nell’uso reale.

## Confezionamento senza controllo del desktop

Per aggiornare gli archivi e GitHub sono stati usati soltanto file e comandi Git: nessun avvio dell’app, controllo delle finestre o input da mouse/tastiera. Le prove Windows sopra descritte erano già state eseguite prima di questa operazione.

Il confezionamento confronta gli hash di eseguibile e librerie con la pubblicazione verificata, controlla integrità degli ZIP, versione dei sorgenti, presenza del motore Pomodoro e delle guide 0.4, e numero degli asset: **829 nuovi fotogrammi e 464 precedenti conservati**.

## Verifiche degli asset conservate dalla versione 0.3

`animation-verification.json` e `rig-audit.json` riportano le verifiche già eseguite sul set v3, invariato nella 0.4: 7/7 controlli browser, 18 azioni native, 834 campioni Blender e 544 campioni di braccio nel GLB. Non sono nuove prove eseguite per il confezionamento 0.4.

## Limiti delle verifiche

Restano da provare passaggi fisici fra monitor con DPI diversi, scollegamento del monitor, blocco/sospensione reali, disconnessione remota, avvio al successivo accesso Windows, una giornata intera di lavoro e un secondo PC pulito. Lock/suspend del motore sono verificati con eventi simulati; non è stato bloccato o riavviato il PC dell’utente. Queste prove hardware non sono dichiarate eseguite.
