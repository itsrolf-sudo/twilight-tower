import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {facadeEdges,cleanRing} from './facade-layout.js';
import {lesBrickMaterial} from './les-surface-materials.js';
import {createLesIvy} from './les-ivy.js';
import {weatherShopMaterial} from './les-shop-weathering.js';

export function configurePaintShops(b){
 if(Math.hypot(b.x-763.35,b.z-4828.75)>1)return false;
 b.lesReplacement='canal-paint-shops';b.referenceLes=false;b.h=20;b.year=1900;return true;
}
export function paintShopParcels(b){
 const face=facadeEdges(b).filter(e=>e.length>8).sort((a,c)=>{
  const score=e=>e.length*((724.079-(e.a[0]+e.c[0])/2)*e.nx+(4856.876-(e.a[1]+e.c[1])/2)*e.nz);
  return score(c)-score(a);
 })[0],ux=face.dx/face.length,uz=face.dz/face.length,cut=face.a[0]*ux+face.a[1]*uz+face.length*.62;
 const clip=sign=>{const out=[];for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],da=(a[0]*ux+a[1]*uz-cut)*sign,dc=(c[0]*ux+c[1]*uz-cut)*sign;if(da<=0)out.push(a);if((da<0&&dc>0)||(da>0&&dc<0)){const t=da/(da-dc);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}return cleanRing(out);};
 return [clip(1),clip(-1)].map((p,i)=>({...b,p,shopKind:i?'paint':'graphics'}));
}
export function buildPaintShops(parent,b){
 const root=new T.Group();root.name='LES VIDA and Schames paint shops';root.userData.cityChunk=true;root.userData.lesCenter={x:b.x,z:b.z};
 const brick=lesBrickMaterial();brick.color.set(0xba8066);const pale=lesBrickMaterial();pale.color.set(0xd3cbb0);
 weatherShopMaterial(brick,'brick');weatherShopMaterial(pale,'chalk');
 const stone=new T.MeshStandardMaterial({color:0x9f9278,roughness:.93}),iron=new T.MeshStandardMaterial({color:0x344d3c,roughness:.77,metalness:.45}),wood=new T.MeshStandardMaterial({color:0x74634b,roughness:.98}),black=new T.MeshStandardMaterial({color:0x141c1a,roughness:.9}),art=new T.MeshStandardMaterial({roughness:.84,metalness:.25});
 for(const [m,k]of [[stone,'stone'],[iron,'iron'],[wood,'wood']])weatherShopMaterial(m,k);
 const enamel=new T.MeshStandardMaterial({roughness:.72,metalness:.12}),shards=new T.MeshStandardMaterial({color:0x65736d,roughness:.28,metalness:.16,side:T.DoubleSide}),cloth=weatherShopMaterial(new T.MeshStandardMaterial({color:0x8e8975,roughness:1,side:T.DoubleSide}),'wood');
 if(typeof document!=='undefined'){enamel.map=new T.TextureLoader().load('./assets/les/paint-shop-signs.webp');enamel.map.colorSpace=T.SRGBColorSpace;enamel.map.anisotropy=8;}
 if(typeof document!=='undefined'){art.map=new T.TextureLoader().load('./assets/les/reference-atlas.webp');art.map.colorSpace=T.SRGBColorSpace;art.map.anisotropy=8;}
 art.name='LES graffiti shutter fronts';
 const buckets=new Map();const add=(g,m,detail=false)=>{const key=m.uuid+detail;if(!buckets.has(key))buckets.set(key,{m,detail,parts:[]});buckets.get(key).parts.push(g.index?g.toNonIndexed():g);};
 const box=(p,w,h,d,rot,m,detail=true)=>{const g=new T.BoxGeometry(w,h,d);if(m===brick||m===pale){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/1.8,uv.getY(i)*h/1.1);}add(g.rotateY(rot).translate(...p),m,detail);};
 const rod=(a,c,r=.025,m=iron)=>{const p=new T.Vector3(...a),q=new T.Vector3(...c),delta=q.clone().sub(p);add((m===wood?new T.BoxGeometry(r*2,delta.length(),.075):new T.CylinderGeometry(r,r,delta.length(),6)).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())).translate(...p.add(q).multiplyScalar(.5)),m,true);};
 const sillPlants=[];const signs=[];const sites=[];const parcels=paintShopParcels(b);root.userData.parcels=parcels.map(p=>p.p);
 for(const [address,parcel]of parcels.entries()){
  const wall=address?pale:brick,shape=new T.Shape(parcel.p.map(([x,z])=>new T.Vector2(x,-z)));add(new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,16,0),black);
  const exterior=e=>facadeEdges(b).some(o=>{const x=(e.a[0]+e.c[0])/2-o.a[0],z=(e.a[1]+e.c[1])/2-o.a[1],along=(x*o.dx+z*o.dz)/o.length;return Math.abs(x*o.dz-z*o.dx)/o.length<.03&&along>=0&&along<=o.length;});
  const edges=facadeEdges(parcel),front=edges.filter(e=>e.length>2&&exterior(e)).sort((a,c)=>{
   const score=e=>e.length*Math.max(0,((724.079-(e.a[0]+e.c[0])/2)*e.nx+(4856.876-(e.a[1]+e.c[1])/2)*e.nz)/Math.hypot(724.079-(e.a[0]+e.c[0])/2,4856.876-(e.a[1]+e.c[1])/2));return score(c)-score(a);
  })[0];
  for(const [ei,e]of edges.entries()){
   const ux=e.dx/e.length,uz=e.dz/e.length,angle=Math.atan2(e.nx,e.nz),at=(u,y,d=0)=>[e.a[0]+u*ux+e.nx*d,y,e.a[1]+u*uz+e.nz*d];
   const visible=(724.079-(e.a[0]+e.c[0])/2)*e.nx+(4856.876-(e.a[1]+e.c[1])/2)*e.nz>0;
   const panel=(u,y,w,h,d,m,tile=null)=>{const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,m===art?uv.getX(i):tile===null?(u+w/2-uv.getX(i)*w)/1.8:(tile%2+.008+uv.getX(i)*.984)/2,m===art?uv.getY(i):tile===null?(uv.getY(i)*h+y-h/2)/1.1:(1-Math.floor(tile/2)+.008+uv.getY(i)*.984)/2);add(g.rotateY(angle).translate(...at(u,y,d)),m);};
   if(e.length<2){panel(e.length/2,6,e.length,20,0,wall);continue;}
   const bays=Math.max(1,Math.round(e.length/3)),pitch=e.length/bays,ww=pitch*.52;
   panel(e.length/2,0,e.length,8.8,0,wall);
   // Cut real recessed window bays out of the masonry, with no covering wall plane.
   for(const [floor,y]of [6.4,9.2,13.65].entries())for(let j=0;j<bays;j++){
    const u=(j+.5)*pitch,lo=floor===0?4.4:floor===1?7.8:11.3,hi=floor===0?7.8:floor===1?11.3:16;
    const gap=(pitch-ww)/2;for(const side of [-1,1])panel(u+side*(ww/2+gap/2),(lo+hi)/2,gap,hi-lo,0,wall);
    panel(u,(lo+y-1.2)/2,ww,y-1.2-lo,0,wall);panel(u,(hi+y+1.2)/2,ww,hi-y-1.2,0,wall);
    const variant=(j*7+floor*11+ei*3+address*5)%9;
    panel(u,y,ww,2.4,-.38,black);
    // Deep jambs and two separate sash boxes keep the openings readable at grazing angles.
    for(const side of [-1,1])box(at(u+side*(ww/2-.035),y,-.15),.075,2.4,.38,e.rotation,wood);
    for(const yy of [-1.12,0,1.12])box(at(u,y+yy,-.12),ww,.065,.12,e.rotation,wood);
    box(at(u,y,-.11),.035,2.22,.07,e.rotation,iron);
    // Unique glass silhouettes: opaque dirty surviving panes around genuinely open holes.
    const columns=address&&floor===0?3:2,tiers=address&&floor===0?3:2;
    if(columns===3){for(const side of [-1,1])box(at(u+side*ww/6,y,-.10),.035,2.22,.07,e.rotation,wood);for(const side of [-1,1])box(at(u,y+side*.38,-.10),ww,.035,.07,e.rotation,wood);}
    for(let pane=0;pane<columns*tiers;pane++){
     const cx=u+((pane%columns+.5)/columns-.5)*ww*.96,cy=y+(Math.floor(pane/columns)+.5)*2.24/tiers-1.12,pw=ww*.92/columns,ph=2.12/tiers;
     if((variant+pane)%5===0)continue;
     const broken=(variant+pane)%3!==0,shape=new T.Shape();
     const notch=.13+.22*Math.abs(Math.sin((j+1)*17.7+floor*31+pane*5.3+ei*11));
     const edge=broken?[[0,0],[1,0],[1,.21+notch],[.82,.12+notch],[.62,.53-notch],[.45,.28+notch],[.28,.41],[.12,.78-notch],[0,1]]:[[0,0],[1,0],[1,1],[0,1]];
     edge.forEach(([x,yy],i)=>{const px=(x-.5)*pw,py=(yy-.5)*ph;i?shape.lineTo(px,py):shape.moveTo(px,py);});shape.closePath();
     const g=new T.ShapeGeometry(shape).rotateZ(((variant+pane)%2)*Math.PI).rotateY(angle).translate(...at(cx,cy,-.16));add(g,shards,true);
    }
    if(visible&&variant%3!==0){
     const g=new T.PlaneGeometry(ww*(.32+variant*.035),1.65+variant*.055,6,3),p=g.attributes.position;
     for(let v=0;v<p.count;v++){const x=p.getX(v),yy=p.getY(v);p.setXYZ(v,x,yy+(yy<-.55?.16*Math.sin(v*8.17+variant):0),.065*Math.cos(x*24+variant));}
     g.computeVertexNormals();add(g.rotateY(angle).translate(...at(u+(variant%2?-.12:.12),y,-.29)),cloth,true);
    }
    if(visible&&variant%3===0)sillPlants.push({p:at(u,y-1.18,.16),seed:j+floor*17+ei*31});
    for(const side of [-1,1])box(at(u+side*(ww/2+.035),y,.01),.10,2.6,.22,e.rotation,address?stone:wood);
    box(at(u,y-1.3,.14),ww+.28,.16,.42,e.rotation,stone);box(at(u,y+1.32,.08),ww+.32,.23,.28,e.rotation,stone);box(at(u,y,-.07),ww,.07,.10,e.rotation,iron);
    if(!address&&visible){for(let k=0;k<6;k++)box(at(u-ww*.5+k*ww/5,y+1.35,.035),ww/7,.26,.18,e.rotation,brick);}
    if(address){box(at(u,y+1.49,.16),ww+.45,.09,.34,e.rotation,stone);box(at(u,y+1.35,.23),.22,.22,.08,e.rotation,stone);}
    if((j+floor+ei)%5===1){for(let k=0;k<2+(variant%2);k++)rod(at(u-ww*.45,y-.8+k*.48,.08),at(u+ww*.45,y-.8+k*.48+(variant%2?.21:-.14),.08),.09+k*.015,wood);}
    if(visible){for(const side of [-1,1])box(at(u+side*(ww/2+.09),y,.06),.035,2.6,.055,e.rotation,wood);box(at(u,y-1.34,.22),ww+.36,.045,.34,e.rotation,stone);}
   }
   for(const [y,h,d]of[[15.68,.38,.36],[16,.18,.65],[16.16,.15,.78]])box(at(e.length/2,y,d/2),e.length,h,d,e.rotation,address?black:iron,false);
   for(let u=.3;u<e.length;u+=.75)box(at(u,15.4,.24),.18,.45,.37,e.rotation,stone);
   if(!visible)continue;
   sites.push({b:parcel,e});
   // Signs occupy dedicated transom/frieze bands, separate from windows and doors.
   const signW=Math.min(e.length-.5,7);
   const sign=(y,w,h,tile)=>{
    signs.push({tile,width:w,height:h,y});
    box(at(e.length/2,y,.15),w+.12,h+.12,.20,e.rotation,iron,false);
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.006+uv.getX(i)*.988,(2-tile+.008+uv.getY(i)*.984)/3);
    add(g.rotateY(angle).translate(...at(e.length/2,y,.261)),enamel);
    for(const side of [-1,1]){
     box(at(e.length/2,y+side*(h/2+.035),.27),w+.16,.045,.055,e.rotation,iron);
     box(at(e.length/2+side*(w/2+.035),y,.27),.045,h+.12,.055,e.rotation,iron);
     for(let k=0;k<5;k++){const u=e.length/2-w/2+.12+(w-.24)*k/4;
      add(new T.SphereGeometry(.035,6,4).scale(1,1,.4).rotateY(angle).translate(...at(u,y+side*(h/2-.10),.285)),stone,true);
     }
    }
   };
   if(e===front){sign(3.65,signW,1.5,address?2:1);
   if(address)sign(11.5,Math.min(signW,6),1.4,0);}
   for(let j=0;j<bays;j++){
    const u=(j+.5)*pitch;panel(u,1.43,pitch-.2,2.7,.035,black);
    for(const side of [-1,1])box(at(u+side*(pitch/2-.07),1.43,.18),.14,2.7,.32,e.rotation,iron);
    // One corrugated, fully painted shutter replaces both the old lettering
    // panels and the X-boarded glass bay. No overlay/decal surface remains.
    const shutter=new T.PlaneGeometry(pitch-.30,2.58,1,64),positions=shutter.attributes.position,uv=shutter.attributes.uv;
    for(let k=0;k<positions.count;k++){
     const y=positions.getY(k);positions.setZ(k,.012*Math.cos((y+1.29)*Math.PI*2/.16));
     uv.setXY(k,.504+uv.getX(k)*.492,.504+uv.getY(k)*.492);
    }
    shutter.computeVertexNormals();add(shutter.rotateY(angle).translate(...at(u,1.44,.23)),art);
    box(at(u,.13,.25),pitch-.29,.055,.10,e.rotation,iron);
    box(at(u,2.79,.20),pitch-.23,.11,.20,e.rotation,iron);
    box(at(u,.38,.28),.22,.045,.045,e.rotation,iron);
   }
   // Rusted open iron escape, three balconies and diagonal stairs.
   if(!address&&e.length>7){const u=e.length*.68;
    for(const y of [5.05,7.85,12]){
     box(at(u,y,.73),3.1,.12,1.4,e.rotation,iron);
     for(let j=0;j<14;j++)rod(at(u-1.45+j*.22,y,.0+1.38),at(u-1.45+j*.22,y+.95,1.38),.018);
     rod(at(u-1.5,y+.97,1.38),at(u+1.5,y+.97,1.38),.035);
     if(y<12){const rise=y===5.05?2.8:4.15;for(const d of [.35,1.05])rod(at(u-1.3,y,d),at(u+1.3,y+rise,d),.055);for(let k=0;k<15;k++)box(at(u-1.3+k*2.6/14,y+k*rise/14,.7),.26,.05,.8,e.rotation,iron);}
    }
   }
   // Scroll ends and open side returns give the escape a period wrought-iron silhouette.
   if(!address&&e.length>7)for(const y of [5.05,7.85,12]){
    const u=e.length*.68;for(const side of [-1,1])rod(at(u+side*1.5,y+.97,.05),at(u+side*1.5,y+.97,1.38),.028);
    for(let k=0;k<9;k++){const cx=u-1.27+k*.32;
     for(let n=0;n<8;n++){const a=n*Math.PI*2/8,aa=(n+1)*Math.PI*2/8;const x1=Math.cos(a)*.075,y1=Math.sin(a)*.12,x2=Math.cos(aa)*.075,y2=Math.sin(aa)*.12;add(new T.PlaneGeometry(Math.hypot(x2-x1,y2-y1),.024).rotateZ(Math.atan2(y2-y1,x2-x1)).rotateY(angle).translate(...at(cx+(x1+x2)/2,y+.72+(y1+y2)/2,1.38)),iron,true);}
    }
   }
   // Physical cracks, downpipes, flaking plaster patches and roof weeds.
   rod(at(.18,.1,.2),at(.18,15.7,.2),.075,iron);
   for(let j=0;j<8;j++){const u=.4+(e.length-.8)*(j+.5)/8;rod(at(u,14.7,.025),at(u+.17,15.15,.025),.012,black);box(at(u,16.22,.05),.28,.12,.25,e.rotation,stone);}
  }
 }
 for(const {m,detail,parts}of buckets.values()){const mesh=new T.Mesh(mergeGeometries(parts,false),m);mesh.receiveShadow=true;mesh.castShadow=!detail;mesh.userData.detail=detail;root.add(mesh);parts.forEach(g=>g.dispose());}
 const ivy=createLesIvy(sites,{x:0,z:0});ivy.userData.detail=true;root.add(ivy);
 // Irregular grass and saplings along the coping share the ivy leaf batch.
 root.userData.signs=signs;
 const leaf=ivy.children[0],plants=[];
 if(leaf){for(const {e}of sites)for(let i=0;i<Math.floor(e.length*2);i++){
  const u=(i+.35)/Math.max(1,Math.floor(e.length*2))*e.length,x=e.a[0]+e.dx/e.length*u-e.nx*.18,z=e.a[1]+e.dz/e.length*u-e.nz*.18;
  for(let k=0;k<5;k++){const a=i*2.399+k*1.26,h=.22+.48*Math.abs(Math.sin(i*9.2+k*3.7)),g=new T.PlaneGeometry(.045,h,1,3),p=g.attributes.position;
   for(let j=0;j<p.count;j++){const t=(p.getY(j)+h/2)/h;p.setXYZ(j,p.getX(j)+t*t*.17,p.getY(j)+h/2,t*t*.06);}g.rotateY(a).translate(x,16.14,z);g.computeVertexNormals();const colors=new Float32Array(p.count*3),c=new T.Color().setHSL(.19+(i%3)*.015,.3,.18+(i%4)*.025);for(let j=0;j<p.count;j++)c.toArray(colors,j*3);g.setAttribute('color',new T.BufferAttribute(colors,3));plants.push(g);
  }
 }
 for(const {p,seed}of sillPlants)for(let k=0;k<8;k++){
  const h=.18+.32*Math.abs(Math.sin(seed+k*3.7)),g=new T.PlaneGeometry(.055,h,1,2),pos=g.attributes.position;
  for(let v=0;v<pos.count;v++){const t=(pos.getY(v)+h/2)/h;pos.setXYZ(v,pos.getX(v)+t*t*.13,pos.getY(v)+h/2,.06*t*t);}
  g.rotateY(k*2.4+seed).translate(p[0]+Math.sin(k*3.1)*.3,p[1],p[2]+Math.cos(k*2.7)*.1);g.computeVertexNormals();const col=new Float32Array(pos.count*3),c=new T.Color(0x586139);for(let v=0;v<pos.count;v++)c.toArray(col,v*3);g.setAttribute('color',new T.BufferAttribute(col,3));plants.push(g);
 }
 const old=leaf.geometry;leaf.geometry=mergeGeometries([old,...plants],false);old.dispose();plants.forEach(g=>g.dispose());}

 root.userData.updateLod=distance=>{for(const m of root.children)m.visible=!m.userData.detail||distance<190;};parent.add(root);return root;
}
