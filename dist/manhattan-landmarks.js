import {buildSteppedTower} from './stepped-tower.js';
import {registerSkylineLandmark} from './skyline-visibility.js';
import {POWERED_LANDMARKS,blackoutMaterial,lowerFloorMaterial} from './city-collapse.js';
import {landmarkPaneDamage} from './window-damage.js';
import {buildSubmergedLiberty,addLibertyWaterline} from './submerged-liberty.js';
import {buildLibertyTower} from './liberty-tower.js';
import {captureLandmarkCollision} from './traversal-surfaces.js';
import {buildRedWrench} from './red-wrench.js';
import {buildMetLife} from './metlife.js';
import {buildEmpireState} from './empire-state.js';
import {buildOneWorld} from './one-world.js';
import {buildEnsoTower} from './enso-tower.js';
import {buildGramsTower} from './grams-tower.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export function buildLandmarks(scene,m,places,buildings,index){
 const root=new T.Group();root.userData.cityChunk=true;scene.add(root);
 const copper=new T.MeshStandardMaterial({color:0x4a8d79,roughness:.78,metalness:.45,normalMap:m.stone.normalMap,normalScale:new T.Vector2(.22,.22)}),bronze=new T.MeshStandardMaterial({color:0x66503c,roughness:.38,metalness:.7}),glow=new T.MeshBasicMaterial({color:0xffd185}),dark=m.metal;
 const box=(w,h,d,material,x,y,z,parent=root)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
 const cyl=(rt,rb,h,material,x,y,z,parent=root,n=24)=>{const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,n),material);o.position.set(x,y,z);parent.add(o);return o};
 const sphere=(r,material,x,y,z,parent=root)=>{const o=new T.Mesh(new T.SphereGeometry(r,20,16),material);o.position.set(x,y,z);parent.add(o);return o};
 function rod(a,b,r,material,parent){const v=new T.Vector3(...b).sub(new T.Vector3(...a));const o=cyl(r,r,v.length(),material,0,0,0,parent,12);o.position.copy(new T.Vector3(...a).addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function screen(text,w,h,x,y,z,parent,color='#dfb070'){
 const c=document.createElement('canvas');c.width=512;c.height=512;const q=c.getContext('2d');const gradient=q.createLinearGradient(0,0,512,512);gradient.addColorStop(0,'#152534');gradient.addColorStop(1,'#110a1e');q.fillStyle=gradient;q.fillRect(0,0,512,512);q.strokeStyle=color;q.lineWidth=5;for(let i=0;i<9;i++){q.beginPath();q.arc(256,200,30+i*19,.3,5);q.stroke()}q.fillStyle=color;q.textAlign='center';q.font='bold 45px Arial';text.split('|').forEach((s,i)=>q.fillText(s,256,360+i*55));const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.8,roughness:.45});mat.onBeforeCompile=s=>{s.uniforms.billboardTime={value:0};mat.userData.shader=s;s.fragmentShader='uniform float billboardTime;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=.94+.06*sin(vMapUv.y*180.-billboardTime*3.);')};mat.userData.animated=true;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),mat);o.position.set(x,y,z);parent.add(o);return o;
 }
 const litGlass=new T.MeshStandardMaterial({color:0x615848,roughness:.32,metalness:.15,emissive:0xe8ae69,emissiveIntensity:.38});
 function tower(g,w,d,h,material=m.glass,bottom=-4){
  const top=h-4,height=top-bottom;if(height<=0)return;
  box(w,height,d,material,0,(top+bottom)/2,0,g);
  const masonry=material!==m.glass&&material!==bronze&&material!==dark;
  for(const side of[0,1,2,3]){const length=side%2?d:w,bays=Math.max(1,Math.floor(length/3)),pitch=length/bays;
   const nx=[0,1,0,-1][side],nz=[1,0,-1,0][side],tx=nz,tz=-nx;
   for(let j=0;j<bays;j++){const along=-length/2+(j+.5)*pitch,x=nx*(side%2?w:d)/2+tx*along,z=nz*(side%2?w:d)/2+tz*along;
    for(let y=bottom+2.2;y<top-1;y+=3.8){const warm=Math.sin(j*17+y*3+side*19)>.65;
     const pane=box(pitch*(masonry?.5:.88),2.45,.14,warm?litGlass:m.glass,x+nx*.09,y,z+nz*.09,g);pane.rotation.y=side*Math.PI/2;
    }
    const mullion=box(masonry?.28:.13,height,.24,masonry?m.stone:bronze,x-tx*pitch*.48,(top+bottom)/2,z-tz*pitch*.48,g);mullion.rotation.y=side*Math.PI/2;
   }
  }
  box(w+.6,.6,d+.6,m.stone,0,top,0,g);
 }
 for(const p of places){if(p.h<80&&p.name!=='Statue of Liberty')continue;const g=new T.Group();g.position.set(p.x,0,p.z);root.add(g);
 const width=p.name==='One World Trade Center'?62:45;const b={x:p.x,z:p.z,w:p.name==='MetLife Building'?72.1:width,d:p.name==='MetLife Building'?35.02:width,h:p.h,landmark:p.name};buildings.push(b);
 if(p.name==='Empire State Building'){buildEmpireState(g,m,()=>captureLandmarkCollision(g,b));
 }else if(p.name==='Chrysler Building'){
  tower(g,60,52,55,m.stone);tower(g,43,39,168,m.stone,51);tower(g,31,30,245,m.stone,164);
  const steel=new T.MeshStandardMaterial({color:0xb8c3c8,metalness:.8,roughness:.3});
  // Layered arched stainless-steel panels rather than pointed pyramidal tiers.
  for(let i=0;i<7;i++){const r=15.5-i*1.7,base=245+i*6.2;for(let side=0;side<4;side++){
   const shape=new T.Shape();shape.moveTo(-r,0);shape.lineTo(r,0);shape.absarc(0,0,r,0,Math.PI,false);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:.22,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:1,curveSegments:20});const panel=new T.Mesh(geo,steel);panel.rotation.y=side*Math.PI/2;panel.position.set(Math.sin(side*Math.PI/2)*(r*.66),base,Math.cos(side*Math.PI/2)*(r*.66));g.add(panel);
   for(let j=-2;j<=2;j++){const tri=new T.Shape([new T.Vector2(-.85,0),new T.Vector2(.85,0),new T.Vector2(0,3.5)]);const window=new T.Mesh(new T.ShapeGeometry(tri),m.glass);window.position.set(j*r*.29,2+Math.sqrt(Math.max(0,r*r-(j*r*.29)**2))*.28,.26);panel.add(window);}
  }}
  cyl(.2,1.1,33,dark,0,302,0,g);for(const x of[-16,16])for(const z of[-15,15]){box(5,1.5,2,steel,x,184,z,g);}
 }else if(p.name==='432 Park Avenue'){
  box(28.5,425.5,28.5,m.glass,0,208.75,0,g);for(let y=0;y<425;y+=4.75)box(29,.85,29,m.stone,0,y,0,g);for(const side of[0,1,2,3]){for(let j=0;j<=6;j++){const t=-14.25+j*4.75;const column=box(.85,425,.85,m.stone,side%2?14.25*(side===1?1:-1):t,208.5,side%2?t:14.25*(side===0?1:-1),g);}for(const y of[89,178,267,356]){const band=box(28.1,8,.16,dark,0,y,14.27,g);band.rotation.y=side*Math.PI/2;band.position.set(Math.sin(side*Math.PI/2)*14.27,y,Math.cos(side*Math.PI/2)*14.27);}}

 }else if(p.name==='30 Hudson Yards'){
  const outline=new T.Shape([new T.Vector2(-29,-4),new T.Vector2(29,-4),new T.Vector2(24,330),new T.Vector2(-17,387),new T.Vector2(-26,330)]);const geo=new T.ExtrudeGeometry(outline,{depth:42,bevelEnabled:false});geo.translate(0,0,-21);g.add(new T.Mesh(geo,m.glass));for(let y=4;y<378;y+=4){const w=y<330?54:Math.max(8,54-(y-330)*.8);box(w,.15,42.2,bronze,-2,y,0,g);}for(let x=-23;x<24;x+=2.8)box(.12,325,42.3,bronze,x,158,0,g);const deck=new T.Mesh(new T.CylinderGeometry(18,18,1,3),m.stone);deck.position.set(27,335,0);g.add(deck);const rail=new T.Mesh(new T.CylinderGeometry(18,18,1.4,3,1,true),m.glass);rail.position.set(27,336.2,0);g.add(rail);
 }else if(p.name==='MetLife Building'){buildMetLife(g,m);
 }else if(p.name==='Tower of Liberty'){buildLibertyTower(g,m);
 }else if(p.name==='One World Trade Center'){buildOneWorld(g);
 }else if(p.name==='Woolworth Building'||p.name==='40 Wall Street'){
  buildSteppedTower(g,p.name,()=>captureLandmarkCollision(g,b));
 }else if(p.name==='Times Square'){
  const shape=new T.Shape([new T.Vector2(-11,-22),new T.Vector2(13,-22),new T.Vector2(5,23),new T.Vector2(-5,23)]);const geo=new T.ExtrudeGeometry(shape,{depth:111,bevelEnabled:false});geo.rotateX(-Math.PI/2);geo.translate(0,-4,0);g.add(new T.Mesh(geo,m.stone));screen('THE TOWER|STATES',20,43,0,80,22.2,g,'#bceeff');screen('CROTON|WATER IS POWER',21,28,0,40,22.5,g,'#ffbd64');screen('APOCALYPSE|RADIO',21,15,0,15,22.6,g,'#e68bba');cyl(.25,.25,14,dark,0,116,0,g);sphere(2.5,glow,0,122,0,g);
 }else if(p.name==='Seagram Building'){buildGramsTower(g,m);}
 else if(p.name==='590 Madison'){buildEnsoTower(g,m);}
 else if(p.name==='56 Leonard'){buildRedWrench(g,m);}
 else if(p.name==='Statue of Liberty'){
  buildSubmergedLiberty(g,()=>captureLandmarkCollision(g,b));
 }
 if(p.name!=='Statue of Liberty'){g.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(g),midpoint=(bounds.min.y+bounds.max.y)/2;g.traverse(o=>{if(o.isMesh)landmarkPaneDamage(o,midpoint);});}
 if(!POWERED_LANDMARKS.has(p.name))g.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial)o.material=blackoutMaterial(o.material);});
 // Capture the actual modeled extent, including podiums and cantilevers.
 g.updateWorldMatrix(true,true);const envelope=new T.Box3().setFromObject(g);
 if(POWERED_LANDMARKS.has(p.name)){const midpoint=(envelope.min.y+envelope.max.y)/2;g.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial)o.material=lowerFloorMaterial(o.material,midpoint);});}
 b.clearance={minX:envelope.min.x,maxX:envelope.max.x,minZ:envelope.min.z,maxZ:envelope.max.z};
 b.w=2*Math.max(Math.abs(envelope.min.x-b.x),Math.abs(envelope.max.x-b.x));b.d=2*Math.max(Math.abs(envelope.min.z-b.z),Math.abs(envelope.max.z-b.z));index(b);
 if(!b.traversalMesh)captureLandmarkCollision(g,b);
 if(p.name==='Statue of Liberty')addLibertyWaterline(g);
 if(g.userData.keepHierarchy)registerSkylineLandmark(g,p.name);
 }
 // One material batch per landmark cluster rather than one draw per ornament.
 for(const landmark of [...root.children]){if(landmark.userData.keepHierarchy)continue;landmark.updateWorldMatrix(true,true);const groups=new Map();landmark.traverse(o=>{if(!o.isMesh||o.material.userData.animated)return;const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.clearGroups();if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push({g,o})});for(const[mat,items]of groups){const merged=mergeGeometries(items.map(i=>i.g.index?i.g.toNonIndexed():i.g),false);if(merged){merged.computeBoundingBox();merged.computeBoundingSphere();const mesh=new T.Mesh(merged,mat);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);for(const i of items){i.o.parent.remove(i.o);i.o.geometry.dispose();i.g.dispose()}}}}
 return root;
}
