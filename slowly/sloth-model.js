import * as THREE from '../vendor/three-0.180.0/build/three.module.js';
import {mergeVertices} from '../vendor/three-0.180.0/examples/jsm/utils/BufferGeometryUtils.js';

// New, self-contained geometric reconstruction of the supplied front reference.
// No Ohana model, rig, material or animation is reused or changed.
export function createSloth() {
  const resources = new Set(), nodes = {};
  const mat = (color, roughness=.46) => {const m=new THREE.MeshStandardMaterial({color,roughness,metalness:0});resources.add(m);return m;};
  const fur=mat('#914519'), face=mat('#f4d89b'), patch=mat('#713c23'), claws=mat('#f5e4b3'), black=mat('#130e0d',.16), nose=mat('#643018',.23), sage=mat('#91b69b',.32), coffee=mat('#382017');
  const group=(name,parent,x=0,y=0,z=0)=>{const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent?.add(g);nodes[name]=g;return g;};
  const mesh=(name,geometry,material,parent,x=0,y=0,z=0)=>{resources.add(geometry);const o=new THREE.Mesh(geometry,material);o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
  const ball=(name,parent,material,x,y,z,sx,sy,sz)=>{const o=mesh(name,new THREE.SphereGeometry(1,48,32),material,parent,x,y,z);o.scale.set(sx,sy,sz);return o;};
  const root=group('Slowly_Root'), body=group('Slowly_Body',root,0,1.65,0);
  ball('Fur_Torso',body,fur,0,0,0,.80,1.04,.56);
  const head=group('Slowly_Head',body,0,1.57,.025);
  ball('Fur_Head',head,fur,0,0,0,.96,1.01,.64);
  ball('Tuft_Main',head,fur,.02,.94,-.02,.115,.18,.11).rotation.z=-.35;
  ball('Tuft_Side',head,fur,-.13,.94,-.01,.12,.09,.095);

  // Surface-conforming face patches: real curved meshes, no photograph mapped onto a billboard.
  const surfaceZ=(x,y,offset=.015)=>.64*Math.sqrt(Math.max(.005,1-(x/.96)**2-(y/1.01)**2))+offset;
  function surface(name,shape,material,offset=.015) {
    // ShapeGeometry has only boundary vertices. Subdivide the triangulated surface to follow the head.
    let geometry=new THREE.ShapeGeometry(shape,40).toNonIndexed();
    for(let pass=0;pass<3;pass++) {
      const a=geometry.attributes.position.array, out=[];
      for(let i=0;i<a.length;i+=9) {
        const A=[a[i],a[i+1]],B=[a[i+3],a[i+4]],C=[a[i+6],a[i+7]],
          ab=A.map((v,j)=>(v+B[j])/2),bc=B.map((v,j)=>(v+C[j])/2),ca=C.map((v,j)=>(v+A[j])/2);
        for(const tri of [[A,ab,ca],[ab,B,bc],[ca,bc,C],[ab,bc,ca]]) for(const p of tri) out.push(p[0],p[1],0);
      }
      geometry.dispose();geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(out,3));
    }
    const pos=geometry.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setZ(i,surfaceZ(pos.getX(i),pos.getY(i),offset));
    const welded=mergeVertices(geometry,1e-5);geometry.dispose();geometry=welded;
    geometry.computeVertexNormals();
    return mesh(name,geometry,material,head);
  }
  const mask=new THREE.Shape();mask.moveTo(0,.56);
  mask.bezierCurveTo(-.38,.83,-.78,.66,-.82,.25);
  mask.bezierCurveTo(-.93,-.19,-.67,-.68,0,-.71);
  mask.bezierCurveTo(.67,-.68,.93,-.19,.82,.25);
  mask.bezierCurveTo(.78,.66,.38,.83,0,.56);
  surface('Cream_Face_Mask',mask,face);
  for(const side of [-1,1]) {
    const shape=new THREE.Shape(),cx=side*.44,cy=.05;
    for(let i=0;i<=64;i++) {
      const a=i/64*Math.PI*2,dx=.27*Math.cos(a),dy=.37*Math.sin(a),angle=-side*.52;
      const x=cx+dx*Math.cos(angle)-dy*Math.sin(angle),y=cy+dx*Math.sin(angle)+dy*Math.cos(angle);
      if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
    surface('Eye_Patch_'+side,shape,patch,.055);
    const eye=group(side<0?'Eye_Left':'Eye_Right',head,side*.40,.115,surfaceZ(side*.4,.115,.043));
    ball('Glossy_Eye_'+side,eye,black,0,0,0,.145,.164,.09);
    // Fixed catchlights complement the physical highlights at desktop scale.
    ball('Catchlight_'+side,eye,mat('#fff9e9',.2),-.035,.059,.077,.027,.03,.012);
  }
  ball('Nose',head,nose,0,-.07,.676,.19,.145,.13);
  for(const side of [-1,1])ball('Nostril_'+side,head,black,side*.095,-.11,.765,.027,.021,.014);
  function line(name,points,radius,material,parent=head) {
    const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z??surfaceZ(x,y,.05))));
    return mesh(name,new THREE.TubeGeometry(curve,40,radius,10,false),material,parent);
  }
  line('Smile',[[-.31,-.31],[-.22,-.405],[0,-.45],[.22,-.405],[.31,-.31]],.027,patch);
  for(const side of [-1,1])line('Brow_'+side,[[side*.24,.49],[side*.40,.52],[side*.55,.46]],.033,patch);

  const arms=[];
  const armSegments=28,armSides=16;
  function armSurface(side) {
    const geometry=new THREE.BufferGeometry(),positions=new Float32Array((armSegments+1)*(armSides+1)*3),indices=[];
    for(let i=0;i<armSegments;i++)for(let j=0;j<armSides;j++) {
      const a=i*(armSides+1)+j,b=a+armSides+1;indices.push(a,a+1,b,b,a+1,b+1);
    }
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setIndex(indices);
    return mesh('ContinuousArm_'+side,geometry,fur,body);
  }
  for(const side of [-1,1]) {
    const shoulder=group(side<0?'Shoulder_Left':'Shoulder_Right',body,side*.68,.61,0);
    ball('ShoulderRound_'+side,shoulder,fur,0,-.02,0,.23,.23,.23);
    const elbow=group('Elbow_'+side,shoulder,side*.10,-.73,.015);
    const hand=group('Hand_'+side,elbow,0,-.61,.045);
    ball('Palm_'+side,hand,fur,0,.065,0,.18,.18,.19);
    for(const i of [-1,1])ball('HandClaw_'+side+'_'+i,hand,claws,i*.076,-.055,.015,.067,.16,.085).rotation.z=-i*.14;
    arms.push({shoulder,elbow,hand,surface:armSurface(side)});
  }
  const legs=[];
  for(const side of [-1,1]) {
    const hip=group('Hip_'+side,body,side*.43,-.76,0);
    ball('Leg_'+side,hip,fur,0,-.25,0,.30,.43,.32);
    const foot=group('Foot_'+side,hip,0,-.49,.13);
    ball('FootFur_'+side,foot,fur,0,0,.03,.33,.21,.40);
    for(let i=-1;i<=1;i++)ball('Toe_'+side+'_'+i,foot,claws,i*.16,-.035,.342,.085,.095,.145);
    legs.push({hip,foot});
  }
  const cup=group('Sage_Cup',root,0,-.04,.17);
  // Follow the right wrist in root space while keeping the cup upright during pickup.
  const cupMesh=mesh('Cup_Wall',new THREE.CylinderGeometry(.20,.17,.30,48,1,true),sage,cup,0,.08,0);
  cupMesh.material.side=THREE.DoubleSide;
  mesh('Cup_Base',new THREE.CircleGeometry(.17,48),sage,cup,0,-.07,0).rotation.x=-Math.PI/2;
  mesh('Coffee',new THREE.CircleGeometry(.177,48),coffee,cup,0,.20,0).rotation.x=-Math.PI/2;
  mesh('Cup_Handle',new THREE.TorusGeometry(.12,.033,12,32),sage,cup,.225,.08,0);
  cup.visible=false;

  function apply(p) {
    root.position.set(p.x,p.y,0);root.rotation.set(0,p.yaw,p.lean);
    body.position.set(0,1.65-.24*p.seated,0);body.scale.set(1+p.breath*.5,1+p.breath,1+p.breath*.5);
    head.rotation.set(p.headX,0,p.headZ);
    for(const [i,label] of ['left','right'].entries()) {
      arms[i].shoulder.rotation.set(p[label+'ArmX'],0,p[label+'ArmZ']);
      arms[i].elbow.rotation.set(p[label+'Elbow'],0,0);
      legs[i].hip.rotation.set(p[label+'Leg']-p.seated*.75,0,0);
      legs[i].foot.rotation.set(p[label+'Foot'],0,0);
      nodes[i===0?'Eye_Left':'Eye_Right'].scale.set(1,Math.max(.025,p.eyes),1);
    }
    cup.visible=p.cup>0;
    root.updateMatrixWorld(true);
    for(const arm of arms) {
      const points=[arm.shoulder,arm.elbow,arm.hand].map(node=>body.worldToLocal(node.getWorldPosition(new THREE.Vector3())));
      const curve=new THREE.CatmullRomCurve3(points),positions=arm.surface.geometry.attributes.position;
      for(let i=0;i<=armSegments;i++) {
        const t=i/armSegments,center=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
        const reference=Math.abs(tangent.z)>.9?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1);
        const normal=new THREE.Vector3().crossVectors(tangent,reference).normalize(),binormal=new THREE.Vector3().crossVectors(tangent,normal).normalize();
        const radius=.215+.03*Math.sin(Math.PI*t)-.055*Math.pow(t,5);
        for(let j=0;j<=armSides;j++) {
          const angle=j/armSides*Math.PI*2,point=center.clone().addScaledVector(normal,Math.cos(angle)*radius).addScaledVector(binormal,Math.sin(angle)*radius);
          positions.setXYZ(i*(armSides+1)+j,point.x,point.y,point.z);
        }
      }
      positions.needsUpdate=true;arm.surface.geometry.computeVertexNormals();arm.surface.geometry.computeBoundingSphere();
    }
    const wrist=arms[1].hand.getWorldPosition(new THREE.Vector3());root.worldToLocal(wrist);
    cup.position.set(wrist.x,wrist.y+.05,wrist.z+.10);cup.rotation.set(p.cupTilt,0,0);
    root.updateMatrixWorld(true);
  }
  function dispose() {for(const r of resources)r.dispose();}
  return {root,nodes,arms,legs,cup,apply,dispose};
}
