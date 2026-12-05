import * as T from './vendor/three.module.js';
import {createSternWake} from './stern-wake.js';
import {createWakeMaterial} from './ocean-foam.js';
import {waterSurfaceEffects} from './water-surface-effects.js';
export function createWatercraftEffects(scene,wave){
 scene=waterSurfaceEffects(scene);
 const geometry=new T.PlaneGeometry(1,1,2,3).rotateX(-Math.PI/2);
 const stage=new T.InstancedBufferAttribute(new Float32Array(180),1).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('wakeAge',stage);
 const material=createWakeMaterial();
 const foam=new T.InstancedMesh(geometry,material,180);foam.count=0;foam.frustumCulled=false;foam.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(foam);
 const stamps=Array.from({length:180},()=>({life:0}));let cursor=0,carry=0;
 const raftWake=createSternWake(scene,3.65,1.8),skiWake=createSternWake(scene,1.4,.83),escortWake=createSternWake(scene,1.4,.83);
 const count=700,coords=new Float32Array(count*3),sizes=new Float32Array(count),alphas=new Float32Array(count);
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));geom.setAttribute('size',new T.BufferAttribute(sizes,1));geom.setAttribute('alpha',new T.BufferAttribute(alphas,1));
 const spray=new T.Points(geom,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pixelRatio:{value:Math.min(devicePixelRatio,2)}},vertexShader:'attribute float size;attribute float alpha;varying float a;uniform float pixelRatio;void main(){a=alpha;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(size*240./max(1.,-p.z),1.,18.)*pixelRatio;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(.80,.93,.96,a*(1.-d*d));}'}));spray.frustumCulled=false;scene.add(spray);
 const rippleMaterial=new T.MeshBasicMaterial({color:0xb9dce0,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide});const ripples=Array.from({length:24},()=>{const mesh=new T.Mesh(new T.RingGeometry(.82,1,40).rotateX(-Math.PI/2),rippleMaterial.clone());mesh.visible=false;scene.add(mesh);return {mesh,life:0,x:0,z:0};});let rippleCursor=0;
 const droplets=Array.from({length:count},()=>({life:0}));let dropCursor=0,sprayCarry=0;const dummy=new T.Object3D();
 // Each emitter carries fractional time so spray density is independent of frame rate.
 const emitters=[0,0,0];
 function bowSpray(craft,slot,dt,time){
  const raft=!!craft?.raft,speed=craft?.speed??0;
  const power=T.MathUtils.smoothstep(speed,raft?4:5,raft?16:20);
  if(!power||!craft.mesh.visible){emitters[slot]=0;return;}
  const sx=Math.sin(craft.yaw),cz=Math.cos(craft.yaw);
  emitters[slot]+=Math.min(dt,.10)*power*(raft?18:14);
  while(emitters[slot]>=1){
   emitters[slot]--;
   for(const side of [-1,1]){
    // The raft cuts two bow waves at its pontoon noses. The ski widens from
    // the nose to the chines. Displaced water peels outward and trails aft.
    const along=Math.random(),bow=raft?3.52-along*2.50:1.55-along*1.22;
    const beam=raft?1.68+.66*Math.sqrt(along):.13+.42*Math.sqrt(along);
    const x=craft.x-sx*bow+cz*side*beam,z=craft.z-cz*bow-sx*side*beam;
    const surface=wave(x,z,time);
    for(let i=0;i<3;i++){
     const mist=i===2,out=side*(.8+power*(1.8+Math.random()*2.4));
     const forward=speed*(.29+.28*Math.random()),lift=(mist?2.05:1.05)+power*(1.4+Math.random()*2)*(1-.40*along);
     const d=droplets[dropCursor++%count],life=2*lift/9.8;
     Object.assign(d,{x,y:surface+.07+i*.025,z,vx:-sx*forward+cz*out,vz:-cz*forward-sx*out,
      vy:lift,life,max:life,size:(mist?.045:.16)+Math.random()*(mist?.055:.14)});
    }
    if(along<.45){
     const stamp=stamps[cursor++%stamps.length],life=.52+.32*power;
     Object.assign(stamp,{x,z,life,max:life,angle:craft.yaw-side*.32,dx:cz*side*.65,dz:-sx*side*.65,width:(raft?.39:.25)+power*.22});
    }
   }
  }
 }
 function spawn(v,t){const f=new T.Vector3(Math.sin(v.yaw),0,Math.cos(v.yaw)),side=new T.Vector3(f.z,0,-f.x);if(!v.raft)for(const sign of [-1,0,1]){const s=stamps[cursor++%stamps.length];Object.assign(s,{x:v.x+f.x*(v.raft?3.5:1.5)+side.x*sign*(v.raft?1.65:.32),z:v.z+f.z*(v.raft?3.5:1.5)+side.z*sign*(v.raft?1.65:.32),life:3.6,max:3.6,angle:v.yaw+sign*.32,dx:side.x*sign*.48+f.x*.2,dz:side.z*sign*.48+f.z*.2,width:v.raft?.35:sign===0?1.3:.85});}if(v.raft)for(const sign of[-1,1]){const s=stamps[cursor++%stamps.length];Object.assign(s,{x:v.x-f.x*3.25+side.x*sign*1.65,z:v.z-f.z*3.25+side.z*sign*1.65,life:.65,max:.65,angle:v.yaw+sign*.3,dx:side.x*sign*.2,dz:side.z*sign*.2,width:.38});}}
 return {shuttleSplash(point,time,velocity){
  const strength=T.MathUtils.clamp(velocity.length()/38,.7,1.55);
  for(let i=0;i<190;i++){
   const d=droplets[dropCursor++%count],angle=Math.random()*Math.PI*2;
   const x=Math.cos(angle),z=Math.sin(angle),crown=i<135;
   const radial=(crown?4+Math.random()*4:Math.random()*2)*strength;
   const vy=(crown?5+Math.random()*5:9+Math.random()*5)*strength;
   const radius=crown?1.6+Math.random():Math.random(),life=2*vy/9.8;
   Object.assign(d,{x:point.x+x*radius,y:point.y+.14,z:point.z+z*radius,
    vx:x*radial+velocity.x*.12,vy,vz:z*radial+velocity.z*.12,life,max:life,size:.18+Math.random()*.43});
  }
  for(let i=0;i<16;i++){
   const angle=(i+Math.random()*.5)*Math.PI/8,x=Math.sin(angle),z=Math.cos(angle),life=3+Math.random();
   Object.assign(stamps[cursor++%stamps.length],{x:point.x+x*2,z:point.z+z*2,life,max:life,angle,
    dx:x*strength*2,dz:z*strength*2,width:1.25});
  }
 },swimStroke(x,z,time,yaw=0){const side=Math.sin(time*2)>0?1:-1,px=x+Math.cos(yaw)*side*.45,pz=z-Math.sin(yaw)*side*.45;const r=ripples[rippleCursor++%ripples.length];Object.assign(r,{x:px,z:pz,life:.65});r.mesh.visible=true;for(let i=0;i<8;i++){const d=droplets[dropCursor++%count],a=Math.random()*Math.PI*2;Object.assign(d,{x:px,y:wave(px,pz,time)+.02,z:pz,vx:Math.cos(a)*.35,vy:.3+Math.random()*.5,vz:Math.sin(a)*.35,life:.35,max:.35,size:.015+Math.random()*.02});}},bulletSplash(x,z,time){const r=ripples[rippleCursor++%ripples.length];Object.assign(r,{x,z,life:1.2});r.mesh.visible=true;for(let i=0;i<32;i++){const d=droplets[dropCursor++%count],angle=Math.random()*Math.PI*2,speed=.3+Math.random()*1.1;Object.assign(d,{x,y:wave(x,z,time)+.04,z,vx:Math.cos(angle)*speed,vy:1.5+Math.random()*2.8,vz:Math.sin(angle)*speed,life:.7,max:.7,size:.02+Math.random()*.04});}},splash(x,z,time){for(let i=0;i<100;i++){const d=droplets[dropCursor++%count],angle=Math.random()*Math.PI*2,speed=1+Math.random()*3;Object.assign(d,{x,y:wave(x,z,time)+.2,z,vx:Math.cos(angle)*speed,vy:2+Math.random()*3,vz:Math.sin(angle)*speed,life:1,max:1,size:.05+Math.random()*.08});}spawn({x,z,yaw:0},time);},update(dt,time,vehicle,patrol,raft,listener){
  raftWake.update(raft??(vehicle?.raft?vehicle:null),time);
  skiWake.update(vehicle?.raft?null:vehicle,time);
  escortWake.update(patrol,time);
  for(const r of ripples){r.life=Math.max(0,r.life-dt);r.mesh.visible=r.life>0;if(r.life>0){const age=1.2-r.life;r.mesh.position.set(r.x,wave(r.x,r.z,time)+.025,r.z);r.mesh.rotation.set(Math.atan2(wave(r.x,r.z+.1,time)-wave(r.x,r.z-.1,time),.2),0,-Math.atan2(wave(r.x+.1,r.z,time)-wave(r.x-.1,r.z,time),.2));r.mesh.scale.setScalar(.07+age*1.25);r.mesh.material.opacity=.5*(r.life/1.2)**2;}}
  const movingRaft=raft??(vehicle?.raft?vehicle:null);
  bowSpray(movingRaft,0,dt,time);
  bowSpray(vehicle?.jetski?vehicle:null,1,dt,time);
  const nearbyPatrol=patrol&&(!listener||Math.hypot(patrol.x-listener.x,patrol.z-listener.z)<160);
  bowSpray(nearbyPatrol&&patrol!==vehicle?patrol:null,2,dt,time);
  if(movingRaft&&movingRaft.speed>.3){
   carry+=dt*movingRaft.speed;
   if(carry>1.2){carry%=1.2;spawn(movingRaft,time);}
  }else carry=0;
  const speed=vehicle?Math.abs(vehicle.speed):0;
  if(vehicle&&!vehicle.raft&&!vehicle.jetski&&speed>2){sprayCarry+=dt*Math.min(230,speed*9);while(sprayCarry>1){sprayCarry--;const d=droplets[dropCursor++%count],sign=Math.random()>.5?1:-1,fX=Math.sin(vehicle.yaw),fZ=Math.cos(vehicle.yaw);Object.assign(d,{x:vehicle.x+fX*1.35+fZ*sign*.35,y:wave(vehicle.x,vehicle.z,time)+.15,z:vehicle.z+fZ*1.35-fX*sign*.35,vx:fX*(2+speed*.15)+fZ*sign*(1+Math.random()*2),vy:1+Math.random()*Math.min(4,speed*.15),vz:fZ*(2+speed*.15)-fX*sign*(1+Math.random()*2),life:.6+Math.random()*.6,max:1.2,size:.035+Math.random()*.09});}}else sprayCarry=0;
  material.uniforms.clock.value=time;let visible=0;
  for(const s of stamps){
   s.life=Math.max(0,s.life-dt);if(s.life<=0)continue;
   const age=s.max-s.life;s.x+=s.dx*dt;s.z+=s.dz*dt;
   dummy.position.set(s.x,0,s.z);dummy.rotation.set(0,s.angle,0);
   dummy.scale.set(s.width+age*.65,1,2+age);dummy.updateMatrix();
   stage.setX(visible,age/s.max);foam.setMatrixAt(visible++,dummy.matrix);
  }
  foam.count=visible;if(visible){foam.instanceMatrix.needsUpdate=true;stage.needsUpdate=true;}
  for(let i=0;i<count;i++){const d=droplets[i];d.life-=dt;if(d.life>0){d.vy-=9.8*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.y<wave(d.x,d.z,time))d.life=0;coords[i*3]=d.x;coords[i*3+1]=d.y;coords[i*3+2]=d.z;sizes[i]=d.size;alphas[i]=Math.max(0,d.life/d.max)*.7}else alphas[i]=0;}geom.attributes.position.needsUpdate=true;geom.attributes.size.needsUpdate=true;geom.attributes.alpha.needsUpdate=true;
 }};
}
export class WatercraftAudio{
 start(){if(this.context){this.context.resume();return}try{
  const c=this.context=new AudioContext(),master=this.master=c.createGain();master.gain.value=0;const pan=this.pan=c.createStereoPanner();master.connect(pan);pan.connect(c.destination);
  const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=500;filter.Q.value=.7;filter.connect(master);this.filter=filter;
  this.oscillators=[['sawtooth',50,.06],['triangle',100,.12],['sine',25,.09]].map(([type,freq,volume])=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;g.gain.value=volume;o.connect(g);g.connect(filter);o.start();return o});
  const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate),channel=buffer.getChannelData(0);for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1;const fade=Math.min(2048,channel.length/4);for(let i=0;i<fade;i++){const t=i/fade,s=t*t*(3-2*t);channel[i]*=s;channel[channel.length-1-i]*=s;}
  const noise=c.createBufferSource();noise.buffer=buffer;noise.loop=true;const water=c.createBiquadFilter();water.type='bandpass';water.frequency.value=1600;water.Q.value=.3;const waterGain=this.water=c.createGain();waterGain.gain.value=0;noise.connect(water);water.connect(waterGain);waterGain.connect(master);noise.start();
 }catch{}}
 update(vehicle,enabled,dt,listener=null,yaw=0){if(!this.context)return;const c=this.context,speed=vehicle?Math.abs(vehicle.speed):0,raft=!!vehicle?.raft,now=c.currentTime,rpm=raft?43+speed*24:50+speed*3.2;
 const x=vehicle?.x??0,z=vehicle?.z??0,dx=listener?x-listener.x:0,dz=listener?z-listener.z:0,distance=listener?Math.hypot(dx,dz,(vehicle?.mesh?.position.y??0)+.7-listener.y):0,attenuation=raft?Math.max(0,1-distance/100)**2/(1+distance*.035):1;
 const vibration=1+.025*Math.sin(now*11.7)+.012*Math.sin(now*19.3);
 this.master.gain.setTargetAtTime(vehicle&&enabled?(raft?.46*attenuation:.65):0,now,.12);
 this.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(5,distance))),now,.1);
 this.oscillators[0].frequency.setTargetAtTime(rpm*vibration,now,.15);this.oscillators[1].frequency.setTargetAtTime(rpm*2.02*vibration,now,.18);this.oscillators[2].frequency.setTargetAtTime(rpm*.5,now,.15);
 this.filter.frequency.setTargetAtTime(raft?380+speed*140:300+speed*45,now,.15);this.water.gain.setTargetAtTime(Math.min(.4,speed*(raft?.055:.01)),now,.15);
 }
}
