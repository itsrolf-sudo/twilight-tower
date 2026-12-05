import * as T from './vendor/three.module.js';
import {facadeEdges} from './facade-layout.js';
let materials;const shaders=[];
export function updateCityNeon(time){for(const shader of shaders)shader.uniforms.neonTime.value=time;}
function palette(){if(materials)return materials;materials=[];
 const designs=[['CROTON','PURE WATER','#35dcff'],['WAKE','MOVE THROUGH','#ff35bf'],['ORACLE','STAY CONNECTED','#9a6aff'],['AFTER HOURS','LIVE TONIGHT','#ffb067'],['OPEN','DELI • COFFEE','#e79b71'],['HOTEL','ROOMS AVAILABLE','#d85b52']];
 for(let k=0;k<designs.length;k++){const[name,tag,color]=designs[k],canvas=document.createElement('canvas');canvas.width=512;canvas.height=768;const c=canvas.getContext('2d');c.fillStyle='#0b111b';c.fillRect(0,0,512,768);
  if(k<4){const gradient=c.createLinearGradient(0,0,512,768);gradient.addColorStop(0,color);gradient.addColorStop(1,'#101a30');c.fillStyle=gradient;c.fillRect(20,20,472,728);c.strokeStyle='rgba(240,245,255,.35)';c.lineWidth=3;for(let i=0;i<9;i++){c.beginPath();c.arc(256,330,70+i*19,.2+i*.2,5.5+i*.1);c.stroke();}c.fillStyle='#eef4f1';c.textAlign='center';c.font=`bold ${name.length>9?46:72}px Arial`;c.fillText(name,256,150);c.font='25px Arial';c.fillText(tag,256,645);c.font='18px Arial';c.fillText('NEW YORK • THE TOWER STATES',256,698);
  }else{c.textAlign='center';c.strokeStyle=color;c.shadowColor=color;c.shadowBlur=15;c.lineWidth=3;c.strokeRect(35,35,442,698);c.font='bold 98px Arial';c.strokeText(name,256,350);c.fillStyle=color;c.font='25px Arial';c.fillText(tag,256,440);c.shadowBlur=0;}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:0,roughness:.83,metalness:.08});mat.onBeforeCompile=s=>{s.uniforms.neonTime={value:0};shaders.push(s);s.fragmentShader='uniform float neonTime;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=.97+.025*sin(neonTime*.65+vMapUv.y*12.);');};materials.push(mat);
 }materials.push(new T.MeshStandardMaterial({color:0x20282f,metalness:.65,roughness:.65}));return materials;
}
export function addCityNeon(scene,list,center,nearby,inside){const group=new T.Group();group.name='city-neon';group.userData.cityChunk=true;const mats=palette(),buckets=new Map(),dummy=new T.Object3D();let count=0;
 const put=(type,material,x,y,z,w,h,d,rot)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,rot,0);dummy.scale.set(w,h,d);dummy.updateMatrix();const key=type+','+material;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(dummy.matrix.clone());};
 for(const b of list){const times=Math.hypot(b.x-center.x,b.z-center.z)<420,hash=Math.abs(Math.sin(b.x*12.3+b.z*4.7));if(!times&&hash>.16)continue;let faces=0;
 for(const e of facadeEdges(b)){if(e.length<7||e.length>95||faces>=(times?2:1))continue;const x=(e.a[0]+e.c[0])/2,z=(e.a[1]+e.c[1])/2;if(nearby(x,z,5).some(other=>other!==b&&inside(other,x+e.nx*2,z+e.nz*2,.2)))continue;faces++;
 const stacks=times&&b.h>45?Math.min(3,Math.floor(b.h/24)):1;
 for(let j=0;j<stacks;j++){const w=times?Math.min(e.length*.72,15):Math.min(e.length*.4,4),h=times?Math.min(19,b.h*.32):3.6,y=times?8+h/2+j*(h+3):5.3;if(y+h/2>Math.min(b.h-5,b.tiers?.[0]?.top-1||b.h-5))continue;const id=times?(Math.floor(hash*100)+j)%4:4+Math.floor(hash*100)%2;
 put('box',6,x+e.nx*.65,y,z+e.nz*.65,w+.35,h+.35,.4,e.rotation);put('plane',id,x+e.nx*.87,y,z+e.nz*.87,w,h,1,e.rotation);
 // Actual brackets and service ledges fix the screens to the building.
 for(const side of[-1,1])put('box',6,x+e.dx/e.length*side*w*.4+e.nx*.35,y,z+e.dz/e.length*side*w*.4+e.nz*.35,.16,h,.7,e.rotation);
 if(times)put('box',6,x+e.nx*.9,y-h/2-.35,z+e.nz*.9,w+.7,.15,1.4,e.rotation);count++;
 }
 }}
 for(const[key,matrices]of buckets){const[type,index]=key.split(','),geo=type==='plane'?new T.PlaneGeometry(1,1):new T.BoxGeometry(1,1,1),mesh=new T.InstancedMesh(geo,mats[Number(index)],matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=type==='box';mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}group.userData.signCount=count;scene.add(group);return group;}
