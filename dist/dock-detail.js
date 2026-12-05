export {addDockDetail} from './harbor-platform.js';
import * as T from './vendor/three.module.js';
let timber;
function materials(){if(timber)return;
 let seed=903;const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;const c=canvas.getContext('2d');c.fillStyle='#87745b';c.fillRect(0,0,2048,1024);
 // Sixteen independently weathered grain lanes; each plank samples a different
 // lane, offset and direction instead of repeating the same metal/noise tile.
 for(let lane=0;lane<16;lane++){
 const top=lane*64,knots=Array.from({length:2},()=>({x:random()*2048,y:top+12+random()*40}));
 c.save();c.beginPath();c.rect(0,top,2048,64);c.clip();
 c.fillStyle=`rgba(${random()>.5?'190,168,133':'39,32,24'},${.04+random()*.12})`;c.fillRect(0,top,2048,64);
 for(let i=0;i<150;i++){const y=top+random()*64;c.strokeStyle=i%4?'rgba(39,31,23,.12)':'rgba(207,191,158,.19)';c.lineWidth=.35+random()*.7;c.beginPath();
 for(let x=0;x<=2048;x+=8){let v=y+Math.sin(x*.003+y)*1.4+Math.sin(x*.013+y*2)*.45;for(const knot of knots){const dx=(x-knot.x)/60,dy=y-knot.y;v+=Math.sign(dy)*Math.exp(-dx*dx)*8*Math.exp(-Math.abs(dy)/16);}x?c.lineTo(x,v):c.moveTo(x,v);}c.stroke();}
 for(const knot of knots){c.fillStyle='rgba(42,30,20,.4)';c.beginPath();c.ellipse(knot.x,knot.y,9,2,0,0,Math.PI*2);c.fill();}
 for(let i=0;i<12;i++){const x=random()*2048,y=top+random()*64;c.strokeStyle='rgba(30,26,21,.28)';c.lineWidth=.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+18+random()*150,y+.6);c.stroke();}c.restore();}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
 timber=new T.MeshStandardMaterial({color:0xffffff,map,bumpMap:map,bumpScale:.014,roughness:.88,metalness:0});
 timber.onBeforeCompile=s=>{s.vertexShader='varying float timberHeight; varying vec3 timberPosition;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec4 timberWorld=vec4(position,1.);
 #ifdef USE_INSTANCING
 timberWorld=instanceMatrix*timberWorld;
 #endif
 timberPosition=(modelMatrix*timberWorld).xyz;timberHeight=timberPosition.y;`);
 s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 #ifdef USE_INSTANCING
 float timberSeed=fract(sin(instanceMatrix[3].x*13.7+instanceMatrix[3].z*37.1)*43758.5);
 vMapUv.x=(timberSeed>.5?1.-vMapUv.x:vMapUv.x)*.65+fract(timberSeed*23.)*.35;vMapUv.y=(floor(timberSeed*16.)+.08+vMapUv.y*.84)/16.;
 vBumpMapUv=vMapUv;
 #endif`);
 s.fragmentShader=`varying float timberHeight; varying vec3 timberPosition;
 float woodHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float woodNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(woodHash(i),woodHash(i+vec2(1.,0.)),f.x),mix(woodHash(i+vec2(0.,1.)),woodHash(i+1.),f.x),f.y);}
 `+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float wetTimber=1.-smoothstep(-.3,1.1,timberHeight);
 float rainPatch=smoothstep(.28,.72,woodNoise(timberPosition.xz*.43)*.72+woodNoise(timberPosition.xz*1.6)*.28);
 float rainWet=rainPatch*smoothstep(1.5,2.8,timberHeight);
 diffuseColor.rgb*=mix(1.,.76,rainWet);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.55,.42),wetTimber);`);
 s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.48,wetTimber*.65); roughnessFactor=mix(roughnessFactor,.23,rainWet*.85);');};timber.envMapIntensity=.85;timber.customProgramCacheKey=()=> 'weathered-dock-grain-lanes-v4';

}
export function dockTimberMaterial(){materials();return timber;}
