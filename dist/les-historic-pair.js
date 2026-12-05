import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {facadeEdges} from './facade-layout.js';
const textures=new Map(),cupolas=[];
function texture(path,color=false){if(typeof document==='undefined')return null;if(!textures.has(path)){const t=new T.TextureLoader().load(path);t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;if(color)t.colorSpace=T.SRGBColorSpace;textures.set(path,t);}return textures.get(path);}
export function historicPairKind(b){if(Math.hypot(b.x-699.1,b.z-4882.75)<1)return 'brick-shop';if(Math.hypot(b.x-753.4,b.z-4920.25)<1)return 'limestone-cupola';return null;}
export function configureHistoricPair(b){const kind=historicPairKind(b);if(!kind)return false;b.lesReplacement=kind;b.referenceLes=false;b.h=kind==='brick-shop'?20:40;

 return true;}
export function historicPairBlocked(from,to,r=.36,h=1.75){return cupolas.some(c=>to.y<c.top&&to.y+h>c.floor&&Math.hypot(to.x-c.x,to.z-c.z)<c.r+r);}
export function buildHistoricPair(parent,b){
 const ornate=b.lesReplacement==='limestone-cupola',roof=b.h-4,root=new T.Group();root.position.set(b.x,0,b.z);root.name=b.lesReplacement;root.userData.cityChunk=true;root.userData.lesCenter={x:b.x,z:b.z};
 const make=(name,color)=>{const m=new T.MeshStandardMaterial({color,roughness:.88,normalScale:new T.Vector2(.55,.55)});for(const [key,suffix]of[['map','Color'],['normalMap','NormalGL'],['roughnessMap','Roughness'],['aoMap','AmbientOcclusion']])m[key]=texture('./assets/materials/'+name+'-'+suffix+'.webp',key==='map');m.aoMapIntensity=.45;m.userData.materialName=name;return m;};
 const brick=make('weathered-brick',0xc18c72),stone=make('limestone',0xd3c7ae),wood=make('aged-concrete',0xd9cbb1),metal=new T.MeshStandardMaterial({color:0x343e3b,metalness:.62,roughness:.67});
 const atlas=texture('./assets/les/historic-pair-atlas.webp',true),art=new T.MeshStandardMaterial({map:atlas,roughness:.78}),glass=new T.MeshStandardMaterial({map:atlas,color:0xc7d5cf,roughness:.36,metalness:.10}),shop=new T.MeshStandardMaterial({map:atlas,roughness:.47,emissive:0x342719,emissiveIntensity:.12}),copper=new T.MeshStandardMaterial({map:atlas,color:0xadb5b0,roughness:.62,metalness:.58});
 art.userData.pairAtlas=shop.userData.pairAtlas=copper.userData.pairAtlas=true;
 glass.map=texture('./assets/les/historic-windows.webp',true);glass.userData.historicWindows=true;glass.vertexColors=true;shop.vertexColors=true;
 copper.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
 diffuseColor*=texture2D(map,vec2(.5,0.)+(fract(vMapUv*vec2(12.,4.))*.988+.006)*.5);
 #endif`);};copper.customProgramCacheKey=()=> 'historic-dome-shingles-v2';copper.userData.domeShingles=true;
 const buckets=new Map();const add=(g,m,detail=false,tile=null)=>{g=g.index?g.toNonIndexed():g;if(tile!==null){const window=m===glass,uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,tile===1&&!window?.5+(.29+T.MathUtils.clamp(uv.getX(i),0,1)*.42)*.5:(tile%2+.006+T.MathUtils.clamp(uv.getX(i),0,1)*.988)/2,tile===1&&!window?.5+(.11+T.MathUtils.clamp(uv.getY(i),0,1)*.78)*.5:(1-Math.floor(tile/2)+.006+T.MathUtils.clamp(uv.getY(i),0,1)*.988)/2);}const key=m.uuid+detail;if(!buckets.has(key))buckets.set(key,{m,detail,parts:[]});buckets.get(key).parts.push(g);};
 const box=(p,w,h,d,a,m,detail=false)=>add(new T.BoxGeometry(w,h,d).rotateY(a).translate(...p),m,detail);
 const cyl=(p,r,h,m,r2=r,n=16,detail=false)=>add(new T.CylinderGeometry(r,r2,h,n).translate(...p),m,detail);
 const rod=(a,c,r,m=metal)=>{const p=new T.Vector3(...a),q=new T.Vector3(...c),d=q.clone().sub(p);add(new T.CylinderGeometry(r,r,d.length(),6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...p.add(q).multiplyScalar(.5)),m,true);};
 for(const [faceIndex,e] of facadeEdges(b).entries()){
  if(e.length<1)continue;const ux=e.dx/e.length,uz=e.dz/e.length,angle=Math.atan2(e.nx,e.nz),at=(u,y,d=0)=>[e.a[0]-b.x+ux*u+e.nx*d,y,e.a[1]-b.z+uz*u+e.nz*d];
  const panel=(u,y,w,h,d,m,tile=null)=>{const g=new T.PlaneGeometry(w,h);if(tile===null){const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*w/(ornate?3:1.5),uv.getY(k)*h/(ornate?3:1));}if(m===shop||m===glass){const seed=Math.abs(Math.sin(u*12.9898+y*78.233+faceIndex*37.7+b.x)*43758.5453)%1;const c=new T.Color().setRGB(.68+seed*.30,.70+seed*.26,.72+seed*.22),colors=new Float32Array(g.attributes.position.count*3);for(let k=0;k<colors.length;k+=3)c.toArray(colors,k);g.setAttribute('color',new T.BufferAttribute(colors,3));}g.rotateY(angle).translate(...at(u,y,d));add(g,m,false,tile);};
  if(e.length<2){panel(e.length/2,(roof-4)/2,e.length,roof+4,0,stone);for(const y of[roof*.56,roof-.5,roof+.04])box(at(e.length/2,y,.2),e.length+.03,.20,.46,e.rotation,stone);continue;}
  const count=Math.max(1,Math.round(e.length/(ornate?3.1:3.05))),pitch=e.length/count,floors=ornate?8:3,base=4.4,step=(roof-base-1.0)/floors,ww=pitch*(ornate?.53:.46),wh=step*(ornate?.72:.82);
  panel(e.length/2,-.5,e.length,7.8,0,ornate?stone:brick);
  let previousShopVariant=-1;
  for(let j=0;j<count;j++){
   const u=(j+.5)*pitch;
   for(let f=0;f<floors;f++){
    const y=base+(f+.5)*step,gap=(pitch-ww)/2;
    for(const sign of[-1,1]){panel(u+sign*(ww/2+gap/2),y,gap,step,0,ornate?stone:brick);panel(u,y+sign*(wh/2+(step-wh)/4),ww,(step-wh)/2,0,ornate?stone:brick);}
    panel(u,y,ww,wh,-.12,glass,(j+f*3+faceIndex)%4);
    for(const sign of[-1,1])box(at(u+sign*(ww/2+.04),y,.035),ornate?.14:.09,wh+.12,.17,e.rotation,ornate?stone:metal,true);
    box(at(u,y-wh/2-.09,.12),ww+.28,.18,.34,e.rotation,stone,true);box(at(u,y+wh/2+.10,.07),ww+.30,ornate?.24:.32,.19,e.rotation,stone,true);
    box(at(u,y,-.04),ww,.045,.07,e.rotation,metal,true);box(at(u,y,-.04),.04,wh,.07,e.rotation,metal,true);
    if((724.079-(e.a[0]+e.c[0])/2)*e.nx+(4856.876-(e.a[1]+e.c[1])/2)*e.nz>0){
    // Recessed double-hung sash: perimeter stops, meeting rails and sill apron.
    for(const side of[-1,1])box(at(u+side*(ww/2-.055),y,-.065),.045,wh,.065,e.rotation,metal,true);
    for(const yy of[y-wh/2+.04,y-.055,y+.055,y+wh/2-.04])box(at(u,yy,-.06),ww-.08,.035,.07,e.rotation,metal,true);
    box(at(u,y-wh/2-.22,.07),ww+.13,.09,.20,e.rotation,stone,true);
    if(!ornate){
     // Pale, projecting lintel and end blocks against the red brick.
     box(at(u,y+wh/2+.27,.10),ww+.43,.075,.27,e.rotation,stone,true);
     for(const side of[-1,1])box(at(u+side*(ww/2+.08),y+wh/2+.10,.16),.10,.26,.08,e.rotation,stone,true);
    }else if(f>=5){
     const sy=y+wh/2+(step-wh)/2;
     box(at(u,sy,.10),ww+.16,.45,.18,e.rotation,stone,true);
     for(const side of[-1,1])box(at(u+side*(ww/2-.04),sy,.22),.045,.34,.055,e.rotation,stone,true);
     for(const yy of[sy-.18,sy+.18])box(at(u,yy,.22),ww,.045,.055,e.rotation,stone,true);
     // A shallow stone swag, instead of a flat decorative image.
     add(new T.TorusGeometry(Math.min(.27,ww*.23),.035,4,12,Math.PI).rotateZ(Math.PI).rotateY(angle).translate(...at(u,sy+.08,.24)),stone,true);
    }
    }
   }
   if(!ornate){
    // Five distinct bay treatments; the shop display is no longer stamped on every opening.
    let variant=Math.floor((Math.abs(Math.sin(j*17.13+faceIndex*43.71+b.x)*43758.5453)%1)*5);
    if(variant===previousShopVariant)variant=(variant+1)%5;previousShopVariant=variant;
    panel(u,2,pitch-.25,3.55,.12,variant===0?shop:glass,variant===0?0:variant-1);
    if(variant!==0){box(at(u,3.25,.20),pitch-.25,.09,.12,e.rotation,wood);for(const side of[-1,1])box(at(u+side*(pitch-.25)/3,3.57,.20),.045,.60,.10,e.rotation,wood);}
    for(const sign of[-1,1])box(at(u+sign*(pitch/2-.09),2.05,.24),.19,4.1,.36,e.rotation,wood);box(at(u,4.1,.22),pitch,.32,.40,e.rotation,wood);box(at(u,.12,.24),pitch,.24,.43,e.rotation,stone);}
   else{panel(u,1.8,ww,3.5,.025,glass,(j+faceIndex)%4);for(const sign of[-1,1])box(at(u+sign*(ww/2+.13),1.85,.12),.25,3.7,.28,e.rotation,stone,true);}
  }
  panel(e.length/2,roof-.5,e.length,1,0,ornate?stone:brick);
  for(const [y,h,d]of[[4.3,.18,.28],[roof-.5,.25,.40],[roof-.18,.20,.65],[roof+.04,.15,.82]])box(at(e.length/2,y,d/2),e.length+.15,h,d,e.rotation,ornate?stone:metal);
  for(let u=.3;u<e.length;u+=.85){box(at(u,roof-.75,.26),.16,.50,.32,e.rotation,ornate?stone:metal,true);box(at(u,roof-.53,.4),.25,.16,.46,e.rotation,ornate?stone:metal,true);}
  // Deep cast-iron frieze and paired corbels on the brick building.
  if(!ornate){
   box(at(e.length/2,roof-.85,.19),e.length,.68,.34,e.rotation,metal);
   for(const [y,d]of[[roof-1.21,.29],[roof-1.08,.37],[roof-.38,.64]])box(at(e.length/2,y,d/2),e.length+.12,.065,d,e.rotation,metal,true);
   for(let u=.15;u<e.length;u+=.38)box(at(u,roof-.34,.40),.12,.15,.26,e.rotation,metal,true);
   for(let u=.28;u<e.length;u+=pitch){for(const side of[-.07,.07])box(at(u+side,roof-.92,.38),.055,.78,.35,e.rotation,metal,true);box(at(u,roof-.48,.52),.34,.15,.56,e.rotation,metal,true);}
  }
  if(ornate){
   // Separate stone joints, hairline settlement cracks and inset spandrel panels.
   for(let y=4.8;y<roof-9;y+=.72)box(at(e.length/2,y,.007),e.length,.012,.015,e.rotation,metal,true);
   for(const u of[e.length*.22,e.length*.68]){let last=at(u,5,.026);for(let k=1;k<14;k++){const p=at(u+Math.sin(k*2.7)*.16,5+k*.76,.026);rod(last,p,.009,metal);last=p;}}
   for(let u=pitch;u<e.length;u+=pitch){
    box(at(u,roof-5.35,.14),.48,7.0,.30,e.rotation,stone,true);
    for(const dx of[-.15,-.05,.05,.15])box(at(u+dx,roof-5.35,.31),.025,6.55,.045,e.rotation,stone,true);
    panel(u,roof-1.65,.64,.62,.42,art,2);
    for(const dx of[-.25,.25])add(new T.TorusGeometry(.10,.035,5,9).rotateY(angle).translate(...at(u+dx,roof-1.85,.45)),stone,true);
   }
   for(let u=.18;u<e.length;u+=.48)box(at(u,roof-.22,.43),.12,.16,.31,e.rotation,stone,true);
   for(let u=pitch*.5;u<e.length;u+=pitch){add(new T.TorusGeometry(.17,.035,5,12).rotateY(angle).translate(...at(u,roof-.7,.42)),stone,true);}
   for(const y of[base+5*step-.12,roof+1.25]){
    box(at(e.length/2,y,.42),e.length,.20,.72,e.rotation,stone);
    for(let u=.25;u<e.length;u+=.65){const p=at(u,y-.43,.47);cyl(p,.065,.62,stone,.09,6,true);cyl([p[0],p[1]-.28,p[2]],.12,.09,stone,.12,6,true);}
    box(at(e.length/2,y-.79,.42),e.length,.13,.68,e.rotation,stone);
   }
   for(let u=.2;u<e.length;u+=pitch){const p=at(u,roof-5.4,.23);cyl(p,.16,7.4,stone,.19,10,true);box(at(u,roof-1.6,.22),.47,.26,.49,e.rotation,stone,true);panel(u,roof-1.3,.50,.6,.49,art,2);}
   for(let u=.7;u<e.length;u+=pitch*2){const p=at(u,roof+1.7,.1);cyl(p,.21,.5,stone,.30,10,true);add(new T.SphereGeometry(.26,10,6).translate(p[0],p[1]+.35,p[2]),stone,true);}
   // Deep arched stone entrance on the facade nearest the landing.
   const mid=at(e.length/2,0);if((724.079-b.x-mid[0])*e.nx+(4856.876-b.z-mid[2])*e.nz>0){const u=pitch*.5;panel(u,1.7,ww,3.5,.20,glass,1);const arch=new T.TorusGeometry(ww*.62,.15,6,18,Math.PI).rotateY(angle).translate(...at(u,3.3,.28));add(arch,stone,true);for(const s of[-1,1])box(at(u+s*ww*.62,1.65,.28),.25,3.3,.42,e.rotation,stone,true);panel(u,4.15,.6,.8,.35,art,2);}
  }
 }
 const shape=new T.Shape(b.p.map(([x,z])=>new T.Vector2(x-b.x,z-b.z))),roofGeo=new T.ShapeGeometry(shape).rotateX(Math.PI/2);const rp=roofGeo.attributes.position;for(let i=0;i<rp.count;i++)rp.setY(i,roof);roofGeo.computeVertexNormals();const roofMat=new T.MeshStandardMaterial({color:0x51544d,roughness:.95,side:T.DoubleSide});add(roofGeo,roofMat);
 if(ornate){
  const corner=[...b.p].sort((a,c)=>Math.hypot(a[0]-724.079,a[1]-4856.876)-Math.hypot(c[0]-724.079,c[1]-4856.876))[0],toward=new T.Vector2(b.x-corner[0],b.z-corner[1]).normalize().multiplyScalar(4.1),x=corner[0]-b.x+toward.x,z=corner[1]-b.z+toward.y;
  const ring=(y,r,h)=>cyl([x,y,z],r,h,stone,r,32);
  const hx=-x*.35,hz=-z*.35;
  box([hx,roof+1.35,hz],3.2,2.7,2.4,0,stone);box([hx,roof+2.75,hz],3.45,.16,2.65,0,stone);
  box([hx,roof+1.15,hz+1.21],.95,2.3,.05,0,metal);box([hx+.31,roof+1.12,hz+1.28],.04,.20,.04,0,stone,true);
  cyl([hx+2.3,roof+.65,hz],.42,1.3,metal,.42,16);cyl([hx+2.3,roof+1.31,hz],.52,.12,metal,.52,16);
  cupolas.push({x:hx+b.x,z:hz+b.z,r:1.9,floor:roof,top:roof+2.85});
  ring(roof+.45,2.65,.9);ring(roof+1,2.82,.20);ring(roof+1.3,2.5,.40);
  for(let i=0;i<10;i++){const a=i*Math.PI/5,px=x+Math.cos(a)*2.10,pz=z+Math.sin(a)*2.10;cyl([px,roof+4.05,pz],.22,5.3,stone,.28,14);for(const y of[roof+1.45,roof+6.65]){cyl([px,y,pz],.30,.19,stone,.30,14);box([px,y+.12,pz],.52,.12,.52,0,stone,true);}add(new T.TorusGeometry(.15,.045,5,10).rotateX(Math.PI/2).translate(px,roof+6.5,pz),stone,true);}
  for(const [y,r,h]of[[6.9,2.65,.35],[7.18,2.85,.20],[7.4,2.68,.22],[7.65,2.50,.28]])ring(roof+y,r,h);
  const points=[[0,3.9],[.18,3.85],[.35,3.45],[.7,3.1],[1.25,2.7],[1.75,2.1],[2.1,1.4],[2.4,.5],[2.45,0]].reverse().map(([r,y])=>new T.Vector2(r,y));
  add(new T.LatheGeometry(points,48).translate(x,roof+7.8,z),copper);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,curve=points.map(p=>new T.Vector3(x+Math.cos(a)*(p.x+.025),roof+7.8+p.y,z+Math.sin(a)*(p.x+.025)));add(new T.TubeGeometry(new T.CatmullRomCurve3(curve),20,.035,5,false),metal,true);}
  // Sculpted drum, small dome oculi and carved capitals catch grazing sunlight.
  for(let i=0;i<16;i++){const a=i*Math.PI/8,px=x+Math.cos(a)*2.53,pz=z+Math.sin(a)*2.53;box([px,roof+7.6,pz],.20,.30,.15,-a,stone,true);}
  for(let i=0;i<8;i++){const a=i*Math.PI/4,px=x+Math.sin(a)*2.20,pz=z+Math.cos(a)*2.20;
   add(new T.TorusGeometry(.15,.045,6,12).rotateY(a).translate(px,roof+9.05,pz),stone,true);
   add(new T.CircleGeometry(.125,12).rotateY(a).translate(px,roof+9.05,pz),metal,true);
  }
  const balusterProfile=[[.12,0],[.13,.08],[.065,.15],[.09,.30],[.055,.44],[.10,.51]].map(p=>new T.Vector2(...p));
  for(let i=0;i<24;i++){const a=i*Math.PI/12;add(new T.LatheGeometry(balusterProfile,6).translate(x+Math.cos(a)*2.55,roof+7.4,z+Math.sin(a)*2.55),stone,true);}
  ring(roof+7.95,2.66,.10);
  cyl([x,roof+12,z],.14,.65,metal,.25,12);rod([x,roof+12,z],[x,roof+14,z],.025);rod([x-.8,roof+13.45,z],[x+.8,roof+13.45,z],.018);rod([x,roof+13.45,z-.7],[x,roof+13.45,z+.7],.018);
  cupolas.push({x:x+b.x,z:z+b.z,r:2.85,floor:roof,top:roof+12});root.userData.cupola={x:x+b.x,z:z+b.z,base:roof,top:roof+14};
 }
 for(const {m,detail,parts}of buckets.values()){const g=mergeGeometries(parts);g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.castShadow=!detail;mesh.userData.ornament=detail;root.add(mesh);parts.forEach(g=>g.dispose());}
 root.userData.updateLod=distance=>{for(const m of root.children)m.visible=!m.userData.ornament||distance<155;};parent.add(root);return root;
}
