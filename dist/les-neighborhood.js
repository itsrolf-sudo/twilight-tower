import {wave} from './ocean-waves.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {facadeEdges} from './facade-layout.js';
import {createLesIvy} from './les-ivy.js';

// Static street storytelling is kept outside the landing and navigation lanes.
// Four spatial clusters cull independently; no extra lights or shadow maps.
export function addLesNeighborhood(scene,plan,buildings){
 const root=new T.Group();root.name='LES flooded neighborhood';root.position.set(plan.x,0,plan.z);scene.add(root);
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.77});
 const wood=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.93});
 const leaf=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88});
 const art=new T.MeshStandardMaterial({roughness:.9,metalness:0,side:T.DoubleSide});
 if(typeof document!=='undefined'){art.map=new T.TextureLoader().load('./assets/les/neighborhood-atlas.webp');art.map.colorSpace=T.SRGBColorSpace;art.map.anisotropy=4;}
 art.userData.lesStoryAtlas=true;
 const label=new T.MeshStandardMaterial({map:signTexture(),roughness:.85,side:T.DoubleSide});
 const floats=new Map();const sections=new Map();let current='dock';
 const floating=(x,z,size=1)=>{current='water-'+floats.size;floats.set(current,{x,z,size});};
 function put(g,m,color=0xffffff){g=g.index?g.toNonIndexed():g;if(m.vertexColors){const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)c.toArray(a,i);g.setAttribute('color',new T.BufferAttribute(a,3));}if(!sections.has(current))sections.set(current,new Map());const bucket=sections.get(current);if(!bucket.has(m))bucket.set(m,[]);bucket.get(m).push(g);}
 const box=(x,y,z,w,h,d,c=0x525449,angle=0,m=metal)=>put(new T.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z),m,c);
 function rod(a,b,r=.035,c=0x5a4b35,m=metal){const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);put(new T.CylinderGeometry(r,r,v.length(),6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())).translate(...p.add(q).multiplyScalar(.5)),m,c);}
 function panel(x,y,z,w,h,angle,tile,material=art,horizontal=false){const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(tile%2+.006+uv.getX(i)*.988)/2,(1-Math.floor(tile/2)+.006+uv.getY(i)*.988)/2);if(material===art&&tile<2)for(let i=0;i<uv.count;i++)uv.setY(i,.5+(.28+(uv.getY(i)-.5)*2*.42)*.5);g.rotateY(angle);if(horizontal)g.rotateX(-Math.PI/2);g.translate(x,y,z);put(g,material);}
 const candidates=buildings.filter(b=>b.p&&!b.landmark&&!b.lesReplacement&&b.h>17&&Math.hypot(b.x-plan.x,b.z-plan.z)<(b.z>plan.z?280:180));
 const facing=candidates.flatMap(b=>facadeEdges(b).filter(e=>e.length>9&&e.length<65&&((plan.x-(e.a[0]+e.c[0])/2)*e.nx+(plan.z-(e.a[1]+e.c[1])/2)*e.nz>1)).map(e=>({b,e,distance:Math.hypot((e.a[0]+e.c[0])/2-plan.x,(e.a[1]+e.c[1])/2-plan.z)}))).sort((a,b)=>a.distance-b.distance);
 // Reserve half the treatments for the view behind the arrival heading.
 const rear=s=>((s.e.a[0]+s.e.c[0])/2-plan.x)*Math.sin(plan.yaw??0)+((s.e.a[1]+s.e.c[1])/2-plan.z)*Math.cos(plan.yaw??0)>0;
 const selected=[...facing.filter(s=>!rear(s)).slice(0,9),...facing.filter(rear).slice(0,9)];
 // Reference tenements own their doors, shutters, signs and awnings.
 // Keep neighborhood dressing off those bays instead of layering a second facade.
 selected.forEach(({b,e},i)=>{
  current='block-'+Math.floor(i/5);const ux=e.dx/e.length,uz=e.dz/e.length,angle=Math.atan2(e.nx,e.nz),rot=e.rotation;
  const at=(u,y,d=.2)=>[e.a[0]-plan.x+u*ux+e.nx*d,y,e.a[1]-plan.z+u*uz+e.nz*d];
  const shops=Math.max(1,Math.round(e.length/5.5)),sw=e.length/shops;
  for(let j=0;j<(b.referenceLes?0:Math.min(shops,3));j++){
   const u=(j+.5)*sw,brand=i%2,branded=i<2&&j===0;
   // Canvas awning has a pitched surface and a separate frayed valance.
   const canopy=new T.PlaneGeometry(sw-.2,1.35,1,4);canopy.rotateX(-Math.PI/2);const p=canopy.attributes.position;for(let k=0;k<p.count;k++){const z=p.getZ(k);p.setY(k,.22-z*.21);}canopy.rotateY(angle).translate(...at(u,4.37,.73));
   const uv=canopy.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(brand+.006+uv.getX(k)*.988)/2,.503+uv.getY(k)*.49);put(canopy,branded?art:wood,0x35473e);
   if(branded)panel(...at(u,4.17,1.39),sw-.2,.57,angle,brand);else box(...at(u,4.17,1.39),sw-.2,.38,.035,0x39483b,rot,wood);
   for(const s of[-1,1])rod(at(u+s*(sw/2-.2),4.3,.15),at(u+s*(sw/2-.2),4.15,1.4),.027);
   panel(...at(u,1.28,.45),sw-.42,2.35,angle,3);
  }
  // Narrow painted ghost sign leaves the residential windows unobscured.
  if(i<3&&!b.referenceLes){const u=.60;panel(...at(u,8.8,.13),1.05,4.1,angle,2);}
  const u=e.length-.5;rod(at(u,.2,.35),at(u,b.h-4.4,.35),.065,0x554733);
  for(let y=1.8;y<b.h-4.4;y+=2.8)box(...at(u,y,.35),.20,.09,.20,0x5d5140,rot);
  // Roof-edge chimneys and antennas are kept clear of roof centres and bridges.
  if(i%2===0){const p=at(e.length*.18,b.h-3.35,-.8);box(...p,.56,1.3,.61,0x765749,rot,wood);box(p[0],p[1]+.7,p[2],.72,.12,.75,0x3e4540,rot);rod(at(e.length*.8,b.h-4,-.65),at(e.length*.8,b.h-.8,-.65),.025);for(let k=0;k<4;k++)rod(at(e.length*.8-.6,b.h-1.1-k*.24,-.65),at(e.length*.8+.6,b.h-1.1-k*.24,-.65),.013);}
 });
 // Ivy extends beyond the original six near walls, sharing two opaque batches.
 const ivySites=[...selected.filter(s=>!rear(s)&&s.distance>65).slice(0,2),...selected.filter(s=>rear(s)&&s.distance>45).slice(0,3)];if(ivySites.length)root.add(createLesIvy(ivySites,plan));
 // Aged industrial dock markings and fasteners, at the sides of the clear lane.
 current='dock';panel(-2.25,3.57,-.38,.68,.47,0,0,label);panel(1.8,3.013,2.5,1.0,.55,0,0,label,true);
 for(const x of[-2.9,2.9])for(let z=-2.2;z<2.5;z+=.4)put(new T.CylinderGeometry(.025,.025,.014,6).translate(x,3.017,z),metal,0x84765d);
 // A salvaged East Houston sign lies by the cargo, rather than mislabelling Canal.
 panel(-2.3,3.018,-1.6,1.0,.22,0,1,label,true);
 const clear=(x,z,r=2)=>!buildings.some(b=>{if(!b.p)return false;const wx=plan.x+x,wz=plan.z+z;return wx>b.x-b.w/2-r&&wx<b.x+b.w/2+r&&wz>b.z-b.d/2-r&&wz<b.z+b.d/2+r;});
 let debris=0;
 for(const [x,z,angle]of[[12,-10,.4],[-9,-13,1.1],[17,5,2.5],[-4,20,.6],[30,-14,1.7],[8,-27,.1],[23,25,2.2],[-16,2,.8],[-4,12,.8],[-10,18,2.1],[13,24,1.3]]){
  if(!clear(x,z))continue;floating(x,z);debris++;
  const transform=(a,b)=>[x+a*Math.cos(angle)-b*Math.sin(angle),z+a*Math.sin(angle)+b*Math.cos(angle)];
  for(let j=0;j<7;j++){const [px,pz]=transform(-.66+j*.22,0);box(px,.06,pz,.17,.065,1.15,0x70654e,angle,wood);}
  for(const t of[-.43,.43]){const [px,pz]=transform(0,t);box(px,-.02,pz,1.48,.09,.12,0x4c493b,angle,wood);}
  for(let j=0;j<3;j++){const [px,pz]=transform(1+j*.32,.7);box(px,.03,pz,.18,.028,.24,0x8a8775,angle+j,wood);}
 }
 // Flooded bicycle: thin steel triangles, spokes, fork, handlebars and saddle.
 const bike=(x,z)=>{floating(x,z,.7);for(const dx of[-.62,.62]){put(new T.TorusGeometry(.36,.026,5,20).translate(x+dx,-.03,z),metal,0x2b302d);for(let i=0;i<10;i++){const a=i*Math.PI/5;rod([x+dx,-.03,z],[x+dx+Math.cos(a)*.34,-.03+Math.sin(a)*.34,z],.006,0x777567);}}const a=[x-.62,-.03,z],b=[x-.18,.52,z],c=[x+.05,-.03,z],d=[x+.48,.52,z],e=[x+.62,-.03,z];for(const [p,q]of[[a,b],[a,c],[b,c],[b,d],[c,d],[d,e]])rod(p,q,.019,0x6a4833);rod(b,[x-.22,.65,z],.017);box(x-.22,.65,z,.27,.04,.14,0x32362f);rod(d,[x+.42,.72,z],.019);rod([x+.42,.72,z-.24],[x+.42,.72,z+.24],.017);};
 if(clear(8,11))bike(8,11);if(clear(-12,-7))bike(-12,-7);
 // Two car roofs barely break the flood surface; no new obstacles in boat lanes.
 for(const [x,z]of[[24,-22],[-14,25]])if(clear(x,z,3)){floating(x,z,2);box(x,-.34,z,1.85,.65,3.9,0x4a554b);box(x,.08,z,1.52,.24,1.9,0x59615a);for(const side of[-1,1]){box(x+side*.77,-.07,z,.03,.29,1.8,0x1f302f);rod([x+side*.81,.02,z-1],[x+side*.72,.19,z-.8],.035);}box(x,.12,z-.98,1.4,.12,.04,0x24332f);}
 // Oxidized traffic signal and street furniture along a building edge.
 const first=facing[0];if(first){current='block-0';const {e}=first;const x=e.a[0]-plan.x+e.nx*1.5,z=e.a[1]-plan.z+e.nz*1.5;rod([x,-1,z],[x,6.6,z],.09,0x626452);rod([x,6.6,z],[x+2.2,6.6,z],.065);box(x+1.8,5.95,z,.33,1.10,.25,0x8e6c2f);for(let k=0;k<3;k++){put(new T.CylinderGeometry(.10,.10,.045,12).rotateX(Math.PI/2).translate(x+1.8,6.28-k*.32,z+.15),metal,[0x422924,0x4e4326,0x233b32][k]);box(x+1.8,6.39-k*.32,z+.23,.27,.035,.20,0x775d30);}panel(x,4.55,z+.12,1.25,.30,0,2,label);panel(x,4.12,z+.13,.86,.24,0,3,label);}
 // Small roof-rooted saplings use leaf silhouettes rather than opaque canopy blobs.
 const leafShape=new T.Shape();leafShape.moveTo(0,-.11);leafShape.quadraticCurveTo(.10,0,0,.14);leafShape.quadraticCurveTo(-.10,0,0,-.11);const leafGeo=new T.ShapeGeometry(leafShape);
 let seed=617;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 facing.filter((_,i)=>i%3===0).slice(0,4).forEach(({b,e},i)=>{current='block-'+i;const x=(e.a[0]+e.c[0])/2-plan.x-e.nx*.55,z=(e.a[1]+e.c[1])/2-plan.z-e.nz*.55,y=b.h-4;rod([x,y,z],[x+.18,y+2.8,z-.12],.065,0x514532,wood);for(let k=0;k<7;k++){const a=k*2.4,length=.65+rand()*.55,end=[x+Math.cos(a)*length,y+1.5+k*.19,z+Math.sin(a)*length];rod([x,y+.6+k*.24,z],end,.022,0x574e34,wood);for(let j=0;j<30;j++){const g=leafGeo.clone().rotateY(rand()*6.28).rotateZ(rand()*2).scale(1.3,1.3,1.3).translate(end[0]+(rand()-.5)*.85,end[1]+(rand()-.5)*.6,end[2]+(rand()-.5)*.85);put(g,leaf,[0x536337,0x69743b,0x86804b][j%3]);}}});leafGeo.dispose();
 for(const [name,buckets]of sections){const group=new T.Group();group.name='les-'+name;const floater=floats.get(name);if(floater){group.position.set(floater.x,0,floater.z);group.userData.floating=floater;}for(const [m,list]of buckets){const geo=mergeGeometries(list);if(floater)geo.translate(-floater.x,0,-floater.z);geo.computeBoundingSphere();const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;mesh.castShadow=false;group.add(mesh);list.forEach(g=>g.dispose());}root.add(group);}
 const oldUpdate=plan.update;plan.update=(pos,time=0)=>{oldUpdate?.(pos);const d=Math.hypot(pos.x-plan.x,pos.z-plan.z);root.visible=d<360;for(const group of root.children){const f=group.userData.floating;group.visible=d<(f?155:300);if(f&&group.visible&&root.visible){const x=plan.x+f.x,z=plan.z+f.z,h=f.size;
 const front=wave(x,z+h,time),back=wave(x,z-h,time),left=wave(x-h,z,time),right=wave(x+h,z,time);
 group.position.y=(front+back+left+right)/4;group.rotation.set(-Math.atan2(front-back,2*h),0,Math.atan2(right-left,2*h),'YXZ');
 }}};
 root.userData.facades=selected.length;root.userData.rearFacades=selected.filter(rear).length;root.userData.pallets=debris;return root;
}
function signTexture(){
 if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
 for(let i=0;i<4;i++){const x=i%2*512,y=Math.floor(i/2)*512;g.fillStyle=i===3?'#b6b2a0':'#34453b';g.fillRect(x,y,512,512);g.strokeStyle='#aaa98f';g.lineWidth=7;g.strokeRect(x+15,y+15,482,482);g.textAlign='center';g.fillStyle=i===3?'#252c28':'#d4cbb3';g.font='bold 92px monospace';if(i===0){g.fillText('NYC',x+256,y+210);g.fillText('DOT',x+256,y+330);}else{g.font='bold 48px serif';g.fillText(['','E HOUSTON ST','ELDRIDGE ST','ONE WAY'][i],x+256,y+265);if(i===3){g.font='120px sans-serif';g.fillText('→',x+256,y+420);}}
 for(let j=0;j<1600;j++){const px=x+(Math.sin(j*12.7+i)*.5+.5)*512,py=y+(Math.sin(j*35.3)*.5+.5)*512;g.fillStyle=j%2?'#77755a55':'#252a2566';g.fillRect(px,py,3+(j%7),1+j%3);}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

// Dress registered, walkable bridges; never add visual-only traversable decks.
export function addLesWalkwayWeathering(scene,walkways){
 const root=new T.Group();root.name='LES rear walkway weathering';scene.add(root);
 const iron=new T.MeshStandardMaterial({color:0x68513b,metalness:.53,roughness:.87}),art=new T.MeshStandardMaterial({roughness:.93,side:T.DoubleSide});
 if(typeof document!=='undefined'){art.map=new T.TextureLoader().load('./assets/les/neighborhood-atlas.webp');art.map.colorSpace=T.SRGBColorSpace;art.map.anisotropy=4;}
 const supports=[],signs=[];
 const selected=walkways.filter(b=>!b.disabled&&(b.start.z+b.end.z)/2>4856.876&&Math.hypot((b.start.x+b.end.x)/2-724.079,(b.start.z+b.end.z)/2-4856.876)<230).sort((a,b)=>a.length-b.length).slice(0,6);
 for(const b of selected){const delta=b.end.clone().sub(b.start),length=Math.hypot(delta.x,delta.z),ux=delta.x/length,uz=delta.z/length,nx=-uz,nz=ux,angle=Math.atan2(nx,nz);
  const at=(t,y,side)=>b.start.clone().lerp(b.end,t).add(new T.Vector3(nx*side,y,nz*side));
  for(const side of[-1,1]){
   for(let j=0;j<Math.floor(length/4);j++){const a=at(j*4/length,-.35,side*1.19),c=at(Math.min(1,(j*4+3.5)/length),-.70,side*1.19),d=c.clone().sub(a);const g=new T.CylinderGeometry(.025,.025,d.length(),5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...a.add(c).multiplyScalar(.5));supports.push(g.toNonIndexed());}
   const g=new T.PlaneGeometry(Math.min(3.2,length*.5),.62),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.505+uv.getX(i)*.49,.005+uv.getY(i)*.49);g.rotateY(angle+(side<0?Math.PI:0)).translate(...at(.5,-.36,side*1.25));signs.push(g.toNonIndexed());
  }
 }
 for(const [list,material]of[[supports,iron],[signs,art]])if(list.length){const mesh=new T.Mesh(mergeGeometries(list),material);mesh.receiveShadow=true;root.add(mesh);list.forEach(g=>g.dispose());}
 root.userData.links=selected.length;return root;
}
