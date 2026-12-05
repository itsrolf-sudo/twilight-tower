import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export function buildGramsTower(g,m){
 const steel=new T.MeshStandardMaterial({color:0x454b50,metalness:.66,roughness:.56,normalMap:m.stone.normalMap,normalScale:new T.Vector2(.25,.25),roughnessMap:m.stone.roughnessMap}),trim=new T.MeshStandardMaterial({color:0x717474,metalness:.72,roughness:.43}),black=new T.MeshStandardMaterial({color:0x1d252c,metalness:.3,roughness:.7}),amber=new T.MeshStandardMaterial({color:0xffc67d,emissive:0xff9b35,emissiveIntensity:1.2}),blue=new T.MeshStandardMaterial({color:0xa4dfff,emissive:0x6eb6ff,emissiveIntensity:.8}),red=new T.MeshBasicMaterial({color:0xff4932});
 red.userData.animated=true;red.onBeforeCompile=shader=>{shader.uniforms.billboardTime={value:0};red.userData.shader=shader;shader.fragmentShader='uniform float billboardTime;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=.22+.78*smoothstep(.76,.84,fract(billboardTime*.6));');};
 const box=(w,h,d,x,y,z,mat=steel)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
 const pipe=(a,b,r,mat=trim)=>{const d=new T.Vector3(...b).sub(new T.Vector3(...a)),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),mat);o.position.copy(new T.Vector3(...a).addScaledVector(d,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(o);return o;};
 box(43,13,43,0,2.5,0);box(36,31,36,0,24,0);box(25,84,27,0,77,0);box(10,19,12,0,128,0);box(5,12,6,0,143,0);
 // Crown shoulders and a tapered technical spire, joined to the existing core.
 for(const side of[-1,1]){box(2,23,4,side*5.4,128,0,trim);pipe([side*5.4,139,0],[side*2,151,0],.38);box(.16,16,.2,side*3.2,137,3.3,amber);}
 for(const [y,w,d]of[[119,12,14],[136,7,9],[145,4.5,5.5],[151,2.5,3]]){box(w,.65,d,0,y,0,trim);for(const side of[-1,1])box(.22,2,.22,side*(w/2-.3),y+1,d/2,amber);}
 const crown=new T.Mesh(new T.CylinderGeometry(.7,2.6,12,8),steel);crown.position.set(0,149,0);g.add(crown);
 for(let y=146;y<156;y+=2)box(1.3,.35,1.3,0,y,0,trim);
 // Rear volume and recessed galleries give the side view substantial depth.
 box(10,84,8,-4,58,-17,black);box(6,53,7,9,34,-18,steel);
 for(let y=20;y<108;y+=11){box(11,.7,7,-4,y,-17,trim);for(const x of[-9,1])pipe([x,y,-21],[x,y+9,-21],.16);pipe([-9,y,-21],[1,y+9,-21],.2);pipe([1,y,-21],[-9,y+9,-21],.2);box(.15,7,.2,-7,y+4,-21.2,amber);}

 for(const[x,z,w,h,d]of[[-16,0,8,108,22],[16,-4,8,119,17],[-11,-15,10,95,8],[12,15,7,68,8]]){box(w,h,d,x,h/2-4,z);for(let y=5;y<h-5;y+=3.6)for(let k=-w/2+1;k<w/2;k+=1.5)box(.8,.65,.15,x+k,y,z+d/2+.09,Math.sin(y*3+k)>0?amber:black);}
 // Four-sided ribs, recessed service panels and consistent structural connections.
 for(const side of[-1,1]){for(const x of[-11,-7,7,11]){box(.55,100,.8,x,66,side*14,trim);box(.12,88,.14,x+.4,65,side*14.5,amber);}for(let y=16;y<118;y+=7){box(26,.45,.65,0,y,side*14,trim);for(const x of[-9,9])box(2.2,3,.12,x,y+2,side*14.1,black);}}
 for(const side of[-1,1]){const x=side*14;for(let y=28;y<114;y+=12){box(.8,.6,23,x,y,0,trim);pipe([x,y,-10],[x,y+12,10],.22);pipe([x,y,10],[x,y+12,-10],.22);for(let k=0;k<5;k++)box(.2,.15,4,x+.5*side,y+3+k*.45,0,black);}for(const z of[-9,8]){pipe([x+side,10,z],[x+side,116,z],.38);box(.14,80,.2,x+side*1.5,65,z+1,blue);}}
 // Reinforced cantilever platforms and under-deck trusses.
 for(const[side,y,z,len]of[[-1,62,0,18],[1,84,-2,13],[-1,105,4,10],[1,35,8,14]]){const start=side*17,end=side*(17+len);box(len,1.1,6,(start+end)/2,y,z,trim);for(const dz of[-2.8,2.8]){pipe([start,y-7,z+dz],[end,y-.7,z+dz],.3);pipe([start,y+1.3,z+dz],[end,y+1.3,z+dz],.08);for(let j=0;j<len;j+=2)pipe([start+side*j,y,z+dz],[start+side*j,y+1.3,z+dz],.06);box(.35,.15,.35,end,y+.65,z+dz,red);}box(len*.9,.08,.12,(start+end)/2,y+.6,z+2.6,blue);}
 for(const x of[-18,18])for(const z of[-18,18]){box(2.4,18,2.4,x,6,z,trim);pipe([x,15,z],[x,21,z],.1);box(.23,.4,.23,x,21,z,red);}
 for(const x of[-3,0,3]){pipe([x,136,0],[x,157-Math.abs(x)*2,0],.15);box(.2,.4,.2,x,157-Math.abs(x)*2,0,red);}box(.3,12,.3,0,144,3.2,blue);
 for(let y=122;y<137;y+=2){box(8,.15,10,0,y,0,trim);box(1,.9,.12,0,y+.7,6.1,amber);}
 // Mechanical decks, ventilation slots, service ladders and pipe collars.
 for(const [x,z,y,w,d]of[[-16,0,104,8,22],[16,-4,115,8,17],[-11,-15,91,10,8],[12,15,64,7,8]]){
 box(w+.5,.7,d+.5,x,y,z,trim);
 for(const side of[-1,1]){pipe([x-w/2,y+1,z+side*d/2],[x+w/2,y+1,z+side*d/2],.07);for(let u=-w/2;u<=w/2;u+=2)pipe([x+u,y,z+side*d/2],[x+u,y+1,z+side*d/2],.05);}
 box(2,2.5,3,x,y+1.6,z,black);for(let k=0;k<7;k++)box(2.1,.08,.12,x,y+.6+k*.3,z+1.55,trim);
 pipe([x+2,y,z-2],[x+2,y+8,z-2],.13);box(.25,.4,.25,x+2,y+8,z-2,red);
 }
 for(const side of[-1,1]){for(let y=8;y<112;y+=5){box(.7,.22,.7,side*15,y,8,trim);box(.7,.22,.7,side*15,y,-9,trim);}for(let y=20;y<110;y+=.9)pipe([side*14.8,y,-3],[side*14.8,y,-1],.045);for(const z of[-3,-1])pipe([side*14.8,20,z],[side*14.8,110,z],.07);}
 // Recessed frontage: deep perimeter frames and segmented screen hardware.
 for(const [y,h,w]of[[99,30,16],[61,41,15]]){for(const side of[-1,1]){box(.5,h+1,.7,side*(w/2+.4),y,14.5,trim);box(.15,h,.12,side*(w/2+.12),y,14.92,amber);}for(const yy of[y-h/2-.4,y+h/2+.4]){box(w+1.3,.55,.9,0,yy,14.5,black);for(let x=-w/2;x<=w/2;x+=2)box(.18,.18,.15,x,yy,15.02,trim);}}
 // Attached service ribs beside the screen, with visible expansion seams.
 for(const x of[-10,10])for(let y=42;y<116;y+=8){box(1.2,7.6,.45,x,y,14.5,steel);box(.16,7.2,.12,x-.35,y,14.8,black);box(.1,.2,.15,x+.4,y+3.3,14.85,trim);}
 // Lower industrial buttresses and habitable perimeter galleries.
 for(const side of[-1,1]){for(const x of[-15,-8,0,8,15]){box(.65,30,1,x,21,side*18.3,trim);box(.12,17,.15,x+.35,19,side*18.9,amber);pipe([x,6,side*20],[x,10,side*18.5],.22);}
 for(const y of[10,35]){box(38,.8,3,0,y,side*19.2,trim);pipe([-19,y+1.2,side*20.5],[19,y+1.2,side*20.5],.08);for(let x=-18;x<=18;x+=2){pipe([x,y,side*20.5],[x,y+1.2,side*20.5],.05);box(.6,.2,.25,x,y-.65,side*19.2,amber);}}}
 // Crown cable loops and communication dishes keep the skyline asymmetric.
 for(const [x,y,z,r]of[[-8,116,5,2.8],[8,121,-2,2],[-15,109,1,1.8]]){const loop=new T.Mesh(new T.TorusGeometry(r,.13,6,28,Math.PI),trim);loop.position.set(x,y,z);g.add(loop);pipe([x-r,y,z],[x-r,y-4,z],.13);pipe([x+r,y,z],[x+r,y-4,z],.13);}
 for(const [x,y,z]of[[-14,112,-5],[12,120,-7]]){const dish=new T.Mesh(new T.SphereGeometry(1.4,16,8,0,Math.PI*2,0,.8),black);dish.position.set(x,y,z);dish.rotation.z=.65;g.add(dish);pipe([x,y-3,z],[x,y,z],.12);pipe([x,y,z],[x+.6,y+1.7,z],.07);}
 // Cantilever undercarriages: crossmembers, braces, hydraulic collars and utility lights.
 for(const [side,y,z,len]of[[-1,62,0,18],[1,84,-2,13],[-1,105,4,10],[1,35,8,14]]){for(let j=1;j<len;j+=2.5){const x=side*(17+j);box(.22,.5,5.6,x,y-.8,z,black);for(const dz of[-2.5,2.5]){box(.4,.35,.4,x,y-.9,z+dz,trim);box(.45,.1,.2,x,y-.65,z+dz,amber);}}for(const dz of[-1.8,1.8])pipe([side*17,y-.8,z+dz],[side*(17+len),y-.8,z+dz],.08,black);}
 // Deep asymmetric service wings: window pockets, outer frames and maintenance shafts.
 for(const [x,z,w,h,d]of[[-16,0,8,108,22],[16,-4,8,119,17],[-11,-15,10,95,8],[12,15,7,68,8]]){
  for(const side of[-1,1]){
   const xx=x+side*(w/2+.18);
   for(const zz of[z-d/2+.4,z+d/2-.4])box(.55,h,.6,xx,h/2-4,zz,trim);
   for(let y=9;y<h-5;y+=3.6){
    box(.35,.28,d,xx,y,z,trim);
    for(let zz=z-d/2+1.5;zz<z+d/2-1;zz+=2.5){box(.18,1.7,1.8,xx,y+1.2,zz,black);if(Math.sin(y*1.7+zz*3+x)>.12)box(.2,.28,1.55,xx+side*.035,y+1.6,zz,amber);}
   }
  }
  for(const side of[-1,1]){const zz=z+side*(d/2+.2);for(let y=12;y<h-5;y+=7.2){box(w,.3,.4,x,y,zz,trim);for(const dx of[-w/2+.5,w/2-.5])box(.35,6.9,.5,x+dx,y+3.5,zz,trim);}}
 }
 // Recessed illuminated crown shaft and exposed engineering behind the upper silhouette.
 box(3.1,19,.5,0,126,6.3,black);
 for(const x of[-1.65,1.65])box(.3,20,.9,x,126,6.65,trim);
 for(let y=117;y<135;y+=3){pipe([-1.4,y,6.7],[1.4,y+3,6.7],.12);pipe([1.4,y,6.7],[-1.4,y+3,6.7],.12);box(.45,.25,.3,0,y+1.4,6.9,amber);}
 for(const [x,y,z]of[[-18,108,7],[18,119,-6],[-8,137,-3],[7,134,3],[1.5,151,0]]){pipe([x,y,z],[x,y+7,z],.11);for(let k=1;k<6;k+=2)box(.55,.2,.5,x,y+k,z,trim);box(.32,.45,.32,x,y+7,z,red);}
 // Side lift cage, rear heat exchangers and layered service infrastructure.
 for(const side of[-1,1]){const x=side*20.4;
  for(const z of[-4,-1])pipe([x,10,z],[x,91,z],.16);
  for(let y=10;y<91;y+=5){pipe([x,y,-4],[x,y+5,-1],.1);box(.45,.3,3.5,x,y,-2.5,trim);}
  box(1.5,3.4,3.2,x,side<0?48:73,-2.5,black);box(.12,2.4,2.4,x+side*.8,side<0?48:73,-2.5,blue);
 }
 for(const [x,y]of[[-5,35],[4,58],[-5,80]]){box(7,6,1.2,x,y,-21.5,black);for(let j=0;j<12;j++)box(6.7,.17,.4,x,y-2.6+j*.45,-22.2,trim);pipe([x-4,y-5,-22],[x-4,y+9,-22],.22);box(2,.14,.3,x,y+3.3,-22.1,amber);}
 // Base entrance bays and recessed warm soffits retain the existing foundation footprint.
 for(const x of[-12,0,12]){box(6,9,.35,x,1,21.65,black);for(const dx of[-3.3,3.3])box(.7,10,1,x+dx,1,21.8,trim);box(7.3,.6,1.5,x,6.2,21.8,steel);box(3.5,.15,.25,x,5.7,22.2,amber);for(let y=-2;y<5;y+=1.5)box(5.8,.08,.12,x,y,21.9,trim);}
 // Physical emblem tubing above the condensed sign lettering.
 const emblemZ=14.96;
 for(const [a,b]of[[[0,112],[0,100]],[[-2.35,101.5],[-2.35,106]],[[-2.35,106],[0,107.1]],[[0,107.1],[2.35,106]],[[2.35,106],[2.35,101.5]],[[-2.35,106],[0,104.9]],[[0,104.9],[2.35,106]]])pipe([a[0],a[1],emblemZ],[b[0],b[1],emblemZ],.075,amber);
 // Wall panels carry subtle wet staining without adding transparent layers.
 for(const material of[steel,trim]){material.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 gramLocal;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gramLocal=(modelMatrix*vec4(position,1.)).xyz;');shader.fragmentShader='varying vec3 gramLocal;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float damp=1.-smoothstep(-1.,4.,gramLocal.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.54,.46),damp);');};material.customProgramCacheKey=()=> 'gram-weathered-v2';}
 // Main sign and geometric emblem; the portrait is sampled from the supplied reference.
 const c=document.createElement('canvas');c.width=1024;c.height=2048;const ctx=c.getContext('2d');
 const signTex=new T.CanvasTexture(c);signTex.colorSpace=T.SRGBColorSpace;signTex.anisotropy=4;
 function paintSign(){ctx.fillStyle='#0a1015';ctx.fillRect(0,0,1024,2048);ctx.fillStyle='#ffd398';ctx.textAlign='center';ctx.font='500 210px Overpass, Arial';ctx.save();ctx.translate(512,0);ctx.scale(.79,1);ctx.fillText('GRAM’S',0,1530);ctx.fillText('TOWER',0,1810);ctx.restore();signTex.needsUpdate=true;}
 paintSign();if(document.fonts)document.fonts.load('500 210px Overpass').then(paintSign).catch(()=>{});
 const sign=new T.Mesh(new T.PlaneGeometry(16,30),new T.MeshStandardMaterial({map:signTex,emissiveMap:signTex,emissive:0xffffff,emissiveIntensity:1.1,roughness:.46}));sign.position.set(0,99,14.55);g.add(sign);
 const portrait=new T.TextureLoader().load('./assets/grams-detail-reference.webp');portrait.colorSpace=T.SRGBColorSpace;portrait.anisotropy=4;
 // UV crop samples only the new reference's actual LED display, never the building or white background.
 portrait.repeat.set(146/941,473/1671);portrait.offset.set(484/941,1-1187/1671);
 const screenMat=new T.MeshStandardMaterial({map:portrait,emissiveMap:portrait,emissive:0xffffff,emissiveIntensity:.9,roughness:.38});
 screenMat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 vec2 led=vMapUv*vec2(941.,1671.);vec2 footprint=fwidth(led);float grid=(1.-smoothstep(.30,.48,abs(fract(led.x)-.5)))*(1.-smoothstep(.30,.48,abs(fract(led.y)-.5)));float fade=1.-smoothstep(.3,1.,max(footprint.x,footprint.y));totalEmissiveRadiance*=mix(1.,.82+.18*grid,fade);`);};screenMat.customProgramCacheKey=()=> 'grams-led-grid-v1';
 const display=new T.Mesh(new T.PlaneGeometry(15,41),screenMat);display.position.set(0,61,14.55);g.add(display);for(const x of[-7.8,7.8])box(.2,42,.3,x,61,14.7,amber);
 // Preserve structural silhouettes and identity in every LOD; batch per shared material.
 g.userData.keepHierarchy=true;g.updateMatrixWorld(true);const source=[...g.children],lod=new T.LOD();lod.name='grams-detail-levels';
 for(let level=0;level<3;level++){const group=new T.Group(),buckets=new Map();
  for(const mesh of source){mesh.updateMatrix();mesh.geometry.computeBoundingBox();const size=mesh.geometry.boundingBox.getSize(new T.Vector3()),extent=Math.max(size.x,size.y,size.z),volume=size.x*size.y*size.z;
   const signature=mesh===sign||mesh===display||mesh.material===red||mesh.material===amber&&extent>8;
   if(level===1&&!signature&&extent<2.5)continue;
   if(level===2&&!signature&&volume<18&&extent<18)continue;
   const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);buckets.get(mesh.material).push(geo);
  }
  for(const [material,geos]of buckets){const geometry=mergeGeometries(geos,false),mesh=new T.Mesh(geometry,material);mesh.castShadow=level<2;mesh.receiveShadow=true;group.add(mesh);geos.forEach(geo=>geo.dispose());}
  lod.addLevel(group,[0,650,1900][level],.18);
 }
 for(const mesh of source){g.remove(mesh);mesh.geometry.dispose();}g.add(lod);
}
