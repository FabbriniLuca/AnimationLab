# Asset attuali

`Animations/` contiene il manifest e le 11 sequenze del modello morbido Slowly v2, renderizzate con Blender 5 / EEVEE: 464 PNG RGBA 256 × 256, 12 fps. `Idle.png` è una copia del primo fotogramma, usata come ripiego statico se una sequenza manca o è danneggiata.

Sorgenti, modello riggato, azioni native e sequenze originali sono aggiunti in AnimationLab sotto `slowly/animated-v2/`. I precedenti set rimangono intatti.

Per sostituire il personaggio mantenere gli undici ID nel manifest (`eye_rest` incluso), durate e numero dei fotogrammi coerenti, file `0000.png` ecc. nelle rispettive directory. Le immagini sono caricate solo dal disco. `IMascotSource` permette anche un futuro adattatore differente senza modificare il motore pause.
