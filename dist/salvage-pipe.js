import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {solveLimb} from './rig.js';

function buildPipe(){
 const map=typeof document==='undefined'?null:new T.TextureLoader().load('./assets/crown/pipe-iron.webp');
 if(map){map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;}
 const iron=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0015,color:map?0xc3ae9c:0x885d40,roughness:.73,metalness:.51});
 const parts=[];
 function sleeve(points,sides){parts.push(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides));}
 sleeve([[.017,-.16],[.023,-.16],[.023,.54],[.017,.54],[.017,-.16]],28);
 for(const end of [-.16,.54]){
  sleeve([[.017,end-.044],[.044,end-.044],[.052,end-.035],[.052,end+.033],[.044,end+.044],[.017,end+.044],[.017,end-.044]],8);
  for(let i=0;i<5;i++)parts.push(new T.TorusGeometry(.029,.002,5,24).rotateX(Math.PI/2).translate(0,end+(i-2)*.012,0));
 }
 const geometry=mergeGeometries(parts);parts.forEach(p=>p.dispose());
 const mesh=new T.Mesh(geometry,iron);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Rusty threaded iron pipe';return mesh;
}
const smooth=x=>T.MathUtils.smoothstep(x,0,1);
const up=new T.Vector3(0,1,0);
export function createSalvagePipe(mount,player,onSweep){
 const {root,model,bones}=player,mesh=buildPipe();mount.add(mesh);
 const target=new T.Vector3(),hand=new T.Vector3(),pole=new T.Vector3(),axis=new T.Vector3(),tip=new T.Vector3(),previous=new T.Vector3(),worldAxis=new T.Vector3(),grip=new T.Vector3(),off=new T.Vector3();
 const knuckles=new T.Vector3(),desired=new T.Vector3(),rotation=new T.Quaternion(),parentQ=new T.Quaternion();
 // Calibrate the socket in the imported hand's own coordinates. The model can
 // be scaled or rotated independently of the world-space pipe and its hit sweep.
 const wrist=bones.RightHand;
 const knuckleAxis=bones.RightHandIndex1.position.clone().sub(bones.RightHandPinky1.position).normalize();
 const socket=bones.RightHandMiddle1.position.clone().multiplyScalar(.88);
 const palmNormal=new T.Vector3().crossVectors(knuckleAxis,socket).normalize();
 if(palmNormal.dot(bones.RightHandThumb1.position)<0)palmNormal.negate();
 socket.addScaledVector(palmNormal,.024/wrist.getWorldScale(off).z);
 const fingers=[];
 for(const name of ['Index','Middle','Ring','Pinky']){
  for(let n=1;n<=3;n++){
   const bone=bones['RightHand'+name+n];
   const bend=[.60,1.55,2.55][n-1]+(name==='Pinky'?.1:0);
   const along=bones.RightHandMiddle1.position.clone().normalize();
   fingers.push({bone,direction:along.multiplyScalar(Math.cos(bend)).addScaledVector(palmNormal,Math.sin(bend)).normalize()});
  }
 }
 const dropped=new T.Group();
 let rest=mount;
 let owned=false,equipped=false,action='',elapsed=0,spent=false;
 function reset(){
  owned=equipped=false;action='';rest=mount;dropped.removeFromParent();mount.add(mesh);mesh.position.set(0,0,0);mesh.rotation.set(0,0,-Math.PI/2);mesh.visible=true;
 }
 reset();
 const api={get owned(){return owned;},get equipped(){return equipped;},get busy(){return !!action;},get picking(){return action==='pickup';},
  get dropped(){return rest===dropped&&!owned;},
  gripPosition(out){return rest.getWorldPosition(out);},
  near(pos){rest.getWorldPosition(grip);return !owned&&!action&&Math.abs(pos.y+(rest===mount?.72:.055)-grip.y)<.35&&Math.hypot(pos.x-grip.x,pos.z-grip.z)<1.0;},
  pickup(pos){if(!api.near(pos))return false;action='pickup';elapsed=0;return true;},
  equip(value){if(action)return false;equipped=owned&&value;if(owned)mesh.visible=equipped;return true;},
  drop(parent,position,direction){
   if(!owned||action)return false;
   parent.add(dropped);dropped.position.copy(parent.worldToLocal(position.clone()));
   dropped.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),direction);
   dropped.quaternion.premultiply(parent.getWorldQuaternion(parentQ).invert());
   rest=dropped;rest.add(mesh);mesh.position.set(0,0,0);mesh.rotation.set(0,0,-Math.PI/2);
   owned=equipped=false;mesh.visible=true;return true;
  },
  swing(){if(!equipped||action)return false;action='swing';elapsed=0;spent=false;return true;},
  cancel(){action='';},
  reset,
  update(dt,allowed){
   if(!allowed){api.cancel();if(owned)mesh.visible=false;return;}
   if(!owned&&!action)return;
   if(owned){mesh.visible=equipped;if(!equipped)return;}
   elapsed+=dt;
   const pickup=action==='pickup',swing=action==='swing',p=pickup?Math.min(1,elapsed/1.16):swing?Math.min(1,elapsed/.78):0;
   const reach=pickup?smooth(p/.48)*(1-smooth((p-.56)/.44)):0;
   const wind=swing?smooth(p/.32)*(1-smooth((p-.32)/.33)):0;
   const extension=swing?Math.sin(Math.PI*smooth((p-.32)/.35)):0;
   const follow=swing?smooth((p-.32)/.33)*(1-smooth((p-.67)/.33)):0;
   rest.getWorldPosition(grip);
   if(reach){
    const feet=['Right','Left'].map(side=>bones[side+'Foot'].getWorldPosition(new T.Vector3()));
    model.position.y-=(rest===mount?.38:.64)*reach;bones.Spine.rotation.x+=(rest===mount?.32:.76)*reach;
    for(const [i,side] of ['Right','Left'].entries()){
     pole.set(i?-.25:.25,.45,-.65);root.localToWorld(pole);
     solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],feet[i],pole);
    }
   }
   bones.Spine2.rotation.y+=wind*.38-follow*.48;
   bones.Spine2.rotation.z+=wind*.09-follow*.11;
   target.set(.32+.17*wind-.49*follow, .99+.52*wind+.18*follow+.065*extension,-.19+.25*wind-.29*follow-.24*extension);
   root.localToWorld(target);target.lerp(grip,reach);
   pole.set(.69+.12*wind-.15*follow,1.08+.20*wind,-.02-.19*extension);root.localToWorld(pole);
   solveLimb(bones.RightArm,bones.RightForeArm,bones.RightHand,target,pole);
   axis.set(.22+.48*wind-.79*follow,-.48+1.35*wind+.60*follow,-.74+.92*wind-.2*follow).normalize();
   if(reach){
    worldAxis.set(1,0,0).applyQuaternion(rest.getWorldQuaternion(parentQ));
    worldAxis.applyQuaternion(root.getWorldQuaternion(parentQ).invert());
    axis.lerp(worldAxis,reach).normalize();
   }
   wrist.getWorldQuaternion(parentQ);
   knuckles.copy(knuckleAxis).applyQuaternion(parentQ);
   desired.copy(axis).applyQuaternion(root.getWorldQuaternion(rotation));
   rotation.setFromUnitVectors(knuckles,desired).multiply(parentQ);
   wrist.parent.getWorldQuaternion(parentQ).invert();rotation.premultiply(parentQ);
   wrist.quaternion.slerp(rotation,pickup&&!owned?reach:1);
   hand.copy(socket);wrist.localToWorld(hand);root.worldToLocal(hand);
   if(pickup&&!owned&&p>=.50){owned=equipped=true;root.add(mesh);}
   if(owned){
    wrist.getWorldQuaternion(parentQ);
    axis.copy(knuckleAxis).applyQuaternion(parentQ).applyQuaternion(root.getWorldQuaternion(rotation).invert()).normalize();
    mesh.position.copy(hand);mesh.quaternion.setFromUnitVectors(up,axis);
    for(const {bone,direction} of fingers){
     desired.copy(direction).applyQuaternion(parentQ);
     bone.parent.getWorldQuaternion(rotation).invert();desired.applyQuaternion(rotation);
     knuckles.copy(up).applyQuaternion(bone.quaternion);
     rotation.setFromUnitVectors(knuckles,desired);bone.quaternion.premultiply(rotation);
    }
    tip.copy(axis).multiplyScalar(.58).add(hand);root.localToWorld(tip);
    if(swing&&!spent&&p>=.32&&p<=.72){
     const wrist=root.localToWorld(off.copy(hand));
     spent=onSweep(wrist,tip)||onSweep(previous,tip);
    }
    previous.copy(tip);
   }
   if(action&&p===1)action='';
  }
 };return api;
}
