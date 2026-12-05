import {finishEmpireStone,finishEmpireWindows,addEmpireDetail} from './empire-state-finish.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export function buildEmpireState(root,city,preserveCollision=null){
 root.userData.keepHierarchy=true;const lod=new T.LOD();root.add(lod);
 const stone=city.stone.clone();stone.color.set(0xc0b19a);stone.roughness=.85;stone.normalScale.set(.24,.24);
 const crown=stone.clone();crown.emissive.set(0xe4ac61);crown.emissiveIntensity=.22;
 const metal=new T.MeshStandardMaterial({color:0x7d8585,metalness:.8,roughness:.45}),dark=new T.MeshStandardMaterial({color:0x283239,metalness:.4,roughness:.4}),light=new T.MeshStandardMaterial({color:0xe9c28a,emissive:0xffc780,emissiveIntensity:.9});
 const windows=new T.MeshStandardMaterial({color:0x536977,metalness:.32,roughness:.28});windows.onBeforeCompile=s=>{s.vertexShader='varying vec2 esbUV;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n esbUV=uv;');s.fragmentShader='varying vec2 esbUV;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 cell=fract(esbUV);vec2 aa=max(fwidth(esbUV),vec2(.003));float pane=smoothstep(.08,.08+aa.x,cell.x)*(1.-smoothstep(.92-aa.x,.92,cell.x))*smoothstep(.18,.18+aa.y,cell.y)*(1.-smoothstep(.86-aa.y,.86,cell.y));float seed=fract(sin(dot(floor(esbUV),vec2(93.7,217.3)))*43758.5);float lit=step(.77,seed);diffuseColor.rgb=mix(vec3(.14,.17,.18),diffuseColor.rgb*(.7+.3*seed),pane);
`);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.65,.39,.14)*pane*lit;');};windows.customProgramCacheKey=()=> 'esb-recessed-bands-v1';
 // Reference-led stepped masses. Main piers run continuously from the lower setbacks to the crown.
 const tiers=[[120,62,-4,14],[104,58,14,51],[83,52,51,76],[69,46,76,98],[59,39,98,286],[51,35,286,319],[44,31,319,337],[34,27,337,344]];
 for(let level=0;level<3;level++){const g=new T.Group();lod.addLevel(g,[0,1100,3500][level],.15);
 const box=(w,h,d,x,y,z,mat=stone)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);g.add(o);return o;};
 const cyl=(rt,rb,h,x,y,z,mat=metal,n=16)=>{const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,n),mat);o.position.set(x,y,z);g.add(o);return o;};
 for(const[w,d,low,high]of tiers){const h=high-low,mat=high>300?crown:stone;box(w-.8,h,d-.8,0,(low+high)/2,0,mat);
  for(let side=0;side<4;side++){const span=side%2?d:w,face=side%2?w/2:d/2,angle=side*Math.PI/2,bays=Math.floor(span/2.6),pitch=span/bays;
   const place=(u,offset)=>side===0?[u,face+offset]:side===1?[face+offset,-u]:side===2?[-u,-face-offset]:[-face-offset,u];
   // Window bands sit behind projecting limestone piers, with continuous frame relief.
   for(let j=0;j<bays;j++){const u=-span/2+(j+.5)*pitch,[x,z]=place(u,-.19),geo=new T.PlaneGeometry(pitch*.65,h-.35);const uv=geo.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)+j+side*37,uv.getY(k)*(h-.35)/3.8+low/3.8);const pane=new T.Mesh(geo,windows);pane.rotation.y=angle;pane.position.set(x,(low+high)/2,z);g.add(pane);
    if(level<2){const [px,pz]=place(u+pitch/2,0);const pier=box(pitch*.32,h,.44,px,(low+high)/2,pz,mat);pier.rotation.y=angle;}
    if(level===0){const[fx,fz]=place(u,0);const frame=box(.06,h,.10,fx,(low+high)/2,fz,metal);frame.rotation.y=angle;}
   }
  }
  box(w+.5,.65,d+.5,0,high,0,mat);
  if(level<2&&high>280){for(const side of[-1,1]){box(w,.09,.09,0,high+1.3,side*(d/2-.3),metal);box(.09,.09,d,side*(w/2-.3),high+1.3,0,metal);for(let x=-w/2+.5;x<w/2;x+=1.5)box(.055,1.3,.055,x,high+.65,side*(d/2-.3),metal);}}
 }
 // Octagonal Art Deco mooring mast, observation levels, crown ribs and roof fittings.
 cyl(8.4,10,3,0,345.5,0,crown,8);cyl(6.2,8.4,5,0,349.5,0,crown,8);cyl(5.6,6.2,25,0,364.5,0,dark,12);cyl(5.5,5.8,4,0,379,0,metal,24);
 for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*5.8,z=Math.sin(a)*5.8;box(.48,26,.48,x,364,z,crown);if(level<2)box(.20,23,.20,x*1.02,364,z*1.02,light);}
 for(const y of[354,375,378,381])cyl(6.1,6.1,.55,0,y,0,metal,24);
 for(let i=0;i<6;i++){const bottom=381+i*10.3,height=i===5?10.7:10.3,r=1.25-i*.19;cyl(Math.max(.08,r-.18),r,height,0,bottom+height/2,0,metal,level===2?6:12);if(level<2)cyl(r*1.5,r*1.5,.55,0,bottom,0,metal,12);}
 if(level===0){for(const x of[-3,3]){cyl(.10,.10,27,x,393,0);box(.4,3,.5,x,398,0,dark);}for(const x of[-12,12])for(const z of[-9,9]){box(2,1.6,2,x,345,z,metal);cyl(.07,.07,7,x,349,z);}}
 // Merge repeated architectural detail into a handful of draws for each LOD.
 const buckets=new Map();for(const mesh of[...g.children]){mesh.updateMatrix();const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);buckets.get(mesh.material).push(geo);mesh.geometry.dispose();g.remove(mesh);}for(const[mat,geos]of buckets){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);geos.forEach(x=>x.dispose());}
 }
 // Freeze the existing collision shell before adding visual-only facade relief.
 preserveCollision?.();
 finishEmpireStone(stone);finishEmpireStone(crown);finishEmpireWindows(windows);
 light.color.set(0xe8d6b2);light.emissive.set(0xffdfaa);light.emissiveIntensity=.68;
 for(let level=0;level<lod.levels.length;level++)addEmpireDetail(lod.levels[level].object,level,tiers,stone,metal,dark,light);

}
