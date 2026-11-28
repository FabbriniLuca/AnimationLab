import * as THREE from '../../vendor/three-0.180.0/build/three.module.js';
import {OrbitControls} from '../../vendor/three-0.180.0/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from '../../vendor/three-0.180.0/examples/jsm/loaders/GLTFLoader.js';

const $=id=>document.getElementById(id);
let renderer,scene,camera,controls,observer,asset,environment,loading;
let current='front',raf=0,dead=false;
function schedule(){if(!raf&&!dead&&!document.hidden&&current==='model')raf=requestAnimationFrame(()=>{raf=0;renderer?.render(scene,camera);});}
function resize(){if(!renderer)return;const w=$('viewer').clientWidth,h=$('viewer').clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h);const aspect=w/h,half=2.78/Math.min(1,aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();schedule();}
async function loadModel(){
 if(loading)return loading;
 loading=(async()=>{
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  renderer.domElement.setAttribute('aria-label','Nuovo modello Slowly 3D, trascina per ruotarlo');$('viewer').append(renderer.domElement);
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-2.78,2.78,2.78,-2.78,.1,50);camera.position.set(0,2.37,10);
  controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,2.37,0);controls.enablePan=false;controls.enableDamping=false;controls.minZoom=.7;controls.maxZoom=1.8;controls.update();controls.addEventListener('change',schedule);
  scene.add(new THREE.HemisphereLight(0xfff5e5,0xa9997e,1.6));
  for(const [color,power,x,y,z]of [[0xffecd2,2.7,-3.5,6.5,4.5],[0xf1f5ff,.9,3.5,4.2,2],[0xffe2b8,1.6,2.5,6,-2]]){const light=new THREE.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);}
  const studio=new THREE.Scene();studio.background=new THREE.Color('#928b7a');const panels=[];
  for(const [x,y,z,w,h]of [[-3,6,4,2,3],[4,4,3,2,4],[2,6,-2,3,3]]){const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:'#fff5df',side:THREE.DoubleSide}));panel.position.set(x,y,z);panel.lookAt(0,2.4,0);studio.add(panel);panels.push(panel);}
  const pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(studio,0,.1,30);scene.environment=environment.texture;scene.environmentIntensity=.25;pmrem.dispose();for(const panel of panels){panel.geometry.dispose();panel.material.dispose();}
  asset=await new GLTFLoader().loadAsync('./slowly-soft-v2.glb');scene.add(asset.scene);
  observer=new ResizeObserver(resize);observer.observe($('viewer'));resize();
  $('status').textContent='Trascina per ruotare e usa la rotella per lo zoom. La posa è statica; luci e riflessi possono differire dalle immagini renderizzate.';
  document.documentElement.dataset.modelReady='true';schedule();return asset;
 })();
 return loading;
}
async function mode(value){
 current=value;for(const button of document.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===value));
 $('render').hidden=value==='model';$('viewer').hidden=value!=='model';
 $('viewLabel').textContent=value==='model'?'Modello 3D reale · posa statica':value==='quarter'?'Proposta statica · vista tre quarti':'Proposta statica · vista frontale';
 if(value==='model'){
  $('status').textContent='Caricamento del nuovo modello…';
  try{await loadModel();resize();schedule();}catch(error){$('status').textContent='Il 3D non è disponibile: '+error.message+'. Le immagini Frontale e Tre quarti restano consultabili.';}
 }else{$('render').src=value+'.png';$('status').textContent='Questa è una proposta dell’aspetto: il personaggio è volutamente fermo.';}
}
for(const button of document.querySelectorAll('[data-mode]'))button.onclick=()=>mode(button.dataset.mode);
document.addEventListener('visibilitychange',schedule);
addEventListener('pagehide',()=>{dead=true;if(raf)cancelAnimationFrame(raf);observer?.disconnect();controls?.dispose();environment?.dispose();if(asset){const resources=new Set();asset.scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])resources.add(m);});for(const resource of resources)resource.dispose();}renderer?.dispose();});
window.SlowlyReview={mode,get model(){return asset?.scene;},get renderer(){return renderer;}};
