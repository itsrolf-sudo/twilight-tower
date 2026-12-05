import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
const hash=(x,z)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);};
// Stable city-wide debris locations, independent of frame rate and load order.
export function coneLocations(buildings,nearby,inside,docks){
 const sites=[],cells=new Set();
 const clear=(x,z)=>!docks.some(d=>Math.abs(x-d.x)<d.w/2+3&&Math.abs(z-d.z)<d.d/2+3)&&!nearby(x,z,100).some(b=>inside(b,x,z,3));
 const add=(x,z)=>{const key=`${Math.floor(x/60)},${Math.floor(z/60)}`;if(cells.has(key)||!clear(x,z))return;cells.add(key);sites.push({x,z,phase:hash(x,z)*Math.PI*2,yaw:hash(z,x)*Math.PI*2,tilt:.8+hash(x+9,z)*.55});};
 // Visible near the starting waterfront; all candidates use the same clearance rules.
 for(const d of docks){add(d.x-d.w*.25,d.z+d.d/2+7);add(d.x+d.w/2+8,d.z+4);}
 for(const b of buildings){if(!b.p&&!b.landmark)continue;const seed=hash(b.x,b.z);if(seed>.28)continue;
  for(let i=0;i<4;i++){const a=(seed+i*.25)*Math.PI*2,r=Math.max(b.w||20,b.d||20)*.55+8;const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;if(clear(x,z)){add(x,z);break;}}
 }
 return sites;
}
export function coneTransform(site,time,wave,object){
 const x=site.x+Math.sin(time*.16+site.phase)*.25,z=site.z+Math.cos(time*.13+site.phase)*.25,y=wave(x,z,time);
 const slopeX=(wave(x+.4,z,time)-wave(x-.4,z,time))/.8,slopeZ=(wave(x,z+.4,time)-wave(x,z-.4,time))/.8;
 object.position.set(x,y+.045+Math.sin(time*.8+site.phase)*.025,z);
 object.rotation.set(Math.max(-.3,Math.min(.3,slopeZ))*.65+Math.sin(time*.7+site.phase)*.07,site.yaw+Math.sin(time*.18+site.phase)*.12,site.tilt-Math.max(-.3,Math.min(.3,slopeX))*.65+Math.cos(time*.6+site.phase)*.06,'YXZ');
 object.updateMatrix();return object.matrix;
}
export async function loadFloatingCones(scene,buildings,nearby,inside,docks,wave){
 const asset=await loadGLB('./assets/floating-cone'),source=asset.scene;source.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(source),center=bounds.getCenter(new T.Vector3()),scale=.85/bounds.getSize(new T.Vector3()).y;
 const normalization=new T.Matrix4().makeScale(scale,scale,scale).multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
 const meshes=[],capacity=24,sites=coneLocations(buildings,nearby,inside,docks),dummy=new T.Object3D();
 source.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(normalization,o.matrixWorld)),mesh=new T.InstancedMesh(geometry,o.material,capacity);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false;scene.add(mesh);meshes.push(mesh);});
 let selected=[],nextRefresh=-1,lastX=Infinity,lastZ=Infinity;
 return {count:sites.length,update(time,pos,high=true){
  if(time>=nextRefresh||Math.hypot(pos.x-lastX,pos.z-lastZ)>30){nextRefresh=time+.5;lastX=pos.x;lastZ=pos.z;selected=sites.filter(s=>(s.x-pos.x)**2+(s.z-pos.z)**2<300**2).sort((a,b)=>(a.x-pos.x)**2+(a.z-pos.z)**2-((b.x-pos.x)**2+(b.z-pos.z)**2)).slice(0,high?capacity:12);}
  for(let i=0;i<selected.length;i++){const site=selected[i],distance=Math.hypot(site.x-pos.x,site.z-pos.z);dummy.scale.setScalar(1-T.MathUtils.smoothstep(distance,240,300));coneTransform(site,time,wave,dummy);for(const mesh of meshes)mesh.setMatrixAt(i,dummy.matrix);}
  for(const mesh of meshes){mesh.count=selected.length;mesh.visible=selected.length>0;mesh.instanceMatrix.needsUpdate=true;}
 }};
}
