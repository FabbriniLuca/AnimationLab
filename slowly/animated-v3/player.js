import * as THREE from '../../vendor/three-0.180.0/build/three.module.js';
import {GLTFLoader} from '../../vendor/three-0.180.0/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from '../../vendor/three-0.180.0/examples/jsm/controls/OrbitControls.js';
const $=id=>document.getElementById(id),names={idle:'Respiro e occhi',walk:'Camminata',appear:'Comparsa',wave:'Saluto',eye_rest:'Riposo degli occhi',stretch:'Stretching',drink:'Un sorso',sleep:'Sonno',celebrate:'Pausa completata',disappear:'Scomparsa',impatient:'Pausa rimandata',read:'Legge un libro',read_enter:'Apre il libro',read_exit:'Ripone il libro',typing:'Scrive al portatile',typing_enter:'Apre il portatile',typing_exit:'Chiude il portatile',look_around:'Si guarda intorno'};
let manifest,clip,time=0,playing=true,previous=performance.now(),mode='sequence',renderer,scene,camera,controls,mixer,asset,action,dead=false,raf;
async function init3d(){
 if(renderer)return;
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.setPixelRatio(Math.min(devicePixelRatio,2));$('viewer').append(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(32,1,.1,50);camera.position.set(0,2.4,10);controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,2.4,0);controls.enablePan=false;controls.update();scene.add(new THREE.HemisphereLight(0xfff0d6,0xa18f73,2.6));
 for(const [power,x,y,z] of [[3,-4,6,5],[1.1,4,3,3],[1.8,1,5,-3]]){const l=new THREE.DirectionalLight(0xfff0dd,power);l.position.set(x,y,z);scene.add(l);}
 asset=await new GLTFLoader().loadAsync('./slowly-companion-v3.glb');scene.add(asset.scene);mixer=new THREE.AnimationMixer(asset.scene);setAction();
}
function setAction(){if(!mixer)return;action?.stop();const native=asset.animations.find(c=>c.name===clip.id);if(!native)throw new Error('Clip mancante: '+clip.id);action=mixer.clipAction(native);action.setLoop(clip.loop?THREE.LoopRepeat:THREE.LoopOnce,clip.loop?Infinity:1);action.clampWhenFinished=true;action.play();}
function select(id){clip=manifest.clips.find(c=>c.id===id);time=0;playing=true;previous=performance.now();$('play').textContent='Pausa';for(const b of $('clips').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));$('clipLabel').textContent=names[id]+' · '+clip.durationSeconds+' s'+(clip.loop?' · loop':'');setAction();draw();}
function draw(){
 const frame=Math.min(clip.frames-1,Math.floor(time*manifest.fps));const path=clip.directory+'/'+String(frame).padStart(4,'0')+'.png';if($('render').getAttribute('src')!==path)$('render').src=path;
 $('time').value=String(time/clip.durationSeconds*1000);$('seconds').value=time.toFixed(1)+' s';
 if(mode==='three'&&mixer){action.enabled=true;action.paused=false;action.time=Math.min(time,action.getClip().duration);mixer.update(0);const host=$('viewer');const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
}
function tick(now){if(dead)return;const delta=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;
 if(playing&&!document.hidden){time+=delta;if(time>=clip.durationSeconds){if(clip.loop)time%=clip.durationSeconds;else{time=clip.durationSeconds;playing=false;$('play').textContent='Riproduci';}}}draw();raf=requestAnimationFrame(tick);}
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pausa':'Riproduci';};$('restart').onclick=()=>select(clip.id);
$('time').oninput=()=>{time=Number($('time').value)/1000*clip.durationSeconds;playing=false;$('play').textContent='Riproduci';draw();};
$('sequence').onclick=()=>{mode='sequence';$('render').hidden=false;$('viewer').hidden=true;$('sequence').setAttribute('aria-pressed','true');$('three').setAttribute('aria-pressed','false');};
$('three').onclick=async()=>{try{mode='three';$('render').hidden=true;$('viewer').hidden=false;await init3d();$('sequence').setAttribute('aria-pressed','false');$('three').setAttribute('aria-pressed','true');$('status').textContent='Trascina per ruotare. Le clip sono native nel GLB; le luci del browser possono differire dai fotogrammi del desktop.';document.documentElement.dataset.nativeReady='true';}catch(e){$('status').textContent='3D non disponibile: '+e.message;}};
addEventListener('pagehide',()=>{dead=true;cancelAnimationFrame(raf);controls?.dispose();renderer?.dispose();});
try{
 manifest=await fetch('./animation-manifest.json').then(r=>r.json());
 for(const c of manifest.clips){const b=document.createElement('button');b.textContent=names[c.id];b.dataset.id=c.id;b.onclick=()=>select(c.id);$('clips').append(b);}
 select('idle');$('status').textContent='Fotogrammi trasparenti del modello attuale · 12 fps · nessuna connessione esterna.';document.documentElement.dataset.ready='true';raf=requestAnimationFrame(tick);
 window.SlowlyAnimated={select,seek(seconds){time=Math.min(clip.durationSeconds,Math.max(0,seconds));playing=false;draw();},get clips(){return manifest.clips;},get native(){return asset;}};
}catch(e){$('status').textContent='Caricamento non riuscito: '+e.message;}
