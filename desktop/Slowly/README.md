> Checkout GitHub: i sorgenti condividono le sequenze in `slowly/animated-v3/` (nuove) e `slowly/animated-v2/` (precedenti conservate) del repository. La cartella `portable/` si crea con il comando publish indicato sotto e non è inclusa nel repository. Il pacchetto Windows già compilato è consegnato nella chat.

# Slowly 0.3 — app Windows animata

Bradipo sul desktop, promemoria soft e pause configurabili. Completamente offline, senza account. Il programma Windows non richiede browser, Unreal o Blender aperti.

## Avvio

Nel pacchetto **Slowly-Windows-x64.zip**, scegliere Estrai tutto e aprire **Slowly.exe** nella cartella estratta. Conservare tutti gli altri file, compresa la cartella Assets. Il runtime è incluso: non occorre installare .NET. Se una versione di prova è già in esecuzione, uscire prima dal suo menu vicino all’orologio scegliendo Esci.

Nella cartella di sviluppo la versione pubblicata si trova in `portable-0.3/Slowly.exe`; nell’archivio dei soli sorgenti si crea con il comando publish indicato sotto.

Alla prima apertura compare la finestra delle impostazioni. Il bradipo resta sul desktop; trascinarlo per spostarlo. Fare doppio clic sul bradipo, cliccare l’ingranaggio o fare doppio clic sull’icona vicino all’orologio per tornare alle impostazioni. Avviare di nuovo l’eseguibile richiama la finestra dell’istanza già aperta.

## Cosa si può configurare

**Generale:** lingua IT/EN, presenza sempre visibile o solo ai promemoria, animazioni, movimento ridotto, segnale sonoro facoltativo, dimensione, velocità, rinvio e soglia di inattività. L’avvio con Windows è facoltativo e inizialmente disattivato. Applica salva le preferenze; cambiare lingua chiude la finestra, che si può riaprire nella nuova lingua. Chiudi lascia il bradipo e il tray attivi.

**Pause:** attivare/disattivare ogni promemoria e impostare intervallo e durata. Gli intervalli sono in minuti. Per gli occhi la durata è in secondi, per le altre pause è in minuti (anche decimali). Le durate devono crescere da occhi a pausa lunga, fra 5 secondi e 60 minuti; intervalli fra 1 e 1440 minuti. Le preferenze iniziali sono:

| Tipo | Intervallo | Durata |
|---|---:|---:|
| Occhi | 20 minuti | 20 secondi |
| Postura | 30 minuti | 1 minuto |
| Movimento | 60 minuti | 5 minuti |
| Lunga | 120 minuti continuativi | 15 minuti |

**Prova e usa:** vedere subito ciascuna delle diciotto animazioni, iniziare una vera pausa senza aspettare un promemoria, sospendere/riprendere il conteggio per 30 minuti o uscire dall’app. Le anteprime non danno credito di pausa e non cambiano i contatori. Valori iniziali ripristina i campi principali; premere Applica per salvarli.

Il menu del tray permette anche di iniziare una pausa occhi, rimandare gli inviti, sospendere/riprendere, riportare il bradipo sul monitor principale e uscire. Il doppio clic dell’eseguibile non crea copie del bradipo.

## Animazioni effettive

L’app usa la revisione **companion v3** del modello esistente. Le braccia sono due superfici chiuse indipendenti, pesate soltanto sui rispettivi omero/avambraccio: non ricevono più deformazioni da testa, corpo o gambe. I vecchi modelli e le animazioni v1/v2 in AnimationLab restano intatti.

Include **18 sequenze**, **829 PNG trasparenti**, 256 × 256, 12 fps: le undici originali corrette e read, read_enter, read_exit, typing, typing_enter, typing_exit, look_around. Libro, portatile e tazza sono vera geometria locale dello stesso rig, non immagini aggiunte davanti al personaggio.

### Compagnia durante il lavoro

In Generale scegliere **Sempre visibile**, attivare **Ti fa compagnia mentre lavori** e premere **Applica**. Il bradipo alterna respiro, apertura del libro, lettura, chiusura, sguardi intorno, portatile e piccoli passi. All’inizio resta tranquillo per sei secondi (tre con Vivace, diciotto con Tranquillo), poi comincia. Se il PC risulta inattivo dorme: muovere il mouse riprende la sessione.

Si possono scegliere Tranquillo, Equilibrato o Vivace e abilitare separatamente libro, portatile e passi. Le anteprime sono tutte nella scheda **Prova e usa**. Le attività non leggono il contenuto dello schermo, non ascoltano e non richiedono servizi online. Con movimento ridotto o animazioni disattivate restano pose ferme.

I passi sono un giro di andata/ritorno entro circa 60 DIP dal punto scelto, sullo stesso monitor, limitato all’area utile. Il puntatore sulla mascotte ferma l’attività. Trascinare conserva la posizione scelta e dà un intervallo tranquillo prima di ricominciare. Gli spostamenti automatici non sono scritti nelle preferenze. Durante inattività, pausa, lock/suspend, promemoria o anteprime la regia di compagnia si interrompe; il ritorno riparte con calma, senza recuperare attività arretrate. Quando arriva un invito mentre legge o scrive, ripone l’oggetto prima del saluto; il fumetto appare subito.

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
