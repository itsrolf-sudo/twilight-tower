import * as T from './vendor/three.module.js';

// Fixed pool: no geometry allocations or extra draw calls per hit.
export function createPlayerHitEffects(scene, wave, ground) {
 const count=256, mesh=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshStandardMaterial({color:0x921b21,roughness:.30,metalness:0,emissive:0x2e0507,emissiveIntensity:.28}),count);
 mesh.name='player-blood-droplets';mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const particles=Array.from({length:count},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0,max:1,size:0})),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);let cursor=0;
 function clear(){for(let i=0;i<count;i++){particles[i].life=0;dummy.scale.setScalar(0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.visible=false;}
 const mistCanvas=document.createElement('canvas');mistCanvas.width=mistCanvas.height=64;const ctx=mistCanvas.getContext('2d');const gradient=ctx.createRadialGradient(32,32,3,32,32,31);gradient.addColorStop(0,'rgba(170,22,29,.65)');gradient.addColorStop(.4,'rgba(130,12,20,.40)');gradient.addColorStop(1,'rgba(100,8,14,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);for(let i=0;i<35;i++){ctx.fillStyle='rgba(180,25,32,.8)';ctx.beginPath();ctx.arc(9+(i*17)%46,9+(i*23)%46,1+(i%3)*.5,0,Math.PI*2);ctx.fill();}const texture=new T.CanvasTexture(mistCanvas);texture.colorSpace=T.SRGBColorSpace;
 const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.65}),24);mist.frustumCulled=false;mist.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mist);const clouds=Array.from({length:24},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0,size:0}));let cloudCursor=0;
 const clearMist=()=>{clouds.forEach((p,i)=>{p.life=0;dummy.scale.setScalar(0);dummy.updateMatrix();mist.setMatrixAt(i,dummy.matrix);});mist.instanceMatrix.needsUpdate=true;mist.visible=false;};
 clear();clearMist();
 return {clear(){clear();clearMist();},burst(point,source){
  const outward=source.clone().sub(point).normalize();
  for(let j=0;j<48;j++){const p=particles[cursor++%count];p.p.copy(point).addScaledVector(outward,.16);p.v.copy(outward).multiplyScalar(1.1+Math.random()*2.8);p.v.x+=(Math.random()-.5)*2.1;p.v.z+=(Math.random()-.5)*2.1;p.v.y+=Math.random()*1.8;p.life=p.max=.45+Math.random()*.55;p.size=.022+Math.random()*.036;}
  for(let i=0;i<6;i++){const p=clouds[cloudCursor++%24];p.p.copy(point).addScaledVector(outward,.22);p.p.x+=(Math.random()-.5)*.25;p.p.y+=(Math.random()-.5)*.28;p.v.copy(outward).multiplyScalar(.5+Math.random());p.v.y+=.3;p.life=.22+Math.random()*.15;p.size=.25+Math.random()*.25;}mist.visible=true;
  mesh.visible=true;
 },update(dt,time,camera){let live=0;for(let i=0;i<count;i++){const p=particles[i];if(p.life>0){p.life=Math.max(0,p.life-dt);p.v.multiplyScalar(Math.exp(-dt*1.3));p.v.y-=9.8*dt;p.p.addScaledVector(p.v,dt);const floor=ground(p.p.x,p.p.z)??wave(p.p.x,p.p.z,time);if(p.p.y<=floor)p.life=0;}
  if(p.life>0){live++;dummy.position.copy(p.p);dummy.quaternion.setFromUnitVectors(up,p.v.clone().normalize());const radius=p.size*Math.min(1,p.life/.18);dummy.scale.set(radius,radius*(1+Math.min(p.v.length()*.35,2.6)),radius);}else dummy.scale.setScalar(0);
  dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
 }mesh.instanceMatrix.needsUpdate=true;mesh.visible=live>0;let mistLive=0;clouds.forEach((p,i)=>{p.life=Math.max(0,p.life-dt);if(p.life>0){mistLive++;p.p.addScaledVector(p.v,dt);dummy.position.copy(p.p);if(camera)dummy.quaternion.copy(camera.quaternion);const size=p.size*Math.min(1,p.life/.08);dummy.scale.set(size*1.4,size,1);}else dummy.scale.setScalar(0);dummy.updateMatrix();mist.setMatrixAt(i,dummy.matrix);});mist.instanceMatrix.needsUpdate=true;mist.visible=mistLive>0;},get activeCount(){return particles.filter(p=>p.life>0).length;}};
}

// Cloth snap, low body thump and short wet transient; randomized for repeated hits.
export class PlayerHitAudio {
 start(){try{this.context??=new AudioContext();const c=this.context;if(c.state==='suspended')c.resume();if(!this.master){this.master=c.createGain();this.master.connect(c.destination);this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}}catch{}}
 setEnabled(value){if(this.master)this.master.gain.setTargetAtTime(value?.65:0,this.context.currentTime,.012);}
 play(){this.start();const c=this.context;if(!c||!this.master)return;const t=c.currentTime,pitch=.88+Math.random()*.24;
  for(const [frequency,level,duration,delay] of [[2400,.28,.055,0],[650,.42,.16,.008],[1300,.18,.11,.03]]){const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=this.noise;source.playbackRate.value=pitch;filter.type='bandpass';filter.frequency.value=frequency*pitch;filter.Q.value=.7;gain.gain.setValueAtTime(.0001,t+delay);gain.gain.exponentialRampToValueAtTime(level,t+delay+.003);gain.gain.exponentialRampToValueAtTime(.0001,t+delay+duration);source.connect(filter);filter.connect(gain);gain.connect(this.master);source.start(t+delay,Math.random()*.3);source.stop(t+delay+duration);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};}
  const oscillator=c.createOscillator(),gain=c.createGain();oscillator.type='sine';oscillator.frequency.setValueAtTime(145*pitch,t);oscillator.frequency.exponentialRampToValueAtTime(48,t+.13);gain.gain.setValueAtTime(.28,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.17);oscillator.connect(gain);gain.connect(this.master);oscillator.start(t);oscillator.stop(t+.18);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
 }
}
