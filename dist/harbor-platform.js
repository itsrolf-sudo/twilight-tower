import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.58,roughness:.46});
const lenses=new T.MeshBasicMaterial({vertexColors:true});
const panels=new T.MeshStandardMaterial({color:0xffffff,metalness:.48,roughness:.53});
const stencil=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.86,polygonOffset:true,polygonOffsetFactor:-2});
let textured=false;
function loadFinishes(){
 if(textured||typeof document==='undefined')return;
 textured=true;
 const loader=new T.TextureLoader(),map=loader.load('./assets/docks/steel-panels.webp');
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 panels.map=map;panels.bumpMap=map;panels.bumpScale=.009;
 stencil.map=loader.load('./assets/docks/arrival-marking.png');stencil.map.colorSpace=T.SRGBColorSpace;
}
let landingDeck;
export function landingMaterial(){
 if(landingDeck)return landingDeck;
 landingDeck=new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:1});
 if(typeof document!=='undefined'){
  const loader=new T.TextureLoader();
  const tile=name=>{const t=loader.load('./assets/docks/landing-'+name+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
  landingDeck.map=tile('steel');landingDeck.map.colorSpace=T.SRGBColorSpace;
  landingDeck.normalMap=tile('relief');
  landingDeck.roughnessMap=landingDeck.metalnessMap=tile('response');
 }
 return landingDeck;
}
export function harborDeckMaterial(){loadFinishes();return panels;}
export function addDockDetail(parent,x,z,w,d,arrival=false,pickup=false,mooringPosts=[]){
 loadFinishes();
 const group=new T.Group(),parts=new Map();
 group.position.set(x,0,z);group.userData.cityChunk=true;parent.add(group);
 const graphite=0x373e43,silver=0x939a9b,rubber=0x25282a,brass=0xeeb54f;
 function piece(g,color,material=steel){
  if(g.index){const flat=g.toNonIndexed();g.dispose();g=flat;}
  if(material.vertexColors){
   const rgb=new Float32Array(g.attributes.position.count*3),tint=new T.Color(color);
   for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
   g.setAttribute('color',new T.BufferAttribute(rgb,3));
  }
  if(!parts.has(material))parts.set(material,[]);
  parts.get(material).push(g);
 }
 function box(px,y,pz,width,height,depth,color,angle=0,m=steel){
  piece(new T.BoxGeometry(width,height,depth).rotateY(angle).translate(px,y,pz),color,m);
 }
 function post(px,y,pz,r1,r2,h,color,m=steel){
  piece(new T.CylinderGeometry(r1,r2,h,10).translate(px,y,pz),color,m);
 }
 function hull(width,depth,h,top,cut,color){
  const a=width/2,b=depth/2,c=Math.min(cut,a*.25,b*.25);
  const outline=new T.Shape();
  const corners=[[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]];
  corners.forEach(([u,v],i)=>i?outline.lineTo(u,v):outline.moveTo(u,v));outline.closePath();
  const geo=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,top-h,0);
  piece(geo,color);
 }
 hull(w-.18,d-.18,pickup?.88:2.55,2.77,.85,graphite);
 hull(w,d,.20,2.96,.78,silver);
 hull(w-.10,d-.10,.035,2.99,.74,graphite);
 // Draw the tread as one clipped surface, with metre-scaled rivets and seams.
 const a=w/2-.12,b=d/2-.12,c=Math.min(.70,a*.28);
 const outline=new T.Shape();[[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].forEach(([u,v],i)=>i?outline.lineTo(u,v):outline.moveTo(u,v));outline.closePath();
 const top=new T.ShapeGeometry(outline);const uv=top.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/4);
 piece(top.rotateX(-Math.PI/2).translate(0,3,0),0,arrival||pickup?landingMaterial():panels);
 for(let side=0;side<4;side++){
  if(pickup&&side<2)continue;
  const along=side<2,sign=side%2?1:-1,span=along?w:d,edge=(along?d:w)/2;
  const yaw=along?0:Math.PI/2;
  function edgeBox(s,y,inset,length,height,depth,color,m=steel){
   const cross=sign*(edge-inset);box(along?s:cross,y,along?cross:s,length,height,depth,color,yaw,m);
  }
  const count=Math.max(1,Math.round((span-1.8)/3)),stride=(span-1.8)/count;
  for(let i=0;i<count;i++){
   const s=(i+.5-count/2)*stride;
   edgeBox(s,2.44,.076,stride-.07,.58,.16,graphite);
   edgeBox(s,2.44,-.013,stride*.64,.19,.035,rubber);
   edgeBox(s,2.44,-.038,stride*.54,.083,.018,0x68e4ff,lenses);
   edgeBox(s,3.006,.27,stride-.07,.012,.12,rubber);
   edgeBox(s,3.015,.27,stride*.54,.009,.055,i%3?0x78dcf5:brass,lenses);
   edgeBox(s+stride*.38,3.009,.48,.23,.016,.10,brass);
   if(i%2===0){
    const f=s-stride*.46;
    edgeBox(f,1.99,-.035,.30,1.12,.25,rubber);
    if(arrival||pickup){
     // Molded fender ribs and clamp plates stay on the water-facing hull.
     for(const y of [1.64,1.85,2.06,2.27])edgeBox(f,y,-.166,.255,.042,.032,0x393d3e);
     edgeBox(f,2.52,-.11,.33,.055,.14,silver);
     edgeBox(f,1.46,-.11,.33,.055,.14,graphite);
    }
   }
   if(arrival||pickup)edgeBox(s,2.55,-.053,stride*.67,.035,.09,silver);
  }
 }
 if(pickup){
  // Keep the end and the tender-side transfer lane clear on the narrow gangway.
  const bays=Math.ceil((d-1)/2.8),pitch=(d-1)/bays;
  for(const sx of [-1,1])for(let i=0;i<bays;i++){
   const z=-d/2+.5+(i+.5)*pitch;
   if(sx===1&&Math.abs(z+d/2-10)<2.7)continue;
   const px=sx*(w/2-.055);
   post(px,3.075,z,.095,.12,.15,graphite);post(px,3.50,z,.045,.069,.78,silver);
   post(px,3.89,z,.05,.05,.055,0xffbc54,lenses);
   box(px,3.80,z,.065,.068,pitch-.08,silver);
   box(px,3.43,z,.038,.042,pitch-.08,graphite);
  }
  for(const dz of [-.63,-1.0])for(const sx of [-1,1])
   box(sx*.10,3.008,d/2+dz,.26,.012,.045,brass,sx*.57);
 }else{
 // Short rails protect the corners. The middle of every side remains a landing.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const px=sx*(w/2-.82),pz=sz*(d/2-.78);
  post(px,3.09,pz,.20,.25,.18,graphite);post(px,3.47,pz,.12,.16,.64,silver);
  post(px,3.89,pz,.085,.085,.19,0xffbc54,lenses);post(px,4.0,pz,.11,.11,.045,graphite);
  const end=px-sx*Math.min(1.65,w*.09);
  post(end,3.38,pz,.046,.060,.76,silver);
  for(const y of [3.31,3.72])piece(new T.CylinderGeometry(.035,.035,Math.abs(px-end),8).rotateZ(Math.PI/2).translate((px+end)/2,y,pz),silver);
  const bx=px-sx*.38,bz=pz-sz*.43;
  post(bx,3.14,bz,.13,.18,.28,graphite);post(bx,3.29,bz,.21,.21,.05,silver);
  for(let i=0;i<3;i++)piece(new T.TorusGeometry(.157+i*.008,.019,5,16).rotateX(Math.PI/2).translate(bx,3.035+.034*i,bz),0x8c7964);
 }
 // Paired deck chevrons and diagonal caution paint sit inside each boarding lane.
 for(const sign of [-1,1]){
  for(const direction of [-1,1])box(direction*.13,3.009,sign*(d*.27),.39,.016,.085,0xbec4c3,direction*sign*.62);
  for(const sx of [-1,1]){
   for(let i=0;i<5;i++)box(sx*(w/2-1.1-i*.20),3.01,sign*(d/2-.49),.10,.017,.24,brass,-sign*sx*.52);
   piece(new T.TorusGeometry(.17,.034,6,18).translate(sx*(w/2-1.35),2.18,sign*(d/2+.01)),silver);
  }
 }
 }
 for(const [px,pz] of mooringPosts){
  // One forged base, neck and crown. The transverse horn keeps the
  // former bollard footprint and is part of the main metal batch.
  const profile=[[.235,0],[.235,.036],[.172,.052],[.143,.075],[.114,.13],
   [.117,.42],[.155,.49],[.162,.555],[.144,.606],[.092,.636],[0,.636]];
  piece(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16).translate(px,3,pz),0x576366);
  const horn=[[0,-.316],[.049,-.30],[.066,-.27],[.066,.27],[.049,.30],[0,.316]];
  piece(new T.LatheGeometry(horn.map(([r,y])=>new T.Vector2(r,y)),10).rotateZ(Math.PI/2).translate(px,3.48,pz),0x89908a);
  for(const sx of [-1,1])for(const sz of [-1,1])post(px+sx*.128,3.046,pz+sz*.128,.021,.023,.019,silver);
 }
 if(arrival)piece(new T.PlaneGeometry(4.5,.844).rotateX(-Math.PI/2).translate(0,3.006,0),0,stencil);
 for(const [material,list] of parts){
  const mesh=new T.Mesh(mergeGeometries(list),material);mesh.castShadow=material===steel;mesh.receiveShadow=material!==lenses;group.add(mesh);list.forEach(g=>g.dispose());
 }
 return group;
}
