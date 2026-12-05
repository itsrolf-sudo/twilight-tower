import {collapseHashGLSL} from './city-collapse.js';
import {registerSkylineLandmark} from './skyline-visibility.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {insideRing} from './neighborhoods.js';
import {captureLandmarkCollision} from './traversal-surfaces.js';
// Circled arrival skyline: between One World Trade Center and 40 Wall Street.
export const WATERFRONT_TOWER_SITES=[[-432.8,6337.45],[-377.45,6108.7]];
export function isWaterfrontTower(x,z){return WATERFRONT_TOWER_SITES.some(([a,b])=>Math.hypot(x-a,z-b)<.2);}
export function fitWaterfrontTower(b){
 let best=null;
 // Align the replacement to the parcel rather than squeezing a rotated
 // waterfront footprint into an axis-aligned rectangle.
 for(let edge=0;edge<b.p.length;edge++){
  const a=b.p[edge],c=b.p[(edge+1)%b.p.length];if(Math.hypot(c[0]-a[0],c[1]-a[1])<5)continue;
  const angle=Math.atan2(a[1]-c[1],c[0]-a[0]),co=Math.cos(angle),si=Math.sin(angle);
  const local=b.p.map(([x,z])=>[(x-b.x)*co-(z-b.z)*si,(x-b.x)*si+(z-b.z)*co]);
  const xs=local.map(p=>p[0]),zs=local.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
  for(const sx of [-.12,0,.12])for(const sz of [-.12,0,.12]){
  const ox=cx+sx*(Math.max(...xs)-Math.min(...xs)),oz=cz+sz*(Math.max(...zs)-Math.min(...zs));
  const x=b.x+ox*co+oz*si,z=b.z-ox*si+oz*co;
  let w=(Math.max(...xs)-Math.min(...xs))*.94,d=(Math.max(...zs)-Math.min(...zs))*.94;
  const point=(u,v)=>[x+u*co+v*si,z-u*si+v*co];
  for(let i=0;i<60;i++){
   if([-1,0,1].every(u=>[-1,0,1].every(v=>insideRing(...point(u*w/2,v*d/2),b.p))))break;
   w*=.96;d*=.96;
  }
  if(!best||w*d>best.w*best.d)best={w,d,x,z,angle,h:b.h-4};
  }
 }
 return best;
}
function materials(height){
 const stone=new T.MeshStandardMaterial({color:0x96978e,roughness:.78,metalness:.12});
 const metal=new T.MeshStandardMaterial({color:0x344a52,roughness:.4,metalness:.78});
 const copper=new T.MeshStandardMaterial({color:0x4a796c,roughness:.78,metalness:.38});
 const glass=new T.MeshStandardMaterial({color:0x536c76,roughness:.34,metalness:.12,emissive:0xffcd85,emissiveIntensity:.18});
 glass.onBeforeCompile=s=>{
  s.uniforms.towerMidpoint={value:height*.5-2};
  s.vertexShader='varying vec3 towerPoint,towerNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntowerPoint=position;towerNormal=normal;');
  s.fragmentShader='varying vec3 towerPoint,towerNormal;uniform float towerMidpoint;\n'+collapseHashGLSL+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 grid=vec2(abs(towerNormal.z)>.5?towerPoint.x:towerPoint.z,towerPoint.y)/vec2(2.6,3.65);
   vec2 cell=floor(grid),f=fract(grid);float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
   float pane=step(.045,f.x)*step(f.x,.955)*step(.10,f.y)*step(f.y,.94);
   float blind=step(.64,seed)*step(.67,f.y);
   diffuseColor.rgb*=mix(vec3(.58,.60,.58),mix(vec3(.45,.66,.78),vec3(.88,1.,1.),seed),pane);
   diffuseColor.rgb*=1.-blind*.25;
   float reflectionBand=.90+.10*sin(towerPoint.y*.027+sin(towerPoint.x*.045));
   diffuseColor.rgb*=reflectionBand;
   float desk=step(.22,f.y)*step(f.y,.26)*step(.15,f.x)*step(f.x,.82);
   totalEmissiveRadiance*=pane*step(.975,collapseHash(cell,.43))*step(towerMidpoint,towerPoint.y)*(1.-blind*.8)*(1.-desk*.85);
  `);
 };glass.customProgramCacheKey=()=> 'waterfront-office-glass-v2';
 copper.onBeforeCompile=s=>{s.vertexShader='varying vec2 copperUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\ncopperUV=uv;');s.fragmentShader='varying vec2 copperUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float seam=1.-smoothstep(.015,.05,min(fract(copperUV.x*24.),1.-fract(copperUV.x*24.)));
 float stain=.5+.5*sin(copperUV.x*171.+sin(copperUV.y*24.));
 diffuseColor.rgb*=.82+.18*stain-seam*.24;
 `);};copper.customProgramCacheKey=()=> 'waterfront-patinated-copper-v1';
 return {stone,metal,copper,glass};
}
export function buildWaterfrontTower(scene,b){
 const {w,d,h,x,z,angle}=fitWaterfrontTower(b),m=materials(h),root=new T.Group();root.position.set(x,0,z);root.rotation.y=angle;root.name='Financial waterfront · copper pyramid office tower';root.userData.keepHierarchy=true;scene.add(root);
 const tiers=[[w,d,-4,h*.80],[w*.87,d*.84,h*.80,h*.88],[w*.73,d*.72,h*.88,h*.94]];
 const pyramid=()=>new T.ConeGeometry(1,1,4).rotateY(Math.PI/4).scale(w*.70/Math.SQRT2,h*.06,d*.69/Math.SQRT2).translate(0,h*.97,0);
 const shell=new T.Group();root.add(shell);for(const [a,c,lo,hi]of tiers){const mesh=new T.Mesh(new T.BoxGeometry(a,hi-lo,c),m.stone);mesh.position.y=(lo+hi)/2;shell.add(mesh);}shell.add(new T.Mesh(pyramid(),m.copper));
 b.landmark='Waterfront copper-pyramid tower';b.h=h+4;b.x=x;b.z=z;
 b.p=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle)]);
 b.w=Math.max(...b.p.map(p=>p[0]))-Math.min(...b.p.map(p=>p[0]));b.d=Math.max(...b.p.map(p=>p[1]))-Math.min(...b.p.map(p=>p[1]));
 captureLandmarkCollision(root,b);root.remove(shell);shell.traverse(o=>o.geometry?.dispose());
 const lod=new T.LOD();root.add(lod);
 for(let level=0;level<3;level++){
  const group=new T.Group(),buckets=new Map();lod.addLevel(group,[0,1400,3000][level],.15);
  const put=(g,mat)=>{const flat=g.index?g.toNonIndexed():g;if(flat!==g)g.dispose();if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(flat);};
  const box=(a,y,c,x,cy,z,mat=m.stone)=>put(new T.BoxGeometry(a,y,c).translate(x,cy,z),mat);
  const rod=(a,c,r=.045)=>{const p=new T.Vector3(...a),q=new T.Vector3(...c),delta=q.clone().sub(p),g=new T.CylinderGeometry(r,r,delta.length(),4);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));g.translate(...p.add(q).multiplyScalar(.5).toArray());put(g,m.metal);};
  for(const [a,c,lo,hi]of tiers){
   box(a,hi-lo,c,0,(lo+hi)/2,0,m.glass);box(a+.16,.32,c+.16,0,hi,0);
   if(level<2)for(let y=lo+3.65;y<hi;y+=3.65){box(a+.12,.19,c+.12,0,y,0);}
   if(level<2)for(const side of [-1,1]){
    for(let x=-a/2+.2;x<a/2;x+=2.6)box(.13,hi-lo,.12,x,(lo+hi)/2,side*(c/2+.04));
    for(let z=-c/2+.2;z<c/2;z+=2.6)box(.12,hi-lo,.13,side*(a/2+.04),(lo+hi)/2,z);
   }
   if(level===0){
    // Recessed dark intermediate mullions and transoms sharpen the glass bays.
    for(const side of [-1,1]){
     for(let x=-a/2+1.5;x<a/2;x+=2.6)box(.045,hi-lo,.075,x,(lo+hi)/2,side*(c/2+.075),m.metal);
     for(let z=-c/2+1.5;z<c/2;z+=2.6)box(.075,hi-lo,.045,side*(a/2+.075),(lo+hi)/2,z,m.metal);
     for(let y=lo+2.7;y<hi;y+=3.65){box(a,.045,.08,0,y,side*(c/2+.075),m.metal);box(.08,.045,c,side*(a/2+.075),y,0,m.metal);}
    }
    for(const side of [-1,1]){rod([-a/2,hi+.85,side*c/2],[a/2,hi+.85,side*c/2]);for(let x=-a/2;x<=a/2;x+=3)rod([x,hi,side*c/2],[x,hi+.85,side*c/2]);}
   }
  }
  // Dark louvered mechanical belt beneath the copper crown.
  box(w*.71,h*.018,d*.70,0,h*.931,0,m.metal);
  if(level<2)for(let y=h*.923;y<h*.94;y+=.35){box(w*.714,.055,d*.704,0,y,0,m.stone);}
  put(pyramid(),m.copper);
  // Dark glazed apex with a copper ridge cap, visible against the sky.
  if(level<2){
   put(new T.ConeGeometry(1,1,4).rotateY(Math.PI/4).scale(w*.12/Math.SQRT2,h*.0105,d*.12/Math.SQRT2).translate(0,h*.995,0),m.metal);
   box(.23,.16,.23,0,h+.12,0,m.copper);
  }
  if(level===0){
   const corners=[[-w*.35,h*.94,d*.345],[w*.35,h*.94,d*.345],[w*.35,h*.94,-d*.345],[-w*.35,h*.94,-d*.345]],peak=[0,h,0];
   for(let side=0;side<4;side++){rod(corners[side],peak,.085);for(let i=1;i<12;i++){const start=new T.Vector3(...corners[side]).lerp(new T.Vector3(...corners[(side+1)%4]),i/12);rod(start.toArray(),peak,.028);}}
   for(const side of [-1,1])for(let i=0;i<3;i++){const x=side*w*.46,z=(i-1)*d*.22;box(1.6,.8,2.2,x,h*.80+.4,z,m.metal);box(1.7,.08,2.3,x,h*.80+.83,z);}
  }
  for(const [mat,geos]of buckets){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);geos.forEach(g=>g.dispose());}
 }
 root.userData.waterfrontTower={w,d,h,tiers};registerSkylineLandmark(root,root.name);return root;
}
