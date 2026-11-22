# Verifiche revisione 0.4.0 — calotta e animazioni

## Controlli automatici

35 test del laboratorio superati, zero fallimenti, massimo un ciclo requestAnimationFrame pendente. Scene, audio locale, preferiti, import/export, migrazione v1/v2/v3 e 48 clip 2D conservati. I tre sorgenti del disegno 2D sono identici a quelli della versione precedente.

7 test aggiuntivi superati caricando il GLB reale con Three.js in Node: capacità dichiarate, campioni finiti in entrambe le varianti e intensità 0/1/1.5, battito centrato e riapertura, mano/polso solidali e ritorno neutro, scorrimento deterministico e pausa senza accumulo, movimento ridotto statico e ripristino sui movimenti non supportati, istanze indipendenti con geometria condivisa. Rapporti: `verification-automated.json`, `verification-animations3d.json`. Sono controlli sul codice e sulla geometria; il test GPU è la prova browser seguente.

## Geometria

Scocca unica: una componente connessa, nessun bordo aperto o non manifold, nessuna faccia degenere, nessun volume invertito e nessuna coordinata non finita. Il GLB ha 73.252 triangoli, 38 primitive, normali unitarie, indici validi e nessuna risorsa esterna. Il GLB ha zero clip incorporate: i movimenti sono implementati nel laboratorio da `animations3d.js`.

## Browser reale

Calotta superiore verificata di profilo: contorno più largo e tondeggiante rispetto alla 0.3, display invariato. Schermata `captures-v04/profilo-arrotondato.jpg`.

Battito: posizione 1,08 secondi, occhi chiusi centrati in entrambe le viste. Riproduzione successiva avanzata a 1,98 secondi, stesso tempo A/B. Saluto: posa a 0,96 secondi, mano alzata visibile nelle due varianti, polso solidale; corretto l'avanzamento della mano verso il fronte per evitare che la scocca la nasconda nella variante più ampia. Provati pausa, scorrimento e movimento ridotto. Le schermate sono in `captures-v04`.

Una clip non implementata (Scrive sullo smartphone) mostra il relativo avviso e la sola neutra. Uscita nella scheda Posa e livelli: zero contesti e riferimenti attivi, sei creati e sei rilasciati. Nessun errore console. Il comportamento senza parti facoltative, le clip 2D e l'audio locale restano coperti dai controlli precedenti.

## Limiti dichiarati

Tre clip 3D disponibili (`idle`, `blink`, `greet`); le altre 45 restano 2D. Il modello non è stato dotato di rig scheletrico e non si dichiara un'esportazione delle animazioni in GLB o Blender: questi file contengono la base neutra. Nessuna nuova integrazione, merge, deploy o servizio esterno.
