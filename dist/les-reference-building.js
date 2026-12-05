import {finishStringLights} from './les-string-lights.js';
import {lesWindowSurround} from './les-window-surround.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {facadeEdges} from './facade-layout.js';
const textureCache=new Map();
function sharedTexture(path){if(!textureCache.has(path))textureCache.set(path,new T.TextureLoader().load(path));return textureCache.get(path);}
export function referenceTenement(b){return Math.hypot(b.x-699.1,b.z-4882.75)<1||Math.hypot(b.x-697.65,b.z-4825.5)<1;}
export function detailedLesTenement(b){return !b.landmark&&b.h>=18&&b.h<=36&&b.w*b.d<(b.z>4930?2100:1600)&&b.w<60&&b.d<60&&Math.hypot(b.x-724.079,b.z-4856.876)<(b.z>4930?280:180);}
export function buildReferenceTenement(scene,b,coarseGeometry=null,coarseMaterial=null){
 const roofHeight=b.h-4,rows=[];for(let y=6.45;y<roofHeight-2;y+=3.65)rows.push(y);
 const group=new T.Group();group.name='les-reference-tenement';group.userData.cityChunk=true;
 const bulbs=[];const bulbMaterial=new T.MeshStandardMaterial({color:0xffe2a3,emissive:0xffb957,emissiveIntensity:4,roughness:.28});
 const buckets=new Map(),mats=[];
 let atlas;if(typeof document!=='undefined'){atlas=sharedTexture('./assets/les/reference-atlas.webp');atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;}
 for(let tile=0;tile<4;tile++){
  const m=new T.MeshStandardMaterial({roughness:tile===0?.93:.86,metalness:0});
  if(typeof document!=='undefined'){
   m.map=atlas;
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
    vec2 q=fract(vMapUv);q=(q*.992+.004+vec2(${tile%2}.0,${1-Math.floor(tile/2)}.0))*.5;
    diffuseColor*=texture2D(map,q);
    #endif`);};m.customProgramCacheKey=()=>`les-reference-tile-${tile}`;
  }
  if(tile===0&&typeof document!=='undefined'){
   for(const [key,name]of[['normalMap','NormalGL'],['roughnessMap','Roughness'],['aoMap','AmbientOcclusion']]){const t=sharedTexture('./assets/materials/weathered-brick-'+name+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;m[key]=t;}m.normalScale.set(.65,.65);m.aoMapIntensity=.55;
  }
  // Subtle per-address paint variation retains coherent dusk lighting.
  if(tile===0)m.color.setHSL(.025+Math.abs(Math.sin(b.x))*.015,.06,.82+Math.abs(Math.sin(b.z))*.10);
  m.userData.atlasTile=tile;mats.push(m);
 }
 const metal=new T.MeshStandardMaterial({color:0x33493d,metalness:.48,roughness:.76}),stone=new T.MeshStandardMaterial({color:0x9d8d72,roughness:.94}),iron=new T.MeshStandardMaterial({color:0x393831,metalness:.6,roughness:.7}),glass=new T.MeshStandardMaterial({color:0x28332f,metalness:.2,roughness:.32}),warm=new T.MeshStandardMaterial({color:0x9a7450,emissive:0x805024,emissiveIntensity:.35,roughness:.75});
 if(typeof document!=='undefined'){
  glass.map=sharedTexture('./assets/les/window-atlas.webp');glass.map.colorSpace=T.SRGBColorSpace;glass.map.anisotropy=4;glass.color.set(0xffffff);glass.roughness=.65;glass.metalness=0;
  glass.onBeforeCompile=s=>{
   s.vertexShader='attribute float windowVariant; varying float lesWindowVariant;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlesWindowVariant=windowVariant;');
   s.fragmentShader='varying float lesWindowVariant;\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
    vec2 quadrant=vec2(mod(floor(lesWindowVariant+.5),2.),1.-floor(lesWindowVariant/2.));
    diffuseColor*=texture2D(map,(clamp(vMapUv,0.,1.)*.992+.004+quadrant)*.5);
    #endif`);
  };
  glass.customProgramCacheKey=()=> 'les-window-atlas-v1';
 }
 glass.userData.windowAtlas=true;
 stone.vertexColors=true;stone.userData.stoneTrim=true;
 const add=(g,m)=>{if(m===stone){const a=new Float32Array(g.attributes.position.count*3),p=g.attributes.position;for(let i=0;i<p.count;i++){const shade=.94+.06*Math.sin(p.getX(i)*13.7+p.getY(i)*19.1+p.getZ(i)*7.3);a.set([shade,shade,shade],i*3);}g.setAttribute('color',new T.BufferAttribute(a,3));}if(!buckets.has(m))buckets.set(m,[]);buckets.get(m).push(g.index?g.toNonIndexed():g);};
 const box=(p,w,h,d,rot,m)=>add(new T.BoxGeometry(w,h,d).rotateY(rot).translate(...p),m);
 const rod=(a,c,r=.035)=>{const p=new T.Vector3(...a),q=new T.Vector3(...c),v=q.clone().sub(p);const g=new T.CylinderGeometry(r,r,v.length(),6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...p.add(q).multiplyScalar(.5));add(g,iron);};
 for(const [ei,e] of facadeEdges(b).entries()){
  if(e.length<1)continue;const heroFace=referenceTenement(b)||(b.z>4856.876&&Math.hypot(b.x-724.079,b.z-4856.876)<110)||((724.079-(e.a[0]+e.c[0])/2)*e.nx+(4856.876-(e.a[1]+e.c[1])/2)*e.nz>0);const ux=e.dx/e.length,uz=e.dz/e.length,rot=e.rotation,angle=Math.atan2(e.nx,e.nz),at=(u,y,d=0)=>[e.a[0]+ux*u+e.nx*d,y,e.a[1]+uz*u+e.nz*d];
  const panel=(u,y,w,h,d,m,repeat=false)=>{const g=new T.PlaneGeometry(w,h);if(repeat){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*w+u-w/2)/3.2,(uv.getY(i)*h+y-h/2)/3.2);}g.rotateY(angle).translate(...at(u,y,d));add(g,m);};
  const bays=Math.max(1,Math.round(e.length/2.75)),pitch=e.length/bays,ww=pitch*.46;
  panel(e.length/2,.3125,e.length,8.625,0,mats[0],true);
  // Stack residential bays within each existing surveyed roof envelope.
  for(const y of rows)for(let j=0;j<bays;j++){
   const u=(j+.5)*pitch,h=2.65,lo=y-h/2,hi=y+h/2;
   panel(u-pitch/2+(pitch-ww)/4,y,(pitch-ww)/2,3.65,0,mats[0],true);
   panel(u+pitch/2-(pitch-ww)/4,y,(pitch-ww)/2,3.65,0,mats[0],true);
   panel(u,lo-.25,ww,.5,0,mats[0],true);panel(u,hi+.25,ww,.5,0,mats[0],true);
   // Opaque recessed glass, masonry cheeks and layered carved lintel.
   const pane=new T.PlaneGeometry(ww,2.65).rotateY(angle).translate(...at(u,y,-.16));
   pane.setAttribute('windowVariant',new T.Float32BufferAttribute(new Float32Array(pane.attributes.position.count).fill((j*7+ei+(y>8?1:0))%4),1));add(pane,glass);
   if(heroFace){add(lesWindowSurround(ww,h,(j+ei)%3).clone().rotateY(angle).translate(...at(u,y)),stone);
   for(const sign of[-1,1])box(at(u+sign*(ww/2-.08),y,-.08),.055,2.58,.08,rot,iron);
   box(at(u,y,-.08),ww,.07,.08,rot,iron);
   // Separate upper/lower timber sash rails, meeting lock and deep inner stops.
   for(const yy of[lo+.05,y-.055,y+.055,hi-.05])box(at(u,yy,-.065),ww-.09,.035,.07,rot,iron);
   box(at(u,y+.04,-.02),.075,.045,.045,rot,metal);
   if((j+ei)%4===0)box(at(u,lo+.02,-.03),ww-.13,.025,.085,rot,metal);
   if(j%3===1){box(at(u,y-.7,.28),.72,.43,.55,rot,stone);for(let k=0;k<5;k++)box(at(u,y-.85+k*.065,.565),.61,.018,.025,rot,iron);}
   if(j%4===2)for(let k=0;k<12;k++)box(at(u,hi-.13-k*.07,-.07),ww-.10,.035,.04,rot,stone);}
  }
  const wallTop=(rows.at(-1)??2.8)+1.825;panel(e.length/2,(wallTop+roofHeight)/2,e.length,Math.max(.05,roofHeight-wallTop),0,mats[0],true);
  const shops=Math.max(1,Math.round(e.length/5.5)),sw=e.length/shops;
  for(let j=0;j<shops;j++){
   const u=(j+.5)*sw;
   const doorWidth=Math.min(1.05,sw*.24),shopWidth=sw-doorWidth-.45,shopCenter=u-doorWidth/2;
   panel(shopCenter,1.90,shopWidth,3.30,.08,mats[(j+ei)%3===1?2:1]);
   const door=u+sw/2-doorWidth/2-.18;
   box(at(door,2.1,.08),doorWidth,3.8,.12,rot,metal);
   panel(door,1.58,doorWidth-.15,2.5,.16,mats[2]);
   box(at(door,3.35,.18),doorWidth-.13,.60,.08,rot,(j+ei)%3===0?warm:iron);
   box(at(door-doorWidth*.3,1.85,.26),.045,.38,.06,rot,stone);
   for(let k=0;k<4;k++)box(at(door-doorWidth*.3+k*doorWidth*.2,3.35,.24),.022,.6,.04,rot,iron);
   // Vertical service conduits and junction boxes accumulate beside shop entrances.
   rod(at(door+doorWidth/2,.1,.35),at(door+doorWidth/2,4.5,.35),.035);
   box(at(door+doorWidth/2,2.8,.38),.22,.32,.12,rot,iron);
   for(const sign of[-1,1])box(at(u+sign*(sw/2-.08),2.15,.17),.16,4.3,.30,rot,metal);
   box(at(u,4.2,.17),sw,.24,.35,rot,metal);
   panel(u,4.0,sw-.35,.50,.37,mats[3]);
   if(j%2===0){box(at(u,4.45,.65),sw-.12,.10,1.25,rot,iron);panel(u,4.23,sw-.12,.42,1.28,mats[3]);}
  }
  for(const [y,h,d]of[[roofHeight-.42,.26,.38],[roofHeight-.18,.16,.60],[roofHeight,.12,.82]])box(at(e.length/2,y,d/2),e.length,h,d,rot,metal);
  for(let u=.35;heroFace&&u<e.length;u+=.8){box(at(u,roofHeight-.7,.30),.18,.55,.33,rot,metal);box(at(u,roofHeight-.45,.44),.28,.15,.48,rot,metal);}
  if(heroFace&&e.length>10){
   // A thin rooftop frame and drooping festoon define the occupied roofline.
   for(let u=1;u<e.length;u+=5){rod(at(u,roofHeight,-.12),at(u,roofHeight+1.7,-.12),.035);}
   for(let u=1;u+5<e.length;u+=5){
    const points=[];for(let k=0;k<=12;k++){const t=k/12;points.push(new T.Vector3(...at(u+t*5,roofHeight+1.68-Math.sin(t*Math.PI)*.45,-.12)));}
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.012,4,false),iron);
    for(let k=1;k<5;k++){const t=k/5;const p=at(u+t*5,roofHeight+1.59-Math.sin(t*Math.PI)*.45,-.12);bulbs.push(new T.Vector3(...p));add(new T.SphereGeometry(.045,6,4).translate(...p),bulbMaterial);}
   }

   const u=e.length*.58;
   for(const y of rows.map(y=>y-1.35)){
    box(at(u,y,.74),3,.12,1.45,rot,iron);
    for(let t=-1.4;t<=1.41;t+=.28)rod(at(u+t,y,1.42),at(u+t,y+.9,1.42),.018);
    rod(at(u-1.45,y+.9,1.42),at(u+1.45,y+.9,1.42));
    if(y+3.65<roofHeight-.5){for(const out of[.30,1.05]){rod(at(u-1.3,y,out),at(u+1.3,y+3.65,out),.045);rod(at(u-1.3,y+.9,out),at(u+1.3,y+4.55,out),.025);}
     for(let k=0;k<15;k++)box(at(u-1.3+k*2.6/14,y+k*3.65/14,.68),.25,.05,.80,rot,iron);}
   }
   panel(e.length*.26,roofHeight+.7,Math.min(4.8,e.length*.35),1.4,.22,mats[3]);
   for(const v of[e.length*.26-2.4,e.length*.26+2.4])rod(at(v,roofHeight,.16),at(v,roofHeight+1.6,.16),.045);
  }
 }
 // The structural roof closes the full surveyed polygon; rooftop systems retain the same height.
 const shape=new T.Shape(b.p.map(p=>new T.Vector2(...p))),roof=new T.ShapeGeometry(shape);roof.rotateX(Math.PI/2); // Shape x/y becomes world x/z.
 const pos=roof.attributes.position;for(let i=0;i<pos.count;i++){pos.setY(i,roofHeight);}roof.computeVertexNormals();add(roof,new T.MeshStandardMaterial({color:0x494840,roughness:.97,side:T.DoubleSide}));
 for(const [m,list]of buckets){const mesh=new T.Mesh(mergeGeometries(list,false),m);mesh.receiveShadow=true;mesh.castShadow=m===mats[0]||m.side===T.DoubleSide;group.add(mesh);list.forEach(g=>g.dispose());}
 finishStringLights(group,bulbs,[...buckets.keys()].filter(m=>m!==bulbMaterial));
 const detailed=[...group.children];
 if(coarseGeometry&&coarseMaterial){const far=new T.Mesh(coarseGeometry,coarseMaterial);far.castShadow=far.receiveShadow=true;far.visible=false;group.add(far);
  group.userData.updateLod=distance=>{const near=distance<(b.z>4930?285:165);far.visible=!near;for(const m of detailed)m.visible=near&&(distance<110||m.material!==stone&&m.material!==iron);};
 }
 group.userData.roofHeight=roofHeight;scene.add(group);return group;
}
