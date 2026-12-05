import * as T from './vendor/three.module.js';
export function createDroneExplosions(scene){
 const count=320,positions=new Float32Array(count*3),colors=new Float32Array(count*3),sizes=new Float32Array(count),alpha=new Float32Array(count),kind=new Float32Array(count),ageData=new Float32Array(count),particles=Array.from({length:count},()=>({life:0,max:1,v:new T.Vector3(),kind:0}));let next=0;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setAttribute('size',new T.BufferAttribute(sizes,1));geo.setAttribute('alpha',new T.BufferAttribute(alpha,1));geo.setAttribute('kind',new T.BufferAttribute(kind,1));geo.setAttribute('age',new T.BufferAttribute(ageData,1));
 const vertexShader=`attribute float size;attribute float alpha;attribute float kind;attribute float age;varying vec3 tint;varying float opacity;varying float type;varying float progress;void main(){tint=color;opacity=alpha;type=kind;progress=age;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*650./max(1.,-p.z),kind==1.25?3.0:kind<1.5?1.5:2.0,220.);}`;
 const fragmentShader=`uniform bool smokePass;varying vec3 tint;varying float opacity;varying float type;varying float progress;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){if((type>1.5)!=smokePass||opacity<.001)discard;vec2 uv=gl_PointCoord-.5;float r=length(uv)*2.;if(r>1.)discard;
 float cloud=noise(uv*7.+progress*.8)*.65+noise(uv*16.-progress)*.35;
 float edge=1.-smoothstep(.35+cloud*.24,1.,r);vec3 color=tint;
 if(type<.5)color=mix(vec3(1.,.13,.025),vec3(1.8,1.35,.72),pow(1.-r,2.)*(1.-progress));
 else if(type==1.25)color=mix(vec3(1.4,.4,.055),vec3(4.,3.2,2.),(1.-r)*(1.-progress));
 else if(type>1.5)color*=.65+.65*cloud;
 gl_FragColor=vec4(color,opacity*edge*(type>1.5?.55+cloud*.45:1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
 const makeMaterial=smokePass=>new T.ShaderMaterial({uniforms:{smokePass:{value:smokePass}},transparent:true,depthWrite:false,vertexColors:true,blending:smokePass?T.NormalBlending:T.AdditiveBlending,vertexShader,fragmentShader});
 const points=new T.Points(geo,makeMaterial(false)),smoke=new T.Points(geo,makeMaterial(true));for(const object of[points,smoke]){object.frustumCulled=false;object.visible=false;scene.add(object);}
 const debris=new T.InstancedMesh(new T.BoxGeometry(.18,.08,.4),new T.MeshStandardMaterial({color:0x444c53,metalness:.65,roughness:.5}),36);debris.frustumCulled=false;debris.visible=false;scene.add(debris);const chunks=Array.from({length:36},()=>({life:0,p:new T.Vector3(),v:new T.Vector3(),spin:new T.Vector3(),r:new T.Euler()})),dummy=new T.Object3D();let chunkNext=0;
 // Short incandescent fragments are drawn together, with dimmer trailing ends.
 const capacity=96,streaks=Array.from({length:capacity},()=>({life:0,p:new T.Vector3(),v:new T.Vector3()}));
 const streakGeo=new T.BufferGeometry(),ends=new T.Float32BufferAttribute(capacity*6,3),heat=new T.Float32BufferAttribute(capacity*6,3);
 streakGeo.setAttribute('position',ends);streakGeo.setAttribute('color',heat);
 const streakMesh=new T.LineSegments(streakGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 streakMesh.visible=false;streakMesh.frustumCulled=false;scene.add(streakMesh);
 let streakCursor=0;
 const bounce=new T.Vector3(),spread=new T.Vector3();
 function impactSparks(point,normal,incoming,velocity){
  bounce.copy(incoming).reflect(normal);
  for(let j=0;j<9;j++){
   const f=streaks[streakCursor++%capacity];f.max=f.life=.09+Math.random()*.21;
   spread.randomDirection();if(spread.dot(normal)<0)spread.reflect(normal);
   f.v.copy(bounce).multiplyScalar(3+Math.random()*6).addScaledVector(spread,2+Math.random()*5).addScaledVector(normal,2).addScaledVector(velocity,.65);
   f.p.copy(point).addScaledVector(normal,.035);
  }
  const i=next++%count,p=particles[i];p.kind=kind[i]=1.25;p.scale=1;p.max=p.life=.10;
  p.v.copy(velocity);point.toArray(positions,i*3);
 }
 function updateSparks(dt){
  let n=0;
  for(const f of streaks){
   if((f.life=Math.max(0,f.life-dt))===0)continue;
   f.v.multiplyScalar(Math.exp(-4*dt));f.v.y-=9.8*dt;f.p.addScaledVector(f.v,dt);
   const tail=Math.min(.022,f.max-f.life),h=f.life/f.max;
   ends.setXYZ(n,f.p.x-f.v.x*tail,f.p.y-f.v.y*tail,f.p.z-f.v.z*tail);
   heat.setXYZ(n++,.58*h,.095*h,.012*h);
   ends.setXYZ(n,f.p.x,f.p.y,f.p.z);heat.setXYZ(n++,3*h,1.7*h*h,.7*h*h*h);
  }
  streakGeo.setDrawRange(0,n);streakMesh.visible=n>0;if(n){ends.needsUpdate=true;heat.needsUpdate=true;}
 }
 return{damage(origin,hits,impact,normal,incoming,velocity){
 if(impact&&normal)impactSparks(origin,normal,incoming,velocity);
 const sparks=impact?(normal?0:8):(hits>=5?2:0),smoke=hits>=3?2:0;
 for(let j=0;j<sparks+smoke;j++){
  const i=next++%count,p=particles[i],spark=j<sparks;
  p.kind=kind[i]=spark?1:2;p.scale=spark?2:1+hits*.25;
  p.max=p.life=spark?.22+Math.random()*.33:1.3+Math.random()*1.1;
  p.v.set((Math.random()-.5)*(spark?17:2),spark?2+Math.random()*9:2.5+Math.random()*2,(Math.random()-.5)*(spark?17:2));
  origin.toArray(positions,i*3);
 }
 },trail(origin,velocity){
 for(const type of [0,2]){
  const i=next++%count,p=particles[i];p.scale=1;p.kind=kind[i]=type;
  p.max=p.life=type===0?.26+Math.random()*.18:2.3+Math.random()*1.3;
  p.v.copy(velocity).multiplyScalar(type===0?.48:.14);p.v.x+=1+Math.random()*1.6;p.v.y+=1.8+Math.random();p.v.z+=Math.random()-.5;
  origin.toArray(positions,i*3);
 }
 },burst(origin,impactVelocity=null){const scale=impactVelocity?T.MathUtils.clamp(impactVelocity.length()/24,1.6,2.6):1;points.visible=smoke.visible=debris.visible=true;for(let j=0;j<(impactVelocity?144:80);j++){const i=next++%count,p=particles[i];p.scale=scale;p.kind=impactVelocity?(j<29?0:j<86?1:2):(j<12?0:j<52?1:2);p.max=p.life=p.kind===0?.38:p.kind===1?.65+Math.random()*.65:2.8+Math.random()*1.5;p.v.set((Math.random()-.5)*2,Math.random()*1.5-.3,(Math.random()-.5)*2).multiplyScalar(p.kind===1?22:p.kind===0?8:2.6);if(impactVelocity){p.v.multiplyScalar(Math.sqrt(scale));p.v.y+=2.6;p.v.addScaledVector(impactVelocity,-.09);}kind[i]=p.kind;positions.set([origin.x,origin.y,origin.z],i*3);}
 for(let j=0;j<(impactVelocity?22:12);j++){const c=chunks[chunkNext++%36];c.scale=scale;c.life=3.2;c.p.copy(origin);c.v.set((Math.random()-.5)*20,4+Math.random()*10,(Math.random()-.5)*20);if(impactVelocity)c.v.addScaledVector(impactVelocity,-.16);c.spin.set(Math.random()*10,Math.random()*10,Math.random()*10);}
 },clear(){for(const f of streaks)f.life=0;streakMesh.visible=false;points.visible=smoke.visible=debris.visible=false;alpha.fill(0);for(const p of particles)p.life=0;for(const c of chunks)c.life=0;},update(dt){updateSparks(dt);let active=false;for(let i=0;i<count;i++){const p=particles[i];p.life=Math.max(0,p.life-dt);alpha[i]=0;if(!p.life)continue;active=true;const age=1-p.life/p.max;ageData[i]=age;p.v.multiplyScalar(Math.exp(-dt*(p.kind===2?1.3:.7)));p.v.y+=dt*(p.kind===2?1.8:p.kind===0?2:-9.8);positions[i*3]+=p.v.x*dt;positions[i*3+1]+=p.v.y*dt;positions[i*3+2]+=p.v.z*dt;sizes[i]=p.kind===0?2.8+age*7:p.kind===1?.14:p.kind===1.25?.35*(1.-age):2.2+age*7.5;sizes[i]*=p.scale;alpha[i]=(p.kind===2?.48:.95)*(1-age)*(p.kind===2?Math.min(1,age*9):1);colors.set(p.kind===2?[.095,.10,.115]:[1,p.kind===0?.65:.32,.055],i*3);}
 for(let i=0;i<chunks.length;i++){const c=chunks[i];c.life=Math.max(0,c.life-dt);if(c.life){active=true;c.v.y-=9.8*dt;c.p.addScaledVector(c.v,dt);c.r.x+=c.spin.x*dt;c.r.y+=c.spin.y*dt;c.r.z+=c.spin.z*dt;}dummy.position.copy(c.p);dummy.rotation.copy(c.r);dummy.scale.setScalar(c.life?c.scale*Math.min(1.3,c.life*3):0);dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix);}points.visible=smoke.visible=debris.visible=active;debris.instanceMatrix.needsUpdate=true;for(const a of Object.values(geo.attributes))a.needsUpdate=true;}};
}
