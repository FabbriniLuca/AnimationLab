/* Semantic character sets and independently authored pixel artwork.
 * model.js is intentionally unchanged: it remains the selectable v1 reference.
 * Raster paths are sampled directly into integer rows, never antialiased then pixelated.
 */
'use strict';
window.OhanaCharacters=(()=>{
 const legacy=OhanaModel,sets=new Map(),cache=new Map(),MAX_CACHE=72;
 const palette={ink:'#351039',rim:'#652b76',coral:'#fa738c',teal:'#22c9c7',lavender:'#c882eb',blue:'#4e70e8',screen:'#42134e',mint:'#a2f4bb',mintShadow:'#55c38f',shadow:'#c39bab'};
 const fine={
  size:128,outline:1,shades:6,
  // Each region has its own curved boundary; narrow seams remain visible at real size.
  regions:{
   coral:[['M',31,34],['C',35,26,45,18,55,16],['Q',64,13,73,17],['C',86,20,97,29,102,41],['C',92,34,82,35,76,41],['C',68,47,63,45,56,45],['C',49,46,49,40,44,39],['C',38,38,34,39,31,34]],
   teal:[['M',31,32],['C',25,39,20,50,20,62],['C',20,74,25,84,32,91],['C',38,87,42,83,45,78],['C',41,75,41,68,44,62],['C',46,56,51,53,51,48],['C',51,41,45,40,40,39],['Q',33,38,31,32]],
   lavender:[['M',89,38],['C',101,39,108,52,108,64],['C',108,79,99,93,85,100],['Q',81,103,76,103],['C',83,95,76,89,70,87],['C',65,85,64,80,69,77],['C',74,74,83,76,85,69],['C',88,61,80,57,79,50],['C',78,44,82,39,89,38]],
   blue:[['M',42,78],['C',48,78,52,84,59,84],['C',65,84,66,88,72,89],['C',79,91,84,96,83,101],['C',70,108,51,108,39,100],['C',31,95,28,90,31,85],['Q',34,79,42,78]]
  },
  screen:[['M',52,44],['L',75,44],['C',84,44,89,51,89,59],['L',89,62],['C',89,71,81,76,74,76],['L',53,76],['C',44,76,39,70,39,61],['L',39,58],['C',39,50,44,44,52,44]],
  circuits:{top:[[64,45],[64,34],[72,34],[72,24]],left:[[42,62],[34,62],[34,57],[26,57]],right:[[86,62],[94,62],[94,57],[101,57]],bottom:[[64,76],[64,88],[58,88],[58,97]]},
  anchors:{body:[64,60],leftHand:[18,76],rightHand:[110,76],leftFoot:[48,105],rightFoot:[79,105]},
  eyes:{left:[53,54,5,11],right:[72,54,5,11]},mouth:[64,69],terminal:[7,5],circuitWidth:5,
  foot:[['M',-5,-3],['Q',-4,-6,0,-6],['Q',5,-6,5,-2],['L',7,1],['L',7,6],['L',-6,6],['L',-6,1]],
  hand:[['M',-5,2],['Q',-7,0,-5,-3],['L',-3,-5],['Q',-3,-8,0,-7],['L',2,-4],['Q',6,-5,7,-1],['Q',8,3,4,5],['Q',-1,7,-5,2]]
 };
 const ultra={
  size:256,outline:2,shades:8,
  // Re-authored 256 grid. More curvature knots, narrower bevels and different finger glyphs.
  regions:{
   coral:[['M',62,68],['C',66,57,78,45,94,38],['Q',107,30,121,30],['Q',134,28,146,34],['C',164,38,178,49,188,60],['Q',199,72,204,82],['C',195,75,182,70,173,72],['C',162,73,156,78,150,82],['C',137,93,129,90,117,91],['Q',103,94,100,84],['C',98,79,92,79,87,78],['C',75,79,67,77,62,68]],
   teal:[['M',62,64],['C',53,74,46,90,42,105],['Q',39,117,40,130],['C',41,151,51,171,64,182],['Q',76,176,84,164],['L',90,156],['C',82,151,83,139,85,132],['C',87,123,93,115,98,109],['C',105,100,102,91,98,87],['C',94,82,86,81,79,79],['Q',67,76,62,64]],
   lavender:[['M',178,76],['C',189,76,199,86,205,96],['C',212,107,216,120,216,131],['C',216,146,210,162,201,174],['C',190,188,175,198,158,204],['Q',155,205,152,206],['C',162,195,160,187,153,182],['C',147,176,137,175,132,169],['C',126,160,137,153,146,152],['C',156,151,167,147,170,137],['C',173,128,166,119,161,113],['C',155,104,157,94,160,89],['Q',166,78,178,76]],
   blue:[['M',84,156],['C',94,156,100,162,108,166],['Q',116,170,123,168],['C',132,168,133,177,143,178],['C',154,181,164,189,166,198],['Q',168,203,161,206],['C',145,212,129,214,113,212],['C',94,211,76,203,65,192],['C',59,187,57,179,62,172],['C',67,162,74,157,84,156]]
  },
  screen:[['M',105,88],['L',149,88],['C',166,88,177,100,178,116],['L',178,123],['C',178,139,164,151,149,152],['L',106,152],['C',89,152,78,141,78,124],['L',78,116],['C',78,101,89,89,105,88]],
  circuits:{top:[[128,90],[128,68],[145,68],[145,47]],left:[[84,124],[68,124],[68,114],[52,114]],right:[[173,124],[188,124],[188,114],[202,114]],bottom:[[128,152],[128,176],[116,176],[116,194]]},
  anchors:{body:[128,120],leftHand:[36,152],rightHand:[220,152],leftFoot:[96,210],rightFoot:[158,210]},
  eyes:{left:[106,108,10,22],right:[144,108,10,22]},mouth:[128,138],terminal:[14,10],circuitWidth:9,
  foot:[['M',-10,-6],['Q',-9,-11,-4,-12],['L',3,-12],['Q',10,-11,10,-4],['Q',15,-2,15,3],['L',15,11],['Q',3,14,-12,11],['L',-12,2]],
  hand:[['M',-10,4],['Q',-14,-1,-10,-6],['L',-6,-10],['Q',-7,-14,-4,-16],['Q',0,-18,3,-13],['L',5,-8],['C',11,-10,15,-5,15,0],['Q',15,7,9,10],['Q',-1,14,-10,4]]
 };
 const commonGestures=['rest','wave','pointLeft','pointRight','pointUp','pointDown','open','thumb','ok','count1','count2','count3','grip','tap'];
 function register(set){if(!set.id||!set.version||!set.variants||!set.capabilities||!set.anchors||!set.proportions||!set.layers||!set.palette||!set.gestures)throw Error('Set incompleto');if(sets.has(set.id))throw Error('ID personaggio duplicato');if(!['ohana','luma-demo'].includes(set.id)&&typeof set.render!=='function')throw Error('Renderer del set mancante');sets.set(set.id,Object.freeze(set));}
 register({id:'ohana',name:'Ohana',version:'2.0.0',palette,layers:[...legacy.layers,['phone','Smartphone (oggetto)'],['chair','Sedia'],['sofa','Divano'],['desk','Scrivania'],['computer','Computer e tastiera']],anchors:{current:{...legacy.anchors},fine:fine.anchors,'very-fine':ultra.anchors},proportions:{frame:[128,128],bodyBounds:[18,15,110,107],ground:112,faceCenter:[64,60]},gestures:commonGestures,props:{chair:{anchor:'ground',layer:'chair'},sofa:{anchor:'ground',layer:'sofa'},desk:{anchor:'ground',layer:'desk'},computer:{anchor:'front',layer:'computer'},phone:{anchor:'rightHand',states:['pick','hold','away'],layer:'phone'}},poses:['neutral','happy','curious','attentive','puzzled','calm'],capabilities:{seating:true,computer:true,phone:true,hands:true,feet:true,circuits:true,screen:true,eyes:true,mouth:true,effects:true},fallbacks:{unsupportedProp:'omit',unsupportedGesture:'rest',unsupportedFace:'neutral',missingCircuits:'omit',missingLimbs:'omit'},variants:{current:{label:'Attuale · conservata',width:128,height:112,sourceVersion:'1.0.0'},fine:{label:'Fine',width:128,height:128,art:fine},'very-fine':{label:'Molto fine',width:256,height:256,art:ultra}}});
 register({id:'luma-demo',name:'Luma · dimostrazione',version:'1.0.0',palette:{...palette,body:'#d8b76b',bodyLight:'#f4dc97',screen:'#66422e',mint:'#fff4d4'},layers:[['shadow','Ombra'],['body','Corpo'],['leftEye','Occhio sinistro'],['rightEye','Occhio destro'],['mouth','Bocca'],['effects','Effetti']],anchors:{current:{body:[32,30]},fine:{body:[64,60]},'very-fine':{body:[128,120]}},proportions:{frame:[128,128],bodyBounds:[18,15,110,107],ground:112,faceCenter:[64,60]},gestures:['rest'],props:{},poses:['neutral','happy','curious','attentive','puzzled','calm'],capabilities:{seating:false,computer:false,phone:false,hands:false,feet:false,circuits:false,screen:false,eyes:true,mouth:true,effects:true},fallbacks:{unsupportedProp:'omit',unsupportedGesture:'rest',unsupportedFace:'neutral',missingCircuits:'omit',missingLimbs:'omit'},variants:{current:{label:'Base demo',width:64,height:64},fine:{label:'Fine',width:128,height:128},'very-fine':{label:'Molto fine',width:256,height:256}}});
 const get=id=>sets.get(id),list=()=>[...sets.values()],round=Math.round;
 function shade(hex,f){let n=parseInt(hex.slice(1),16);return '#'+[n>>16,n>>8&255,n&255].map(c=>clamp(round(c*f),0,255).toString(16).padStart(2,'0')).join('');}
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function path(commands){let pts=[],x=0,y=0;for(let [op,...a]of commands){if(op==='M'||op==='L'){x=a[0];y=a[1];pts.push([x,y]);}else if(op==='Q'){const [cx,cy,ex,ey]=a,sx=x,sy=y,steps=Math.max(5,Math.ceil((Math.hypot(cx-x,cy-y)+Math.hypot(ex-cx,ey-cy))/2));for(let i=1;i<=steps;i++){let t=i/steps;pts.push([(1-t)**2*sx+2*(1-t)*t*cx+t*t*ex,(1-t)**2*sy+2*(1-t)*t*cy+t*t*ey]);}x=ex;y=ey;}else if(op==='C'){const [ax,ay,bx,by,ex,ey]=a,sx=x,sy=y,steps=Math.max(8,Math.ceil((Math.hypot(ax-x,ay-y)+Math.hypot(bx-ax,by-ay)+Math.hypot(ex-bx,ey-by))/2));for(let i=1;i<=steps;i++){let t=i/steps;pts.push([(1-t)**3*sx+3*(1-t)**2*t*ax+3*(1-t)*t*t*bx+t**3*ex,(1-t)**3*sy+3*(1-t)**2*t*ay+3*(1-t)*t*t*by+t**3*ey]);}x=ex;y=ey;}}return pts;}
 function raster(c,pts,color){let lo=Math.floor(Math.min(...pts.map(p=>p[1]))),hi=Math.ceil(Math.max(...pts.map(p=>p[1])));for(let y=lo;y<hi;y++){let xs=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){let a=pts[j],b=pts[i];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xs.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){let left=Math.ceil(xs[i]-.5),right=Math.ceil(xs[i+1]-.5);c.fillStyle=typeof color==='function'?color(y):color;c.fillRect(left,y,right-left,1);}}}
 function offset(pts,x,y){return pts.map(([a,b])=>[a+x,b+y]);}
 // Outline dilation preserves thickness around curved concave shapes, unlike centroid expansion.
 function outlined(c,pts,color,ink,width=1){for(let [x,y]of [[-width,0],[width,0],[0,-width],[0,width]])raster(c,offset(pts,x,y),ink);raster(c,pts,color);}
 function lighting(base,pts,steps){let min=Math.min(...pts.map(p=>p[1])),h=Math.max(...pts.map(p=>p[1]))-min;let shades=Array.from({length:steps},(_,i)=>shade(base,1.16-i/(steps-1)*.32));return y=>shades[clamp(Math.floor((y-min)/Math.max(1,h)*steps),0,steps-1)];}
 function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),Math.max(1,round(w)),Math.max(1,round(h)));}
 function rounded(x,y,w,h,r){return path([['M',x+r,y],['L',x+w-r,y],['Q',x+w,y,x+w,y+r],['L',x+w,y+h-r],['Q',x+w,y+h,x+w-r,y+h],['L',x+r,y+h],['Q',x,y+h,x,y+h-r],['L',x,y+r],['Q',x,y,x+r,y]]);}
 function pipe(c,pts,width,color){for(let i=1;i<pts.length;i++){let [x,y]=pts[i-1],[a,b]=pts[i];box(c,Math.min(x,a)-width/2,Math.min(y,b)-width/2,Math.abs(a-x)+width,Math.abs(b-y)+width,color);}}
 function adaptPose(set,pose){let p={...legacy.neutralPose(),...pose};if(!set.capabilities.phone){p.phone=0;p.phoneTyping=0;}if(!set.capabilities.computer){p.computer=0;p.computerTyping=0;}if(!set.capabilities.seating)p.seatKind='none';if(!set.capabilities.hands){p.hand='rest';p.leftHand=[0,0];p.rightHand=[0,0];}else if(!set.gestures.includes(p.hand))p.hand=set.fallbacks.unsupportedGesture;if(!set.capabilities.feet){p.leftLift=0;p.rightLift=0;}if(!set.poses.includes(p.face))p.face=set.fallbacks.unsupportedFace;return p;}
 function face(c,art,p,pal,visible,n){let k=n/128;for(let [side,key]of [['left','leftEye'],['right','rightEye']]){if(!visible(key))continue;let [x,y,w,h]=art.eyes[side];x+=round(p.look*k);y+=round((p.lookDown||0)*k);if(p.blink<.3||p.face==='calm'){raster(c,rounded(x,y+h*.45,w,h*.15,k),pal.mint);continue;}if(p.face==='happy'){let pts=path([['M',x-k,y+6*k],['Q',x-k,y-2*k,x+w/2,y-2*k],['Q',x+w+k,y-2*k,x+w+k,y+6*k],['L',x+w-k,y+6*k],['Q',x+w-k,y+k,x+w/2,y+k],['Q',x+k,y+k,x+k,y+6*k]]);raster(c,pts,pal.mint);}else{let hh=p.face==='curious'&&side==='right'?h*.72:h;let pts=rounded(x,y,w,hh,2*k);raster(c,pts,lighting(pal.mint,pts,4));if(n===256)box(c,x+k,y+2*k,k,hh-4*k,shade(pal.mint,1.08));if(p.face==='puzzled')box(c,x-k,y-3*k,w+2*k,k,pal.mintShadow);}}
  if(visible('mouth')){let [mx,my]=art.mouth;if(p.mouth>.15){let h=(2+Math.round(p.mouth*5))*k;let pts=rounded(mx-4*k,my-2*k,8*k,h+3*k,3*k);raster(c,pts,pal.mint);raster(c,rounded(mx-2.5*k,my-k,5*k,Math.max(k,h-k),2*k),pal.screen);}else if(p.face==='puzzled')raster(c,rounded(mx-4*k,my,8*k,k,k/2),pal.mint);else{let pts=path([['M',mx-5*k,my-2*k],['Q',mx-3*k,my+3*k,mx,my+3*k],['Q',mx+3*k,my+3*k,mx+5*k,my-2*k],['L',mx+3.5*k,my-3*k],['Q',mx+2*k,my+k,mx,my+k],['Q',mx-2*k,my+k,mx-3.5*k,my-3*k]]);raster(c,pts,pal.mint);}}
 }
 function hand(c,x,y,kind,side,art,pal){let n=art.size,k=n/128;c.save();c.translate(round(x),round(y));let transform=pts=>pts.map(([a,b])=>[round(a*side),round(b)]),pts=transform(path(art.hand));outlined(c,pts,lighting('#78408c',pts,art.shades),pal.ink,art.outline);raster(c,transform(path([['M',-4*k,k],['Q',-3*k,-2*k,0,-2*k],['Q',3*k,-2*k,4*k,k],['L',3*k,3*k],['L',-2*k,3*k]])),'#914fa6');
  const finger=(x,y,w,h)=>{let pts=transform(rounded(x*k,y*k,w*k,h*k,k));outlined(c,pts,pal.mint,pal.ink,Math.max(1,k*.5));};
  if(kind==='pointUp'||kind==='count1')finger(0,-14,2.6,11);
  if(kind==='pointDown')finger(0,2,2.6,12);
  if(kind==='pointLeft'||kind==='pointRight')finger(1,-2,13,2.8);
  if(kind==='count2'||kind==='count3'){finger(-3,-14,2.2,10);finger(1,-15,2.2,11);if(kind==='count3')finger(5,-12,2.2,9);}
  if(kind==='open'||kind==='wave'){finger(-4,-10,2,7);finger(-1,-12,2,8);finger(2,-10,2,7);}
  if(kind==='thumb'){let glyph=n===256?[['M',0,2],['L',0,-8],['Q',2,-13,5,-16],['Q',9,-18,10,-13],['L',8,-6],['Q',15,-6,14,2]]:[['M',0,1],['L',0,-4],['Q',1,-7,3,-8],['L',5,-7],['L',4,-3],['L',7,-3],['L',7,1]];outlined(c,transform(path(glyph)),pal.mint,pal.ink,Math.max(1,k*.5));}
  if(kind==='ok'){let ring=transform(rounded(0,-8*k,6*k,6*k,2*k));outlined(c,ring,pal.mint,pal.ink,Math.max(1,k*.5));raster(c,transform(rounded(1.8*k,-6.2*k,2.5*k,2.5*k,k)),'#633078');finger(-3,-12,1.8,7);finger(-6,-10,1.8,6);}
  if(kind==='tap')finger(1,-4,10,2.6);
  if(kind==='grip'){raster(c,transform(rounded(-2*k,-2*k,7*k,2*k,k)),pal.mint);raster(c,transform(rounded(-2*k,k,6*k,2*k,k)),pal.mint);}
  if(kind==='rest')raster(c,transform(path([['M',-k,-2*k],['L',2*k,0],['L',-k,2*k],['L',0,0]])),pal.mint);
  if(n===256)box(c,-3*side,6,5,1,'#ad74bb');c.restore();
 }
 function effects(c,p,pal,k){if(p.effect==='none')return;let y=26*k-Math.round(p.effectPhase*2)*k;if(p.effect==='think'||p.effect==='wait'){for(let i=0;i<3;i++)raster(c,rounded((99+i*5)*k,y-(i===round(p.effectPhase*2)?2*k:0),2*k,2*k,k),pal.rim);}else if(p.effect==='question'){let q=path([['M',103*k,20*k],['Q',114*k,14*k,114*k,24*k],['Q',114*k,27*k,109*k,30*k],['L',109*k,33*k],['L',107*k,33*k],['L',107*k,28*k],['Q',113*k,24*k,111*k,21*k],['Q',108*k,18*k,104*k,22*k]]);raster(c,q,pal.rim);box(c,107*k,36*k,2*k,2*k,pal.rim);}else{let col=p.effect==='spark'||p.effect==='recover'?pal.mint:pal.rim;for(let [x,y]of [[110,27],[17,30]]){box(c,x*k,y*k,k,7*k,col);box(c,(x-3)*k,(y+3)*k,7*k,k,col);}}}
 function phone(c,p,pal,k=1,anchor=[110,76]){if(!p.phone)return;let x=(anchor[0]+p.rightHand[0]-1)*k,y=(anchor[1]+p.rightHand[1]-8)*k;c.save();c.globalAlpha=p.alpha*p.phone;
  const pts=rounded(x-5*k,y-9*k,10*k,18*k,2*k);outlined(c,pts,'#6b377d',pal.ink,Math.max(1,k));
  if(p.phoneTyping){raster(c,rounded(x-4*k,y-8*k,8*k,16*k,k),'#8c649f');raster(c,rounded(x-3*k,y-7*k,3*k,5*k,k),'#35193f');box(c,x-2*k,y-6*k,k,k,'#8dd6ce');box(c,x-2*k,y-4*k,k,k,'#8dd6ce');box(c,x-k,y+2*k,2*k,k,'#b3e7cd');}
  else{raster(c,rounded(x-3.5*k,y-6*k,7*k,11*k,k),'#a8edca');box(c,x-k,y-7.5*k,3*k,k,'#2d1737');box(c,x-k,y+6*k,2*k,k,'#c88cde');box(c,x-2*k,y-3*k,4*k,k,'#51a992');box(c,x-2*k,y,3*k,k,'#51a992');}
  c.restore();}

 function furniture(c,p,pal,k,opts,front=false){const visible=id=>opts.layers?.[id]!==false,kind=p.seatKind,shape=(cmd,col)=>{let pts=path(cmd).map(([x,y])=>[x*k,y*k]);outlined(c,pts,lighting(col,pts,5),pal.ink,Math.max(1,k));};
  if(!front&&kind==='chair'&&visible('chair')){shape([['M',22,48],['Q',19,41,27,39],['L',101,39],['Q',109,42,106,50],['L',103,104],['L',26,104]],'#93617c');box(c,27*k,105*k,5*k,19*k,'#693c59');box(c,96*k,105*k,5*k,19*k,'#693c59');}
  if(!front&&kind==='sofa'&&visible('sofa'))shape([['M',8,62],['Q',8,53,19,53],['L',108,53],['Q',119,53,120,63],['L',122,112],['Q',122,120,112,120],['L',16,120],['Q',6,119,6,111]],'#b17a9e');
  if(!front&&kind==='desk'&&visible('chair')){shape([['M',29,42],['L',99,42],['L',99,105],['L',29,105]],'#88647f');box(c,35*k,106*k,5*k,18*k,'#5e3859');box(c,89*k,106*k,5*k,18*k,'#5e3859');}
  if(front&&kind==='chair'&&visible('chair'))shape([['M',25,105],['L',104,105],['L',104,110],['L',25,110]],'#a16f8b');
  if(front&&kind==='sofa'&&visible('sofa')){shape([['M',8,89],['Q',3,89,3,97],['L',3,111],['Q',3,118,14,118],['L',22,118],['L',22,92]],'#b17a9e');shape([['M',106,92],['L',116,89],['Q',125,89,125,97],['L',125,111],['Q',125,118,114,118],['L',106,118]],'#b17a9e');box(c,23*k,112*k,82*k,5*k,'#8d577d');}
  if(front&&kind==='desk'&&visible('desk')){box(c,18*k,104*k,5*k,20*k,'#815565');box(c,105*k,104*k,5*k,20*k,'#815565');shape([['M',8,99],['L',120,99],['L',120,105],['L',8,105]],'#d8ac80');box(c,10*k,100*k,108*k,k,'#efd1a1');}
 }
 function computer(c,p,pal,k,opts,front=false){if(!p.computer||opts.layers?.computer===false)return;let desk=p.seatKind==='desk';
  if(!front){let keyboard=path([['M',41*k,96*k],['L',91*k,96*k],['L',95*k,103*k],['L',37*k,103*k]]);outlined(c,keyboard,'#aaa0bc',pal.ink,Math.max(1,k));for(let row=0;row<2;row++)for(let col=0;col<11;col++)box(c,(42+col*4)*k,(97+row*2)*k,2*k,k,'#5d4e6b');return;}
  // The viewer sees the rear housing; the display and keyboard face the character.
  let x=desk?44:47,y=desk?79:83,w=desk?43:37,h=desk?20:18,pts=rounded(x*k,y*k,w*k,h*k,2*k);outlined(c,pts,lighting('#937a9f',pts,6),pal.ink,Math.max(1,k));raster(c,rounded((x+1)*k,(y+1)*k,(w-2)*k,(h-2)*k,k),lighting('#86718f',pts,5));
  raster(c,rounded((x+w/2-2)*k,(y+h/2-1)*k,4*k,3*k,k),'#c0e8d1');box(c,(x+3)*k,(y+2)*k,(w-7)*k,k,'#b29aba');
  if(desk){box(c,64*k,99*k,4*k,3*k,pal.rim);box(c,58*k,102*k,17*k,k,'#74566f');for(let i=0;i<5;i++)box(c,(x+5+i*3)*k,(y+h-3)*k,k,k,'#5c4265');}
  else box(c,48*k,101*k,35*k,k,'#594063');
 }

 function detailed(canvas,p,opts,art,set){let c=canvas.getContext('2d'),n=art.size,k=n/128,pal=set.palette,visible=id=>opts.layers?.[id]!==false;c.clearRect(0,0,n,n);c.imageSmoothingEnabled=false;
  if(visible('shadow')){let w=(54-Math.min(18,Math.max(0,-p.y)*.7))*k;raster(c,path([['M',64*k-w/2,114*k],['Q',64*k,109*k,64*k+w/2,114*k],['Q',64*k,119*k,64*k-w/2,114*k]]),pal.shadow);}
  c.save();c.globalAlpha=p.alpha;c.translate(round(p.x*k),round(p.y*k));furniture(c,p,pal,k,opts);
  const bodyTransform=pts=>pts.map(([x,y])=>[round(64*k+(x-64*k)*(1+p.squash*.25)),round(105*k+(y-105*k)*(1-p.squash))]);
  if(opts.limbs!==false)for(let side of ['left','right'])if(visible(side+'Foot')){let [x,y]=art.anchors[side+'Foot'];let pts=offset(path(art.foot),x,y-p[side+'Lift']*k);outlined(c,pts,lighting(pal.blue,pts,art.shades),pal.ink,art.outline);box(c,x-4*k,y+4*k,10*k,k,shade(pal.blue,.7));if(n===256)box(c,x-3*k,y-3*k,5*k,k,shade(pal.blue,1.25));}
  function drawHand(side){if(opts.limbs===false||!visible(side+'Hand'))return;let [x,y]=art.anchors[side+'Hand'],isL=side==='left',kind=(p.phoneTyping||p.computerTyping)&&side==='left'?'tap':p.hand;const active=Math.abs(p[side+'Hand'][0])+Math.abs(p[side+'Hand'][1])>.1;
   if(isL&&kind.startsWith('point'))kind=kind==='pointLeft'?'pointRight':'rest';else if(isL&&!active)kind='rest';hand(c,x+p[side+'Hand'][0]*k,y+p[side+'Hand'][1]*k,kind,p.computerTyping?(isL?1:-1):p.phoneTyping&&isL?1:isL?-1:1,art,pal);}
  if(!p.phoneTyping&&!p.computerTyping)drawHand(opts.handOrder==='left'?'right':'left');
  for(let id of ['teal','coral','lavender','blue'])if(visible(id)){let pts=bodyTransform(path(art.regions[id]));outlined(c,pts,lighting(pal[id],pts,art.shades),pal.ink,art.outline);let inset=pts.map(([x,y])=>[round(64*k+(x-64*k)*.965),round(60*k+(y-60*k)*.965)]);raster(c,offset(inset,0,-k),lighting(shade(pal[id],1.06),pts,art.shades));raster(c,offset(inset,0,k),lighting(pal[id],pts,art.shades));}
  for(let [layer,key]of [['circuitTop','top'],['circuitLeft','left'],['circuitRight','right'],['circuitBottom','bottom']])if(visible(layer)){let pts=bodyTransform(art.circuits[key]);pipe(c,pts,art.circuitWidth+2*k,pal.ink);pipe(c,pts,art.circuitWidth,shade(pal.mint,.75));pipe(c,pts,Math.max(1,art.circuitWidth-2*k),pal.mint);if(n===256)pipe(c,pts,2,shade(pal.mint,1.08));let [x,y]=pts.at(-1),[w,h]=art.terminal;outlined(c,rounded(x-w/2,y-h/2,w,h,k),pal.mint,pal.ink,k);box(c,x-w/2+k,y-h/2+k,w-2*k,k,shade(pal.mint,1.08));}
  if(visible('screen')){let pts=bodyTransform(path(art.screen));outlined(c,pts,lighting(pal.screen,pts,5),pal.ink,art.outline);if(n===256){const glint=path([['M',97,94],['Q',105,90,119,90],['L',145,90],['L',145,92],['L',113,92],['Q',102,92,97,96]]);raster(c,bodyTransform(glint),'#71317c');}}
  c.save();c.translate(0,round(p.squash*30*k));face(c,art,p,pal,visible,n);c.restore();furniture(c,p,pal,k,opts,true);computer(c,p,pal,k,opts,false);
  if(p.phoneTyping){drawHand('left');if(visible('phone')&&visible('rightHand')&&opts.limbs!==false)phone(c,p,pal,k);drawHand('right');}
  else if(p.computerTyping){drawHand('left');drawHand('right');}
  else{if(visible('phone')&&visible('rightHand')&&opts.limbs!==false)phone(c,p,pal,k);drawHand(opts.handOrder==='left'?'left':'right');}
  computer(c,p,pal,k,opts,true);if(visible('effects'))effects(c,p,pal,k);c.restore();
 }
 function demo(canvas,p,opts,set,variant){let c=canvas.getContext('2d'),n=canvas.width,k=n/128,pal=set.palette,visible=id=>opts.layers?.[id]!==false;c.clearRect(0,0,n,n);
  if(visible('shadow'))raster(c,rounded(37*k,111*k,54*k,5*k,3*k),pal.shadow);
  c.save();c.globalAlpha=p.alpha;c.translate(round(p.x*k),round(p.y*k));
  if(visible('body')){let commands=variant==='current'?[['M',64,16],['L',89,27],['L',107,51],['L',104,80],['L',82,104],['L',48,104],['L',23,83],['L',20,52],['L',38,28]]:variant==='fine'?[['M',64,16],['Q',91,16,104,45],['Q',117,74,90,99],['Q',66,117,40,101],['Q',10,80,22,49],['Q',34,17,64,16]]:[['M',128,32],['C',154,31,184,50,201,77],['C',223,109,219,142,205,168],['C',184,205,141,221,108,213],['C',70,205,41,178,39,144],['C',34,109,52,75,76,53],['Q',101,32,128,32]];let pts=path(commands).map(([x,y])=>variant==='very-fine'?[round(x),round(210+(y-210)*(1-p.squash))]:[round(x*k),round((105+(y-105)*(1-p.squash))*k)]);outlined(c,pts,lighting(pal.body,pts,variant==='very-fine'?7:4),shade(pal.screen,.7),Math.max(1,k));if(variant!=='current'){raster(c,path([['M',45*k,35*k],['Q',57*k,25*k,68*k,29*k],['Q',51*k,31*k,45*k,37*k]]),pal.bodyLight);}}
  let art={eyes:{left:[53*k,54*k,5*k,11*k],right:[72*k,54*k,5*k,11*k]},mouth:[64*k,69*k]};face(c,art,p,pal,visible,n);if(visible('effects'))effects(c,p,pal,k);c.restore();
 }
 function overlay(canvas,set,variant,opts){if(!opts.grid&&!opts.anchors)return;const c=canvas.getContext('2d'),n=canvas.width,k=n/128;if(opts.grid){for(let i=0;i<n;i+=8*k){box(c,i,0,1,n,'#77447833');box(c,0,i,n,1,'#77447833');}}if(opts.anchors){const a=set.anchors[variant];for(let [x,y]of Object.values(a)){if(variant==='current'&&set.id==='ohana')y+=8;box(c,x-2,y,5,1,'#e74c50');box(c,x,y-2,1,5,'#e74c50');}}}
 function makeCanvas(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 function logicalSurface(set,variant,pose,opts){let p=adaptPose(set,pose),v=set.variants[variant],n=v.width,scale=n/128;
  // Quantize at the chosen artwork grid, not the display size. Bounded cache has no timers.
  for(let key of ['x','y','look','leftLift','rightLift'])p[key]=round(p[key]*scale)/scale;
  for(let key of ['leftHand','rightHand'])p[key]=p[key].map(a=>round(a*scale)/scale);p.squash=round(p.squash*n)/n;p.mouth=round(p.mouth*8)/8;p.effectPhase=round(p.effectPhase*3)/3;
  let key=JSON.stringify([set.id,set.version,variant,p,opts.layers,opts.limbs,opts.handOrder,opts.grid,opts.anchors]);if(cache.has(key))return cache.get(key);
  let canvas=makeCanvas(n);if(set.id==='ohana'&&variant==='current'){let original=makeCanvas(128,112),ctx=canvas.getContext('2d'),typing=p.phoneTyping||p.computerTyping;legacy.draw(original,p,{...opts,layers:typing?{...opts.layers,leftHand:false,rightHand:false}:opts.layers,grid:false,anchors:false});ctx.save();ctx.translate(round(p.x),round(p.y));furniture(ctx,p,set.palette,1,opts);ctx.restore();ctx.drawImage(original,0,8);ctx.save();ctx.translate(round(p.x),round(p.y));furniture(ctx,p,set.palette,1,opts,true);computer(ctx,p,set.palette,1,opts,false);
   const showLeft=typing&&opts.limbs!==false&&opts.layers?.leftHand!==false,showRight=typing&&opts.limbs!==false&&opts.layers?.rightHand!==false;
   if(showLeft)hand(ctx,18+p.leftHand[0],76+p.leftHand[1],'tap',1,fine,set.palette);
   if(opts.layers?.phone!==false&&opts.layers?.rightHand!==false&&opts.limbs!==false)phone(ctx,p,set.palette,1,[108,76]);
   if(showRight)hand(ctx,108+p.rightHand[0],76+p.rightHand[1],p.hand,p.computerTyping?-1:1,fine,set.palette);
   computer(ctx,p,set.palette,1,opts,true);ctx.restore();}else if(set.id==='ohana')detailed(canvas,p,opts,v.art,set);else if(set.id==='luma-demo')demo(canvas,p,opts,set,variant);else set.render(canvas,p,opts,variant);
  overlay(canvas,set,variant,opts);cache.set(key,canvas);if(cache.size>MAX_CACHE)cache.delete(cache.keys().next().value);return canvas;
 }
 function draw(canvas,pose,opts={}){let set=get(opts.character||'ohana');if(!set)throw Error('Personaggio non disponibile');let variant=opts.resolution||'fine';if(!set.variants[variant])throw Error('Risoluzione non disponibile');let logical=logicalSurface(set,variant,pose,opts),cssSize=opts.displaySize||160,dpr=opts.dpr||window.devicePixelRatio||1,physical=Math.max(1,round(cssSize*dpr));if(canvas.width!==physical||canvas.height!==physical){canvas.width=physical;canvas.height=physical;}canvas.style.width=cssSize+'px';canvas.style.height=cssSize+'px';let c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,physical,physical);c.drawImage(logical,0,0,physical,physical);canvas.dataset.character=set.id;canvas.dataset.resolution=variant;canvas.dataset.logical=set.variants[variant].width+'×'+set.variants[variant].height;canvas.dataset.physical=physical+'×'+physical;canvas.dataset.dpr=String(dpr);return {logical:[set.variants[variant].width,set.variants[variant].height],display:cssSize,physical,dpr};}
 function drawHandDetail(canvas,kind,opts={}){let set=get(opts.character||'ohana'),variant=opts.resolution||'fine',k=variant==='very-fine'?2:1,logical=makeCanvas(32*k),ctx=logical.getContext('2d');if(set.capabilities.hands){if(variant==='current')legacy.drawHandDetail(logical,kind);else hand(ctx,15*k,20*k,kind,1,variant==='very-fine'?ultra:fine,set.palette);}let dpr=window.devicePixelRatio||1,physical=round(96*dpr);canvas.width=physical;canvas.height=physical;canvas.style.width='96px';canvas.style.height='96px';const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,physical,physical);c.drawImage(logical,0,0,physical,physical);}
 function describe(id,variant){let s=get(id),v=s.variants[variant];return `${s.name} v${s.version} · ${v.label} · disegno ${v.width}×${v.height}`;}
 function manifest(set){return JSON.parse(JSON.stringify(set,(key,value)=>key==='art'||typeof value==='function'?undefined:value));}
 return {get,list,register,draw,drawHandDetail,adaptPose,describe,manifest,cacheSize:()=>cache.size,clearCache:()=>cache.clear()};
})();
