> Checkout GitHub: le sequenze condivise sono in `slowly/animated-v3/` e `slowly/animated-v2/`. La cartella del programma portatile si crea con il comando publish indicato sotto; il pacchetto Windows compilato è consegnato nella chat.

# Slowly 0.6 — app Windows animata

Bradipo sul desktop, promemoria soft e pause configurabili. Completamente offline, senza account. Il programma Windows non richiede browser, Unreal o Blender aperti.

## Avvio

Nel pacchetto **Slowly-Windows-x64.zip**, scegliere Estrai tutto e aprire **Slowly.exe** nella cartella estratta. Conservare tutti gli altri file, compresa la cartella Assets. Il runtime è incluso: non occorre installare .NET. Se una versione di prova è già in esecuzione, uscire prima dal suo menu vicino all’orologio scegliendo Esci.

Nella cartella di sviluppo la versione pubblicata si trova in `portable-0.6/Slowly.exe`; nell’archivio dei soli sorgenti si crea con il comando publish indicato sotto.

Alla prima apertura compare la finestra delle impostazioni. Il bradipo resta sul desktop; trascinarlo per spostarlo. Fare doppio clic sul bradipo, cliccare l’ingranaggio o fare doppio clic sull’icona vicino all’orologio per tornare alle impostazioni. Avviare di nuovo l’eseguibile richiama la finestra dell’istanza già aperta.

## Uso quotidiano: Lavoro e Studio

**Sessione** è la schermata iniziale. La scelta della modalità viene salvata subito. Applica salva le altre preferenze; Chiudi lascia Slowly attivo vicino all’orologio.

**Lavoro** mantiene i promemoria soft per occhi, postura, movimento e pausa lunga. Puoi iniziare una pausa occhi subito oppure sospendere/riprendere i promemoria. Le regole si cambiano in Ritmo. Il tempo trascorso in Studio non aumenta il lavoro conteggiato; tornando a Lavoro, le eventuali pause già dovute restano dovute. Cambiare modalità interrompe una pausa di Lavoro in corso, senza accreditarla.

| Tipo | Intervallo iniziale | Durata iniziale |
|---|---:|---:|
| Occhi | 20 minuti | 20 secondi |
| Postura | 30 minuti | 1 minuto |
| Movimento | 60 minuti | 5 minuti |
| Lunga | 120 minuti continuativi | 15 minuti |

**Studio** usa il metodo Pomodoro: inizialmente **25 minuti di concentrazione**, **5 di pausa breve**, **15 di pausa lunga ogni quattro sessioni completate**. Premi Inizia concentrazione. Alla fine il bradipo propone la pausa: premi Inizia pausa quando sei pronto. Dopo la pausa avvii la concentrazione successiva. Nessuna fase successiva parte o viene accreditata durante l’attesa.

Metti in pausa ferma il tempo; Riprendi continua da dove eri rimasto; Azzera il ciclo cancella sessioni completate e timer, riportandoti pronto a iniziare. Il tempo rimanente e le sessioni completate compaiono nella schermata principale; il conto alla rovescia è anche nel suggerimento dell’icona vicino all’orologio. L’overlay mostra gli inviti e aggiornamenti occasionali durante le pause, senza un fumetto fisso durante la concentrazione. In Solo ai promemoria il bradipo ricompare ai cambi di fase.

Leggere senza usare mouse/tastiera conta come concentrazione: l’inattività non ferma il Pomodoro. Blocco, sospensione, disconnessione e ritardi inattesi del programma oltre cinque secondi lo mettono invece in pausa; serve Riprendi al ritorno. Passare a Lavoro mette in pausa lo Studio; tornando a Studio ritrovi il timer fermo. I due metodi non mostrano promemoria contemporaneamente.

**Ritmo** mostra le impostazioni della modalità scelta: quattro regole di pausa in Lavoro, concentrazione/pause/numero di sessioni in Studio. I tempi Pomodoro sono in minuti: concentrazione 1–180, pausa breve 1–60, pausa lunga almeno pari alla breve e fino a 120, ciclo 2–12 sessioni. Le modifiche si applicano alle fasi successive, conservando la durata del timer già avviato.

**Generale** contiene lingua IT/EN, presenza, audio facoltativo, avvio con Windows, movimento ridotto, dimensione e compagnia. Velocità, attivazione generale delle animazioni, rinvio e soglia di inattività sono raccolti in Preferenze avanzate. Libro, portatile, piccoli passi e personalità restano configurabili.

I menu mostrano solo comandi quotidiani, adatti alla modalità attiva. Non c’è più la scheda delle anteprime né il saluto di prova nel menu della mascotte. Le animazioni restano consultabili nel laboratorio AnimationLab, separato dall’app.

Le preferenze sono persistenti; timer, sessioni completate e credito di lavoro rimangono in memoria. Chiudere il programma o riavviare Windows riparte con timer pronti e contatori a zero, mantenendo modalità e tempi scelti. L’avvio automatico non avvia una sessione di concentrazione.

## Un compagno per iniziare a studiare

Lascia Slowly attivo e chiudi la finestra delle impostazioni con Chiudi. Dopo qualche minuto può comparire **Che fai, Luca?**, **Come va, Luca?** o un altro invito breve. Le frasi e le risposte funzionano offline.

- **Studio**: risponde Bravo, Luca! e con un incoraggiamento. Ti lascia tranquillo per almeno 45 minuti, senza cambiare timer o modalità.
- **Sono pigro**: avvia il video motivazionale configurato. La riproduzione parte soltanto in risposta al tuo clic.
- **Inizio per 5 minuti**: passa a Studio e avvia un vero timer breve. Alla fine puoi proseguire con un Pomodoro normale. Il piccolo inizio non conta come un Pomodoro completato e non modifica i tempi abituali.
- **Non ora**: nasconde l’invito e rimanda per almeno 30 minuti. Anche una domanda ignorata si chiude da sola dopo 20 secondi e lascia un intervallo tranquillo.

Quando termina un video avviato da Sono pigro, il bradipo propone **Partiamo, Luca?**, con Inizio per 5 minuti, Inizia Pomodoro e Non ora. Chiudere manualmente il video non produce questa proposta. Il timer successivo parte sempre da un tuo clic.

Le domande sono sospese durante concentrazione, piccoli inizi, pause o inviti Pomodoro già presenti, video, impostazioni aperte, inattività e blocco/sospensione. In modalità Lavoro hanno priorità i promemoria già dovuti. Una sessione di Studio in pausa viene rispettata anche passando a Lavoro: non viene sovrascritta da un nuovo timer.

Il primo invito arriva dopo circa 2–4 minuti disponibili. L’intervallo indicativo successivo è variabile (75–150% del valore scelto), con massimo tre domande spontanee in un’ora e rinvii più lunghi dopo risposta o mancata risposta. Al ritorno da un’interruzione lascia comunque almeno due minuti tranquilli, senza recuperare domande arretrate. Non usa suoni per richiamarti.

In **Generale** puoi disattivare Chiedimi ogni tanto cosa sto facendo. In **Preferenze avanzate** trovi nome e intervallo indicativo (10–60 minuti). Gli inviti sono disponibili anche in Solo ai promemoria, senza prendere il focus. La finestra principale conserva i controlli per pausa/ripresa e azzeramento del piccolo inizio.

![Esempio del nuovo invito](coach-preview.png)

## Comparse durante le pause

Durante una pausa avviata, sia in Lavoro sia in Studio, Slowly mostra ogni tanto il tempo rimasto alla fine della pausa. Il primo aggiornamento arriva dopo circa 5–18 secondi (entro 6 secondi per la pausa occhi iniziale); il messaggio resta circa 7 secondi, poi lascia un intervallo casuale di 20–45 secondi prima del successivo. Il ritardo è calcolato sul tempo reale e non sulla velocità delle animazioni. I ritardi del processo non producono raffiche di messaggi arretrati.

In Solo ai promemoria il bradipo compare per l’aggiornamento e poi si nasconde; in Sempre visibile resta la mascotte e compare il fumetto. Blocco, sospensione e fine/interruzione della pausa annullano gli aggiornamenti. Gli inviti a iniziare la pausa e i comandi Riprendi del Pomodoro fermo restano disponibili come prima. Il conto alla rovescia è comunque leggibile nella finestra principale.

Generale contiene **Mostra il tempo della pausa con comparse occasionali**. Se lo disattivi, il conto alla rovescia resta visibile durante la pausa come nelle versioni precedenti.

## Vai con la motivazione

Nella scheda **Sessione**, il pulsante **Vai con la motivazione** apre il video locale in un lettore interno di Slowly, sia in Lavoro sia in Studio. Il file iniziale è `Videos/Motivation/can you take one more step@davidgoggins.mp4` nella cartella dell’utente Windows (sul PC configurato: `C:/Users/ardui/Videos/Motivation/`).

Il video parte solo quando premi il pulsante. Al termine si chiude la finestra e vengono rilasciate le risorse del lettore. Puoi regolare il volume, mettere in pausa/riprendere, chiudere con il pulsante o premere Esc. Premere di nuovo il pulsante mentre lo stesso video è aperto riporta avanti il lettore già esistente. Blocco/sospensione del PC mettono in pausa anche il video; chiudere Slowly chiude il proprio lettore. Nessun altro programma video viene aperto o terminato.

Per cambiare file: **Generale → Preferenze avanzate → Video per la motivazione → Scegli video…**, poi Applica. Se il file manca o il formato non è leggibile compare un messaggio, senza terminare Slowly. La riproduzione non avvia né azzera Pomodoro e pause.

Il file video rimane nella sua cartella: non viene copiato nello ZIP o caricato su GitHub. Non viene scaricato alcun contenuto. Il segnale audio dei promemoria e il volume del video sono indipendenti.

## Animazioni effettive

L’app usa la revisione **companion v3** del modello esistente. Le braccia sono due superfici chiuse indipendenti, pesate soltanto sui rispettivi omero/avambraccio: non ricevono più deformazioni da testa, corpo o gambe. I vecchi modelli e le animazioni v1/v2 in AnimationLab restano intatti.

Include **18 sequenze**, **829 PNG trasparenti**, 256 × 256, 12 fps: le undici originali corrette e read, read_enter, read_exit, typing, typing_enter, typing_exit, look_around. Libro, portatile e tazza sono vera geometria locale dello stesso rig, non immagini aggiunte davanti al personaggio.

### Compagnia durante il lavoro

In Generale scegliere **Sempre visibile**, attivare **Ti fa compagnia mentre lavori** e premere **Applica**. Il bradipo alterna respiro, apertura del libro, lettura, chiusura, sguardi intorno, portatile e piccoli passi. All’inizio resta tranquillo per sei secondi (tre con Vivace, diciotto con Tranquillo), poi comincia. Se il PC risulta inattivo dorme: muovere il mouse riprende la sessione.

Si possono scegliere Tranquillo, Equilibrato o Vivace e abilitare separatamente libro, portatile e passi. Le attività non leggono il contenuto dello schermo, non ascoltano e non richiedono servizi online. Con movimento ridotto o animazioni disattivate restano pose ferme.

I passi sono un giro di andata/ritorno entro circa 60 DIP dal punto scelto, sullo stesso monitor, limitato all’area utile. Il puntatore sulla mascotte ferma l’attività. Trascinare conserva la posizione scelta e dà un intervallo tranquillo prima di ricominciare. Gli spostamenti automatici non sono scritti nelle preferenze. Durante inattività, pausa, lock/suspend, promemoria la regia di compagnia si interrompe; il ritorno riparte con calma, senza recuperare attività arretrate. Quando arriva un invito mentre legge o scrive, ripone l’oggetto prima del saluto; il fumetto appare subito.

Le sequenze di lettura e digitazione si aprono/chiudono in due secondi. In Equilibrato legge per 32 secondi e scrive per 40, con pause intermedie. Tranquillo allunga le permanenze, Vivace cambia attività più spesso. Un’unica velocità regola insieme fotogrammi e regia, preservando le durate delle transizioni. I promemoria mantengono i loro tempi reali.

Il timer grafico è separato dal motore delle pause. Cache limitata a 96 immagini; nessuna decodifica quando nascosto. I nuovi file Blender, GLB, player e verifiche sono aggiunti in `slowly/animated-v3/` di AnimationLab, senza sostituire gli asset precedenti.

## Regole del motore

- Quando coincidono più promemoria viene proposto un solo invito, quello più lungo. Il completamento soddisfa anche le pause più brevi: le durate non si sommano.
- Il rinvio conserva tutte le pause dovute. Un invito ignorato si nasconde dopo 45 secondi e torna dopo il rinvio scelto.
- Una pausa viene accreditata solo quando termina il conto alla rovescia avviato dall’utente. Interrompi non accredita il tempo parziale e rimanda il promemoria.
- La sessione continuativa accumula lavoro disponibile: le brevi pause occhi/postura sospendono il conteggio, mentre una pausa di movimento o lunga completata lo azzera. Chi rispetta la pausa di movimento oraria non riceve automaticamente un’ulteriore pausa lunga dopo due ore di orologio.
- Assenza di input: gli inviti vengono nascosti oltre la soglia impostata, ma il lavoro continua a essere contato. Leggere o guardare un video non certifica un riposo.
- Blocco, sospensione e disconnessione: conteggio fermo e overlay nascosto; una pausa attiva viene annullata. Un’assenza certa consecutiva almeno pari alla durata della pausa lunga azzera tutti i contatori al ritorno. Assenze più brevi non danno credito automatico.
- Sospensione manuale per 30 minuti: conteggio fermo, senza attribuire automaticamente una pausa. Riprendere dal tray o dalle impostazioni.
- Un ritardo inatteso del processo di oltre 5 secondi nella sessione disponibile viene escluso e interrompe una pausa attiva, senza credito.
- Cambiare i tempi conserva il lavoro già accumulato e la durata già concordata di una pausa in corso. Riavviare il programma riparte da zero: non è ancora previsto il ripristino dei timer dopo chiusura o crash.

Queste sono politiche applicative configurabili, non una certificazione sanitaria o normativa. Nessun contenuto di tasti, finestre, audio o siti viene registrato.

## Preferenze e avvio automatico

`%LOCALAPPDATA%/Slowly/settings.json` contiene le preferenze per utente, comprese coordinate fisiche del desktop e le quattro regole. La scrittura usa un file temporaneo e sostituzione atomica con backup `.bak`. JSON illeggibile/non valido produce un avviso e impostazioni iniziali senza cancellare l’originale. Le nuove proprietà ricevono valori iniziali quando si caricano i vecchi file Version=1.

Avvio con Windows scrive soltanto il valore Slowly nella chiave Run dell’utente; non richiede privilegi amministrativi. Disattivare la casella lo rimuove. Se si sposta la cartella del programma, disattivare/applicare e riattivare/applicare l’opzione dalla nuova posizione. Un avvio automatico apre solo mascotte/tray, senza la finestra delle impostazioni.

## DPI, monitor e focus

PerMonitorV2 nel manifest; dimensioni WPF in DIP, posizione e trascinamento in pixel fisici Win32. Ripristino e cambi di DPI/disposizione riadattano la finestra all’area utile del monitor; il menu del tray permette di recuperarla sul principale. Il fumetto appare solo quando serve. L’overlay usa ShowActivated=false, WS_EX_NOACTIVATE e MA_NOACTIVATE; la finestra impostazioni è invece normalmente attivabile su richiesta.

## Soluzione e sviluppo

- `Slowly.Core`: macchina a stati, preferenze, pianificazione, selezione fotogrammi e regia delle animazioni, senza dipendenze Windows.
- `Slowly.Infrastructure`: persistenza JSON validata e atomica.
- `Slowly.Windows`: WPF, immagini prerenderizzate, Win32, eventi di sessione, tray, configurazione e avvio automatico.
- `Slowly.Tests`: runner deterministico senza pacchetti esterni. Fallisce con codice non zero.

Richiede SDK .NET 10 su Windows per compilare; il pacchetto portatile non richiede SDK. Dalla cartella della soluzione:

```powershell
.\Build.ps1
.\Build.ps1 -WindowsSmoke
dotnet run --project src/Slowly.Windows -c Release
```

Build.ps1 accetta `-Dotnet C:\percorso\dotnet.exe`. Non usare `dotnet test`: eseguire il runner con `dotnet run --project tests/Slowly.Tests -c Release` o attraverso Build.ps1. NuGet.Config non contiene origini esterne per le build normali. Per pubblicare il pacchetto autonomo x64 (può scaricare i runtime Microsoft):

```powershell
dotnet publish src/Slowly.Windows -c Release -r win-x64 --self-contained true -o portable --source https://api.nuget.org/v3/index.json -p:NuGetAudit=false
```

Opzioni di sviluppo: `--settings` apre le preferenze; `--background` le lascia chiuse; `--data-dir CARTELLA` isola il file JSON; `--smoke-test --smoke-report FILE` esegue le verifiche WPF e termina. La modalità smoke usa un’istanza separata e non cambia il profilo normale.

## Limiti della versione

Windows x64 portatile, senza firma digitale o installer. Non include aggiornamenti automatici, statistiche, rilevamento del pieno schermo o pause sincronizzate fra PC. Audio limitato al segnale di sistema opzionale. Test e prove hardware ancora necessarie sono elencati in VERIFICATION.md.
