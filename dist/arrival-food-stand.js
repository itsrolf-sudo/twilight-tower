import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

export function createArrivalFoodStand(plan){
 const root=new T.Group();root.name='Arrival dock · 中华美食';
 root.position.set(plan.x-3.5,plan.height,plan.z-4.65);
 const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.76,roughness:.37});
 const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.51});
 const light=new T.MeshBasicMaterial({vertexColors:true});
 const graphics=new T.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.54,roughness:.42});
 const silk=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,emissive:0xffbe77,emissiveIntensity:1.62});
 const glass=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.16,transparent:true,opacity:.13,depthWrite:false});
 // Local PBR spill only on the stand's metalwork and enamel. Both sources
 // remain fixed to the actual hanging fixtures as the stand transforms.
 for(const mat of [steel,enamel]){
  mat.onBeforeCompile=shader=>{
   const vars='varying vec3 leftLantern; varying vec3 rightLantern;\n';
   shader.vertexShader=vars+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    leftLantern=(modelViewMatrix*vec4(-2.02,2.36,.63,1.)).xyz;
    rightLantern=(modelViewMatrix*vec4(2.02,2.36,.63,1.)).xyz;`);
   shader.fragmentShader=vars+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    for(int fixture=0;fixture<2;fixture++){
     vec3 toward=(fixture==0?leftLantern:rightLantern)-geometryPosition;
     float d2=dot(toward,toward);
     IncidentLight lantern;
     lantern.direction=toward*inversesqrt(max(d2,.0001));lantern.visible=true;
     lantern.color=vec3(1.,.15,.044)*(.56/(.13+d2))*(1.-smoothstep(.8,4.,d2));
     RE_Direct(lantern,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    }`);
  };
 }
 if(typeof document!=='undefined'){
  const loader=new T.TextureLoader();
  const weave=loader.load(new URL('./assets/arrival-food-stand/silk.webp',import.meta.url).href);
  weave.colorSpace=T.SRGBColorSpace;weave.wrapS=T.RepeatWrapping;weave.anisotropy=4;
  silk.map=silk.emissiveMap=weave;
  steel.roughnessMap=loader.load(new URL('./assets/arrival-food-stand/brushed.webp',import.meta.url).href);
  const map=new T.TextureLoader().load(new URL('./assets/arrival-food-stand/signwork.webp',import.meta.url).href);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;graphics.map=graphics.emissiveMap=map;
 }
 const parts=new Map(),color=new T.Color(),silver=0xafb1ac,coal=0x323738,brass=0xc39a63,red=0x842c21,amber=0xffab4d;
 function add(g,m,tint,x,y,z,rz=0){
  g.rotateZ(rz);g.translate(x,y,z);
  const a=g.index?g.toNonIndexed():g;if(g!==a)g.dispose();
  if(m!==graphics){color.set(tint);const rgb=new Float32Array(a.attributes.position.count*3);for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);a.setAttribute('color',new T.BufferAttribute(rgb,3));}
  if(!parts.has(m))parts.set(m,[]);parts.get(m).push(a);
 }
 const box=(x,y,z,w,h,d,m,tint)=>add(new T.BoxGeometry(w,h,d),m,tint,x,y,z);
 const cylinder=(x,y,z,top,base,height,m,tint,segs=16)=>add(new T.CylinderGeometry(top,base,height,segs),m,tint,x,y,z);
 // Each face samples its own piece of the supplied artwork. All fixtures have physical backs and sides.
 function panel(x,y,z,w,h,corners){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  corners.forEach(([u,v],i)=>uv.setXY(i,u/450,1-v/450));add(g,graphics,0,x,y,z);
 }
 box(0,.075,0,4.05,.15,1.60,steel,coal);
 box(0,.63,0,3.93,1.02,1.51,steel,silver);
 box(0,1.17,0,4.12,.10,1.69,steel,silver);
 box(0,.64,.763,3.84,.91,.036,enamel,red);
 panel(0,.64,.783,3.78,.87,[[91,313],[395,311],[87,392],[393,390]]);
 for(const side of[-1,1]){
  box(side*1.966,.63,0,.045,.81,1.31,enamel,coal);
  for(const y of[.23,.97])box(side*1.994,y,0,.011,.013,1.19,light,amber);
  for(const z of[-.70,.69])cylinder(side*1.86,2.02,z,.049,.068,1.66,steel,silver);
 }
 box(0,1.96,-.704,3.71,1.47,.06,steel,coal);
 for(let i=-3;i<=3;i++)box(i*.50,1.89,-.658,.012,1.29,.018,steel,silver);
 // Eaves curve up at the tips. The inset strip follows the underside of each section.
 for(let i=-5;i<=5;i++){
  const x=i*.40,a=Math.sign(i)*Math.max(0,Math.abs(i)-3)*.18;
  const y=2.78+Math.max(0,Math.abs(i)-3)**2*.04;
  add(new T.BoxGeometry(.42,.14,1.69),steel,coal,x,y,0,a);
  add(new T.BoxGeometry(.414,.026,.038),light,amber,x,y-.043,.85,a);
 }
 // Thin cap, shadow seam and lower lip pick up separate bands of sunset light.
 for(let i=-5;i<=5;i++){
  const x=i*.40,a=Math.sign(i)*Math.max(0,Math.abs(i)-3)*.18;
  const y=2.78+Math.max(0,Math.abs(i)-3)**2*.04;
  add(new T.BoxGeometry(.413,.025,.07),steel,silver,x,y+.058,.843,a);
  add(new T.BoxGeometry(.412,.014,.075),steel,brass,x,y-.071,.842,a);
 }
 // Raised sign, profiled to the curved signboard in the reference.
 const contour=[[147,89],[167,52],[182,33],[202,24],[220,23],[298,32],[318,38],[333,54],[350,95]];
 const coords=contour.map(([u,v])=>new T.Vector2((u-248)*.013,(96-v)*.012));
 const shape=new T.Shape(coords);shape.closePath();
 add(new T.ExtrudeGeometry(shape,{depth:.11,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:2}),steel,brass,0,2.80,.50);
 const sign=new T.ShapeGeometry(shape),sp=sign.attributes.position;
 for(let i=0;i<sp.count;i++)sign.attributes.uv.setXY(i,(sp.getX(i)/.013+248)/450,1-(96-sp.getY(i)/.012)/450);
 add(sign,graphics,0,0,2.80,.63);
 const menus=[[[110,112],[206,116],[106,165],[201,170]],[[211,118],[313,122],[206,169],[308,175]],[[315,124],[393,128],[310,175],[385,179]]];
 menus.forEach((area,i)=>{const x=(i-1)*1.03;box(x,2.49,.64,1.03,.51,.074,steel,brass);panel(x,2.49,.679,.99,.47,area);});
 for(const s of[-1,1]){
  const x=s*2.02;
  cylinder(x,2.71,.63,.01,.01,.30,steel,brass);
  add(new T.LatheGeometry([[.082,-.22],[.144,-.17],[.165,-.07],[.165,.08],[.14,.17],[.085,.22]].map(([r,h])=>new T.Vector2(r,h)),36),silk,0xffe7d5,x,2.36,.63);
  for(const h of[-.22,.22])cylinder(x,2.36+h,.63,.10,.10,.039,steel,brass);
  for(const end of [-1,1]){
   cylinder(x,2.36+end*.205,.63,.107,.107,.012,enamel,0xaf5632,24);
   cylinder(x,2.36+end*.235,.63,.071,.084,.024,steel,brass);
  }
  cylinder(x,2.055,.63,.014,.015,.12,steel,brass);
  cylinder(x,1.965,.63,.018,.029,.105,enamel,0x842017);
  for(let i=0;i<7;i++){const a=i*2.4;cylinder(x+Math.sin(a)*.017,1.91,.63+Math.cos(a)*.017,.003,.002,.05,enamel,red,5);}
 }
 // Wok station, hood, bamboo steamer baskets and sauce shelf.
 box(0,1.245,.03,.84,.07,.54,enamel,coal);
 cylinder(0,1.30,.04,.16,.14,.035,light,0x64b3e5);
 const wok=new T.LatheGeometry([[.035,0],[.13,.025],[.23,.09],[.28,.15],[.27,.158],[.205,.09],[.12,.04],[.035,.014]].map(([r,h])=>new T.Vector2(r,h)),24);
 add(wok,steel,coal,0,1.315,.04);add(new T.CylinderGeometry(.018,.025,.29,8),steel,coal,-.35,1.50,.04,1.21);
 cylinder(0,2.16,-.35,.28,.47,.24,steel,silver,4);
 for(const x of[.65,1.08])for(let i=0;i<(x<1?2:3);i++){
  const y=1.30+i*.13;cylinder(x,y,-.16,.194,.19,.13,enamel,0xc59858);cylinder(x,y+.053,-.16,.197,.197,.019,enamel,0x886438);
 }
 for(const y of[1.67,1.96]){box(1.20,y,-.48,.82,.026,.23,steel,silver);
  for(let i=0;i<5;i++){const x=.88+i*.15;cylinder(x,y+.079,-.49,.044,.045,.13,enamel,[0xaf5c34,0x93432b,0x56402c][i%3]);cylinder(x,y+.15,-.49,.037,.037,.018,steel,brass);}}
 for(const y of[1.25,1.48,1.71]){box(-1.24,y,-.02,.86,.029,.57,steel,silver);
  for(let i=0;i<4;i++){const g=new T.SphereGeometry(.075,10,7);g.scale(1,.75,1);add(g,enamel,0xe7d4a6,-1.54+i*.19,y+.067,.02);}}
 box(1.65,1.48,.26,.065,.49,.10,steel,silver);
 box(1.65,1.77,.27,.43,.65,.073,steel,coal);
 panel(1.65,1.77,.309,.39,.60,[[370,204],[405,199],[368,254],[401,252]]);
 // Glazed hot-food case, hanging roast poultry and recessed serving trays.
 for(const z of [-.32,.30])for(const x of [-1.70,-.79])
  cylinder(x,1.65,z,.016,.016,.88,steel,brass,8);
 box(-1.245,2.095,-.01,.97,.045,.69,steel,silver);
 box(-1.245,2.065,.25,.80,.015,.027,light,0xffc778);
 add(new T.PlaneGeometry(.88,.80),glass,0xe8e1d6,-1.245,1.66,.303);
 for(const sign of [-1,1]){
  add(new T.PlaneGeometry(.60,.80).rotateY(sign*Math.PI/2),glass,0xe8e1d6,-1.245+sign*.453,1.66,-.01);
 }
 box(1.65,1.248,.44,.37,.04,.34,enamel,coal);
 const keypad=new T.BoxGeometry(.29,.030,.22).rotateX(-.21);add(keypad,steel,silver,1.65,1.285,.43);
 for(let row=0;row<3;row++)for(let col=0;col<4;col++){
  box(1.56+col*.055,1.307+row*.008,.37+row*.044,.043,.014,.028,enamel,col===3?0x82603c:0x30383a);
 }
 const oval=(x,y,z,sx,sy,sz,m,tint,tilt=0)=>{
  const g=new T.SphereGeometry(1,12,9);g.scale(sx,sy,sz);add(g,m,tint,x,y,z,tilt);
 };
 for(let i=0;i<3;i++){
  const x=-1.54+i*.28;
  cylinder(x,2.005,-.16,.005,.005,.12,steel,silver,6);
  oval(x,1.878,-.16,.066,.109,.047,enamel,[0xa64920,0xb65729,0x9d4721][i],.22);
  oval(x+.029,1.959,-.16,.026,.052,.022,enamel,0x89421e,-.31);
  oval(x-.044,1.856,-.13,.029,.064,.019,enamel,0x743619,-.23);
 }
 for(const x of [.65,1.08]){
  const y=x<1?1.50:1.63;
  cylinder(x,y,-.16,.152,.194,.035,enamel,0xb88749,28);
  for(const d of [-.07,-.035,0,.035,.07])box(x,y+.019,-.16+d,.243,.006,.011,enamel,0xd0a16b);
 }
 for(const x of [-.69,-.51,-.33]){
  cylinder(x,1.33,.47,.037,.04,.19,enamel,x<-.6?0xa0361c:0xead8ab);
  cylinder(x,1.445,.47,.012,.029,.047,enamel,0xb74628);
 }
 box(.47,1.301,.48,.42,.045,.24,steel,coal);
 for(let i=0;i<6;i++)oval(.32+(i%3)*.12,1.337,.435+.075*Math.floor(i/3),.048,.032,.038,enamel,0xa6a34e,i*.7);
 for(let i=0;i<7;i++)box((i-3)*.077,2.047,-.34,.021,.014,.27,steel,coal);
 for(const sign of [-1,1]){
  for(const y of [.19,1.10])box(sign*.92,y,.802,1.84,.024,.03,steel,brass);
  box(sign*1.89,.635,.791,.036,.86,.029,steel,brass);
 }
 // Camera-facing diffusion around each shade. Opaque dock geometry depth-tests both halos.
 const halos=new T.BufferGeometry(),vertices=[],uvs=[],indices=[];
 for(const x of [-2.02,2.02]){
  const start=vertices.length/3;
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){vertices.push(x,2.36,.63);uvs.push(u,v);}
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 halos.setAttribute('position',new T.Float32BufferAttribute(vertices,3));halos.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));halos.setIndex(indices);
 halos.computeBoundingSphere();halos.boundingSphere.radius+=.72;
 const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 radial;void main(){radial=uv*2.-1.;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=radial*vec2(.54,.67);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 radial;void main(){float r=dot(radial,radial);
   float halo=(.58*exp(-6.*r)+.13*exp(-2.5*r))*(1.-smoothstep(.57,1.,r));
   gl_FragColor=vec4(1.,.18,.053,halo*.60);}`});
 const bloom=new T.Mesh(halos,glow);bloom.name='Red silk lantern diffusion';root.add(bloom);
 for(const [m,gs] of parts){const mesh=new T.Mesh(mergeGeometries(gs),m);mesh.castShadow=m===steel||m===enamel;mesh.receiveShadow=true;root.add(mesh);gs.forEach(g=>g.dispose());}
 return {root,blocked(x,z,r,y,h){return y<plan.height+3.74&&y+h>plan.height&&Math.abs(x-root.position.x)<2.13+r&&Math.abs(z-root.position.z)<.85+r;}};
}
