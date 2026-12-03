import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from './vendor/three-0.180.0/build/three.module.js';
import {GLTFLoader} from './vendor/three-0.180.0/examples/jsm/loaders/GLTFLoader.js';
import {sampleMotion,createRig,supportsClip,supportedClips,durations} from './animations3d.js';
import {solveArm} from './arms3d.js';
const raw=fs.readFileSync(new URL('./models/ohana-neutral.glb',import.meta.url));
const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
const model=gltf.scene.clone(true),rig=createRig(model),get=n=>model.getObjectByName(n),tests=[];
function test(name,f){try{f();tests.push({name,result:'PASS'});}catch(e){tests.push({name,result:'FAIL',error:e.stack});}}
function center(o){o.geometry.computeBoundingBox();return o.localToWorld(o.geometry.boundingBox.getCenter(new THREE.Vector3()));}
function near(a,b,eps=1e-6){assert(a.distanceTo(b)<eps,`${a.toArray()} / ${b.toArray()}`);}
test('Only implemented clips are advertised',()=>{for(let id of ['idle','blink','greet'])assert(supportsClip(id));assert(!supportsClip('count-1'));assert.equal(supportedClips.length,36);});
test('All samples finite, both variants and full intensity range',()=>{for(let clip of supportedClips)for(let variant of ['a','b'])for(let intensity of [0,1,1.5])for(let i=0;i<=24;i++){let p=sampleMotion({clip,time:durations[clip]*i/24,variant,intensity});const finite=x=>typeof x==='number'?Number.isFinite(x):Array.isArray(x)?x.every(finite):x&&typeof x==='object'?Object.values(x).every(finite):true;assert(finite(p));rig.apply({clip,time:durations[clip]*i/24,variant,intensity});model.updateMatrixWorld(true);assert(new THREE.Box3().setFromObject(model).min.toArray().every(Number.isFinite));}});
test('Blink contracts around each eye center and reopens without moving the face',()=>{rig.apply({neutral:true});model.updateMatrixWorld(true);let eye=get('GEO_Eye_R'),base=center(eye),screen=get('GEO_Screen_Glass').matrixWorld.clone();rig.apply({clip:'blink',time:1.08});model.updateMatrixWorld(true);near(center(eye),base);assert(eye.scale.y<.1);assert(screen.equals(get('GEO_Screen_Glass').matrixWorld));rig.apply({clip:'blink',time:2.4});assert.equal(eye.scale.y,1);});
test('Greeting moves the hand and wrist together and returns to neutral',()=>{rig.apply({neutral:true});model.updateMatrixWorld(true);let hand=get('CTRL_Hand_R'),wrist=get('GEO_Wrist_R'),base=hand.quaternion.clone(),relative=wrist.matrix.clone();assert.equal(wrist.parent,hand);rig.apply({clip:'greet',time:1});model.updateMatrixWorld(true);assert(hand.quaternion.angleTo(base)>1);assert(relative.equals(wrist.matrix));rig.apply({clip:'greet',time:2.4});assert(hand.quaternion.angleTo(base)<1e-6);});
test('Scrubbing is deterministic and paused poses do not accumulate changes',()=>{rig.apply({clip:'greet',time:.8});model.updateMatrixWorld(true);let q=get('CTRL_Hand_R').quaternion.clone();assert.equal(rig.apply({clip:'greet',time:.8}),false);rig.apply({clip:'greet',time:1.4});rig.apply({clip:'greet',time:.8});assert(get('CTRL_Hand_R').quaternion.angleTo(q)<1e-6);});
test('Reduced motion stays static and unsupported clips reset all channels',()=>{for(let clip of ['idle','blink','greet'])assert.deepEqual(sampleMotion({clip,time:.2,reduced:true}),sampleMotion({clip,time:1.8,reduced:true}));rig.apply({clip:'greet',time:1});rig.apply({clip:'count-1',time:1});assert(get('CTRL_Hand_R').quaternion.angleTo(new THREE.Quaternion())<1e-6);});
test('Instances share geometry without sharing animated transforms',()=>{let b=gltf.scene.clone(true),rigB=createRig(b);rigB.apply({neutral:true});rig.apply({clip:'greet',time:1});assert(b.getObjectByName('CTRL_Hand_R').quaternion.angleTo(get('CTRL_Hand_R').quaternion)>1);assert.equal(b.getObjectByName('GEO_Eye_R').geometry,get('GEO_Eye_R').geometry);});
test('Phone pickup holds and putting away clears phone and all targeted hands',()=>{let pick=sampleMotion({clip:'phone-pick',time:3.2}),away=sampleMotion({clip:'phone-away',time:2.6});assert(pick.phone);assert.deepEqual(pick.phone.position,sampleMotion({clip:'phone-answer',time:0}).phone.position);assert.equal(away.phone,null);assert(away.targets.every(x=>x===null));});
test('Phone screen normal points toward Ohana in pickup, call and messaging',()=>{for(let clip of ['phone-pick','phone-answer','phone-type']){rig.apply({clip,time:durations[clip]*.65});model.updateMatrixWorld(true);const phone=rig.props.phone,normal=new THREE.Vector3(0,0,1).transformDirection(phone.matrixWorld),toward=model.localToWorld(new THREE.Vector3(0,2.22,1.10)).sub(phone.getWorldPosition(new THREE.Vector3())).normalize();assert(normal.dot(toward)>(clip==='phone-pick'?.75:.99));}});
test('Laptop screen faces Ohana and chair, sofa, desk are distinct',()=>{for(let kind of ['chair','sofa','desk']){rig.apply({clip:'type-'+kind,time:1});model.updateMatrixWorld(true);const lid=rig.props.lid,normal=new THREE.Vector3(0,0,1).transformDirection(lid.matrixWorld),toward=model.localToWorld(new THREE.Vector3(0,2.22,1.10)).sub(lid.getWorldPosition(new THREE.Vector3())).normalize();assert(normal.dot(toward)>.6);assert(rig.props.laptop.visible);assert.equal(rig.props.sofa.visible,kind==='sofa');assert.equal(rig.props.desk.visible,kind==='desk');}});
test('Switching props, neutral and unsupported clips leaves no stale scenery',()=>{for(let clip of ['type-sofa','phone-type','type-desk','phone-answer','count-1'])rig.apply({clip,time:1});assert(!rig.props.phone.visible&&!rig.props.laptop.visible&&!rig.props.desk.visible&&!rig.props.sofa.visible);rig.apply({clip:'phone-type',time:1});rig.apply({neutral:true});assert(!rig.props.phone.visible);});
test('All reduced gestures are time independent and masks hide props and arm connections',()=>{for(let clip of supportedClips)assert.deepEqual(sampleMotion({clip,time:.2,reduced:true}),sampleMotion({clip,time:durations[clip]*.8,reduced:true}));rig.apply({clip:'phone-type',time:1,parts:{connections:false},layers:{phone:false}});assert(!rig.props.phone.visible&&!rig.props.arms.visible);});
test('Jump lifts the feet with the body, walking alternates feet, speech has a real changing mouth',()=>{assert(sampleMotion({clip:'jump',time:1}).rootY>0);let walk=sampleMotion({clip:'walk',time:.5});assert.notEqual(walk.footLift[0],walk.footLift[1]);rig.apply({clip:'speak',time:1});assert(model.getObjectByName('Semantic_Voice_Mouth').visible);rig.apply({clip:'speak',time:1,audioLevel:0});assert(!model.getObjectByName('Semantic_Voice_Mouth').visible);rig.apply({clip:'speak',time:1,playing:false});assert(!model.getObjectByName('Semantic_Voice_Mouth').visible);});
test('Disposal releases runtime prop geometry without disposing shared mascot geometry',()=>{let fresh=gltf.scene.clone(true),owned=createRig(fresh),disposed=0,assetDisposed=0;const geometry=new Set();owned.props.root.traverse(o=>{if(o.geometry)geometry.add(o.geometry);});for(const g of geometry)g.addEventListener('dispose',()=>disposed++);fresh.getObjectByName('GEO_Eye_R').geometry.addEventListener('dispose',()=>assetDisposed++);owned.dispose();assert.equal(disposed,geometry.size);assert.equal(assetDisposed,0);assert.equal(owned.props.root.parent,null);});
test('A model with no semantic hands or face does not invent arms, devices or a mouth',()=>{const minimal=new THREE.Group(),rig=createRig(minimal);for(const clip of ['phone-type','phone-answer','type-chair','speak']){rig.apply({clip,time:1});assert(!rig.props.phone.visible&&!rig.props.laptop.visible&&!rig.props.arms.visible);}assert(!minimal.getObjectByName('Semantic_Voice_Mouth'));rig.dispose();});
test('Plush arms keep fixed bone lengths and unit mesh scale across all gestures',()=>{const distance=(a,b)=>new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b));for(const clip of supportedClips)for(const variant of ['a','b'])for(let i=0;i<=20;i++){rig.apply({clip,variant,time:durations[clip]*i/20,intensity:1.5});if(!rig.props.arms.visible)continue;for(const solution of rig.props.arms.userData.joints){if(!solution)continue;assert(Math.abs(distance(solution.shoulder,solution.elbow)-.49)<1e-6);assert(Math.abs(distance(solution.elbow,solution.wrist)-.49)<1e-6);assert(distance(solution.shoulder,solution.wrist)<=.940001);}rig.props.arms.traverse(o=>{if(o.isMesh)assert.deepEqual(o.scale.toArray(),[1,1,1]);});}});
test('Phone and laptop hand targets remain within the new short arm reach',()=>{for(const clip of supportedClips.filter(id=>id.startsWith('phone-')||id.startsWith('type-')))for(let i=0;i<=40;i++){const options={clip,time:durations[clip]*i/40},requested=sampleMotion(options);rig.apply(options);if(!rig.props.arms.visible)continue;for(let side=0;side<2;side++){const solution=rig.props.arms.userData.joints[side];if(solution&&requested.targets[side])assert(new THREE.Vector3(...solution.wrist).distanceTo(new THREE.Vector3(...requested.targets[side]))<1e-6);}}});
test('Phone pickup and put-away use one fixed shoulder, a rigid grip and monotone paths',()=>{for(const clip of ['phone-pick','phone-away']){let previous=null;for(let i=0;i<=100;i++){const pose=sampleMotion({clip,time:durations[clip]*i/100}),hand=pose.targets[1]||[1.73,1.15,.15];assert.equal(pose.targets[0],null);if(pose.targets[1])assert.deepEqual(pose.armAnchors[1],[1.42,1.42,.30]);if(pose.phone){const offset=pose.phone.position.map((v,j)=>v-hand[j]);near(new THREE.Vector3(...offset),new THREE.Vector3(-.06,.26,-.05));const direction=new THREE.Vector3(...pose.phone.look).sub(new THREE.Vector3(...pose.phone.position));near(direction,new THREE.Vector3(-1,.02,.08));}if(previous){const sign=clip==='phone-pick'?1:-1;assert((hand[1]-previous[1])*sign>=-1e-6);assert((hand[2]-previous[2])*sign>=-1e-6);}previous=hand;}}});
test('Computer typing has visible alternating wrist and elbow travel in all three seats',()=>{for(const clip of ['type-chair','type-sofa','type-desk']){assert.deepEqual(sampleMotion({clip,time:.2,intensity:0}).targets,sampleMotion({clip,time:1.2,intensity:0}).targets);const wrists=[[],[]],elbows=[[],[]];for(let i=0;i<=80;i++){const options={clip,time:durations[clip]*i/80};rig.apply(options);for(let side=0;side<2;side++){const arm=rig.props.arms.userData.joints[side];wrists[side].push(arm.wrist[1]);elbows[side].push(arm.elbow[1]);}}for(let side=0;side<2;side++){assert(Math.max(...wrists[side])-Math.min(...wrists[side])>.13);assert(Math.max(...elbows[side])-Math.min(...elbows[side])>.025);}}});
test('Phone elbows follow a continuous bend without flipping during pickup and put-away',()=>{for(const clip of ['phone-pick','phone-away']){let previous=null;for(let i=0;i<1000;i++){rig.apply({clip,time:durations[clip]*i/1000});const arm=rig.props.arms.userData.joints?.[1];if(arm){const elbow=new THREE.Vector3(...arm.elbow);if(previous)assert(elbow.distanceTo(previous)<.02);previous=elbow;}}}});
const newClips = ['curious','thumb','excited','error','recover','long-wait','appear'];
const revisedClips = [
 'greet','think','present','point-down','clap','phone-pick','phone-answer',
 'phone-away','type-desk','jump',...newClips,
];
test('New procedural clips match the catalog duration and loop flags',()=>{
 const catalog=JSON.parse(fs.readFileSync(new URL('./catalogo-animazioni.json',import.meta.url)));
 const capabilities=JSON.parse(fs.readFileSync(new URL('./animation-capabilities.json',import.meta.url)));
 for(const clip of newClips){
  const entry=catalog.clips.find(item=>item.id===clip);
  assert.equal(durations[clip],entry.duration);
  assert.equal(capabilities.loopClips.includes(clip),entry.loop);
  if(entry.loop){
   const start=sampleMotion({clip,time:0}),end=sampleMotion({clip,time:durations[clip]});
   assert(Math.abs(start.bodyY-end.bodyY)<1e-8);
   assert.deepEqual(start.targets,end.targets);
   assert.equal(start.gazeX,end.gazeX);
  }
  for(let f=0;f<=24;f++){
   const pose=sampleMotion({clip,time:durations[clip]*f/24});
   if(clip!=='excited')assert.equal(pose.rootY,0);
   assert.deepEqual(pose.footLift,[0,0]);
  }
 }
 assert(sampleMotion({clip:'excited',time:.7}).rootY>0);
 assert(sampleMotion({clip:'appear',time:0}).entryScale<1);
 assert.equal(sampleMotion({clip:'appear',time:1.5}).entryScale,1);
});
test('Revised gestures never flip the elbow through the pole during consecutive samples',()=>{
 for(const clip of revisedClips)for(const variant of ['a','b'])for(const intensity of [.5,1,1.5]){
  let previous=[null,null];
  for(let f=0;f<=240;f++){
   const pose=sampleMotion({clip,variant,intensity,time:durations[clip]*f/240});
   for(let side=0;side<2;side++){
    const current=solveArm(pose.targets[side],side,pose.armBlend[side],pose.armAnchors[side]);
    if(previous[side]&&current){
     const delta=new THREE.Vector3(...current.elbow).distanceTo(previous[side]);
     assert(delta<.13,`${clip} frame ${f}: elbow delta ${delta}`);
    }
    previous[side]=current?new THREE.Vector3(...current.elbow):null;
   }
  }
 }
});
test('Sampled palm vertices clear the shipped body and face during the revised clips',()=>{
 const body=get('CTRL_Body'),ray=new THREE.Raycaster();
 const palms=['L','R'].map(side=>get('GEO_Hand_'+side));
 for(const clip of revisedClips)for(let f=0;f<=12;f++){
  rig.apply({clip,time:durations[clip]*f/12});
  model.updateMatrixWorld(true);
  for(const palm of palms){
   const positions=palm.geometry.getAttribute('position');
   for(let i=0;i<positions.count;i+=Math.max(1,Math.floor(positions.count/16))){
    const point=palm.localToWorld(new THREE.Vector3().fromBufferAttribute(positions,i));
    const direction=new THREE.Vector3(point.x,0,point.z).normalize();
    ray.set(point.clone().addScaledVector(direction,4),direction.negate());
    const hit=ray.intersectObject(body,true)[0];
    assert(!hit||hit.distance>=3.99,`${clip} frame ${f}: palm penetration ${4-hit.distance}`);
   }
  }
 }
});
test('One costume follows the body and can be removed in the same frame',()=>{
 const body=get('CTRL_Body');
 for(const id of ['scarf','hat','santa']){
  rig.apply({clip:'greet',time:1,costume:id});
  assert.equal(rig.props.costumes[id].parent,body);
  assert.deepEqual(Object.entries(rig.props.costumes).filter(([,object])=>object.visible).map(([name])=>name),[id]);
 }
 rig.apply({clip:'greet',time:1});
 assert(Object.values(rig.props.costumes).every(object=>!object.visible));
});
test('Costumes clear both hands, articulated arms and the face in sampled approved clips',()=>{
 const approved=['idle','blink','look-left','look-right','greet','listen','nod','think','speak','interrupt',
  'point-down','present','jump','clap','satisfied','puzzled','phone-pick','phone-answer','phone-away',
  'type-desk','curious','thumb','excited','error','recover','long-wait','appear'];
 const face=get('GEO_Screen_Bezel');
 const palms=['L','R'].map(side=>get('GEO_Hand_'+side));
 const shell=[];
 get('CTRL_Body').traverse(node=>{if(node.isMesh&&node.name.startsWith('GEO_Shell_Continuous_Geometry'))shell.push(node);});
 const meshes=object=>{const result=[];object.traverseVisible(node=>{if(node.isMesh)result.push(node);});return result;};
 const ray=new THREE.Raycaster(),direction=new THREE.Vector3(.17,.18,1).normalize();
 function clear(source,target,label){
  const bounds=new THREE.Box3().setFromObject(target);
  if(!bounds.intersectsBox(new THREE.Box3().setFromObject(source)))return;
  const vertices=source.geometry.getAttribute('position');
  for(let i=0;i<vertices.count;i+=Math.max(1,Math.floor(vertices.count/36))){
   const point=source.localToWorld(new THREE.Vector3().fromBufferAttribute(vertices,i));
   if(!bounds.containsPoint(point))continue;
   ray.set(point.clone().addScaledVector(direction,-5),direction);
   const contacts=ray.intersectObject(target,false);
   ray.set(point.clone().addScaledVector(direction,5),direction.clone().negate());
   const back=ray.intersectObject(target,false);
   assert(!(contacts[0]?.distance<4.96&&back[0]?.distance<4.96),`${label} ${source.geometry.type} ${point.toArray()} ${contacts[0]?.distance} ${back[0]?.distance}`);
  }
 }
 for(const [id,costume]of Object.entries(rig.props.costumes)){
  for(const clip of approved)for(let f=0;f<=12;f++){
   rig.apply({clip,time:durations[clip]*f/12,costume:id,intensity:1.5,variant:'b'});
   model.updateMatrixWorld(true);
   // The collar and hats are rigid relative to their shell parent.
   const obstacles=[face,...palms,...meshes(rig.props.arms)];
   if(clip==='idle'&&f===0)obstacles.push(...shell);
   for(const clothing of meshes(costume)){
    for(const obstacle of obstacles){
     clear(clothing,obstacle,`${id} / ${clip} /${f} / ${obstacle.name}`);
    }
   }
  }
 }
});
test('Hat brims stay within 0.12 of the head during idle, nod and phone-answer',()=>{
 const body=get('CTRL_Body'),shell=[],ray=new THREE.Raycaster();
 body.traverse(node=>{
  if(node.isMesh&&node.name.startsWith('GEO_Shell_Continuous_Geometry'))shell.push(node);
 });
 const up=new THREE.Vector3(0,1,0);
 const maxGap=.12;
 for(const [id,geometry] of [['hat','LatheGeometry'],['santa','TorusGeometry']]){
  const brim=rig.props.costumes[id].children.find(mesh=>mesh.geometry?.type===geometry);
  assert(brim,`Missing ${id} brim mesh (${geometry})`);
  const positions=brim.geometry.getAttribute('position');
  // Lowest ring of the lathe is its outer edge. On the horizontal torus
  // the mesh's positive Z axis becomes the downward direction.
  const height=id==='hat' ? i=>positions.getY(i) : i=>-positions.getZ(i);
  const bottom=Math.min(...Array.from({length:positions.count},(_,i)=>height(i)));
  for(const clip of ['idle','nod','phone-answer'])for(let frame=0;frame<=8;frame++){
   rig.apply({clip,time:durations[clip]*frame/8,costume:id});
   model.updateMatrixWorld(true);
   const direction=up.clone().transformDirection(body.matrixWorld);
   let nearest=null;
   for(let i=0;i<positions.count;i++){
    if(height(i)>bottom+1e-5)continue;
    const point=brim.localToWorld(new THREE.Vector3().fromBufferAttribute(positions,i));
    const offset=2;
    ray.set(point.clone().addScaledVector(direction,offset),direction.clone().negate());
    const contact=ray.intersectObjects(shell,false)[0];
    if(!contact)continue;
    const gap=contact.distance-offset;
    if(!nearest||Math.abs(gap)<Math.abs(nearest.gap))nearest={gap,point};
   }
   assert(nearest&&Math.abs(nearest.gap)<maxGap,
    `${id} / ${clip} frame ${frame}: closest vertical gap ${nearest?.gap} at ${nearest?.point.toArray()}`);
  }
 }
});
const report={environment:'Node + actual shipped GLB and Three.js geometry; not a GPU/browser test',tests,passed:tests.filter(t=>t.result==='PASS').length,failed:tests.filter(t=>t.result==='FAIL').length};fs.writeFileSync(new URL('./verification-animations3d.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));process.exitCode=report.failed?1:0;
