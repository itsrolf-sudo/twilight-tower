import {bridgeSurfaces} from './skybridges.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export const trafficTiers={low:{count:288,near:12,range:4500},high:{count:864,near:28,range:6500},max:{count:1440,near:48,range:8500}};
const hash=n=>{const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x);};
// Rounded automotive panels, with shared geometry and no wheel components.
function rounded(w,h,d,r,segments=4){const g=new T.BoxGeometry(w,h,d,segments,segments,segments),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),q=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(T.MathUtils.clamp(v.x,-w/2+r,w/2-r),T.MathUtils.clamp(v.y,-h/2+r,h/2-r),T.MathUtils.clamp(v.z,-d/2+r,d/2-r));v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z);}return g;}
// Rounded horizontal sections give the windshield, roof and sill a common contour.
function shell(rows,steps){
 const vertices=[],indices=[],uv=[];let ring=0;
 for(const [y,w,d,r,shift=0] of rows){
  for(let corner=0;corner<4;corner++)for(let i=0;i<=steps;i++){
   const a=(corner+i/steps)*Math.PI/2;
   vertices.push((corner===0||corner===3?1:-1)*(w/2-r)+Math.cos(a)*r,y,
    (corner<2?1:-1)*(d/2-r)+Math.sin(a)*r+shift);
   uv.push((corner+i/steps)/4,y); 
  }
  ring=4*(steps+1);
 }
 for(let j=1;j<rows.length;j++)for(let i=0;i<ring;i++){
  const a=(j-1)*ring+i,b=(j-1)*ring+(i+1)%ring;
  indices.push(a,a+ring,b,b,a+ring,b+ring);
 }
 for(let i=1;i<ring-1;i++){const top=(rows.length-1)*ring;indices.push(0,i,i+1,top,top+i+1,top+i);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const vehicleScale=1.12;
export function shuttleGeometry(level=0){const parts=new Map(),add=(g,x,y,z,k)=>{g=g.index?g.toNonIndexed():g;g.translate(x,y,z);if(!parts.has(k))parts.set(k,[]);parts.get(k).push(g);},box=(w,h,d,x,y,z,k,r=.06)=>add(rounded(w,h,d,Math.min(r,w*.45,h*.45,d*.45),level||Math.min(w,h,d)<.12?2:3),x,y,z,k);
 const steps=level===0?6:level===1?3:1;
 // Each horizontal ring has its own longitudinal offset. The windshield sweeps
 // back into the roof while the rear stays almost upright.
 const band=(rows,key)=>add(shell(rows,steps),0,0,0,key);
 band([[-.31,2.32,6.67,.57],[-.23,2.66,6.98,.62],[-.12,2.79,7.08,.62]],'dark');
 band([[-.14,2.68,6.99,.61],[-.04,2.82,7.17,.64],[.26,2.85,7.19,.64],[.46,2.73,7.08,.60]],'white');
 band([[.45,2.73,7.08,.60],[.55,2.73,7.08,.59],
  [1.16,2.69,6.94,.58,-.05],[1.69,2.61,6.59,.56,-.18],
  [1.96,2.49,6.17,.53,-.31],[2.07,2.41,5.91,.51,-.38]],level?'dark':'glass');
 band([[1.99,2.5,6.09,.55,-.33],[2.1,2.44,5.96,.56,-.37],[2.22,2.14,5.62,.51,-.39]],'white');
 // Side plates follow the rising sill and rake of the front pillars. Build
 // them as closed panels so the cut lines remain visible from oblique angles.
 function plate(side,outline,key,x,thickness){
  const path=new T.Shape(outline.map(([z,y])=>new T.Vector2(-side*z,y)));
  const g=new T.ExtrudeGeometry(path,{depth:thickness,bevelEnabled:false});
  g.rotateY(side*Math.PI/2);add(g,side*x,0,0,key);
 }
 function strip(points,r,key){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  add(new T.TubeGeometry(curve,level?6:12,r,level?3:5,false),0,0,0,key);
 }
 for(const side of [-1,1]){
  plate(side,[[-2.96,.21],[-2.87,.82],[-2.44,.83],[-2.12,.56],[1.02,.56],[1.43,.24],[1.77,.24],[2.03,.66],[2.57,.71],[2.91,.53],[2.92,.22]],'white',1.343,.036);
  plate(side,[[-2.61,.11],[-2.4,.43],[.99,.43],[1.26,.17],[1.65,.17],[1.71,.095]],'dark',1.382,.016);
  if(level<2){
   plate(side,[[2.82,.49],[2.57,.53],[1.93,1.83],[1.61,2.01],[2.01,2.01],[2.24,1.75]],'white',1.272,.066);
   plate(side,[[-2.98,.58],[-2.62,.59],[-2.80,1.92],[-2.99,1.89]],'white',1.29,.05);
   for(const z of [-1.83,-.61,.6,1.67]){
    plate(side,[[z-.036,.50],[z+.045,.50],[z+.006,1.98],[z-.067,1.98]],'dark',1.288,.049);
   }
   strip([[side*1.396,.11,-2.51],[side*1.405,.16,-2.29],[side*1.405,.16,.90],[side*1.400,.092,1.33]],.022,'cyan');
   box(.035,.039,.26,side*1.417,.28,2.34,'indicator');
  }
  if(!level){
   strip([[side*.49,.423,3.51],[side*.97,.453,3.49],[side*1.21,.527,3.36],[side*1.32,.603,3.04]],.069,'dark');
   for(const z of [-1.8,-.59,.63])box(.04,.026,.15,side*1.35,.74,z+.13,'dark');
  }
  strip([[side*.53,.455,3.57],[side*.98,.489,3.55],[side*1.25,.557,3.40],[side*1.37,.62,3.04]],.033,'cyan');
  box(.66,.058,.067,side*.82,.41,-3.55,'red');
  if(!level){
   const badge=new T.PlaneGeometry(2.18,.183);badge.rotateY(side*Math.PI/2);add(badge,side*1.401,.31,-.77,'livery');
   strip([[side*.93,1.91,-2.71],[side*1.09,1.92,-2.35],[side*1.09,1.92,1.72],[side*.88,1.89,2.11]],.019,'warm');
   for(const z of [-2.30,2.13]){
    box(.58,.19,1.15,side*1.16,-.19,z,'dark',.085);
    box(.44,.041,.91,side*1.16,-.294,z,'cyan');
   }
   strip([[side*.72,2.22,-2.65],[side*.76,2.31,-2.21],[side*.76,2.31,1.59],[side*.67,2.22,2.04]],.032,'dark');
  }
 }
 if(!level){
  box(2.4,.08,6.44,0,.47,-.05,'dark');
  for(const x of [-.70,.70])for(const z of [-2.34,-1.06,.22,1.50]){
   box(.43,.23,.36,x,.61,z,'dark',.055);
   box(.63,.12,.54,x,.79,z,'inside',.055);
   const back=rounded(.59,.77,.15,.07,3);back.rotateX(-.13);add(back,x,1.16,z-.24,'inside');
   box(.38,.18,.13,x,1.59,z-.30,'inside');
   for(const dx of [-.31,.31])box(.047,.05,.38,x+dx,.96,z-.04,'dark');
  }
  box(1.75,.13,.45,0,.91,2.77,'dark');
 }
 const result={};for(const[k,geos]of parts){result[k]=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());}return result;
}
// Routes use arc-length tables: fixed headway and speed, no physics bodies.
// Each corridor occupies a reserved vertical band; opposite lanes are separated.
export function planShuttleRoutes(buildings,bridges=bridgeSurfaces){const cells=new Map();for(const b of buildings){const x=Math.floor(b.x/1100),z=Math.floor(b.z/1100),key=x+','+z;if(!cells.has(key))cells.set(key,{x:x*1100+550,z:z*1100+550,n:0});cells.get(key).n++;}
 const eligible=[...cells.values()].filter(c=>c.n>2).sort((a,b)=>b.n-a.n),sites=eligible.slice(0,14);
 // Fill the northern Manhattan gaps rather than only the densest downtown cells.
 for(const site of eligible.filter(c=>c.z>5000&&c.x<800).sort((a,b)=>b.z-a.z).slice(0,2))if(!sites.includes(site))sites.push(site);sites.push(...eligible.filter(c=>!sites.includes(c)).sort((a,b)=>a.z-b.z||a.x-b.x).slice(0,24-sites.length));const routes=[],bands=[];
 for(let k=0;k<sites.length;k++){const site=sites[k],express=k%4===0,rx=express?380:200,rz=express?1000:530;
  const curve=new T.CatmullRomCurve3([[-rx,-rz*.7],[-rx,rz*.7],[-rx*.6,rz],[rx*.6,rz],[rx,rz*.7],[rx,-rz*.7],[rx*.6,-rz],[-rx*.6,-rz]].map(([x,z])=>new T.Vector3(site.x+x,0,site.z+z)),true,'centripetal');curve.arcLengthDivisions=1024;const points=curve.getSpacedPoints(512),length=curve.getLength();
  let roof=35;for(const b of buildings){if(Math.abs(b.x-site.x)>rx+(b.w||0)/2+50||Math.abs(b.z-site.z)>rz+(b.d||0)/2+50)continue;for(const p of points)if(Math.abs(p.x-b.x)<(b.w||0)/2+22&&Math.abs(p.z-b.z)<(b.d||0)/2+22){roof=Math.max(roof,b.h+20);break;}}
  // Elevated spans may cross a route between their supporting footprints.
  for(const bridge of bridges)for(const p of points){const dx=p.x-bridge.start.x,dz=p.z-bridge.start.z,along=T.MathUtils.clamp(dx*bridge.dx+dz*bridge.dz,0,bridge.length);if(Math.hypot(dx-bridge.dx*along,dz-bridge.dz*along)<22){roof=Math.max(roof,bridge.y+(bridge.slope||0)*along+9+20);}}
  let y=roof+10+(express?50:0);while(bands.some(b=>Math.abs(y-b.y)<28&&Math.abs(site.x-b.x)<rx+b.rx+100&&Math.abs(site.z-b.z)<rz+b.rz+100))y+=28;bands.push({y,x:site.x,z:site.z,rx,rz});
  for(const direction of[1,-1])routes.push({points,length,y:y+(direction<0?10:0),direction,speed:express?64+hash(k)*15:k%3===0?16+hash(k)*5:30+hash(k)*15,phase:hash(k+direction)*length,express});
 }return routes;
}
export function laneChange(time,index){const phase=((time+index*13)%64+64)%64;let blend=phase<24?0:phase<32?T.MathUtils.smoothstep(phase,24,32):phase<56?1:1-T.MathUtils.smoothstep(phase,56,64);return {offset:-4+8*blend,signal:phase>=24&&phase<32?1:phase>=56?-1:0};}
const tempA=new T.Vector3(),tempB=new T.Vector3();
export function sampleShuttle(route,distance,out){const u=((distance%route.length)+route.length)%route.length/route.length*512,i=Math.floor(u),f=u-i;out.lerpVectors(route.points[i],route.points[i+1],f);out.y=route.y+3*Math.sin(distance/route.length*Math.PI*2);return out;}
function routeHeading(route,distance){const u=((distance%route.length)+route.length)%route.length/route.length*512,i=Math.floor(u),f=u-i,p=route.points,previous=p[(i+511)%512],next=p[(i+1)%512],current=p[i],after=p[(i+2)%512];return Math.atan2(((next.x-previous.x)*(1-f)+(after.x-current.x)*f)*route.direction,((next.z-previous.z)*(1-f)+(after.z-current.z)*f)*route.direction);}
export function shuttlePose(route,time,index,slots,object){const travel=route.phase+route.direction*(route.speed*(time+.25*Math.sin(time*.12+route.phase))+index*route.length/slots);sampleShuttle(route,travel,object.position);sampleShuttle(route,travel+route.direction*2,tempA);sampleShuttle(route,travel+route.direction*12,tempB);const yaw=routeHeading(route,travel),ahead=routeHeading(route,travel+route.direction*12),turn=Math.atan2(Math.sin(ahead-yaw),Math.cos(ahead-yaw));object.rotation.set(-Math.atan2(tempA.y-object.position.y,2),yaw,T.MathUtils.clamp(-turn*route.speed*.07,-.2,.2),'YXZ');const lane=laneChange(time,index);object.position.x+=Math.cos(yaw)*lane.offset;object.position.z-=Math.sin(yaw)*lane.offset;object.position.y+=.12*Math.sin(time*.7+index);const size=[.88,1,1.14][index%3];object.scale.set(vehicleScale,vehicleScale,size*vehicleScale);object.updateMatrix();return object.matrix;}
export function createShuttleTraffic(scene,buildings,waterMaterial=null,crashEffects={}){const routes=planShuttleRoutes(buildings),materials={white:new T.MeshPhysicalMaterial({color:0xe4e4e1,metalness:.34,roughness:.255,clearcoat:.89,clearcoatRoughness:.135}),glass:new T.MeshPhysicalMaterial({color:0x455763,metalness:.15,roughness:.105,clearcoat:.85,clearcoatRoughness:.08,transparent:true,opacity:.35,depthWrite:false}),dark:new T.MeshStandardMaterial({color:0x101e29,roughness:.33,metalness:.42}),inside:new T.MeshStandardMaterial({color:0x9d9280,emissive:0x32281d,emissiveIntensity:.35,roughness:.8}),indicator:new T.MeshStandardMaterial({color:0xffaa32,emissive:0xff7708,emissiveIntensity:2,roughness:.4}),cyan:new T.MeshStandardMaterial({color:0xb0edff,emissive:0x39caff,emissiveIntensity:2.2,roughness:.3}),red:new T.MeshStandardMaterial({color:0xff5862,emissive:0xff1838,emissiveIntensity:2,roughness:.4})};
 materials.warm=new T.MeshStandardMaterial({color:0xffe2b2,emissive:0xffc281,emissiveIntensity:1.35});
 materials.livery=new T.MeshStandardMaterial({metalness:.53,roughness:.43});
 if(typeof document!=='undefined'){materials.livery.map=new T.TextureLoader().load('./assets/shuttle/nexus-sill.webp');materials.livery.map.colorSpace=T.SRGBColorSpace;}
 materials.indicator.onBeforeCompile=s=>{s.vertexShader='varying float indicatorSide;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n indicatorSide=position.x;');s.fragmentShader='varying float indicatorSide;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float indicatorOn=indicatorSide>0.?vColor.r:vColor.g;diffuseColor.rgb=vec3(.7,.25,.02)*indicatorOn;');s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=indicatorOn;');};materials.indicator.customProgramCacheKey=()=> 'shuttle-indicator-v1';
 const pools=[0,1,2].map(level=>{const group=new T.Group();group.name='shuttle-lod-'+level;scene.add(group);const meshes=Object.entries(shuttleGeometry(level)).map(([key,geo])=>{const mesh=new T.InstancedMesh(geo,materials[key],1440);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.userData.indicator=key==='indicator';if(mesh.userData.indicator)for(let i=0;i<1440;i++)mesh.setColorAt(i,new T.Color(0,0,0));mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=false;group.add(mesh);return mesh;});return {meshes,count:0};});
 const beaconGeometry=new T.BufferGeometry();beaconGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(1440*2*3),3));beaconGeometry.setAttribute('color',new T.BufferAttribute(new Float32Array(1440*2*3),3));beaconGeometry.setAttribute('strength',new T.BufferAttribute(new Float32Array(1440*2),1));
 const beaconMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,vertexColors:true,uniforms:{pixelScale:{value:1}},vertexShader:`attribute float strength;uniform float pixelScale;varying vec3 tint;varying float fade;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(1600./max(1.,-mv.z),1.25,2.6)*pixelScale;tint=color;fade=strength;}`,fragmentShader:`varying vec3 tint;varying float fade;void main(){float a=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(tint,a*fade);}`});
 const beacons=new T.Points(beaconGeometry,beaconMaterial);beacons.frustumCulled=false;beaconGeometry.setDrawRange(0,0);scene.add(beacons);
 const dummy=new T.Object3D(),frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),6.5),indicatorColor=new T.Color(),records=routes.map((route,r)=>Array.from({length:64},(_,i)=>({route,r,i,lod:2}))).flat();
 const hitHull=new T.Box3(),targetPose=new T.Object3D();
 const targets=[],inverse=new T.Matrix4(),localRay=new T.Ray(),contact=new T.Vector3();
 const hull=new T.Box3(new T.Vector3(-1.63,-.38,-3.62),new T.Vector3(1.63,2.33,3.62));
 const predicted=new T.Object3D(),previous=new T.Matrix4(),exhaust=new T.Vector3();
 let clock=0,dt=0;
 function copyPose(to,from){to.position.copy(from.position);to.rotation.copy(from.rotation);to.scale.copy(from.scale);to.matrix.copy(from.matrix);}
 function shot(ray,limit){
  let nearest=null;
  for(const item of targets){
   if(item.crash||item.destroyed)continue;
   const distanceToCenter=ray.origin.distanceTo(item.center);
   const tolerance=Math.min(4,distanceToCenter*.00065);
   if(distanceToCenter>limit+9||ray.distanceSqToPoint(item.center)>(6+tolerance)**2)continue;
   shuttlePose(item.route,clock,item.i,item.slots,targetPose);
   localRay.copy(ray).applyMatrix4(inverse.copy(targetPose.matrix).invert());
   if(!localRay.intersectBox(hitHull.copy(hull).expandByScalar(tolerance),contact))continue;
   const distance=contact.clone().applyMatrix4(targetPose.matrix).distanceTo(ray.origin);
   if(distance<limit){
    limit=distance;
    // Keep long-range aiming tolerance, but place the effect on the body.
    if(!localRay.intersectBox(hull,contact))hull.clampPoint(contact,contact);
    const normal=new T.Vector3();let gap=Infinity;
    for(const axis of ['x','y','z'])for(const side of [-1,1]){
     const delta=Math.abs(contact[axis]-(side<0?hull.min:hull.max)[axis]);
     if(delta<gap){gap=delta;normal.set(0,0,0);normal[axis]=side;}
    }
    nearest={item,distance,point:contact.clone().applyMatrix4(targetPose.matrix),normal:normal.applyQuaternion(targetPose.quaternion),incoming:ray.direction.clone()};
   }
  }
  return nearest;
 }
 function hit({item,point,normal,incoming}){
  if(item.destroyed||item.crash)return;
  item.hits=(item.hits||0)+1;
  item.pose??=new T.Object3D();shuttlePose(item.route,clock,item.i,item.slots,item.pose);

  shuttlePose(item.route,clock+.025,item.i,item.slots,predicted);
  const velocity=predicted.position.clone().sub(item.pose.position).multiplyScalar(40);
  crashEffects.damage?.(point??item.pose.position,item.hits,true,normal,incoming,velocity);
  if(item.hits!==6)return;
  item.crash={velocity,age:0,nextSmoke:0,roll:(hash(item.r*64+item.i)>.5?1:-1)*.96};
 }
 function descend(item){
  const c=item.crash,p=item.pose;
  previous.copy(p.matrix);c.age+=dt;
  c.velocity.multiplyScalar(Math.exp(-.095*dt));c.velocity.y-=9.81*dt*T.MathUtils.smoothstep(c.age,0,.65);
  p.position.addScaledVector(c.velocity,dt);
  p.rotation.x+=.47*Math.min(c.age,1)*dt;p.rotation.z+=c.roll*Math.min(c.age,1.4)*dt;p.updateMatrix();
  const surface=crashEffects.collision?.(previous,p.matrix,clock,dt);
  if(surface||(!crashEffects.collision&&p.position.y<0)){
   crashEffects.impact?.(surface?.point??p.position,surface?.kind??'water',c.velocity);item.destroyed=true;item.crash=null;return;
  }
  if(c.age>=c.nextSmoke){
   exhaust.set(c.roll>0?1:-1,.12,-2.5).applyMatrix4(p.matrix);
   crashEffects.trail?.(exhaust,c.velocity);c.nextSmoke=c.age+.045;
  }
 }
 function reset(){targets.length=0;for(const item of records){item.hits=0;item.nextDamage=0;item.crash=null;item.destroyed=false;}}
 return {routes,pools,shot,hit,reset,update(time,pos,mode,camera){dt=Math.max(0,Math.min(.1,time-clock));clock=time;targets.length=0;const tier=trafficTiers[mode]||trafficTiers.high;if(!routes.length)return;if(camera){camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);}for(const pool of pools)pool.count=0;let near=0,visible=0,beaconCount=0;const waterCandidates=[];const slots=Math.min(64,Math.max(2,Math.floor(tier.count/routes.length)));
 for(const item of records){if(item.destroyed)continue;
 if(item.crash){descend(item);if(item.destroyed)continue;copyPose(dummy,item.pose);}
 else {if(item.i>=slots)continue;shuttlePose(item.route,time,item.i,slots,dummy);}
const d=dummy.position.distanceTo(pos);if(d>tier.range)continue;if(!item.crash){
 item.center??=new T.Vector3();item.center.copy(dummy.position);item.slots=slots;targets.push(item);
 if(item.hits>=3&&time>=(item.nextDamage??0)){
  exhaust.set(1,.15,-2.45).applyMatrix4(dummy.matrix);
  crashEffects.damage?.(exhaust,item.hits,false);item.nextDamage=time+(item.hits>=5?.10:.25);
 }
 }if(waterMaterial&&d<220&&dummy.position.y<160)waterCandidates.push({position:dummy.position.clone(),yaw:dummy.rotation.y,d});sphere.center.copy(dummy.position);if(camera&&!frustum.intersectsSphere(sphere))continue;
 const lightFade=T.MathUtils.smoothstep(d,500,900)*(1-T.MathUtils.smoothstep(d,tier.range-900,tier.range));
 if(lightFade>0){for(const side of[1,-1]){const i=beaconCount++;beaconGeometry.attributes.position.setXYZ(i,dummy.position.x+Math.sin(dummy.rotation.y)*side*3.58*dummy.scale.z,dummy.position.y+.35*vehicleScale,dummy.position.z+Math.cos(dummy.rotation.y)*side*3.58*dummy.scale.z);beaconGeometry.attributes.color.setXYZ(i,side>0?.42:1,side>0?.8:.17,side>0?1:.07);beaconGeometry.attributes.strength.setX(i,lightFade*(item.crash ? .18 : .85));}}
 if(d>2300){visible++;continue;}let lod=item.lod;if(d<180&&near<tier.near){lod=0;near++;}else if(d<650)lod=1;else if(d>730)lod=2;else lod=Math.max(1,lod);item.lod=lod;const fade=1-T.MathUtils.smoothstep(d,1950,2300);dummy.scale.multiplyScalar(fade);dummy.updateMatrix();const pool=pools[lod];for(const mesh of pool.meshes){mesh.setMatrixAt(pool.count,dummy.matrix);if(mesh.userData.indicator){const signal=laneChange(time,item.i).signal,blink=Math.sin(time*10)>0?1:0;mesh.setColorAt(pool.count,indicatorColor.setRGB(signal>0?blink:0,signal<0?blink:0,0));}}pool.count++;visible++;}
 for(const pool of pools)for(const mesh of pool.meshes){mesh.count=pool.count;mesh.visible=pool.count>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}beaconGeometry.setDrawRange(0,beaconCount);for(const attribute of Object.values(beaconGeometry.attributes))attribute.needsUpdate=true;scene.userData.skyTraffic={distantLights:beaconCount,active:slots*routes.length,visible,near,lanes:routes.length};
 if(waterMaterial&&mode!=='low'){const u=waterMaterial.uniforms;waterCandidates.sort((a,b)=>a.d-b.d);for(const source of waterCandidates.slice(0,mode==='max'?2:1)){const i=u.neonCount.value;if(i>=4)break;u.neonSources.value[i].set(source.position.x,source.position.y-.32,source.position.z,.6*(1-T.MathUtils.smoothstep(source.d,150,220)));u.neonColors.value[i].set(0x39caff);u.neonNormals.value[i].set(0,-1,0);u.neonRights.value[i].set(Math.cos(source.yaw),0,-Math.sin(source.yaw));u.neonExtents.value[i].set(2.2,5.8,-1,0);u.neonCount.value++;}}

 }};
}
