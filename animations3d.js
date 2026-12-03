import * as T from './vendor/three-0.180.0/build/three.module.js';
import {createProps} from './props3d.js?v=0.9.0';
import {solveArm} from './arms3d.js?v=2.2.0';
// All times belong to the existing shared lab timeline. No RAF or timer here.
export const durations=Object.freeze({idle:4,blink:2.4,greet:2.4,'look-left':2,'look-right':2,listen:4,nod:1.3,think:3,speak:4,interrupt:1.2,'point-left':2,'point-right':2,'point-up':2,'point-down':2,present:2.5,walk:3,run:2.8,jump:2.4,bow:2,clap:2.2,satisfied:3,puzzled:3,'phone-pick':3.2,'phone-answer':4,'phone-away':2.6,'phone-type':4,'type-chair':4,'type-sofa':4.6,'type-desk':4,curious:2.6,thumb:2,excited:2.4,error:2.5,recover:2,'long-wait':5,appear:1.5});
export const supportedClips=Object.freeze(Object.keys(durations));
export const supportsClip=id=>Object.hasOwn(durations,id);
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const pulse=(t,a,b,c)=>t<a||t>c?0:t<b?smooth((t-a)/(b-a)):1-smooth((t-b)/(c-b));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// Neutral palm centers from the shipped model (phone keeps its grip marker).
const restHands=[[-1.758677,1.121274,.1866],[1.758677,1.121274,.1866]];
const phoneRest=[1.73,1.15,.15];
const ease=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10);};
const hold=(t,inStart,inEnd,outStart,outEnd)=>
 ease((t-inStart)/(inEnd-inStart))*(1-ease((t-outStart)/(outEnd-outStart)));
const cycle=(t,count)=>Math.sin(t*Math.PI*2*count);

export function sampleMotion({clip='idle',time=0,intensity=1,variant='a',reduced=false,neutral=false,audioLevel=null,playing=true}={}){
 const p={bodyY:0,bodyRoll:0,bodyPitch:0,bodyYaw:0,rootX:0,rootY:0,handRoll:0,leftRoll:0,handForward:0,wristPitch:[0,0],wristYaw:[0,0],wristRoll:[0,0],entryScale:1,blink:1,gazeX:0,gazeY:0,voice:0,footLift:[0,0],footForward:[0,0],targets:[null,null],armBlend:[0,0],armAnchors:[null,null],phone:null,laptop:null};
 if(neutral||!supportsClip(clip))return p;
 const strength=clamp(intensity,0,1.5),expressive=variant==='b'?1.15:1,duration=durations[clip];
 let t=clamp(time,0,duration);if(reduced)t=clip==='phone-away'?duration:clip==='phone-pick'?duration:duration*.5;
 const u=t/duration,e=hold(u,0,.24,.68,1),phase=t*Math.PI*2,wave=reduced?0:Math.sin(phase*2.2),swing=reduced?0:Math.sin(phase*1.8);
 const target=(side,position,amount=1,arc=0)=>{
  if(amount<=1e-6)return;
  p.targets[side]=mix(restHands[side],position,amount);
  p.targets[side][2]+=Math.sin(Math.PI*amount)*arc;
  p.armBlend[side]=amount;
 };
 const gesture=(side,position,amount,{pitch=0,yaw=0,roll=0,arc=.45}={})=>{
  target(side,position,amount,arc);
  p.wristPitch[side]=pitch*amount;
  p.wristYaw[side]=yaw*amount;
  p.wristRoll[side]=roll*amount;
 };

 if(clip==='idle'){p.bodyY=.018*Math.sin(u*Math.PI*2)*strength;p.bodyRoll=.008*Math.sin(u*Math.PI*2)*strength;p.blink=1-.94*pulse(t,2.65,2.78,2.94);}
 if(clip==='blink')p.blink=1-.94*pulse(t,.92,1.08,1.28);
 if(clip==='greet'){
  const raise=hold(u,.02,.28,.75,1),accent=reduced?0:cycle(u-.28,5)*hold(u,.24,.35,.63,.77);
  gesture(1,[1.46+.085*accent*expressive,2.01+.035*accent,1.34],raise*clamp(strength),
    {pitch:-.19,yaw:.10,roll:1.28+.18*accent,arc:.34});
  p.bodyRoll=-.025*raise*strength;
 }
 if(clip==='look-left'||clip==='look-right')p.gazeX=(clip==='look-left'?-.07:.07)*e;
 if(clip==='listen'){p.bodyPitch=.025*(.5+.5*Math.sin(phase/4))*strength;p.blink=1-.94*pulse(t,2.65,2.78,2.94);}
 if(clip==='nod'||clip==='satisfied'||clip==='interrupt')p.bodyPitch=.075*Math.sin(Math.PI*u*2)*e*strength;
 if(clip==='puzzled'){p.bodyRoll=.045*Math.sin(phase/3)*strength;p.gazeX=.04*Math.sin(phase/3);}
 if(clip==='think'){
  p.gazeX=.042*e;
  gesture(1,[.79,1.52,1.52],e*clamp(strength),{pitch:.36,yaw:-.15,roll:1.05,arc:.57});
  p.bodyRoll=-.026*e*strength;
 }
 if(clip==='speak'||clip==='phone-answer'){p.voice=!playing?0:audioLevel===null?(reduced?0:.25+.65*Math.abs(Math.sin(phase*2.6))):clamp(audioLevel);p.bodyPitch=.012*swing*strength;}
 if(clip.startsWith('point-')){const direction=clip.slice(6),side=direction==='left'?0:1,position={left:[-1.92,2.02,1.10],right:[1.92,2.02,1.10],up:[1.10,2.90,1.20],down:[1.14,1.02,1.46]}[direction];gesture(side,position,e*clamp(strength),{pitch:direction==='down'?-.42:.10,roll:side?.22:-.22,arc:.46});p.gazeX=direction==='left'?-.05:direction==='right'?.05:0;}
 if(clip==='present'){
  gesture(1,[1.52,1.72,1.52],e*clamp(strength),{pitch:.38,yaw:-.24,roll:1.24,arc:.33});
  p.bodyRoll=-.026*e*strength;
 }
 if(clip==='walk'||clip==='run'){const fast=clip==='run',step=reduced?0:Math.sin(phase*(fast?2.2:1.3)),amplitude=(fast?.10:.065)*e*strength;p.footLift=[Math.max(0,step)*amplitude,Math.max(0,-step)*amplitude];p.footForward=[step*.13*e,-step*.13*e];p.bodyY=Math.abs(step)*amplitude*.28;p.handRoll=-step*.17*e;p.leftRoll=-step*.17*e;p.rootX=Math.sin(Math.PI*u*2)*(fast?.22:.13)*strength;}
 if(clip==='jump'){
  const launch=hold(u,.10,.46,.51,.84),hands=hold(u,.03,.35,.65,.95);
  p.rootY=.33*launch*strength;
  p.bodyY=-.035*(pulse(u,0,.11,.24)+pulse(u,.77,.87,1))*strength;
  gesture(0,[-1.37,1.98,1.38],hands*clamp(strength),{roll:-.70,pitch:.20,arc:.33});
  gesture(1,[1.47,2.12,1.32],hands*clamp(strength),{roll:.87,pitch:.19,arc:.31});
 }
 if(clip==='bow')p.bodyPitch=.16*Math.sin(Math.PI*u)*strength;
 if(clip==='clap'){
  const together=hold(u,0,.25,.74,1),beat=x=>reduced?.5:.5-.5*cycle(x,4);
  gesture(0,[-.29-.14*beat(u-.015),1.43,1.53],together*clamp(strength),{roll:-.16,yaw:.08,arc:.60});
  gesture(1,[.29+.12*beat(u),1.48,1.53],together*clamp(strength),{roll:.12,yaw:-.08,arc:.60});
 }
 if(clip==='curious'){
  const interest=hold(u,0,.26,.70,1);
  p.gazeX=.034*interest;
  p.gazeY=.016*interest;
  p.bodyRoll=.054*interest*strength;
  gesture(0,[-1.51,1.62,1.44],interest*clamp(strength),{pitch:.28,roll:-.72,arc:.34});
 }
 if(clip==='thumb'||clip==='recover'){
  const nod=pulse(u,.20,.47,.77);
  gesture(1,[1.39,1.89,1.40],e*clamp(strength),{pitch:-.12,yaw:-.22,roll:1.27,arc:.34});
  p.bodyPitch=(clip==='recover'?.075:.028)*nod*strength;
 }
 if(clip==='excited'){
  const hop=(start,end)=>Math.sin(Math.PI*ease((u-start)/(end-start)))**2;
  const hands=hold(u,.02,.22,.71,.99);
  p.rootY=(.19*hop(.16,.42)+.13*hop(.49,.72))*strength;
  gesture(0,[-1.37,1.98,1.38],hands*clamp(strength),{roll:-.70,pitch:.20,arc:.33});
  gesture(1,[1.47,2.12,1.32],hands*clamp(strength),{roll:.87,pitch:.19,arc:.31});
 }
 if(clip==='error'){
  const recoil=pulse(u,.04,.16,.34);
  p.bodyPitch=(-.052*recoil+.025*e)*strength;
  p.gazeY=-.035*e;
  gesture(0,[-1.51,1.44,1.52],e*.76*clamp(strength),{pitch:.43,yaw:.14,roll:-.79,arc:.40});
  gesture(1,[1.44,1.47,1.59],e*clamp(strength),{pitch:.43,yaw:-.16,roll:.84,arc:.45});
 }
 if(clip==='long-wait'){
  const glance=hold(u,.12,.32,.61,.84);
  const tap=hold(u,.35,.41,.62,.68)*(.5+.5*cycle(u-.35,15));
  p.bodyY=reduced?0:.012*cycle(u,1)*strength;
  p.bodyPitch=.030*glance*strength;
  p.gazeY=-.055*glance;
  p.gazeX=-.035*glance;
  gesture(0,[-1.48,1.44+(reduced?0:.07*tap),1.37],glance*.68*clamp(strength),
    {pitch:.25,roll:-.53,arc:.29});
  p.blink=1-.78*pulse(u,.78,.81,.85);
 }
 if(clip==='appear'){
  p.entryScale=reduced?1:1-.20*(1-ease(u/.62))*clamp(strength);
  p.bodyPitch=-.040*pulse(u,.13,.48,.86)*strength;
 }
 if(clip.startsWith('phone-')){
  if(clip==='phone-type'){
   p.phone={position:[0,1.52,1.64],look:[0,2.22,1.10]};target(0,[-.28,1.27,1.50]);target(1,[.26+.018*swing,1.37+.018*wave,1.48]);p.gazeY=-.06;
  }else{
   // One shoulder, one lift, one rigid grip. Putting away reverses the same path.
   const held=[1.48,1.93,1.03],rest=phoneRest;let hand=held,visible=true;
   if(clip==='phone-pick'){const progress=ease(u/.85);hand=mix(rest,held,progress);hand[0]+=.29*Math.sin(Math.PI*progress);visible=u>.05;}
   if(clip==='phone-away'){const progress=ease(u/.85);hand=mix(held,rest,progress);hand[0]+=.29*Math.sin(Math.PI*progress);visible=u<.90;}
   if(!(clip==='phone-away'&&u>=1)){target(1,hand);p.armAnchors[1]=[1.42,1.42,.30];}
   if(visible){const position=[hand[0]-.06,hand[1]+.26,hand[2]-.05];p.phone={position,look:[position[0]-1,position[1]+.02,position[2]+.08]};}
  }
 }
 if(clip.startsWith('type-')){
  p.laptop=clip.slice(5);const desk=p.laptop==='desk',y=desk?1.37:1.10,z=desk?1.45:1.28,activity=reduced?0:variant==='b'?1-pulse(u,.48,.54,.70):1;
  const tap=(offset,rate)=>activity*(.5+.5*cycle(u+offset,rate))**3;
  const travel=cycle(u,3)*activity*strength;
  const leftTap=tap(.01,7),rightTap=tap(.082,7);
  const palmY=desk?y+.125:y+.09,palmZ=desk?z+.12:z-.09;
  gesture(0,[-.55-.023*travel,palmY+leftTap*.15*strength,palmZ+.044*travel],1,{pitch:1.18+.09*leftTap*strength,roll:-.10});
  gesture(1,[.55+.03*travel,palmY+rightTap*.155*strength,palmZ-.041*travel],1,{pitch:1.20+.075*rightTap*strength,roll:.07});
  p.armAnchors=desk?[[-1.10,1.45,.96],[1.10,1.45,.96]]:[[-1.13,1.45,.91],[1.13,1.45,.91]];p.gazeY=-.07;p.bodyPitch=.025;p.footForward=desk?[.35,.35]:[.75,.75];
 }
 if(reduced){if(clip!=='curious')p.bodyRoll=0;p.bodyY=p.bodyPitch=p.bodyYaw=p.rootX=p.rootY=0;p.footLift=[0,0];p.blink=1;}
 return p;
}
export function createRig(model){
 model.updateMatrixWorld(true);
 const footLevel=model.worldToLocal(new T.Box3().setFromObject(model).min.clone()).y;
 const originalScaleY=model.scale.y;
 const node=name=>model.getObjectByName(name),body=node('CTRL_Body'),right=node('CTRL_Hand_R'),left=node('CTRL_Hand_L'),props=createProps(model);
 for(const side of ['L','R']){const hand=node('CTRL_Hand_'+side),wrist=node('GEO_Wrist_'+side);if(hand&&wrist)hand.attach(wrist);}
 const handNodes=[left,right],palms=['L','R'].map(s=>node('GEO_Hand_'+s)),wrists=['L','R'].map(s=>node('GEO_Wrist_'+s)),feet=['L','R'].map(s=>node('CTRL_Foot_'+s));
 // The standard plush palm stays unchanged; expose a thumb only for these gestures.
 const rightPalm=palms[1];
 let thumb;
 if(right&&rightPalm){
  rightPalm.geometry.computeBoundingBox();
  const palmCenter=rightPalm.geometry.boundingBox.getCenter(new T.Vector3()).add(rightPalm.position);
  thumb=new T.Mesh(new T.SphereGeometry(1,16,12),rightPalm.material);
  thumb.position.copy(palmCenter).add(new T.Vector3(.26,.015,.09));
  thumb.scale.set(.20,.10,.10);
  thumb.visible=false;
  right.add(thumb);
 }
 const eyes=['GEO_Eye_L','GEO_Eye_R'].map(node).filter(o=>o?.geometry).map(o=>{o.geometry.computeBoundingBox();return {o,center:o.geometry.boundingBox.getCenter(new T.Vector3())};});
 const controlled=[model,body,right,left,...feet,...eyes.map(x=>x.o)].filter(Boolean),rest=new Map(controlled.map(o=>[o,{position:o.position.clone(),quaternion:o.quaternion.clone(),scale:o.scale.clone()}]));let previous='';
 function placeHand(i,target){const hand=handNodes[i],palm=palms[i];if(!hand||!palm||!target)return;model.updateMatrixWorld(true);palm.geometry.computeBoundingBox();const actual=palm.localToWorld(palm.geometry.boundingBox.getCenter(new T.Vector3())),desired=model.localToWorld(new T.Vector3(...target));hand.parent.worldToLocal(actual);hand.parent.worldToLocal(desired);hand.position.add(desired.sub(actual));}
 return {props,apply(options={}){const pose=sampleMotion(options),key=JSON.stringify([pose,options.parts,options.layers,options.limbs,options.costume]);if(key===previous)return false;previous=key;
  for(const [o,r]of rest){o.position.copy(r.position);o.quaternion.copy(r.quaternion);o.scale.copy(r.scale);}props.reset();props.setCostume(options.costume,pose);for(const wrist of wrists)if(wrist)wrist.visible=options.parts?.connections!==false;
  model.position.x+=pose.rootX;model.position.y+=pose.rootY+footLevel*originalScaleY*(1-pose.entryScale);
  model.scale.multiplyScalar(pose.entryScale);
  if(body){body.position.y+=pose.bodyY;body.rotateZ(pose.bodyRoll);body.rotateX(pose.bodyPitch);body.rotateY(pose.bodyYaw);}
  for(const hand of handNodes)if(hand)hand.position.y+=pose.bodyY;
  if(right){right.position.z+=pose.handForward;right.rotateZ(pose.handRoll);}if(left)left.rotateZ(pose.leftRoll);
  const solutions=pose.targets.map((target,i)=>handNodes[i]&&palms[i]?solveArm(target,i,pose.armBlend[i],pose.armAnchors[i]):null);
  for(let i=0;i<2;i++){const hand=handNodes[i];if(hand){hand.rotateX(pose.wristPitch[i]);hand.rotateY(pose.wristYaw[i]);hand.rotateZ(pose.wristRoll[i]);}placeHand(i,solutions[i]?.wrist);if(feet[i]){feet[i].position.y+=pose.footLift[i];feet[i].position.z+=pose.footForward[i];}if(pose.targets[i]&&wrists[i])wrists[i].visible=false;}
  for(const {o,center}of eyes){const r=rest.get(o);o.scale.y=r.scale.y*pose.blink;o.position.y+=center.y*r.scale.y*(1-pose.blink)+pose.gazeY;o.position.x+=pose.gazeX;}
  if(thumb)thumb.visible=(options.clip==='thumb'||options.clip==='recover')&&
    pose.armBlend[1]>.6&&options.parts?.hands!==false&&options.limbs!==false;
  const availableTargets=solutions,hasPhoneHand=!!right&&!!palms[1],hasTypingHands=handNodes.every(Boolean)&&palms.every(Boolean);
  props.setVoice(pose.voice);if(pose.phone&&hasPhoneHand&&(options.clip!=='phone-type'||hasTypingHands)&&options.layers?.phone!==false)props.setPhone(pose.phone);if(pose.laptop&&hasTypingHands&&options.layers?.computer!==false)props.setLaptop(pose.laptop);
  if(availableTargets.some(Boolean)&&options.parts?.connections!==false&&options.parts?.hands!==false&&options.limbs!==false)props.setArms(solutions);
  for(const [name,id]of [['chair','chair'],['sofa','sofa'],['desk','desk']])if(options.layers?.[id]===false)props[name].visible=false;
  if(options.limbs===false){for(const o of [...handNodes,...feet,...wrists])if(o)o.visible=false;}else{for(const o of handNodes)if(o)o.visible=options.parts?.hands!==false;for(const o of feet)if(o)o.visible=options.parts?.feet!==false;}
  return true;
 },dispose(){if(thumb){thumb.removeFromParent();thumb.geometry.dispose();}props.dispose();}};
}
