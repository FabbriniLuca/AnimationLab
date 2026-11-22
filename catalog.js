'use strict';
window.OhanaCatalog=(()=>{
 const cats={presence:'Presenza',conversation:'Conversazione',gestures:'Gesti',movement:'Movimento',results:'Risultati e difficoltà',entrance:'Entrata e uscita',phone:'Telefono',workspace:'Al computer'};
 // id, label, category, duration seconds, loop, assistant state, face, gesture, motion, effect
 const rows=[
 ['idle','Attesa tranquilla','presence',4,true,'attesa','neutral','rest','idle','none'],
 ['blink','Battito occhi','presence',2.4,true,'attesa','neutral','rest','still','none'],
 ['look-left','Sguardo a sinistra','presence',2,false,'attesa','curious','rest','lookLeft','none'],
 ['look-right','Sguardo a destra','presence',2,false,'attesa','curious','rest','lookRight','none'],
 ['weight','Cambio di appoggio','presence',3,true,'attesa','neutral','rest','weight','none'],
 ['greet','Saluto','conversation',2.4,false,'disponibile','happy','wave','idle','rays'],
 ['listen','Ascolto attento','conversation',4,true,'ascolto','attentive','rest','still','none'],
 ['nod','Cenno di comprensione','conversation',1.3,false,'ascolto','calm','rest','nod','none'],
 ['curious','Curiosità','conversation',2.6,true,'ascolto','curious','open','weight','question'],
 ['think','Elaborazione','conversation',3,true,'elaborazione','curious','rest','think','think'],
 ['speak','Parlato','conversation',4,true,'parlato','neutral','present','still','none'],
 ['interrupt','Interrompi e ascolta','conversation',1.2,false,'ascolto','attentive','rest','settle','none'],
 ['point-left','Indica a sinistra','gestures',2,false,'disponibile','neutral','pointLeft','still','none'],
 ['point-right','Indica a destra','gestures',2,false,'disponibile','neutral','pointRight','still','none'],
 ['point-up','Indica in alto','gestures',2,false,'disponibile','neutral','pointUp','still','none'],
 ['point-down','Indica in basso','gestures',2,false,'disponibile','neutral','pointDown','still','none'],
 ['present','Presenta con mano aperta','gestures',2.5,false,'disponibile','neutral','present','still','none'],
 ['thumb','Pollice alzato','gestures',2,false,'conferma','happy','thumb','still','none'],
 ['ok','Gesto OK','gestures',2,false,'conferma','neutral','ok','still','none'],
 ['count-1','Conta 1','gestures',2,false,'disponibile','neutral','count1','still','none'],
 ['count-2','Conta 2','gestures',2,false,'disponibile','neutral','count2','still','none'],
 ['count-3','Conta 3','gestures',2,false,'disponibile','neutral','count3','still','none'],
 ['continue','Invita a proseguire','gestures',2.6,false,'ascolto','neutral','invite','still','none'],
 ['walk','Camminata breve','movement',3,false,'spostamento','neutral','rest','walk','none'],
 ['run','Corsetta','movement',2.8,false,'spostamento','happy','rest','run','none'],
 ['brake','Frenata','movement',1.6,false,'spostamento','neutral','open','brake','none'],
 ['hop','Saltello','movement',1.8,false,'celebrazione','happy','rest','hop','none'],
 ['jump','Salto di gioia','movement',2.4,false,'celebrazione','happy','open','jump','spark'],
 ['double-hop','Doppio saltello','movement',2.6,false,'celebrazione','happy','open','doubleHop','none'],
 ['bow','Piccolo inchino','movement',2,false,'conferma','calm','rest','bow','none'],
 ['clap','Applauso','results',2.2,false,'celebrazione','happy','clap','still','rays'],
 ['satisfied','Soddisfazione tranquilla','results',3,false,'conferma','calm','rest','nod','none'],
 ['excited','Entusiasmo','results',2.4,false,'celebrazione','happy','open','hop','spark'],
 ['puzzled','Perplessità','results',3,true,'verifica','puzzled','open','weight','question'],
 ['error','Errore recuperabile','results',2.5,false,'errore recuperabile','attentive','present','still','question'],
 ['long-wait','Attesa prolungata','results',5,true,'attesa prolungata','calm','rest','still','wait'],
 ['recover','Ripresa dopo errore','results',2,false,'disponibile','happy','thumb','nod','recover'],
 ['appear','Comparsa discreta','entrance',1.5,false,'disponibile','neutral','rest','appear','none'],
 ['walk-in','Ingresso camminando','entrance',3,false,'disponibile','neutral','rest','walkIn','none'],
 ['peek','Affacciarsi dal bordo','entrance',2.8,false,'disponibile','curious','rest','peek','none'],
 ['wave-out','Saluto e uscita','entrance',3,false,'uscita','happy','wave','exit','none'],
 ['phone-pick','Prende il telefono','phone',3.2,false,'telefono pronto','attentive','phonePick','still','none'],
 ['phone-answer','Risponde al telefono','phone',4,true,'parlato','neutral','phoneTalk','still','none'],
 ['phone-away','Rimette via il telefono','phone',2.6,false,'disponibile','neutral','phoneAway','still','none'],
 ['phone-type','Scrive sullo smartphone','phone',4,true,'scrittura messaggio','attentive','phoneType','still','none'],
 ['type-chair','Scrive al computer sulla sedia','workspace',4,true,'scrittura al computer','attentive','typeChair','still','none'],
 ['type-sofa','Scrive al computer sul divano','workspace',4.6,true,'scrittura al computer','neutral','typeSofa','still','none'],
 ['type-desk','Scrive alla scrivania','workspace',4,true,'scrittura al computer','attentive','typeDesk','still','none']
 ];
 const polished=['idle','greet','listen','think','speak','point-left','point-right','point-up','point-down','run','jump','blink','interrupt'];
 const variants={'phone-type':['Scrive un messaggio · schermo verso Ohana','Digita con una breve pausa di lettura'],'type-chair':['Portatile sulle ginocchia · schermo verso Ohana','Portatile sulle ginocchia · digita e controlla'],'type-sofa':['Sul divano · schermo verso Ohana','Sul divano · piccole pause di lettura'],'type-desk':['Alla scrivania · monitor verso Ohana','Scrive, si ferma e rilegge'],'phone-pick':['Prende e porta il telefono vicino al volto','Presa più lenta e arco del braccio più ampio'],'phone-answer':['Ascolta e risponde · simulazione','Risposta con un lieve cenno · simulazione'],'phone-away':['Abbassa e ripone il telefono','Ripone il telefono con un piccolo cenno'],greet:['Saluto breve con una mano','Saluto ampio con entrambe le mani'],think:['Sguardo alternato e punti di attesa','Mano al mento e appoggio laterale'],run:['Passi rapidi e traiettoria orizzontale','Corsa saltellata e arco più corto'],jump:['Preparazione bassa e salto verticale','Preparazione lunga e salto laterale con braccia aperte']};
 const clips=rows.map(r=>{let [id,name,category,duration,loop,state,face,gesture,motion,effect]=r;return {id,name,category,duration,loop,state,face,gesture,motion,effect,priority:id==='interrupt'?100:category==='entrance'?70:category==='movement'?60:gesture!=='rest'?50:20,interruptions:[0,0.25,0.75,1],interruptPolicy:'Nuovo comando: cancellazione immediata, raccordo di 140 ms; gesto concluso: posa dello stato.',contexts:category==='workspace'?['Home','Attività simulate','Studio']:category==='phone'?['Home','Voce','Simulazione telefonata']:category==='movement'?['Home','Giochi','Celebrazioni']:category==='results'?['Chat','Home','Arbitro (solo gesti sobri)']:['Home','Chat','Voce','Arbitro (intensità contenuta)'],reduced:'Posa espressiva statica; nessuno spostamento, squash o lampeggio. Bocca audio attiva solo durante riproduzione.',maturity:polished.includes(id)?'Prima rifinitura':'Preliminare',variants:variants[id]||['Gesto essenziale','Stesso gesto, ampiezza maggiore']};});
 return {cats,clips};
})();
