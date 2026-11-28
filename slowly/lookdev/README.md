# Slowly · proposta statica 02

Questa revisione riguarda prima di tutto l’aspetto del personaggio. Non sostituisce il modello precedente e non aggiorna ancora le undici animazioni: serve a valutare un bradipo più morbido prima di creare un nuovo rig.

## Come aprirla

Avviare `AVVIA.cmd` dalla cartella principale di AnimationLab, quindi aprire **http://127.0.0.1:8770/slowly/lookdev/**. Dallo studio Slowly precedente è disponibile anche il collegamento **Nuovo aspetto del bradipo**.

Le viste **Frontale** e **Tre quarti** mostrano render effettivi del nuovo modello. **Ruota il modello 3D** carica il relativo GLB e permette di esaminarlo trascinando il mouse. La posa resta intenzionalmente ferma. Le luci del browser possono produrre riflessi diversi dai render Cycles.

## Intervento

- Superficie del corpo, della testa e degli arti unita con voxel remeshing e levigatura.
- Braccia costruite come forme continue, senza anelli o parti mobili separate visibili.
- Pancia più piena, sopracciglia curve e sorriso arrotondato.
- Occhi meno sporgenti, materiali più opachi e palette marrone/vaniglia ispirata al riferimento.
- Riferimento originale conservato in `../references/sloth-approved.png`; profilo e retro restano interpretazioni perché non presenti nell’immagine fornita.

Non è stato trovato Unreal Engine nelle cartelle e nelle installazioni Epic registrate del PC. È stato quindi usato **Blender 5.0 effettivamente installato**, senza scaricare o installare Unreal. Nessuna immagine generata è stata presentata come modello tridimensionale: PNG, GLB e file Blender derivano dalla medesima geometria.

## File

- `slowly-soft-v2.blend`: modello modificabile e studio di illuminazione.
- `slowly-soft-v2.glb`: modello statico per visualizzazione e futura importazione in altri programmi.
- `front.png`, `quarter.png`: render RGBA 1000 × 1000 con trasparenza.
- `create_model.py`: costruzione ripetibile con Blender 5; esporta i file e renderizza le due viste.
- `model-report.json`: versione effettiva di Blender, conteggi della geometria e configurazione del render.
- `verification.json`: verifiche effettive della pagina e della conservazione dei file precedenti.

Il GLB non contiene un’armatura o clip di animazione. Non è stato importato o collaudato in Unreal Engine. Il prossimo passo, dopo la valutazione estetica, è dotare il modello scelto di rig e ricreare le animazioni su quello.

Verifica eseguita il 28 novembre 2026: **8/8 controlli passati** su render trasparenti, cambio vista, caricamento effettivo del GLB, rotazione tramite puntatore, layout mobile, collegamento dallo studio, conservazione dei file preesistenti e assenza di errori browser. Chrome è stato eseguito in modalità headless; non si presume l’accelerazione di una specifica GPU fisica.

## Rigenerare

Con Blender 5 installato, dalla cartella principale del repository:

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.0/blender.exe' --background --factory-startup --python slowly/lookdev/create_model.py
```

Il render usa Cycles sulla CPU, 48 campioni e denoising. Le immagini non sono state ritoccate manualmente dopo il render. I file della proposta 02 vengono rigenerati; quelli del vecchio studio e i modelli Ohana non vengono toccati.
