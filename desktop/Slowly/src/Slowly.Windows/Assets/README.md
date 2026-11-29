# Asset attuali

`Companion/` è il set attivo di Slowly 0.3: 18 sequenze, 829 PNG RGBA 256×256, 12 fps. Sorgenti e rig in AnimationLab `slowly/animated-v3/`. La regia mantiene gli ID dei precedenti gesti e aggiunge read/read_enter/read_exit, typing/typing_enter/typing_exit, look_around. `AnimationManifest` valida gli ID di tutti i valori di `MascotPose`.

La cartella seguente è conservata per riferimento e non viene caricata dalla versione 0.3:

`Animations/` contiene il manifest e le 11 sequenze del modello morbido Slowly v2, renderizzate con Blender 5 / EEVEE: 464 PNG RGBA 256 × 256, 12 fps. `Idle.png` è una copia del primo fotogramma, usata come ripiego statico se una sequenza manca o è danneggiata.

Sorgenti, modello riggato, azioni native e sequenze originali sono aggiunti in AnimationLab sotto `slowly/animated-v2/`. I precedenti set rimangono intatti.

Per sostituire il personaggio mantenere gli undici ID nel manifest (`eye_rest` incluso), durate e numero dei fotogrammi coerenti, file `0000.png` ecc. nelle rispettive directory. Le immagini sono caricate solo dal disco. `IMascotSource` permette anche un futuro adattatore differente senza modificare il motore pause.
