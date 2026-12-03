import * as T from './vendor/three-0.180.0/build/three.module.js';
import {armStyle} from './arms3d.js?v=2.2.0';
// Local editable geometry. Screens face the mascot, not the viewer.
export function createProps(model){
 const root=new T.Group();root.name='Runtime_Props_And_Arms';model.add(root);const ownG=new Set(),ownM=new Set();
 const material=(color,roughness=.48,basic=false)=>{const m=basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness});ownM.add(m);return m;};
 const plum=material(0x652f57),caseMat=material(0x283345),edge=material(0x6d7e90),screen=material(0x153f46,.5,true),mint=material(0x95e6c4,.5,true),keys=material(0x38485a),seatMat=material(0x5c8b91),sofaMat=material(0xae91b7),wood=material(0xb99470),metal=material(0x495563);
 const group=name=>{const g=new T.Group();g.name=name;root.add(g);g.visible=false;return g;};
 const mesh=(geometry,mat,parent,pos=[0,0,0])=>{ownG.add(geometry);const o=new T.Mesh(geometry,mat);o.position.set(...pos);parent.add(o);return o;};
 const box=(w,h,d,mat,parent,pos)=>mesh(new T.BoxGeometry(w,h,d),mat,parent,pos);
 function rounded(w,h,d,r,mat,parent,pos=[0,0,0]){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:Math.min(.018,d/4),bevelThickness:.01,bevelSegments:3,steps:1,curveSegments:8});geo.translate(0,0,-d/2);return mesh(geo,mat,parent,pos);}
 const costumes={};
 const body=model.getObjectByName('CTRL_Body');
 const scarfRed=material(0xc64745,.88),scarfStripe=material(0xffe2c9,.88);
 const straw=material(0xe4bd63,.86),ribbon=material(0x39734f,.78);
 const santaRed=material(0xb72d38,.9),white=material(0xfff4e3,.9);
 const attach=(id)=>{
  const costume=group('Costume_'+id);
  if(body)body.attach(costume);
  costumes[id]=costume;
  return costume;
 };
 const scarf=attach('scarf');
 const shell=body?.children.flatMap(child=>{
  const parts=[];child.traverse(node=>{if(node.isMesh&&node.name.startsWith('GEO_Shell_Continuous_Geometry'))parts.push(node);});
  return parts;
 })??[];
 const ray=new T.Raycaster();
 const origin=new T.Vector3(),direction=new T.Vector3();
 const point=(angle,y)=>{
  const x=Math.cos(angle),z=Math.sin(angle);
  model.localToWorld(origin.set(4*x,y,4*z));
  direction.set(-x,0,-z).transformDirection(model.matrixWorld);
  ray.set(origin,direction);
  const surface=ray.intersectObjects(shell,false)[0];
  return surface ? model.worldToLocal(surface.point).add(new T.Vector3(x*.045,0,z*.045))
    : new T.Vector3(1.09*x,y,.93*z);
 };
 function band(bottom,top,mat){
  const vertices=[],faces=[];
  for(let n=0;n<=96;n++){
   const angle=n*Math.PI/48;
   for(const y of [bottom,top])vertices.push(...point(angle,y).toArray());
   if(n<96){const v=n*2;faces.push(v,v+1,v+2,v+2,v+1,v+3);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  mesh(geo,mat,scarf);
 }
 // Place the collar below the face, on the outside of the curved shell.
 for(const [low,high,mat] of [[.78,.85,scarfRed],[.85,.88,scarfStripe],
   [.88,.95,scarfRed],[.95,.98,scarfStripe],[.98,1.05,scarfRed]])band(low,high,mat);
 const front=point(Math.PI/2,.83);
 const knot=mesh(new T.SphereGeometry(1,16,12),scarfRed,scarf,[0,.86,front.z+.16]);
 knot.scale.set(.20,.15,.085);
 const tails=[];
 for(const side of [-1,1]){
  const tail=new T.Group();tail.position.set(side*.09,.82,front.z+.16);scarf.add(tail);tails.push(tail);
  rounded(.15,.43,.045,.055,scarfRed,tail,[0,-.17,0]);
  for(const y of [-.25,-.30])rounded(.15,.026,.046,.006,scarfStripe,tail,[0,y,.003]);
 }
 const hat=attach('hat');
 // The head is a dome (top 3.82, about 3.69 at the crown's edge, 3.45 under
 // the brim's edge): a flat, solid brim could only float or cut into it.
 // The brim is a sloping ring and the crown is open below, so the hat rests
 // on the head without any point inside the shell.
 const brimProfile=[[.64,.02],[1.08,-.215],[1.08,-.26],[.64,-.025],[.64,.02]].map(([r,y])=>new T.Vector2(r,y));
 const brim=mesh(new T.LatheGeometry(brimProfile,64),straw,hat,[0,3.75,0]);
 brim.scale.z=.75;
 const crown=mesh(new T.CylinderGeometry(.56,.68,.44,48,1,true),straw,hat,[0,3.94,0]);
 crown.scale.z=.80;
 const crownTop=mesh(new T.CircleGeometry(.56,48),straw,hat,[0,4.16,0]);
 crownTop.rotation.x=-Math.PI/2;crownTop.scale.y=.80;
 const trim=mesh(new T.CylinderGeometry(.686,.69,.108,48,1,true),ribbon,hat,[0,3.78,0]);
 trim.scale.z=.80;
 const santa=attach('santa');
 // Fur band as a ring around the dome, so it hugs the head instead of
 // resting on its top point.
 const fur=mesh(new T.TorusGeometry(.74,.11,16,64),white,santa,[0,3.82,0]);
 fur.rotation.x=Math.PI/2;fur.scale.y=.70;
 const capShape=new T.Shape();
 capShape.moveTo(-.72,0);capShape.bezierCurveTo(-.46,.60,-.16,.83,.57,.65);
 capShape.bezierCurveTo(.59,.62,.48,.56,.45,.52);
 capShape.quadraticCurveTo(.31,.38,.72,0);capShape.closePath();
 const cap=new T.ExtrudeGeometry(capShape,{depth:.65,bevelEnabled:true,bevelThickness:.13,bevelSize:.06,bevelSegments:5});
 mesh(cap,santaRed,santa,[0,3.90,-.325]);
 const pom=mesh(new T.SphereGeometry(.21,24,16),white,santa,[.63,4.53,0]);
 pom.scale.z=.92;
 const phone=group('PROP_Smartphone');phone.scale.setScalar(1.25);rounded(.37,.67,.075,.055,caseMat,phone);rounded(.305,.535,.012,.028,screen,phone,[0,.006,.049]);
 for(let i=0;i<4;i++)rounded(i%2?.17:.23,.025,.004,.01,mint,phone,[i%2?.025:-.015,.12-i*.065,.059]);
 const lens=mesh(new T.CylinderGeometry(.025,.025,.008,16),metal,phone,[-.105,.24,-.052]);lens.rotation.x=Math.PI/2;
 rounded(.06,.012,.005,.005,keys,phone,[0,.284,.059]);
 const laptop=group('PROP_Laptop');const base=rounded(1.48,.88,.065,.06,edge,laptop,[0,0,0]);base.rotation.x=-Math.PI/2;
 for(let row=0;row<4;row++)for(let col=0;col<10;col++)box(.102,.012,.075,keys,laptop,[-.58+col*.129,.048,-.20+row*.11]);
 box(.37,.009,.12,keys,laptop,[0,.047,.29]);
 const lid=new T.Group();lid.name='Laptop_Lid_Screen_Facing_Ohana';lid.position.set(0,.50,.43);lid.rotation.set(.15,Math.PI,0);laptop.add(lid);rounded(1.48,.96,.065,.06,caseMat,lid);rounded(1.32,.79,.012,.025,screen,lid,[0,.01,.046]);
 for(let row=0;row<5;row++)rounded(row===0?.90:.67,.025,.004,.01,mint,lid,[-.10,.24-row*.10,.057]);
 const chair=group('SCENE_Chair');box(2.65,.18,1.55,seatMat,chair,[0,.43,-.05]);rounded(2.65,1.72,.17,.17,seatMat,chair,[0,1.36,-1.20]);
 for(const x of [-1.04,1.04])for(const z of [-.63,.53])box(.11,.40,.11,metal,chair,[x,.20,z]);
 const sofa=group('SCENE_Sofa');box(3.7,.35,1.75,sofaMat,sofa,[0,.28,-.02]);rounded(3.8,1.95,.40,.20,sofaMat,sofa,[0,1.38,-1.25]);
 for(const x of [-1.88,1.88])rounded(.35,1.15,1.68,.16,sofaMat,sofa,[x,.85,-.02]);
 for(const x of [-1.55,1.55])box(.13,.16,.13,wood,sofa,[x,.08,.4]);
 const desk=group('SCENE_Desk');box(3.6,.13,1.45,wood,desk,[0,1.0,1.42]);for(const x of [-1.55,1.55])for(const z of [.84,2])box(.12,.94,.12,metal,desk,[x,.47,z]);
 const arms=group('Semantic_Arm_Connections');arms.userData.style='balanced-fixed-length';const segments=[];
 for(const side of ['L','R'])for(let j=0;j<2;j++){const radius=j?armStyle.lowerRadius:armStyle.upperRadius,length=j?armStyle.lowerLength:armStyle.upperLength,o=mesh(new T.CapsuleGeometry(radius,length,8,20),plum,arms);o.name='ARM_'+side+'_'+j;segments.push(o);}
 const up=new T.Vector3(0,1,0);
 function link(o,a,b){const av=new T.Vector3(...a),bv=new T.Vector3(...b),d=bv.clone().sub(av);o.position.copy(av.add(bv).multiplyScalar(.5));o.scale.set(1,1,1);o.quaternion.setFromUnitVectors(up,d.normalize());}
 const mouthNode=model.getObjectByName('Face_Mouth'),smile=model.getObjectByName('GEO_Mouth_Smile');let voice=null;if(mouthNode){voice=mesh(new T.TorusGeometry(.085,.014,8,32),mint,mouthNode,[0,1.81,1.145]);voice.name='Semantic_Voice_Mouth';voice.visible=false;}
 const screenNormal=()=>new T.Vector3(0,0,1).applyQuaternion(phone.quaternion);
 return {root,phone,laptop,lid,chair,sofa,desk,arms,costumes,
  setCostume(id,pose){
   for(const [name,costume]of Object.entries(costumes))costume.visible=name===id;
   tails[0].rotation.z=-.20-pose.bodyRoll*.8;tails[1].rotation.z=.22-pose.bodyRoll*.7;
  },
  reset(){arms.userData.joints=[];if(voice)voice.visible=false;if(smile)smile.visible=true;for(const g of [phone,laptop,chair,sofa,desk,arms])g.visible=false;},
  setVoice(amount){if(!voice)return;const active=amount>.08;voice.visible=active;if(smile)smile.visible=!active;voice.scale.set(1.3,.3+amount*.85,1);},
  setPhone(p){phone.visible=true;phone.position.set(...p.position);phone.lookAt(new T.Vector3(...p.look));},
  setLaptop(kind){laptop.visible=true;laptop.position.set(0,kind==='desk'?1.10:.83,kind==='desk'?1.56:1.25);chair.visible=kind!=='sofa';sofa.visible=kind==='sofa';desk.visible=kind==='desk';},
  setArms(solutions){arms.visible=true;arms.userData.joints=solutions;for(let i=0;i<2;i++){const pose=solutions[i];segments[i*2].visible=segments[i*2+1].visible=!!pose;if(!pose)continue;link(segments[i*2],pose.shoulder,pose.elbow);link(segments[i*2+1],pose.elbow,pose.wrist);}},
  diagnostics(){return {phoneNormal:screenNormal().toArray()};},
  dispose(){voice?.removeFromParent();root.removeFromParent();for(const costume of Object.values(costumes))costume.removeFromParent();for(const g of ownG)g.dispose();for(const m of ownM)m.dispose();root.clear();}
 };
}
