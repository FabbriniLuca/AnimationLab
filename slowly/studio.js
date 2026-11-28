import * as THREE from '../vendor/three-0.180.0/build/three.module.js';
import {OrbitControls} from '../vendor/three-0.180.0/examples/jsm/controls/OrbitControls.js';
import {createSloth} from './sloth-model.js';
import {clips, getClip, samplePose} from './sloth-clips.js';

const $=id=>document.getElementById(id);
const host=$('viewport'), status=$('renderStatus');
let renderer, scene, camera, controls, model, shadow, observer;
let selected=getClip(new URLSearchParams(location.search).get('clip')),time=0,playing=true;
let repeat=selected.loop, speed=1, intensity=1, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let previous=performance.now(),raf=0,dead=false,exporting=false,contextLost=false;
const state = () => ({clip:selected.id,time,playing,repeat,speed,intensity,reduced});
const notify=message=>$('notice').textContent=message;
const setPlaying=value=>{playing=value;$('play').textContent=playing?'Pausa':'Riproduci';previous=performance.now();schedule();};
function schedule(){if(!raf&&!dead&&!contextLost&&!document.hidden&&!exporting)raf=requestAnimationFrame(frame);}
function pose(){return samplePose(selected.id,time,{intensity,reduced,loop:false});}
function draw(){model.apply(pose());shadow.visible=!['appear','disappear'].includes(selected.id)||time>1.8;controls.update();renderer.render(scene,camera);}
function updateTime(){ $('timeline').value=String(time/selected.duration*1000);$('time').value=time.toFixed(2)+' / '+selected.duration.toFixed(2)+' s'; }
function frame(now){
  raf=0;
  if(playing){
    time+=Math.max(0,Math.min(.1,(now-previous)/1000))*speed;
    if(time>=selected.duration){if(repeat)time%=selected.duration;else{time=selected.duration;playing=false;$('play').textContent='Riproduci';}}
  }
  previous=now;draw();updateTime();if(playing)schedule();
}
function selectClip(id,{autoplay=true}={}){
  if(!clips.some(c=>c.id===id))throw new RangeError('Unknown Slowly clip: '+id);
  selected=getClip(id);time=0;repeat=selected.loop;$('repeat').checked=repeat;
  for(const button of $('clips').children)button.setAttribute('aria-current',String(button.dataset.clip===id));
  $('clipId').textContent=id.toUpperCase()+' / '+(selected.loop?'LOOP':'GESTO SINGOLO');
  $('clipTitle').textContent=selected.name;$('clipDescription').textContent=selected.description;
  $('context').textContent=selected.context;$('duration').textContent=selected.duration+' s'+(selected.loop?' · loop':'');
  const params=new URLSearchParams(location.search);params.set('clip',id);history.replaceState(null,'','?'+params);
  $('bubbleTitle').textContent=id==='stretch'?'Rilassa le spalle':id==='drink'?'Prenditi una pausa':id==='celebrate'?'Ben fatto!':'Riposa gli occhi!';
  $('bubbleText').textContent=id==='stretch'?'Cambia posizione e rilassa le spalle per un minuto.':id==='drink'?'Alzati e allontanati dallo schermo.':id==='celebrate'?'Ogni piccola pausa fa la differenza.':'Guarda qualcosa a 6 metri di distanza per 20 secondi.';
  setPlaying(autoplay);updateTime();notify(selected.context+' · '+selected.description);
}
function view(preset){
  const yaw={front:0,quarter:.55,profile:Math.PI/2,back:Math.PI}[preset]??0;
  camera.position.set(Math.sin(yaw)*9,2.14,Math.cos(yaw)*9);camera.zoom=1;camera.updateProjectionMatrix();
  controls.target.set(0,2.14,0);controls.update();
  for(const button of document.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===preset));
  schedule();
}
function resize(){if(!renderer||exporting)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h);
  const aspect=w/h,halfHeight=2.42/Math.min(1,aspect);
  camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;camera.top=halfHeight;camera.bottom=-halfHeight;
  camera.updateProjectionMatrix();schedule();
}
function manifest(){return {schemaVersion:1,character:'slowly-sloth',model:'sloth-model.js',sourceReference:'references/sloth-approved.png',
  coordinates:'Three.js, +Y up, +Z front; camera front; transparent RGBA',
  spriteSheet:{directory:'sprites/',fps:12,frameWidth:256,frameHeight:256,columns:8,order:'row-major',camera:'front',intensity:1,reduced:false,loopEndpoint:'excluded',oneShotEndpoint:'included'},
  clips:clips.map(c=>({...c,frames:Math.ceil(c.duration*12),rows:Math.ceil(Math.ceil(c.duration*12)/8),file:c.id+'-12fps.png'}))};}
function download(blob,name){const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),20000);}
const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG encoding failed')),'image/png'));
async function exportImage(atlas=false,{save=true}={}){
  if(exporting)throw new Error('Export already in progress');
  exporting=true;if(raf){cancelAnimationFrame(raf);raf=0;}
  const clip=selected,t=time,wasPlaying=playing,oldCamera=camera.clone(),oldSize=renderer.getSize(new THREE.Vector2()),oldRatio=renderer.getPixelRatio();
  const target=controls.target.clone(),oldShadow=shadow.visible;
  const oldControlsEnabled=controls.enabled;controls.enabled=false;
  const size=atlas?256:512,frames=atlas?Math.ceil(clip.duration*12):1,cols=atlas?8:1;
  const canvas=document.createElement('canvas');canvas.width=cols*size;canvas.height=Math.ceil(frames/cols)*size;
  const ctx=canvas.getContext('2d');
  for(const button of document.querySelectorAll('.export-tools button'))button.disabled=true;
  try {
    renderer.setPixelRatio(1);renderer.setSize(size,size,false);
    camera.left=-2.45;camera.right=2.45;camera.top=2.45;camera.bottom=-2.45;
    camera.position.set(0,2.14,9);camera.zoom=1;camera.lookAt(0,2.14,0);camera.updateProjectionMatrix();shadow.visible=false;
    for(let i=0;i<frames;i++){
      const sample=atlas?(clip.loop?clip.duration*i/frames:clip.duration*i/(frames-1)):t;
      model.apply(samplePose(clip.id,sample,{loop:false,intensity:atlas?1:intensity,reduced:atlas?false:reduced}));
      renderer.clear();renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,(i%cols)*size,Math.floor(i/cols)*size);
      if(i%8===0){notify('Esportazione '+clip.id+' · '+(i+1)+'/'+frames+' fotogrammi…');await new Promise(resolve=>setTimeout(resolve,0));}
    }
    const blob=await png(canvas);
    if(save)download(blob,atlas?clip.id+'-12fps.png':clip.id+'-frame.png');
    notify(atlas?'Sprite sheet trasparente pronto. Il manifest JSON contiene ordine e dimensioni dei fotogrammi.':'Fotogramma PNG trasparente pronto.');
    return {blob,width:canvas.width,height:canvas.height,frames};
  } finally {
    camera.copy(oldCamera);controls.target.copy(target);shadow.visible=oldShadow;renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y);
    time=t;playing=wasPlaying;previous=performance.now();exporting=false;controls.enabled=oldControlsEnabled;
    for(const button of document.querySelectorAll('.export-tools button'))button.disabled=false;
    resize();schedule();
  }
}
function setup(){
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
  renderer.domElement.setAttribute('aria-label','Bradipo Slowly 3D animato');host.append(renderer.domElement);
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-2.45,2.45,2.45,-2.45,.1,60);
  controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.enableDamping=false;controls.minZoom=.65;controls.maxZoom=2;controls.minPolarAngle=.25;controls.maxPolarAngle=Math.PI-.25;
  controls.addEventListener('change',schedule);
  scene.add(new THREE.HemisphereLight(0xfff4df,0x7c6b60,2.5));
  for(const [color,power,x,y,z]of [[0xfff2dc,3.4,-4,7,5],[0xe5efff,1.6,4,4,3],[0xffdcab,2.3,1,5,-4]]){
    const light=new THREE.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);
  }
  // Local softbox environment for glossy eyes and broad, quiet fur highlights.
  const studio=new THREE.Scene();studio.background=new THREE.Color('#8c8071');const panels=[];
  for(const [x,y,z,w,h]of [[-4,6,4,3,5],[4,4,3,2,4],[0,7,-2,5,3]]){
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:'#fff4dd',side:THREE.DoubleSide}));panel.position.set(x,y,z);panel.lookAt(0,2,0);studio.add(panel);panels.push(panel);
  }
  const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(studio,0,.1,30);scene.environment=environment.texture;scene.environmentIntensity=.40;pmrem.dispose();
  for(const panel of panels){panel.geometry.dispose();panel.material.dispose();}
  model=createSloth();scene.add(model.root);
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const context=shadowCanvas.getContext('2d'),gradient=context.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(40,42,25,.25)');gradient.addColorStop(1,'rgba(40,42,25,0)');context.fillStyle=gradient;context.fillRect(0,0,128,128);
  const texture=new THREE.CanvasTexture(shadowCanvas);shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.85),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;scene.add(shadow);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;if(raf)cancelAnimationFrame(raf);raf=0;status.textContent='WebGL interrotto. Attendi il ripristino o ricarica la pagina.';status.classList.add('error');});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;previous=performance.now();status.textContent='Contesto 3D ripristinato.';status.classList.remove('error');schedule();});
  observer=new ResizeObserver(resize);observer.observe(host);
  view('front');resize();selectClip(selected.id);
  status.textContent='Ricostruzione 3D da riferimento · trascina per ruotare';
  addEventListener('pagehide',()=>{dead=true;if(raf)cancelAnimationFrame(raf);observer.disconnect();controls.dispose();model.dispose();environment.dispose();texture.dispose();shadow.geometry.dispose();shadow.material.dispose();renderer.dispose();});
  window.SlowlyStudio={clips,selectClip,seek(seconds){if(!Number.isFinite(seconds))throw new RangeError('Invalid time');time=Math.max(0,Math.min(selected.duration,seconds));setPlaying(false);draw();updateTime();},snapshot:state,model,renderer,manifest,exportImage};
  document.documentElement.dataset.slowlyReady='true';
}
for(const [i,clip]of clips.entries()){
  const button=document.createElement('button');button.className='clip-button';button.dataset.clip=clip.id;button.setAttribute('aria-current','false');
  const number=document.createElement('span');number.className='number';number.textContent=String(i+1).padStart(2,'0');
  const label=document.createElement('span'),name=document.createElement('strong'),detail=document.createElement('small');name.textContent=clip.name;detail.textContent=clip.id+' · '+(clip.loop?'loop':clip.duration+' s');label.append(name,detail);button.append(number,label);button.onclick=()=>{if(!exporting)selectClip(clip.id);};$('clips').append(button);
}
$('play').onclick=()=>{if(!exporting)setPlaying(!playing);};$('restart').onclick=()=>{if(!exporting){time=0;setPlaying(true);}};
$('timeline').oninput=()=>{if(exporting)return;time=Number($('timeline').value)/1000*selected.duration;setPlaying(false);updateTime();};
$('repeat').onchange=()=>{repeat=$('repeat').checked;schedule();};$('speed').onchange=()=>{speed=Number($('speed').value);previous=performance.now();};
$('intensity').oninput=()=>{intensity=Number($('intensity').value);schedule();};$('reduced').checked=reduced;$('reduced').onchange=()=>{reduced=$('reduced').checked;schedule();};
$('desktop').onchange=()=>{$('stage').classList.toggle('desktop',$('desktop').checked);$('bubble').hidden=!$('desktop').checked;resize();};
$('demoSnooze').onclick=()=>{selectClip('impatient');notify('Simulazione del rinvio: nessun timer di sistema è stato avviato.');};
$('demoStart').onclick=()=>{selectClip('eye_rest');notify('Anteprima del gesto occhi. Il conto alla rovescia della pausa è gestito dall’app Windows Slowly.');};
for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>{if(!exporting)view(button.dataset.view);};$('resetCamera').onclick=()=>{if(!exporting)view('front');};
$('exportManifest').onclick=()=>download(new Blob([JSON.stringify(manifest(),null,2)],{type:'application/json'}),'slowly-animation-manifest.json');
$('exportFrame').onclick=()=>exportImage().catch(e=>notify('Esportazione non riuscita: '+e.message));$('exportAtlas').onclick=()=>exportImage(true).catch(e=>notify('Esportazione non riuscita: '+e.message));
document.addEventListener('visibilitychange',()=>{previous=performance.now();if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;}else schedule();});
try{setup();}catch(error){status.textContent='Impossibile avviare il 3D: '+error.message+'. Apri la pagina con AVVIA.cmd e un browser con WebGL.';status.classList.add('error');console.error(error);}
