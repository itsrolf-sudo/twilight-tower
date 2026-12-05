import {createLesIvy} from './les-ivy.js';
import {lesBrickMaterial} from './les-surface-materials.js';
import {facadeCavity} from './structural-decay.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {facadeEdges,windowRows} from './facade-layout.js';

// One shared atlas, baked geometry, no dynamic lights or per-prop update loops.
function streetAtlas(){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=1536;c.height=1024;
 const g=c.getContext('2d');let seed=7391;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(let tile=0;tile<6;tile++){
  g.save();g.translate(tile%3*512,Math.floor(tile/3)*512);g.beginPath();g.rect(0,0,512,512);g.clip();
  g.fillStyle=['#b6ab96','#8a8172','#3a4540','#803d31','#494c48','#bbb197'][tile];g.fillRect(0,0,512,512);
  if(tile===0){
   // Original neighborhood mural: a heron rising through reeds and river waves.
   g.fillStyle='#436c69';g.beginPath();g.arc(265,240,170,0,Math.PI*2);g.fill();
   g.strokeStyle='#d2b968';g.lineWidth=9;g.beginPath();g.arc(265,240,186,.3,5.9);g.stroke();
   g.fillStyle='#e4dcc8';g.beginPath();g.moveTo(240,340);g.bezierCurveTo(320,320,350,245,290,217);g.bezierCurveTo(220,185,230,90,300,98);g.lineTo(350,118);g.lineTo(285,123);g.bezierCurveTo(248,128,275,180,314,194);g.bezierCurveTo(415,265,326,369,240,340);g.fill();
   g.beginPath();g.moveTo(282,235);g.bezierCurveTo(192,122,135,149,91,115);g.bezierCurveTo(125,268,205,309,282,280);g.fill();
   g.strokeStyle='#242c2b';g.lineWidth=5;for(let i=0;i<9;i++){g.beginPath();g.moveTo(264,268);g.lineTo(110+i*11,145+i*8);g.stroke();}
   g.fillStyle='#222b2b';g.beginPath();g.arc(286,108,5,0,7);g.fill();
   g.strokeStyle='#c9b88c';g.lineWidth=5;for(let i=0;i<9;i++){g.beginPath();g.moveTo(i*66-40,420);g.quadraticCurveTo(i*66+10,360,i*66+70,418);g.stroke();}
   g.font='bold 28px serif';g.textAlign='center';g.fillStyle='#242c2b';g.fillText('STILL HERE · LOWER EAST SIDE',256,478);
  }else if(tile===1||tile===4){
   for(let j=0;j<12;j++){g.save();g.translate(rand()*430,45+rand()*430);g.rotate((rand()-.5)*.5);g.font=`italic bold ${45+rand()*45}px sans-serif`;g.lineWidth=9;g.strokeStyle='#222724';g.fillStyle=['#d8bb79','#a0b7b0','#bc765d','#bcc3b4'][j%4];const word=['LES','CANAL','HOME','212','STAY'][j%5];g.strokeText(word,0,0);g.fillText(word,0,0);g.restore();}
   g.strokeStyle='#d5cbbb';g.lineWidth=2;for(let j=0;j<25;j++){const x=rand()*512,y=rand()*512;g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*20,y+10+rand()*55);g.stroke();}
  }else if(tile===2){
   g.strokeStyle='#798578';g.lineWidth=4;g.strokeRect(14,14,484,484);g.textAlign='center';g.fillStyle='#d8d0b3';g.font='bold 52px serif';g.fillText('ELDRIDGE',256,115);g.fillText('LANDING',256,177);g.font='26px monospace';g.fillText('CANAL STREET',256,265);g.fillText('LOWER EAST SIDE',256,310);g.font='21px monospace';g.fillText('NEIGHBORS KEEP US AFLOAT',256,420);
  }else if(tile===3){
   g.fillStyle='#e1cdb2';g.textAlign='center';g.font='italic 68px serif';g.fillText('Canal Café',256,225);g.font='24px monospace';g.fillText('COFFEE · BREAD · COMMUNITY',256,293);
   for(let j=0;j<12;j++){g.fillStyle='rgba(20,18,15,.12)';g.fillRect(j*44,0,3,512);}
  }else{
   for(let j=0;j<9;j++){const x=15+j%3*164,y=18+Math.floor(j/3)*165;g.fillStyle=['#bba97d','#b2b8ad','#ab6c58'][j%3];g.fillRect(x,y,143,145);g.fillStyle='#272d2b';g.font='bold 21px monospace';g.fillText(['LIVE MUSIC','NEIGHBORS','REPAIR'][j%3],x+5,y+32);g.font='13px monospace';g.fillText('ELDRIDGE / CANAL',x+5,y+64);for(let k=0;k<5;k++)g.fillRect(x+8,y+80+k*8,90+rand()*30,2);}
  }
  // Flaked paint, water streaks and paper abrasion, baked into the atlas.
  for(let j=0;j<3800;j++){g.fillStyle=j%3?'rgba(30,26,21,.13)':'rgba(219,208,184,.35)';g.fillRect(rand()*512,rand()*512,1+rand()*6,1+rand()*3);}
  for(let j=0;j<45;j++){g.fillStyle='rgba(31,25,20,.10)';g.fillRect(rand()*512,rand()*512,1+rand()*3,12+rand()*80);}
  g.restore();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function lesFacadeSites(buildings,plan){
 return buildings.filter(b=>b.p&&!b.landmark&&!b.lesReplacement&&b.h>16&&Math.hypot(b.x-plan.x,b.z-plan.z)<100).flatMap(b=>facadeEdges(b).filter(e=>{
  const mx=(e.a[0]+e.c[0])/2,mz=(e.a[1]+e.c[1])/2;
  return e.length>9&&Math.hypot(mx-plan.x,mz-plan.z)<72&&(plan.x-mx)*e.nx+(plan.z-mz)*e.nz>2;
 }).map(e=>({b,e,distance:Math.hypot((e.a[0]+e.c[0])/2-plan.x,(e.a[1]+e.c[1])/2-plan.z)}))).sort((a,b)=>a.distance-b.distance).slice(0,6);
}
export function addLesDockDetail(scene,plan,buildings){
 const group=new T.Group();group.name='lower-east-side-local-detail';group.position.set(plan.x,0,plan.z);scene.add(group);
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.69});
 // World-space corrosion breaks up the shared metal without extra textures or draws.
 metal.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 lesPosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlesPosition=position;');
  shader.fragmentShader='varying vec3 lesPosition;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float grain=fract(sin(dot(floor(lesPosition*95.),vec3(12.9898,78.233,39.425)))*43758.5453);
   float stain=sin(lesPosition.x*11.+sin(lesPosition.z*7.))*sin(lesPosition.y*5.3+lesPosition.z*4.);
   float rust=smoothstep(.18,.7,stain)*.48;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.085,.028),rust);
   diffuseColor.rgb*=.84+.24*grain;
  `);
 };

 const art=new T.MeshStandardMaterial({map:streetAtlas(),roughness:.92,side:T.DoubleSide});
 const glow=new T.MeshStandardMaterial({color:0xffd79e,emissive:0xffb55c,emissiveIntensity:.8,roughness:.4});
 const brick=lesBrickMaterial();
 const buckets=new Map(),obstacles=[];const put=(g,m)=>{if(!buckets.has(m))buckets.set(m,[]);buckets.get(m).push(g);};
 function solid(g,color){const p=g.attributes.position,a=new Float32Array(p.count*3),c=new T.Color(color);for(let i=0;i<p.count;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));put(g,metal);}
 function box(x,y,z,w,h,d,color=0x424641,angle=0){solid(new T.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z),color);}
 function rod(a,b,r=.035,color=0x393b35){const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),g=new T.CylinderGeometry(r,r,v.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...start.add(end).multiplyScalar(.5));solid(g,color);}
 function panel(x,y,z,w,h,angle,tile){const g=new T.PlaneGeometry(w,h);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(tile%3+.005+uv.getX(i)*.99)/3,(1-Math.floor(tile/3)+.005+uv.getY(i)*.99)/2);g.rotateY(angle).translate(x,y,z);put(g,art);}
 // Keep the central landing and both ends open. Edge equipment has capsule collision.
 for(const side of [-1,1]){
  for(const z of [-plan.d/2+.9,-5.2,5.2,plan.d/2-.9]){
   const x=side*3.12;box(x,3.5,z,.20,1,.20,0x61513b);box(x,4.05,z,.30,.12,.30);
   put(new T.CylinderGeometry(.10,.10,.27,8).translate(x,3.88,z),glow);
   obstacles.push({x,z,r:.24});
   box(x,3.16,z-side*.48,.42,.30,.42,0x353c39);
   solid(new T.TorusGeometry(.26,.032,5,16).rotateX(Math.PI/2).translate(x,3.06,z-side*.48),0x897552);
  }
  for(const y of [3.45,3.9])for(const [a,b]of(side<0?[[-plan.d/2+.9,-1.8],[1.8,plan.d/2-.9]]:[[-plan.d/2+.9,plan.d/2-.9]]))rod([side*3.12,y,a],[side*3.12,y,b],.045,0x8e7650);
 }
 // Post carries neighborhood wayfinding and a stack of torn handbills.
 box(-2.85,4.3,3.3,.15,2.6,.15,0x6e5944);panel(-2.85,4.65,3.40,1.15,1.15,0,2);
 panel(-2.85,3.65,3.41,.55,.65,0,5);obstacles.push({x:-2.85,z:3.3,r:.65});
 solid(new T.TorusGeometry(.34,.085,8,20).translate(3.12,3.65,1.4),0xaf572c);
 panel(0,2.35,plan.d/2+.02,4.8,.7,0,1);panel(0,2.35,-plan.d/2-.02,4.8,.7,Math.PI,4);

 // Working harbor gear stays along the sides, outside the spawn corridor.
 for(const side of [-1,1]){
  const x=side*2.45,z=side*2.05;
  box(x,3.07,z,.70,.14,.70,0x343a36);
  solid(new T.CylinderGeometry(.18,.24,.44,12).translate(x,3.35,z),0x62513e);
  solid(new T.CylinderGeometry(.34,.34,.10,12).translate(x,3.60,z),0x4b483c);
  for(let j=0;j<4;j++)solid(new T.TorusGeometry(.24+j*.015,.027,5,24).rotateX(Math.PI/2).translate(x,3.15+j*.065,z),0x8c7858);
  obstacles.push({x,z,r:.42});
  const points=[];for(let j=0;j<=60;j++){const t=j/60,a=t*Math.PI*6,r=.24+t*.35;points.push(new T.Vector3(x+Math.cos(a)*r,3.035,z+.72+Math.sin(a)*r*.62));}
  solid(new T.TubeGeometry(new T.CatmullRomCurve3(points),90,.025,5,false),0x8d7957);
 }
 // Salvage crate with a protective wire cage and layered timber slats.
 const cargoX=-2.25,cargoZ=-3.5;
 box(cargoX,3.45,cargoZ,.96,.88,.82,0x665e47);
 for(const dx of [-.50,.50])for(const dz of [-.45,.45])rod([cargoX+dx,3.02,cargoZ+dz],[cargoX+dx,4.02,cargoZ+dz],.035,0x64533d);
 for(let j=0;j<6;j++){
  const y=3.08+j*.18;
  for(const dz of [-.45,.45])rod([cargoX-.5,y,cargoZ+dz],[cargoX+.5,y,cargoZ+dz],.018,0x7d6546);
  for(const dx of [-.5,.5])rod([cargoX+dx,y,cargoZ-.45],[cargoX+dx,y,cargoZ+.45],.018,0x7d6546);
 }
 for(let j=0;j<7;j++)for(const dz of [-.45,.45])rod([cargoX-.48+j*.16,3.06,cargoZ+dz],[cargoX-.48+j*.16,4.02,cargoZ+dz],.013,0x6c5c43);
 panel(cargoX,3.55,cargoZ+.46,.4,.5,0,5);obstacles.push({x:cargoX,z:cargoZ,r:.65});
 // Cage guards give the existing warm lenses a practical marine-lantern silhouette.
 for(const x of [-3.12,3.12])for(const z of [-plan.d/2+.9,-5.2,5.2,plan.d/2-.9]){
  box(x,4.10,z,.36,.06,.36,0x514a3b);
  for(const dx of [-.13,.13])for(const dz of [-.13,.13])rod([x+dx,3.72,z+dz],[x+dx,4.08,z+dz],.018);
 }
 // Meter-sized service bays retain the original texture scale across the
 // extended platform. Flush seams, fasteners, drain slots and hull braces
 // share the existing static metal batch; no additional lights or updates.
 for(let z=-plan.d/2+1.5;z<plan.d/2;z+=3){
  box(0,3.004,z,5.7,.008,.025,0x242b2c);
  for(const x of [-2.75,2.75]){
   box(x,3.009,z,.30,.018,1.15,0x283638);
   for(let j=0;j<9;j++)box(x,3.021,z-.48+j*.12,.24,.006,.027,0x111c20);
   for(const dz of [-.66,.66])solid(new T.CylinderGeometry(.035,.035,.012,6).translate(x,3.016,z+dz),0x90998f);
   box(Math.sign(x)*3.43,2.18,z,.13,1.22,.22,0x495759);
   rod([Math.sign(x)*3.43,1.65,z-.6],[Math.sign(x)*3.43,2.62,z+.6],.045,0x6d756d);
  }
 }
 const sites=lesFacadeSites(buildings,plan);
 group.add(createLesIvy(sites,plan));
 sites.forEach(({b,e},index)=>{
  if(b.referenceLes)return;
  const length=Math.min(e.length-1.6,14),cx=(e.a[0]+e.c[0])/2-plan.x,cz=(e.a[1]+e.c[1])/2-plan.z;
  const ux=e.dx/e.length,uz=e.dz/e.length,angle=Math.atan2(e.nx,e.nz);
  const at=(u,y,out=.18)=>[cx+ux*u+e.nx*out,y,cz+uz*u+e.nz*out];
  // Physical masonry surrounds follow the exact facade shader grid. Preserve
  // ruined openings instead of covering the existing structural cavities.
  if(!facadeCavity(b,e)){
   const columns=Array.from({length:e.bays},(_,i)=>i).sort((a,b)=>Math.abs(a-(e.bays-1)/2)-Math.abs(b-(e.bays-1)/2)).slice(0,6);
   const rows=windowRows(b,e).filter(y=>y>6&&y<b.h-5).slice(0,5);
   function masonry(u,y,w,h){
    if(w<=.01||h<=.01)return;
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*w+u)/1.,(uv.getY(i)*h+y)/.6);
    g.rotateY(angle).translate(...at(u,y,.045));put(g,brick);
   }
   for(const col of columns)for(const y of rows){
    const u=(col+.5)*e.pitch-e.length/2,ww=e.pitch*e.opening[0],wh=e.floor*e.opening[1];
    const pier=(e.pitch-ww)/2,spandrel=(e.floor-wh)/2;
    for(const side of [-1,1]){
     masonry(u+side*(ww/2+pier/2),y,pier,e.floor);
     masonry(u,y+side*(wh/2+spandrel/2),ww,spandrel);
     box(...at(u+side*(ww/2+.035),y,.09),.075,wh,.14,0x767160,e.rotation);
    }
    box(...at(u,y-wh/2-.07,.16),ww+.24,.16,.34,0x8c8470,e.rotation);
    box(...at(u,y+wh/2+.08,.10),ww+.22,.20,.22,0x8b806c,e.rotation);
    // Divided sash frames add depth while retaining the existing glass/interiors.
    box(...at(u,y,.08),ww,.045,.10,0x423e32,e.rotation);
    box(...at(u,y,.075),.045,wh,.10,0x423e32,e.rotation);
   }
  }
  // Deep oxidized-green cornices, repeated brackets and rooftop graffiti banners.
  for(const [y,w,d] of [[b.h-4.65,.32,.32],[b.h-4.37,.16,.55],[b.h-4.15,.12,.72]])box(...at(0,y,.22),length,w,d,0x315447,e.rotation);
  for(let u=-length/2+.3;u<length/2;u+=.85){
   box(...at(u,b.h-4.85,.30),.16,.55,.30,0x3d6555,e.rotation);
   box(...at(u,b.h-4.65,.46),.24,.18,.45,0x496957,e.rotation);
  }
  if(index<3){panel(...at(-length*.22,b.h-3.2,.28),Math.min(4,length*.42),1.25,angle,4);
   for(const u of [-length*.22-2,-length*.22+2])rod(at(u,b.h-4,.22),at(u,b.h-2.45,.22),.045,0x64533a);
  }
  // Boarded transoms and diagonal salvage planks over alternate storefronts.
  for(const u of [-length*.34,length*.34]){
   for(let j=0;j<5;j++)box(...at(u-.88+j*.44,1.5,.39),.42,2.5,.055,j%2?0x827257:0x695c47,e.rotation);
   rod(at(u-1, .45,.45),at(u+1,2.6,.45),.045,0x4f4d3e);
   panel(...at(u,1.55,.46),1.95,1.45,angle,index%2?1:4);
  }
  // Murals occupy one wall bay; retain the remainder of the original facade.
  const mw=Math.min(4.5,length*.30),mh=Math.min(6,b.h-8);
  panel(...at(-length*.32,4+mh/2),mw,mh,angle,index%2?1:0);
  panel(...at(length*.3,4.2),Math.min(3,length*.27),1.8,angle,5);
  panel(...at(0,3.3),length*.8,.65,angle,4);
  if(index<3){
   // Fabric canopy, cast-iron bracket arms and a faded cafe valance.
   const a=at(length*.20,5.8,.75);box(...a,3.4,.13,1.4,0x743d32,e.rotation);panel(...at(length*.20,5.55,1.47),3.4,.45,angle,3);
  }
  // Flooded shopfronts, roll shutters, masonry trim and service risers.
  for(const u of [-length*.34,length*.34]){
   box(...at(u,2.1,.22),2.65,3.8,.15,0x333b36,e.rotation);
   for(let k=0;k<22;k++)box(...at(u,.35+k*.16,.32),2.55,.028,.035,0x68685a,e.rotation);
   panel(...at(u,1.5,.36),2.5,1.6,angle,index%2?4:1);
   for(const v of [-1.43,1.43])box(...at(u+v,2.4,.30),.18,4.8,.26,0x635b4d,e.rotation);
   box(...at(u,4.68,.32),3.05,.30,.35,0x746e5c,e.rotation);
  }
  const riser=-length*.48;
  rod(at(riser,.2,.34),at(riser,Math.min(b.h-5,24),.34),.09,0x615441);
  for(let y=3;y<Math.min(b.h-5,24);y+=2.8)box(...at(riser,y,.36),.32,.10,.25,0x383c35,e.rotation);
  box(...at(riser+.42,6.8,.30),.65,.9,.28,0x66685c,e.rotation);
  for(let j=0;j<3;j++)box(...at(0,b.h-4.5+j*.18,.16+j*.14),length,.16,.3+j*.14,0x625e50,e.rotation);
  // Match the existing floor grid. Cap the fire escape to four floors per facade.
  const rows=windowRows(b,e).filter(y=>y>8&&y<b.h-6).slice(0,4);
  for(const y of rows){
   const p=at(0,y-1.2,.72);box(...p,2.8,.12,1.25,0x353934,e.rotation);
   for(const u of [-1.3,0,1.3])rod(at(u,y-1.2,1.3),at(u,y-.2,1.3),.028);
   rod(at(-1.3,y-.2,1.3),at(1.3,y-.2,1.3));rod(at(-1.3,y-.65,1.3),at(1.3,y-.65,1.3),.024);
   const top=Math.min(y+e.floor-1.2,b.h-5),bottom=y-1.2;
   // Alternating diagonal stair flights, open treads and iron handrails.
   for(const out of [.48,1.12]){
    rod(at(-1.15,bottom,out),at(1.15,top,out),.045);
    rod(at(-1.15,bottom+.85,out),at(1.15,top+.85,out),.025);
   }
   const steps=Math.ceil((top-bottom)/.24);
   for(let j=0;j<=steps;j++){
    const t=j/steps,u=-1.15+t*2.3,h=bottom+t*(top-bottom);
    box(...at(u,h,.8),.24,.045,.72,0x4c4639,e.rotation);
    if(j%3===0)rod(at(u,h,1.12),at(u,h+.85,1.12),.018);
   }
   rod(at(-1.25,y-1.2,1.25),at(-1.25,y-2,.1),.04);rod(at(1.25,y-1.2,1.25),at(1.25,y-2,.1),.04);
   const ac=at(-length*.32,y,.4);box(...ac,.85,.48,.55,0x8c8776,e.rotation);
   for(let j=0;j<4;j++)rod(at(-length*.32-.35,y-.15+j*.1,.70),at(-length*.32+.35,y-.15+j*.1,.70),.018);
  }
 });
 for(const [m,list] of buckets){const mesh=new T.Mesh(mergeGeometries(list,false),m);mesh.receiveShadow=m!==glow;mesh.castShadow=false;mesh.geometry.computeBoundingSphere();group.add(mesh);list.forEach(g=>g.dispose());}
 plan.blocked=(from,to,r=.36,h=1.75)=>{
  if(to.y>=5.4||to.y+h<3)return false;
  const x=to.x-plan.x,z=to.z-plan.z;
  return (Math.abs(x)>3.0-r&&Math.abs(x)<3.23+r&&Math.abs(z)<plan.d/2-.85+r&&(x>0||Math.abs(z)>1.8-r))||obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<r+o.r);
 };
 plan.update=pos=>{group.visible=Math.hypot(pos.x-plan.x,pos.z-plan.z)<180;};
 group.userData.facades=sites.length;return group;
}
