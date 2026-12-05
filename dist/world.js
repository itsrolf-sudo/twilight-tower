import {oceanUniforms} from './render-settings.js';
import {oceanFoamTile} from './ocean-foam.js';
import {configureShadowCamera} from './player-shadows.js';
import {wave,waves,oceanWaveGLSL} from './ocean-waves.js';
export {wave,waves};
import {harborHorizonGLSL} from './harbor-horizon.js';
import {DRONE_COUNT} from './patrol-safety.js';
import {cinematicWaterFragment} from './cinematic-water.js';
import {buildDrone} from './drone-model.js';
import {addDockNeon} from './dock-neon.js';
import {addDroneBeacon} from './drone-beacon.js';
import {buildWaterSalvage} from './salvage-props.js';
import {createSky} from './sky.js';
import {addDockDetail} from './dock-detail.js';
import * as T from './vendor/three.module.js';
export const buildings=[],docks=[],watercraft=[],drones=[],crates=[];
export const scene=new T.Scene();scene.background=new T.Color(0x393447);scene.fog=new T.FogExp2(0x61575e,.00015);
export const mat=(c,r=.8,m=.1,e=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e,emissiveIntensity:.8});
const concrete=mat(0x394149),steel=mat(0x1a252b,.5,.7),wood=mat(0x463c30),gold=mat(0xe4ad56,.4,.4,0xb86a24),blue=mat(0x70cde8,.3,.5,0x26a3eb);
export function box(w,h,d,m,x=0,y=0,z=0,parent=scene){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
export function cylinder(r,h,m,x,y,z,parent=scene){const o=new T.Mesh(new T.CylinderGeometry(r,r,h,10),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
let seed=125;function rand(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
function label(text,color='#e8ba72',w=512,h=256){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='#101c24';ctx.fillRect(0,0,w,h);ctx.strokeStyle=color;ctx.lineWidth=4;ctx.strokeRect(16,16,w-32,h-32);ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold 52px Arial';const lines=text.split('|');lines.forEach((l,i)=>ctx.fillText(l,w/2,h/2+(i-(lines.length-1)/2)*60+18));return new T.CanvasTexture(c)}
function facade(){const c=document.createElement('canvas');c.width=256;c.height=512;const q=c.getContext('2d');q.fillStyle='#3b444a';q.fillRect(0,0,256,512);for(let y=0;y<512;y+=32)for(let x=0;x<256;x+=32){const lit=rand()>.98;q.fillStyle=lit?['#dca35c','#987e58','#56717a'][Math.floor(rand()*3)]:'#14252e';q.fillRect(x+5,y+5,21,24);q.fillStyle='#647079';q.fillRect(x,y,2,32)}return new T.CanvasTexture(c)}
const tex=facade();tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;
const bm=new T.MeshStandardMaterial({map:tex,color:0x9ca5a5,roughness:.64,metalness:.35,emissiveMap:tex,emissive:0xd3a064,emissiveIntensity:0});
function building(x,z,w,d,h,type=0,name){const g=new T.Group();g.position.set(x,-5,z);scene.add(g);const base=box(w,h,d,bm,0,h/2,0,g);buildings.push({x,z,w,d,h});for(let yy=6;yy<h;yy+=12){box(w+.7,.5,d+.7,steel,0,yy,0,g)}for(let xx=-w/2;xx<=w/2;xx+=w/5)box(.5,h,.7,steel,xx,h/2,d/2+.2,g);box(w+1,2,d+1,concrete,0,h,0,g);box(w*.55,7,d*.6,steel,0,h+4,0,g);cylinder(.22,15,steel,2,h+15,0,g);const light=box(.7,.7,.7,mat(0xff6d4f,.5,.1,0xff2600),2,h+23,0,g);
if(type===1){for(let y=30;y<h;y+=22){const off=(Math.floor(y/22)%2?1:-1)*5;box(w+9,4,d+5,concrete,off,y,0,g);for(let k=0;k<5;k++)box(3,2,3,mat(0x334b35),off-w/2+k*w/5,y+3,d/2,g)}}
if(name){const sign=new T.Mesh(new T.PlaneGeometry(w*.82,28),new T.MeshBasicMaterial({map:label(name,type===3?'#94c7ff':type===2?'#e77a60':'#eac283')}));sign.position.set(0,h*.62,d/2+.6);g.add(sign);if(type===3){const ring=new T.Mesh(new T.TorusGeometry(w*.38,.55,8,64),new T.MeshBasicMaterial({color:0x9bc0ff}));ring.position.set(0,h+15,0);g.add(ring)}}return g}
export function makeWorld(){const ambient=new T.HemisphereLight(0xaab8d0,0x62534b,.76);ambient.name="city-ambient-bounce";scene.add(ambient);const sun=new T.DirectionalLight(0xffb58a,1.05);sun.position.set(-240,26,-600);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);configureShadowCamera(sun.shadow.camera);sun.shadow.bias=-.000008;sun.shadow.normalBias=.006;sun.shadow.radius=2;sun.name="city-sun";scene.add(sun);scene.add(sun.target);
scene.add(createSky());
// Authentic NYC footprint shells and landmarks are streamed by manhattan.js.
// The Sons of Liberty tower is now anchored on Fifth Avenue.
// Docks, bridges and inhabited waterline detail.
for(const [x,z,w,d]of[[-30,70,66,23],[-70,-145,58,18],[85,-220,48,16],[-150,-325,50,17],[140,-400,42,16]]){addDockDetail(scene,x,z,w,d);docks.push({x,z,w,d});for(let k=-w/2;k<=w/2;k+=9){cylinder(.45,9,steel,x+k,0,z+d/2);cylinder(.45,9,steel,x+k,0,z-d/2)}for(let i=0;i<4;i++){box(2.5,2.5,2.5,wood,x-w/2+7+i*4,4,z-d/2+3)}const lamp=new T.PointLight(0xffbd78,24,12,2);lamp.position.set(x,8,z);scene.add(lamp);cylinder(.15,8,steel,x,6,z);box(1.4,.4,1.4,gold,x,10,z)}
for(let i=0;i<75;i++){const b=buildings[Math.floor(rand()*25)];if(!b)continue;const x=b.x+(rand()-.5)*b.w;box(2+rand()*4,1+rand()*2,2,mat(0x354a35),x,6+rand()*20,b.z+b.d/2+1)}
addDockNeon(scene);
watercraft.push(makeBoat(-5,45,false),makeBoat(12,66,true));
for(const [x,z]of[[0,-130],[-24,-300],[30,-465]]){const g=buildWaterSalvage();g.position.set(x,1,z);scene.add(g);crates.push({mesh:g,x,z,collected:false});}
for(let i=0;i<DRONE_COUNT;i++){const g=makeDrone();addDroneBeacon(g,i*.19);g.position.set((i%2?1:-1)*(25+i*4),14+i%3*4,-100-i*75);scene.add(g);drones.push({mesh:g,home:g.position.clone(),hp:100,angle:i,cool:2,alive:true})}
}
export function makeBoat(x,z,jetski){const g=new T.Group(),hull=mat(jetski?0x9f7650:0x334c54,.34,.6);box(jetski?1.7:3.8,.75,jetski?4:7,hull,0,.1,0,g);const bow=new T.Mesh(new T.ConeGeometry(jetski?.85:1.9,jetski?1.3:2,4),hull);bow.rotation.x=-Math.PI/2;bow.rotation.z=Math.PI/4;bow.receiveShadow=true;bow.position.set(0,.1,jetski?-2:-3.5);g.add(bow);box(jetski?.7:2,.65,2,steel,0,.8,.2,g);box(jetski?.8:2.7,.1,.1,steel,0,1.3,-.6,g);if(!jetski){box(2.5,1.4,.1,new T.MeshStandardMaterial({color:0x789cac,transparent:true,opacity:.45,metalness:.8,roughness:.1}),0,1.3,-1.7,g);box(.2,.2,1,gold,-1.8,.6,-2,g);box(.2,.2,1,blue,1.8,.6,-2,g)}g.position.set(x,0,z);scene.add(g);return{mesh:g,x,z,speed:0,yaw:0,jetski,roll:0}}
function makeDrone(){return buildDrone();}
export function makeWater(){const geometry=new T.RingGeometry(0,450,128,120);geometry.rotateX(-Math.PI/2);const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...oceanUniforms,urbanShore:{value:new T.Texture()},shoreBounds:{value:new T.Vector3()},waterSceneColor:{value:new T.Texture()},waterSceneDepth:{value:new T.Texture()},waterDepthReady:{value:0},waterViewport:{value:new T.Vector2(1,1)},waterClips:{value:new T.Vector2(.15,22000)},time:{value:0},reflection:{value:null},foamCells:{value:oceanFoamTile()},sunDepth:{value:null},sunMatrix:{value:new T.Matrix4()},sunDepthReady:{value:0},skyTransmission:{value:1},reflectionTexel:{value:new T.Vector2(1/192,1/192)},texMatrix:{value:new T.Matrix4()},eye:{value:new T.Vector3()},reflectOn:{value:1},cityReflection:{value:new T.CubeTexture()},cityReady:{value:0},detailQuality:{value:1},neonSources:{value:Array.from({length:4},()=>new T.Vector4())},neonColors:{value:Array.from({length:4},()=>new T.Color())},neonAtlas:{value:new T.Texture()},neonNormals:{value:Array.from({length:4},()=>new T.Vector3())},neonRights:{value:Array.from({length:4},()=>new T.Vector3())},neonExtents:{value:Array.from({length:4},()=>new T.Vector4())},neonCount:{value:0}},vertexShader:`uniform float time;uniform float atmosphereScale;uniform vec3 eye;uniform mat4 texMatrix;varying float vCompression;varying vec4 vReflection;varying vec3 vP;varying vec4 vHarborHaze;varying vec3 vN;
${harborHorizonGLSL}
${oceanWaveGLSL}
void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;float rangeXZ=length(p.xz-eye.xz);float waveDetail=1.-smoothstep(100.,400.,rangeXZ);vec3 displaced;gerstnerPoint(p.xz,time,displaced,vN,vCompression);vCompression*=waveDetail;vN=normalize(mix(vec3(0.,1.,0.),vN,waveDetail));p.xz=mix(p.xz,displaced.xz,waveDetail);p.y+=displaced.y*waveDetail;vP=p;vReflection=texMatrix*vec4(p.x,0.,p.z,1.);// Evaluate the smooth atmospheric gradient on the existing water rings.
 vec3 ray=(p-eye)/max(length(p-eye),.001);
 vec3 horizon=harborHorizon(dot(ray,normalize(vec3(-.4,.04333333,-1.))));
 vec3 airlight=mix(vec3(.057,.047,.066),horizon,smoothstep(-.12,-.035,ray.y));
 // Marine mist builds along the waterline. Integrate over distance on
 // the existing ring vertices, keeping the near surface clear from the docks.
 float distanceInMist=max(0.,rangeXZ-75.);
 float density=mix(.00019,.00043,smoothstep(-.20,-.025,ray.y));
 vHarborHaze=vec4(airlight,1.-exp(-density*distanceInMist*atmosphereScale));
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragmentShader:cinematicWaterFragment});const debugView=Number(new URLSearchParams(globalThis.location?.search).get("oceanView"));if(Number.isInteger(debugView)&&debugView>=1&&debugView<=6)m.defines.OCEAN_VIEW=debugView;const mesh=new T.Mesh(geometry,m);scene.add(mesh);const ring=new T.RingGeometry(450,20000,128,10);ring.rotateX(-Math.PI/2);mesh.far=new T.Mesh(ring,m);scene.add(mesh.far);const geometries=new Map([['high',geometry]]);
 mesh.setQuality=quality=>{if(!geometries.has(quality)){const g=new T.RingGeometry(0,450,quality==='low'?96:192,quality==='low'?80:180);g.rotateX(-Math.PI/2);geometries.set(quality,g);}mesh.geometry=geometries.get(quality);};
 // Concentrate vertices around the camera where the shorter wave bands resolve.
 const refine=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i)),scale=Math.pow(r/450,.65);p.setX(i,p.getX(i)*scale);p.setZ(i,p.getZ(i)*scale);}p.needsUpdate=true;g.computeBoundingSphere();};
 refine(geometry);const set=mesh.setQuality;mesh.setQuality=quality=>{const existed=geometries.has(quality);set(quality);if(!existed)refine(mesh.geometry);};return mesh}

// Collapse repeated static meshes into material/geometry batches.
export function batchStatic(){scene.updateMatrixWorld(true);const dynamic=new Set([...watercraft.map(v=>v.mesh),...drones.map(d=>d.mesh),...crates.map(c=>c.mesh)]);const groups=new Map();scene.traverse(o=>{if(!o.isMesh||!['BoxGeometry','CylinderGeometry'].includes(o.geometry.type))return;let p=o;while(p){if(dynamic.has(p)||p.userData.cityChunk)return;p=p.parent}const key=o.material.uuid+(o.geometry.type==='BoxGeometry'?'box':JSON.stringify(o.geometry.parameters));if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o)});for(const meshes of groups.values()){if(meshes.length<2)continue;const inst=new T.InstancedMesh(meshes[0].geometry.type==='BoxGeometry'?new T.BoxGeometry(1,1,1):meshes[0].geometry,meshes[0].material,meshes.length);meshes.forEach((m,i)=>{const matrix=m.matrixWorld.clone();if(m.geometry.type==='BoxGeometry'){const p=m.geometry.parameters;matrix.multiply(new T.Matrix4().makeScale(p.width,p.height,p.depth))}inst.setMatrixAt(i,matrix);m.parent.remove(m)});inst.castShadow=true;inst.receiveShadow=true;inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();scene.add(inst)}}
