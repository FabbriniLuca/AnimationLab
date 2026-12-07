# Slowly 0.5 — verifiche del 7 dicembre 2026

## Novità incluse

Aggiornamenti occasionali sul tempo restante durante le pause Lavoro e Studio, lettore del video motivazionale locale e pulsante nella scheda Sessione. Versione Windows x64 0.5.0 self-contained. Modelli e animazioni esistenti invariati.

## Verifiche eseguite per questa versione

- Build Release senza avvisi o errori: `build-results.txt`. Pubblicazione x64: `publish-results.txt`.
- **83/83 test passati**, `test-results.txt`: tutti i 74 precedenti più nove controlli sui tempi casuali delle comparse, durata e intervalli, pause brevi, disattivazione e blocco, riavvio/cambio modalità, ritardi del processo senza raffiche, percorso video con spazi e @, migrazione e persistenza delle nuove preferenze.
- Il file richiesto è presente. Verifica nativa Windows/WPF **senza finestre e completamente muta**: apertura del video locale, durata **32 secondi**, video **960×720**, riproduzione degli ultimi 0,5 secondi, ricezione dell’evento `MediaEnded` e rilascio del lettore. Risultato: `media-probe-results.txt`. Il resto del video non è stato riprodotto nella prova.
- Il controllo riproducibile è incluso nei sorgenti in `tools/MediaProbe`: compilare su Windows con .NET 10 ed eseguire passando il percorso assoluto del file come unico argomento. Non apre finestre e imposta sia IsMuted sia Volume=0.
- Confezionamento: corrispondenza degli hash fra eseguibile/librerie e pubblicazione, integrità degli ZIP, versione 0.5.0, presenza dei nuovi sorgenti e delle guide, 829 PNG v3 e 464 PNG v2 conservati. Il video personale non è incluso negli archivi o nel repository.

## Comportamento del lettore implementato

La finestra usa MediaElement con controllo manuale. `MediaEnded` chiude la finestra; `Closed` arresta e chiude la risorsa multimediale. Il pulsante apre soltanto il video scelto, con pausa/ripresa, volume ed Esc. Non avvia o termina altri lettori. Errori di apertura e formati illeggibili sono gestiti con messaggi. Blocco/sospensione mettono in pausa il video; uscire da Slowly chiude il proprio lettore.

Riferimento API: [Microsoft — controllo di MediaElement](https://learn.microsoft.com/en-us/dotnet/desktop/wpf/graphics-multimedia/how-to-control-a-mediaelement-play-pause-stop-volume-and-speed).

Non è stata aperta la nuova finestra video né è stata verificata visivamente la sua chiusura in questa sessione. Il test muto verifica il supporto nativo del file e l’evento di fine; non sostituisce una prova dell’intera finestra. Non sono state controllate finestre, mouse o tastiera dell’utente e l’app già in esecuzione non è stata riavviata.

## Rapporti storici conservati

`windows-smoke-results.txt` (27 controlli) e `companion-windows-results.txt` (11 controlli) provengono dalla versione 0.4 e non sono stati rieseguiti per la 0.5. Il controllo WPF nei sorgenti include il nuovo pulsante, ma non è stato avviato qui.

`animation-verification.json` e `rig-audit.json` provengono dalla verifica del set v3, rimasto invariato: 18 clip, 7 controlli browser, 834 campioni Blender e 544 campioni di braccio nel GLB. Non costituiscono nuove prove della versione 0.5.

## Prove ancora da svolgere

Uso visivo del nuovo lettore e delle comparse in una pausa completa; monitor con DPI diversi e scollegamento; blocco/sospensione reali e accesso successivo a Windows; uso prolungato e secondo PC pulito. Gli eventi di sessione del motore sono verificati con tempo/eventi simulati. Queste prove aggiuntive non sono dichiarate eseguite.
