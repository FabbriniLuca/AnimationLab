/* Editable pixel geometry. Coordinates are logical pixels, never sampled from a PNG. */
'use strict';
window.OhanaModel = (() => {
 const palette={ink:'#351039',edge:'#62266f',coral:'#fb718b',coralLight:'#ff93a5',coralDark:'#dc4a73',teal:'#26cccc',tealLight:'#51ded6',tealDark:'#159baf',lavender:'#c77bea',lavenderLight:'#dc9cf7',lavenderDark:'#a44ed0',blue:'#4a6bea',blueLight:'#7394ff',blueDark:'#3045be',screen:'#491852',screenLight:'#571d64',mint:'#a1f4b3',mintDark:'#55ca91',shadow:'#c09baa'};
 const regions={
  coral:[[33,24],[33,20],[39,20],[39,16],[45,16],[45,12],[53,12],[53,9],[70,9],[70,11],[77,11],[77,14],[84,14],[84,18],[90,18],[90,23],[95,23],[95,29],[99,29],[99,35],[91,33],[84,33],[79,35],[73,38],[55,38],[49,36],[47,31],[40,30],[36,28]],
  teal:[[33,23],[33,29],[38,33],[45,35],[48,39],[48,44],[43,48],[40,54],[39,61],[38,68],[41,72],[35,77],[29,74],[25,69],[22,63],[20,57],[20,44],[23,44],[23,36],[27,36],[27,29],[30,29],[30,25]],
  lavender:[[86,32],[94,32],[94,35],[100,35],[100,40],[104,40],[104,47],[106,47],[106,62],[103,62],[103,69],[100,69],[100,75],[95,75],[95,81],[89,81],[89,85],[81,85],[81,88],[73,88],[76,81],[73,76],[66,74],[65,70],[70,66],[79,64],[83,61],[83,54],[80,48],[77,44],[78,39],[81,35]],
  blue:[[39,66],[45,66],[49,69],[55,72],[65,72],[65,76],[72,78],[78,81],[82,85],[83,90],[77,93],[69,95],[53,95],[53,93],[45,93],[45,90],[38,90],[38,86],[32,86],[32,82],[28,82],[28,75],[32,71],[36,71],[36,68]]
 };
 const circuits={top:[[64,38],[64,29],[71,29],[71,19]],left:[[42,55],[34,55],[34,51],[26,51]],right:[[82,55],[90,55],[90,51],[98,51]],bottom:[[64,68],[64,78],[58,78],[58,87]]};
 const anchors={body:[64,52],leftHand:[18,68],rightHand:[108,68],leftFoot:[48,97],rightFoot:[79,97]};
 const layers=[['shadow','Ombra'],['leftFoot','Piede sinistro'],['rightFoot','Piede destro'],['leftHand','Mano sinistra'],['rightHand','Mano destra'],['teal','Scocca turchese'],['coral','Scocca corallo'],['lavender','Scocca lavanda'],['blue','Scocca blu'],['circuitTop','Circuito corallo'],['circuitLeft','Circuito turchese'],['circuitRight','Circuito lavanda'],['circuitBottom','Circuito blu'],['screen','Schermo'],['leftEye','Occhio sinistro'],['rightEye','Occhio destro'],['mouth','Bocca'],['effects','Effetti']];
 const round=Math.round;
 function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));}
 // Scan conversion deliberately emits integer rectangles: diagonal edges are stair steps.
 function poly(c,pts,color){let minY=Math.min(...pts.map(p=>p[1])),maxY=Math.max(...pts.map(p=>p[1]));c.fillStyle=color;for(let y=Math.floor(minY);y<maxY;y++){let xs=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){let a=pts[j],b=pts[i];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xs.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let i=0;i<xs.length;i+=2)c.fillRect(Math.ceil(xs[i]-.5),y,Math.ceil(xs[i+1]-.5)-Math.ceil(xs[i]-.5),1);}}
 function expanded(pts,amount){let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;return pts.map(([x,y])=>[x+(x<cx?-amount:amount),y+(y<cy?-amount:amount)]);}
 function shape(c,pts,color,highlight,shadow){poly(c,expanded(pts,2),palette.ink);poly(c,pts,shadow||color);poly(c,pts.map(([x,y])=>[x,y-1]),color);if(highlight){let cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;let inset=pts.map(([x,y])=>[round(cx+(x-cx)*.84),round(cy+(y-cy)*.85)-2]);poly(c,inset,highlight);poly(c,inset.map(([x,y])=>[x+1,y+2]),color);}}
 function line(c,points,width,color){for(let i=1;i<points.length;i++){let [x,y]=points[i-1],[a,b]=points[i];if(x===a)rect(c,x-Math.floor(width/2),Math.min(y,b)-Math.floor(width/2),width,Math.abs(b-y)+width,color);else rect(c,Math.min(x,a)-Math.floor(width/2),y-Math.floor(width/2),Math.abs(a-x)+width,width,color);}}
 function circuit(c,points){line(c,points,7,palette.ink);line(c,points,4,palette.mintDark);line(c,points,2,palette.mint);let [x,y]=points.at(-1);rect(c,x-4,y-3,8,6,palette.ink);rect(c,x-3,y-2,6,4,palette.mint);}
 function foot(c,x,y,lift){c.save();c.translate(round(x),round(y-lift));shape(c,[[-5,-3],[4,-3],[5,0],[7,0],[7,5],[-6,5],[-6,1],[-5,1]],palette.blue,palette.blueLight,palette.blueDark);c.restore();}
 function hand(c,x,y,kind,side){c.save();c.translate(round(x),round(y));c.scale(side,1);const base=[[-5,-3],[-3,-3],[-3,-6],[0,-6],[1,-3],[5,-2],[6,2],[3,5],[-3,5],[-5,2]];shape(c,base,'#713283','#9552aa','#4e1c61');
  if(kind==='pointUp'||kind==='count1'){rect(c,0,-12,3,10,palette.ink);rect(c,1,-11,2,8,palette.mint);}
  if(kind==='pointDown'){rect(c,0,3,3,11,palette.ink);rect(c,1,4,2,9,palette.mint);}
  if(kind==='pointLeft'||kind==='pointRight'){rect(c,2,-2,11,4,palette.ink);rect(c,3,-1,9,2,palette.mint);}
  if(kind==='count2'||kind==='count3'){rect(c,-3,-12,3,10,palette.ink);rect(c,2,-12,3,10,palette.ink);rect(c,-2,-11,1,8,palette.mint);rect(c,3,-11,1,8,palette.mint);if(kind==='count3'){rect(c,6,-10,3,9,palette.ink);rect(c,7,-9,1,7,palette.mint);}}
  if(kind==='thumb'){poly(c,[[0,2],[0,-5],[2,-10],[5,-10],[5,-7],[4,-3],[7,-3],[7,2]],palette.ink);poly(c,[[1,1],[1,-4],[3,-9],[4,-9],[3,-2],[6,-2],[6,1]],palette.mint);}
  if(kind==='ok'){rect(c,0,-8,7,7,palette.mint);rect(c,2,-6,3,3,palette.edge);rect(c,-3,-11,2,8,palette.mint);rect(c,-6,-9,2,6,palette.mint);}
  if(kind==='open'||kind==='wave'){for(let i=0;i<3;i++)rect(c,-4+i*3,-7-(i===1?2:0),2,6,palette.mint);rect(c,-3,0,7,2,palette.mintDark);}
  if(kind==='rest'){poly(c,[[0,-2],[2,0],[0,2],[-1,2],[0,0],[-1,-2]],palette.mint);}
 c.restore();}
 const neutralPose=()=>({x:0,y:0,squash:0,leftLift:0,rightLift:0,leftHand:[0,0],rightHand:[0,0],hand:'rest',face:'neutral',look:0,blink:1,mouth:0,effect:'none',effectPhase:0,alpha:1});
 function draw(canvas,pose={},options={}){let c=canvas.getContext('2d');c.clearRect(0,0,128,112);c.imageSmoothingEnabled=false;let p={...neutralPose(),...pose};const visible=id=>!options.layers||options.layers[id]!==false;const limbs=options.limbs!==false;
  if(visible('shadow')){let w=round(55-Math.min(20,Math.max(0,-p.y)*.8));poly(c,[[64-w/2,101],[64-w/2+5,99],[64+w/2-5,99],[64+w/2,101],[64+w/2,103],[64+w/2-6,105],[64-w/2+5,105],[64-w/2,103]],palette.shadow);}
  c.save();c.globalAlpha=p.alpha;c.translate(round(p.x),round(p.y));
  if(limbs&&visible('leftFoot'))foot(c,48,97,p.leftLift);if(limbs&&visible('rightFoot'))foot(c,79,97,p.rightLift);
  const drawHand=side=>{let isL=side==='left',offset=p[side+'Hand'];if(limbs&&visible(side+'Hand'))hand(c,(isL?18:108)+offset[0],68+offset[1],isL&&p.hand.startsWith('point')?(p.hand==='pointLeft'?'pointRight':'rest'):p.hand,isL?-1:1);};
  drawHand(options.handOrder==='left'?'right':'left');
  // A moderate squash is applied to shell coordinates only; all vertices remain integer pixels.
  const shell=c;const squash=p.squash;const tr=pts=>pts.map(([x,y])=>[round(64+(x-64)*(1+squash*.25)),round(93+(y-93)*(1-squash))]);
  for(const id of ['teal','coral','lavender','blue'])if(visible(id)){const col=id==='teal'?'teal':id;shape(shell,tr(regions[id]),palette[col],palette[col+'Light'],palette[col+'Dark']);}
  for(const [id,key] of [['circuitTop','top'],['circuitLeft','left'],['circuitRight','right'],['circuitBottom','bottom']])if(visible(id))circuit(c,tr(circuits[key]));
  const faceShift=round(squash*30);c.save();c.translate(0,faceShift);
  if(visible('screen'))shape(c,[[47,38],[77,38],[77,40],[83,40],[83,44],[86,44],[86,59],[83,59],[83,63],[77,63],[77,66],[49,66],[49,64],[43,64],[43,61],[40,61],[40,46],[43,46],[43,42],[47,42]],palette.screen,palette.screenLight);
  function eye(x,id){if(!visible(id))return;x+=round(p.look);const y=46;if(p.blink<.3){rect(c,x,y+4,5,2,palette.mint);return;}if(p.face==='happy'){poly(c,[[x-1,y+4],[x-1,y],[x+1,y-2],[x+4,y-2],[x+6,y],[x+6,y+4],[x+4,y+4],[x+4,y+1],[x+1,y+1],[x+1,y+4]],palette.mint);}else if(p.face==='calm'){rect(c,x,y+4,6,2,palette.mint);}else{let h=p.face==='curious'&&id==='rightEye'?7:10;poly(c,[[x+1,y-1],[x+4,y-1],[x+5,y],[x+5,y+h-1],[x+4,y+h],[x+1,y+h],[x,y+h-1],[x,y]],palette.mint);if(p.face==='puzzled')rect(c,x-1,y-4,7,2,palette.mintDark);}}
  eye(52,'leftEye');eye(70,'rightEye');
  if(visible('mouth')){if(p.mouth>.15){let h=round(2+p.mouth*6);poly(c,[[60,59],[68,59],[68,59+h],[66,61+h],[62,61+h],[60,59+h]],palette.mint);rect(c,62,60,4,Math.max(1,h-2),palette.screen);}else if(p.face==='puzzled'){rect(c,61,61,7,2,palette.mint);}else{poly(c,[[59,59],[61,59],[61,61],[63,62],[65,62],[67,60],[67,59],[69,59],[69,62],[67,64],[62,64],[59,62]],palette.mint);}}
  c.restore();drawHand(options.handOrder==='left'?'left':'right');
  if(visible('effects')&&p.effect!=='none'){const e=p.effect,phase=p.effectPhase;let ex=105,ey=22-round(phase*3);if(e==='think'||e==='wait'){for(let i=0;i<3;i++)rect(c,91+i*5,ey+(i===round(phase*2)?-2:0),3,3,palette.edge);}else if(e==='question'){poly(c,[[103,17],[111,17],[114,20],[114,25],[109,29],[109,32],[106,32],[106,27],[111,23],[111,21],[105,21],[105,24],[102,24],[102,20]],palette.ink);rect(c,106,35,3,3,palette.ink);}else if(e==='spark'){for(const [x,y]of[[108,23],[19,28]]){rect(c,x,y-4,2,10,palette.mint);rect(c,x-4,y,10,2,palette.mint);}}else if(e==='recover'){rect(c,106,22,3,9,palette.mint);rect(c,102,26,11,3,palette.mint);}else{poly(c,[[104,19],[107,17],[112,25],[109,27]],palette.edge);poly(c,[[114,29],[120,27],[121,30],[115,33]],palette.edge);}}
  c.restore();
  if(options.grid){for(let i=0;i<128;i+=8)rect(c,i,0,1,112,'#70487633');for(let i=0;i<112;i+=8)rect(c,0,i,128,1,'#70487633');}
  if(options.anchors)for(const [x,y]of Object.values(anchors)){rect(c,x-3,y,7,1,'#ff4040');rect(c,x,y-3,1,7,'#ff4040');}
 }
 function drawHandDetail(canvas,kind){const c=canvas.getContext('2d');c.clearRect(0,0,32,32);hand(c,15,20,kind,1);}
 return {draw,drawHandDetail,neutralPose,palette,regions,circuits,anchors,layers};
})();

