import {createShuttleTraffic} from './shuttle-traffic.js';
import * as T from './vendor/three.module.js';
import {facadeEdges} from './facade-layout.js';
const hash=(x,z)=>{const n=Math.sin(x*12.9898+z*78.233)*43758.5453;return n-Math.floor(n);};
export function planCyberCity(buildings,nearby,inside){
 const ads=[];
 for(const b of buildings){
  if(!b.p||b.landmark||b.h<35||hash(b.x,b.z)>.20)continue;
  const tier=b.tiers?.at(-1),shape=tier?{...b,p:tier.p}:b,low=tier?.bottom??8,top=tier?.top??b.h-4;
  for(const e of facadeEdges(shape)){if(e.length<12||e.length>100)continue;const x=(e.a[0]+e.c[0])/2+e.nx*.7,z=(e.a[1]+e.c[1])/2+e.nz*.7;
   if(nearby(x,z,100).some(other=>other!==b&&inside(other,x+e.nx*2,z+e.nz*2,1)))continue;
   const h=Math.min(36,(top-low)*.6),w=Math.min(e.length*.45,h*.47,14);if(h<14)continue;
   ads.push({x,z,y:low+(top-low)*.52,w,h,rotation:e.rotation,design:Math.floor(hash(b.z,b.x)*4)});break;
  }
 }
 return {ads};
}
function adAtlas(){const c=document.createElement('canvas');c.width=512;c.height=1024;const q=c.getContext('2d'),colors=['#ff39bf','#34ddff','#a175ff','#ffa34b'],names=['SOPHIA','WAKE / 09','AFTER HUMAN','CROTON'];
 for(let k=0;k<4;k++){q.save();q.translate((k%2)*256,Math.floor(k/2)*512);q.fillStyle='#030716';q.fillRect(0,0,256,512);const glow=q.createRadialGradient(128,235,8,128,235,190);glow.addColorStop(0,colors[k]+'88');glow.addColorStop(1,'#030716');q.fillStyle=glow;q.fillRect(0,0,256,512);q.strokeStyle=colors[k];q.fillStyle=colors[k];q.shadowColor=colors[k];q.shadowBlur=10;q.lineWidth=1.5;
 if(k<2){
  // Coherent synthetic-persona portraits: layered facial contours and circuit mesh.
  q.beginPath();q.moveTo(36,376);q.bezierCurveTo(35,329,94,330,102,298);q.lineTo(102,280);q.bezierCurveTo(76,262,71,224,76,188);q.bezierCurveTo(80,117,172,110,181,188);q.bezierCurveTo(191,232,172,265,151,281);q.lineTo(151,301);q.bezierCurveTo(158,327,219,329,221,376);q.closePath();q.fillStyle='#121d40';q.fill();q.stroke();
  for(let j=0;j<13;j++){const y=163+j*9;q.beginPath();q.ellipse(128,y,48-Math.abs(j-5)*2.5,8+j*.1,0,.12,Math.PI-.12);q.stroke();}
  q.lineWidth=3;q.beginPath();q.moveTo(91,211);q.lineTo(111,208);q.moveTo(146,208);q.lineTo(166,211);q.moveTo(128,215);q.lineTo(122,244);q.lineTo(134,244);q.moveTo(113,259);q.quadraticCurveTo(128,266,145,257);q.stroke();
  q.lineWidth=1;for(let j=0;j<5;j++){q.beginPath();q.moveTo(85+j*21,175);q.lineTo(100+j*14,275);q.stroke();}q.beginPath();q.ellipse(128,204,70,95,.10,0,Math.PI*2);q.stroke();
 }else{for(let j=0;j<9;j++){q.beginPath();k===2?(q.moveTo(128,137+j*9),q.lineTo(205-j*6,306-j*2),q.lineTo(51+j*6,306-j*2),q.closePath()):q.ellipse(128,235,72,72-j*7,j*.2,0,Math.PI*2);q.stroke();}}
 q.shadowBlur=0;q.textAlign='center';q.fillStyle='#e8efff';q.font='bold 23px sans-serif';q.fillText(names[k],128,72);q.font='11px sans-serif';q.fillText(['CONSCIOUSNESS / REIMAGINED','ABOVE THE FLOOD','EVOLVE YOUR SIGNAL','LIFE / RECLAIMED'][k],128,417);q.fillStyle=colors[k];q.font='9px monospace';q.fillText('NEW YORK  //  THE TOWER STATES',128,451);q.strokeRect(12,12,232,488);for(let i=0;i<9;i++)q.fillRect(25+i*23,474,12,2);q.restore();}
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;}
export function createCyberCity(scene,buildings,nearby,inside,waterMaterial=null,docks=[],crashEffects={}){
 const plan=planCyberCity(buildings,nearby,inside),dockReflectors=docks.flatMap(d=>[-1,1].flatMap(side=>[{x:d.x,z:d.z+side*(d.d/2-.12),y:3.0325,w:d.w-.5,h:.055,n:[0,1,0],right:[1,0,0],design:side<0?1:3,rail:true},{x:d.x+side*(d.w/2-.12),z:d.z,y:3.0325,w:d.d-.5,h:.055,n:[0,1,0],right:[0,0,1],design:side<0?1:3,rail:true}])),dummy=new T.Object3D(),time={value:0};
 const adMaterial=new T.MeshStandardMaterial({map:adAtlas(),roughness:.88,metalness:.03,color:0x727978});
 adMaterial.onBeforeCompile=s=>{s.vertexShader='attribute float design;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=(vMapUv+vec2(mod(design,2.),1.-floor(design/2.)))*.5;');};adMaterial.customProgramCacheKey=()=> 'abandoned-ad-atlas-v1';
 if(waterMaterial)waterMaterial.uniforms.neonAtlas.value=adMaterial.map;
 const adGeometry=new T.PlaneGeometry(1,1);adGeometry.setAttribute('design',new T.InstancedBufferAttribute(new Float32Array(48),1));const screens=new T.InstancedMesh(adGeometry,adMaterial,48);screens.count=0;screens.frustumCulled=false;screens.renderOrder=2;scene.add(screens);
 const traffic=createShuttleTraffic(scene,buildings,waterMaterial,crashEffects);let staticReflections=0,ads=[],refresh=-1,lastMode='';
 return {plan,traffic,update(clock,pos,mode,camera){time.value=clock;
 if(clock>refresh||mode!==lastMode){lastMode=mode;refresh=clock+.5;const distance=s=>(s.x-pos.x)**2+(s.z-pos.z)**2;
 ads=plan.ads.filter(s=>distance(s)<1100**2).sort((a,b)=>distance(a)-distance(b)).slice(0,mode==='low'?8:mode==='max'?48:24);
 if(waterMaterial){const sources=[...dockReflectors].filter(s=>distance(s)<500**2).sort((a,b)=>distance(a)-distance(b)).slice(0,mode==='low'?1:2),u=waterMaterial.uniforms;u.neonCount.value=sources.length;staticReflections=sources.length;for(let i=0;i<sources.length;i++){const a=sources[i];u.neonSources.value[i].set(a.x,a.y,a.z,.55*(1-T.MathUtils.smoothstep(Math.sqrt(distance(a)),350,500)));u.neonColors.value[i].set(a.rail?(a.design===1?0x39d9ef:0xffad54):[0xff36b8,0x36ddff,0x9b65ff,0xffac4d][a.design]);u.neonNormals.value[i].fromArray(a.n||[Math.sin(a.rotation),0,Math.cos(a.rotation)]);u.neonRights.value[i].fromArray(a.right||[Math.cos(a.rotation),0,-Math.sin(a.rotation)]);u.neonExtents.value[i].set(a.w,a.h,a.rail?-1:a.design,a.rail?0:1);}}

 for(let i=0;i<ads.length;i++){const a=ads[i];dummy.position.set(a.x,a.y,a.z);dummy.rotation.set(0,a.rotation,0);dummy.scale.set(a.w,a.h,1);dummy.updateMatrix();screens.setMatrixAt(i,dummy.matrix);adGeometry.attributes.design.setX(i,a.design);}screens.count=ads.length;screens.instanceMatrix.needsUpdate=true;adGeometry.attributes.design.needsUpdate=true;
 }
 if(waterMaterial)waterMaterial.uniforms.neonCount.value=staticReflections;traffic.update(clock,pos,mode,camera);
 }};
}
