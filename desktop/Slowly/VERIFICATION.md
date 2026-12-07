# Slowly 0.6 — verifiche

## Novità

Inviti personali con domande variabili e risposte rapide: Studio → incoraggiamento; Sono pigro → video; Inizio per 5 minuti → sessione breve; Non ora → rinvio. Dopo la fine del video richiesto dall’invito, proposta di cinque minuti o Pomodoro. Nome, intervallo e attivazione configurabili. Pause, concentrazione e indisponibilità hanno priorità.

## Verifiche eseguite

- **99/99 test passati**, `test-results.txt`: gli 83 precedenti e 16 nuovi controlli su ritardo iniziale, variabilità, incoraggiamento, video solo dopo risposta, rinvio, scadenza, disattivazione, soppressione, proposta dopo il video, risposte non valide, limite orario, clock monotono, piccolo inizio senza credito Pomodoro, pausa/ripresa e migrazione delle preferenze.
- Build Release senza avvisi o errori: `build-results.txt`. Pubblicazione x64 self-contained: `publish-results.txt`.
- **9/9 controlli WPF fuori schermo passati**, `coach-headless-results.txt`: domanda personalizzata, quattro risposte, collegamenti Studio/motivazione, incoraggiamento senza pulsanti, proposta dopo il video, lingua inglese, chiusura del lettore all’evento MediaEnded e distinzione dalla chiusura manuale. Nessuna finestra viene mostrata; non vengono creati tray o mutex dell’istanza normale, non vengono lette/salvate le preferenze personali e nessun video viene aperto.
- Il test del lettore solleva l’evento MediaEnded sulla finestra non mostrata: verifica chiusura e flag Completed, non riproduce il file. `media-probe-results.txt` resta il rapporto precedente della versione 0.5 sul video reale, decodificato in modo muto; non è una nuova prova 0.6.
- `coach-preview.png` è il rendering fuori schermo del vero fumetto WPF, con una posa statica disponibile come ripiego. Il codice della presentazione è lo stesso della versione normale; soltanto la visualizzazione della finestra è disabilitata nel test.
- Archivi ZIP: controllo integrità, versione 0.6.0 e hash di eseguibile/librerie rispetto alla pubblicazione; nuovi sorgenti e guide inclusi. Restano 829 PNG v3 e 464 PNG v2; nessun video personale è incluso o caricato nel repository.

Il controllo fuori schermo si ripete con `Slowly.exe --coach-headless-check CARTELLA_ASSOLUTA`. È uno strumento di sviluppo e non compare nei menu dell’app.

## Prove non eseguite in questa sessione

Non sono state aperte finestre sul desktop dell’utente, riprodotti video o riavviata l’app in uso. Il ciclo completo di comparsa spontanea, clic reali, video reale e ritorno allo studio non è stato eseguito visivamente. I tempi lunghi sono verificati con tempo virtuale; il rendering e gli eventi WPF sono verificati fuori schermo.

`windows-smoke-results.txt` (27 controlli) e `companion-windows-results.txt` (11 controlli) sono rapporti storici 0.4, non nuove prove 0.6. `animation-verification.json` e `rig-audit.json` descrivono il set v3 invariato. Restano da provare uso prolungato, monitor/DPI differenti, lock/suspend reali, accesso successivo a Windows e un secondo PC pulito.
