import * as T from './vendor/three-0.180.0/build/three.module.js';
// Balanced soft limbs: both bones have a constant length. Unreachable gestures are gathered inward.
export const armStyle=Object.freeze({upperLength:.49,lowerLength:.49,upperRadius:.15,lowerRadius:.145,maxReach:.94});
export function solveArm(target,side,blend=1,anchor=null){
 if(!target)return null;const sign=side?1:-1,a=Math.min(1,Math.max(0,blend));
 const shoulder=new T.Vector3(sign*(1.49+(.94-1.49)*a),1.45+(1.35-1.45)*a,.20+(.90-.20)*a);
 if(anchor)shoulder.set(...anchor);
 const requested=new T.Vector3(...target),direction=requested.clone().sub(shoulder);let distance=direction.length();
 if(distance<1e-8)direction.set(sign,0,.1).normalize();else direction.divideScalar(distance);
 distance=Math.max(.16,Math.min(armStyle.maxReach,distance));const wrist=shoulder.clone().addScaledVector(direction,distance);
 const preferred=anchor?new T.Vector3(sign,0,0):new T.Vector3(sign*.10,-1,.20),bend=preferred.addScaledVector(direction,-preferred.dot(direction));
 if(bend.lengthSq()<1e-8)bend.set(1,0,0).addScaledVector(direction,-direction.x);bend.normalize();
 const half=distance*.5,height=Math.sqrt(Math.max(0,armStyle.upperLength**2-half**2));
 const elbow=shoulder.clone().addScaledVector(direction,half).addScaledVector(bend,height);
 return {shoulder:shoulder.toArray(),elbow:elbow.toArray(),wrist:wrist.toArray()};
}
