import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import * as THREE from '../vendor/three-0.180.0/build/three.module.js';
import {clips,samplePose} from './sloth-clips.js';
import {createSloth} from './sloth-model.js';

const tests=[];
function test(name,run){try{run();tests.push({name,result:'PASS'});}catch(e){tests.push({name,result:'FAIL',error:e.stack});}}
const model=createSloth();
test('All eleven requested clip IDs and timings',()=>{
 assert.deepEqual(clips.map(c=>c.id),['idle','walk','appear','wave','eye_rest','stretch','drink','sleep','celebrate','disappear','impatient']);
 for(const [id,duration]of Object.entries({appear:2,wave:2,eye_rest:3,stretch:4,drink:4,celebrate:2,disappear:2,impatient:3}))assert.equal(clips.find(c=>c.id===id).duration,duration);
 assert.deepEqual(clips.filter(c=>c.loop).map(c=>c.id),['idle','walk','sleep']);
});
test('All poses and actual mesh vertices remain finite over 101 samples per clip',()=>{
 for(const clip of clips)for(let i=0;i<=100;i++){
  const p=samplePose(clip.id,clip.duration*i/100,{loop:false});assert(Object.values(p).every(Number.isFinite));model.apply(p);
  model.root.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite));if(o.isMesh)for(const value of o.geometry.attributes.position.array)assert(Number.isFinite(value));});
 }
});
test('Absolute seeking is independent of previous animation',()=>{
 const original=samplePose('drink',2,{loop:false});model.apply(original);const expected=model.arms[1].hand.matrixWorld.toArray();
 for(const c of clips)model.apply(samplePose(c.id,c.duration*.72,{loop:false}));
 model.apply(samplePose('drink',2,{loop:false}));assert.deepEqual(model.arms[1].hand.matrixWorld.toArray(),expected);
});
test('All loop endpoints are continuous',()=>{
 for(const c of clips.filter(c=>c.loop)){
  const a=samplePose(c.id,0,{loop:false}),b=samplePose(c.id,c.duration,{loop:false});
  for(const key of Object.keys(a))assert(Math.abs(a[key]-b[key])<1e-10,c.id+' '+key);
 }
});
test('Single clips clamp at their end; explicit repeat wraps',()=>{
 assert.deepEqual(samplePose('wave',20,{loop:false}),samplePose('wave',2,{loop:false}));
 assert.deepEqual(samplePose('wave',2.5,{loop:true}),samplePose('wave',.5,{loop:false}));
});
test('Reduced motion is independent of sampled time',()=>{
 for(const c of clips){const p=samplePose(c.id,0,{reduced:true});for(let i=1;i<=20;i++)assert.deepEqual(samplePose(c.id,c.duration*i/20,{reduced:true}),p);assert.equal(p.x,0);assert.equal(p.y,0);assert.equal(p.breath,0);}
});
test('Idle actually breathes and blinks while seated',()=>{assert.equal(samplePose('idle',0).seated,1);assert(samplePose('idle',1.5).eyes<.1);assert.notEqual(samplePose('idle',0).breath,samplePose('idle',1.5).breath);});
test('Walk alternates legs and moves root',()=>{const p=samplePose('walk',.5);assert(p.leftLeg*p.rightLeg<0);assert(Math.abs(p.x)>.2);});
test('Appear and disappear have opposite, bounded endpoints',()=>{assert(samplePose('appear',0).y<-4);assert(Math.abs(samplePose('appear',2,{loop:false}).y)<1e-10);assert(Math.abs(samplePose('disappear',0).y)<1e-10);assert(samplePose('disappear',2,{loop:false}).y<-4);});
test('Wave raises the right wrist',()=>{model.apply(samplePose('wave',1,{loop:false}));assert(model.arms[1].hand.getWorldPosition(new THREE.Vector3()).y>3);});
test('Eye rest brings both hands to eye level',()=>{model.apply(samplePose('eye_rest',1.5,{loop:false}));for(const a of model.arms)assert(a.hand.getWorldPosition(new THREE.Vector3()).y>3);assert(samplePose('eye_rest',1.5).eyes<.1);});
test('Cup follows the wrist, reaches the mouth and stays absent from other clips',()=>{
 model.apply(samplePose('drink',0,{loop:false}));const start=model.cup.position.clone();model.apply(samplePose('drink',2,{loop:false}));
 assert(model.cup.visible);assert(model.cup.position.distanceTo(start)>.5);assert(Math.abs(model.cup.position.x)<.45);assert(model.cup.position.y>2.4&&model.cup.position.y<2.9);
 for(const c of clips.filter(c=>c.id!=='drink')){model.apply(samplePose(c.id,c.duration*.5));assert.equal(model.cup.visible,false);}
});
test('Sleep keeps eyes shut; celebrate has a hop; impatient taps a foot',()=>{for(let t=0;t<6;t+=.2)assert(samplePose('sleep',t).eyes<.1);assert(samplePose('celebrate',1).y>.2);assert(samplePose('impatient',1).rightFoot>0);});
test('Zero intensity removes displacement; invalid inputs are rejected',()=>{for(const c of clips)assert.equal(samplePose(c.id,1,{intensity:0}).x,0);for(const t of [-1,NaN,Infinity])assert.throws(()=>samplePose('idle',t));assert.throws(()=>samplePose('missing',0));assert.throws(()=>samplePose('idle',0,{intensity:2}));});
test('Published reference files are valid PNGs',()=>{
 for(const file of ['sloth-approved.png','desktop-reference.png']){const buffer=fs.readFileSync(new URL('./references/'+file,import.meta.url));assert.equal(buffer.readUInt32BE(0),0x89504e47);}
});
test('All original repository blobs preserved except the additive entry link',()=>{
 const baseline=fs.readFileSync(new URL('./baseline-commit.txt',import.meta.url),'utf8').trim();
 const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
 const original=execFileSync('git',['ls-tree','-r','--name-only',baseline],{cwd:root,encoding:'utf8'}).trim().split('\n');
 // New entry link in index.html is the sole permitted change among pre-existing files.
 for(const file of original.filter(f=>f!=='index.html')){
  const expected=execFileSync('git',['rev-parse',baseline+':'+file],{cwd:root,encoding:'utf8'}).trim();
  const actual=execFileSync('git',['hash-object','--path='+file,file],{cwd:root,encoding:'utf8'}).trim();assert.equal(actual,expected,file);
 }
 const previous=execFileSync('git',['show',baseline+':index.html'],{cwd:root,encoding:'utf8'}).replace(/\r\n/g,'\n');
 const current=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<a href="slowly/" class="button">Slowly · bradipo 3D</a>','').replace(/\r\n/g,'\n');assert.equal(current,previous);
});
model.dispose();
const result={environment:'Node + actual Three.js geometry; browser tests reported separately',tests,passed:tests.filter(t=>t.result==='PASS').length,failed:tests.filter(t=>t.result==='FAIL').length};
console.log(JSON.stringify(result,null,2));process.exitCode=result.failed?1:0;
