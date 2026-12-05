import * as T from './vendor/three.module.js';
// Position-based articulated skeleton: fixed bone lengths, joint bend limits,
// swept contacts, friction, sleeping and buoyancy. No death animation is sampled.
const names=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
const pairs=[['Hips','Spine'],['Spine','Spine1'],['Spine1','Spine2'],['Spine2','Neck'],['Neck','Head'],['Spine2','LeftArm'],['LeftArm','LeftForeArm'],['LeftForeArm','LeftHand'],['Spine2','RightArm'],['RightArm','RightForeArm'],['RightForeArm','RightHand'],['Hips','LeftUpLeg'],['LeftUpLeg','LeftLeg'],['LeftLeg','LeftFoot'],['Hips','RightUpLeg'],['RightUpLeg','RightLeg'],['RightLeg','RightFoot']];
export function createRagdoll(controller,surfaces,wave,{splash=()=>{}}={}){
 const particles=[],byName=new Map(),constraints=[],bind=[],root=controller.root;let enabled=false,accumulator=0,quiet=0,sleeping=false,wet=false;
 function start(direction=new T.Vector3(0,0,1),velocity=new T.Vector3(),impact=null){
 particles.length=constraints.length=bind.length=0;byName.clear();root.updateWorldMatrix(true,true);if(controller.weapon)controller.weapon.visible=false;
 for(const name of names){const bone=controller.bones[name];if(!bone)continue;const p=bone.getWorldPosition(new T.Vector3()),mass=name==='Hips'?12:/Spine/.test(name)?8:name==='Head'?4:/UpLeg/.test(name)?7:3,influence=impact?Math.exp(-p.distanceToSquared(impact)/.3):(/Spine/.test(name)?1:.2),v=velocity.clone().clampLength(0,18).addScaledVector(direction.clone().normalize(),.25+influence*5/mass);const item={name,bone,p,invMass:1/mass,old:p.clone().addScaledVector(v,-1/60),radius:name==='Head'?.14:/Hips|Spine/.test(name)?.16:.09};particles.push(item);byName.set(name,item);}
 for(const [a,b]of pairs){const u=byName.get(a),v=byName.get(b);if(!u||!v)continue;constraints.push({a:u,b:v,min:u.p.distanceTo(v.p),max:u.p.distanceTo(v.p)});if(!(a==='Hips'&&b!=='Spine')&&!(a==='Spine2'&&b!=='Neck'))bind.push({bone:u.bone,child:v.bone,a:u,b:v});}
 // Limit elbow/knee flexion and prevent hyperextension via end-to-end bounds.
 for(const side of['Left','Right'])for(const part of[['Arm','ForeArm','Hand'],['UpLeg','Leg','Foot']]){const [a,b,c]=part.map(n=>byName.get(side+n));if(!a||!b||!c)continue;const length=a.p.distanceTo(b.p)+b.p.distanceTo(c.p);constraints.push({a,b:c,min:length*.24,max:length*.995});}
 for(const [a,b,limit]of[['Hips','Spine2',.82],['Spine1','Head',.82],['LeftArm','RightArm',.95],['LeftUpLeg','RightUpLeg',.95]]){const u=byName.get(a),v=byName.get(b);if(u&&v){const d=u.p.distanceTo(v.p);constraints.push({a:u,b:v,min:d*limit,max:d*1.03});}}
 enabled=true;sleeping=false;quiet=0;accumulator=0;wet=false;
 }
 function contact(p,time){const prev=p.old,water=wave(p.p.x,p.p.z,time),floor=surfaces.floor(p.p.x,p.p.z,Math.max(prev.y,p.p.y)+p.radius+.1);
 if(floor!==null&&p.p.y-p.radius<floor){p.p.y=floor+p.radius;const dx=p.p.x-prev.x,dz=p.p.z-prev.z;prev.x=p.p.x-dx*.65;prev.z=p.p.z-dz*.65;prev.y=p.p.y;}
 const from=prev.clone();from.y-=p.radius;const to=p.p.clone();to.y-=p.radius;
 if(surfaces.blocked(from,to,p.radius,p.radius*2)){p.p.x=prev.x;p.p.z=prev.z;}
 if((floor===null||floor<water-.3)&&p.p.y<water+.15){if(!wet){wet=true;splash(p.p);}p.p.y+=(water-.12-p.p.y)*.055;p.old.lerp(p.p,.12);}
 }
 function solve(dt,time){let energy=0;for(const p of particles){const velocity=p.p.clone().sub(p.old).multiplyScalar(.994);p.old.copy(p.p);p.p.add(velocity);p.p.y-=9.81*dt*dt;energy+=velocity.lengthSq();}
 for(let i=0;i<7;i++){for(const c of constraints){const delta=c.b.p.clone().sub(c.a.p),distance=delta.length();if(distance<1e-7)continue;const target=T.MathUtils.clamp(distance,c.min,c.max);delta.multiplyScalar((distance-target)/distance);const total=c.a.invMass+c.b.invMass;c.a.p.addScaledVector(delta,c.a.invMass/total);c.b.p.addScaledVector(delta,-c.b.invMass/total);}if(i===3||i===6)for(const p of particles)contact(p,time);}
 quiet=energy<.00008?quiet+dt:0;sleeping=quiet>2&&!wet;
 }
 function pose(){root.updateWorldMatrix(true,true);const hips=byName.get('Hips');if(!hips)return;hips.bone.position.copy(hips.bone.parent.worldToLocal(hips.p.clone()));hips.bone.updateWorldMatrix(false,true);
 for(const b of bind){if(!b.bone||!b.child)continue;const current=b.child.getWorldPosition(new T.Vector3()).sub(b.bone.getWorldPosition(new T.Vector3())).normalize(),wanted=b.b.p.clone().sub(b.a.p).normalize();if(!current.lengthSq()||!wanted.lengthSq())continue;const q=b.bone.getWorldQuaternion(new T.Quaternion()),delta=new T.Quaternion().setFromUnitVectors(current,wanted),parent=b.bone.parent.getWorldQuaternion(new T.Quaternion()).invert();b.bone.quaternion.copy(parent.multiply(delta.multiply(q)));b.bone.updateWorldMatrix(false,true);}
 }
 return {start,get active(){return enabled;},get sleeping(){return sleeping;},get position(){return byName.get('Hips')?.p??root.position;},particles,reset(){enabled=false;sleeping=false;particles.length=0;},update(dt,time,detailed=true){if(!enabled)return;if(!sleeping){accumulator=Math.min(accumulator+dt,.25);const step=1/60;while(accumulator>=step){solve(step,time);accumulator-=step;}}pose();}};
}
