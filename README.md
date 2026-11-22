# AnimationLab

**Laboratorio locale e interattivo per progettare, provare e confrontare animazioni di personaggi 2D e 3D.**

AnimationLab permette di osservare un gesto, regolarne ritmo e intensità, confrontare due interpretazioni e salvare le proprie scelte. Separa il personaggio, le parti grafiche, il movimento e il modo in cui vengono disegnati: lo stesso laboratorio può quindi ospitare set e stili differenti.

È un'applicazione HTML, CSS e JavaScript eseguita nel browser. Dopo aver scaricato la repository, funziona localmente con i file inclusi, senza account, API AI o servizi a pagamento. Il server locale serve soltanto i file statici; non elabora le animazioni e non riceve gli audio.

![AnimationLab: scrittura al computer e controlli del movimento](captures-v07/anteprima-finale.jpg)

## Come funziona

1. **Scegli un personaggio e un'animazione.** Il catalogo raccoglie gesti di presenza, conversazione, movimento e uso di oggetti.
2. **Osserva e regola.** Riproduci, metti in pausa, ricomincia o scorri la posizione. Modifica velocità, intensità, espressione e movimento ridotto.
3. **Confronta A e B.** Le viste condividono il tempo, mentre personaggio, variante, dettaglio grafico e renderer possono essere scelti separatamente.
4. **Valuta le parti.** Mostra o nascondi livelli, arti e oggetti; per il 3D puoi ruotare la camera e regolare luce, esposizione e visibilità.
5. **Conserva le scelte.** Preferiti, note e preset restano nel browser e si possono esportare e importare in JSON.

Le animazioni sono procedurali: le pose vengono calcolate a partire dal tempo e dai parametri. Le nuove clip si definiscono nei sorgenti e si valutano nell'interfaccia. Il laboratorio non genera automaticamente personaggi animabili da una fotografia o da una PNG.

## Cosa include questa versione

| Area | Disponibilità |
| --- | --- |
| Personaggi 2D | Ohana e Luma, una mascotte semplice di dimostrazione |
| Grafica 2D | Versione originale conservata, fine e molto fine, confrontabili alla stessa dimensione |
| Catalogo 2D | 48 clip |
| Animazioni 3D | 29 clip implementate; le altre mostrano un avviso e la posa neutra |
| Gesti principali | Attesa, battito occhi, saluto, ascolto, pensiero, parlato, indicazioni, camminata, corsetta, salto, inchino e altri gesti |
| Smartphone | Presa, chiamata, messaggi e riposizione |
| Portatile | Scrittura sulla sedia, sul divano e alla scrivania |
| Audio locale | La bocca segue l'ampiezza dell'audio; senza file viene usato un ritmo simulato |
| Scene | Contesti simulati per valutare i gesti in sequenza |
| Preset | Import/export JSON, note, preferiti e compatibilità con le versioni precedenti |

Ohana è il personaggio dimostrativo principale e dispone della base 3D. Luma dimostra il funzionamento di un set senza arti o circuiti; non dispone di un modello 3D. Le capacità mancanti vengono dichiarate e gestite con un fallback.

Gli schermi di smartphone e portatile sono rivolti al personaggio: nella vista frontale è quindi normale vederne soprattutto il retro. Le braccia mantengono una lunghezza fissa. La digitazione alterna mani e avambracci; il telefono segue un percorso semplice vicino al fianco.

## Avvio rapido

Servono un browser moderno e Python 3, oppure un altro server HTTP statico. Per l'anteprima 3D il browser deve supportare WebGL.

### Windows

Scarica o clona la repository e avvia **AVVIA.cmd**. Poi apri:

**http://127.0.0.1:8770/**

### Da terminale

Dalla cartella della repository:

```sh
python -m http.server 8770 --bind 127.0.0.1
```

Su sistemi dove il comando si chiama `python3`, usa `python3` al posto di `python`. Premi `Ctrl+C` per fermare il server. Il doppio clic su `index.html` non è sufficiente per garantire il caricamento del modello 3D.

Non è necessario eseguire `npm install`: la versione di Three.js utilizzata è già inclusa in `vendor/`.

## Architettura generale

La regia mantiene una sola linea del tempo e un solo ciclo di aggiornamento. Il disegno 2D e quello 3D usano i propri sistemi di coordinate e ricevono lo stesso tempo. La risoluzione logica della pixel art è distinta dalla dimensione a schermo e dalla risoluzione fisica del Canvas.

```mermaid
flowchart LR
    U[Controlli e catalogo] --> T[Timeline condivisa]
    T --> P[Pose e parti 2D]
    T --> M[Movimenti e parti 3D]
    P --> C[Canvas 2D]
    M --> W[Viewer WebGL]
    U <--> S[Preset JSON e salvataggio locale]
```

| File | Ruolo |
| --- | --- |
| `index.html`, `style.css` | Interfaccia del laboratorio |
| `app.js` | Timeline, controlli, scene, audio e preset |
| `catalog.js` | Catalogo, durate e metadati delle clip |
| `characters.js`, `model.js` | Personaggi, parti semantiche e disegno 2D |
| `animations3d.js` | Curve del movimento e pose 3D |
| `arms3d.js` | Proporzioni, piega e portata delle braccia |
| `props3d.js` | Smartphone, portatile, arredi e altre geometrie locali |
| `viewer3d.js` | Caricamento del GLB, camere, luci e risorse WebGL |
| `models/` | Modello neutro GLB, sorgente Blender e manifest |
| `tools/` | Costruzione e verifica della geometria |
| `vendor/` | Three.js e componenti necessari, con licenza inclusa |

Per aggiungere un personaggio si dichiarano palette, livelli, proporzioni, ancoraggi e capacità. Le animazioni usano parti semantiche come occhi, bocca, corpo, mani e piedi; non devono inventare componenti assenti. La guida completa è in [PERSONAGGI.md](PERSONAGGI.md).

## Salvataggio e audio

Le scelte vengono salvate localmente nel browser. L'esportazione JSON permette di trasferirle o conservarle fuori dal browser. I vecchi preset ricevono valori compatibili quando vengono importati.

Un audio selezionato resta sul dispositivo e non viene incorporato nei preset. Il movimento della bocca è basato sull'ampiezza del segnale, non su una sincronizzazione fonetica. Pausa e interruzione chiudono la bocca.

## Modello e limiti del 3D

Il modello neutro Ohana corrente è la base **0.5.0**. La scocca è continua fra fronte e retro; il display è quasi a filo e i circuiti sono incisi nella geometria. Le animazioni e gli oggetti sono definiti nei sorgenti JavaScript del laboratorio.

**I file GLB e Blender contengono la mascotte neutra: non includono le clip animate o i dispositivi creati durante l'esecuzione.** Per portarli in un altro programma occorre esportare geometrie e keyframe; questa conversione non è implementata.

La repository include il modello corrente e le librerie necessarie all'uso locale. I vecchi pacchetti ZIP e le copie storiche dei modelli nativi non sono duplicati nella repository.

## Verifiche e sviluppo

Per eseguire i controlli serve Node.js 20 o successivo; non occorre installare dipendenze:

```sh
node verify.cjs
node verify-animations3d.mjs
```

I controlli coprono catalogo, scene, preset, coordinate, comportamento delle parti, orientamento degli schermi e continuità dei movimenti. Il primo usa una simulazione DOM/Canvas; il secondo carica il GLB reale con Three.js. Le prove visive nel browser sono documentate separatamente. Lo stato importato in questa repository supera **37 controlli del laboratorio e 20 controlli 3D**.

Per aggiornare i manifest:

```sh
node build-manifests.cjs
node build-3d-manifest.mjs
```

Per ricostruire la base 3D è necessario Blender 5.0. Le istruzioni sono in [MODELLO-3D.md](MODELLO-3D.md).

## Documentazione

- [Personaggi e risoluzioni 2D](PERSONAGGI.md)
- [Modello, animazioni e oggetti 3D](MODELLO-3D.md)
- [Verifiche del laboratorio](VERIFICHE.md)
- [Verifiche 3D](VERIFICHE-3D.md)
- [Dipendenze di terze parti](THIRD_PARTY_NOTICES.md)

Le immagini di riferimento in `assets/` servono allo studio del personaggio. La figura mostrata nel viewer viene disegnata con parti e geometrie: non è una fotografia animata.
