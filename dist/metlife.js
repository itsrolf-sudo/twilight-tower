import * as T from './vendor/three.module.js';
import {facadeEdges} from './facade-layout.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export function buildMetLife(root,city){root.userData.keepHierarchy=true;const lod=new T.LOD();root.add(lod);const stone=city.stone.clone();stone.color.set(0xaaa69a);stone.normalScale.set(.2,.2);const dark=new T.MeshStandardMaterial({color:0x283035,roughness:.5,metalness:.55}),glass=new T.MeshStandardMaterial({color:0x647c89,roughness:.3,metalness:.3}),metal=new T.MeshStandardMaterial({color:0x8b9291,roughness:.45,metalness:.75});
 glass.onBeforeCompile=s=>{s.vertexShader='varying vec2 gridUV;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gridUV=uv;');s.fragmentShader='varying vec2 gridUV;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 cell=fract(gridUV),aa=max(fwidth(gridUV),vec2(.002));float pane=smoothstep(.10,.10+aa.x,cell.x)*(1.-smoothstep(.90-aa.x,.90,cell.x))*smoothstep(.19,.19+aa.y,cell.y)*(1.-smoothstep(.86-aa.y,.86,cell.y));float seed=fract(sin(dot(floor(gridUV),vec2(127.1,311.7)))*43758.5453);diffuseColor.rgb=mix(vec3(.34,.33,.29),diffuseColor.rgb*(.8+seed*.2),pane);
`);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.40,.28,.13)*pane*step(.91,seed);');};glass.customProgramCacheKey=()=> 'metlife-grid-v1';
 const ring=[[-35,-11],[-27,-17],[27,-17],[35,-11],[35,11],[27,17],[-27,17],[-35,11]];
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,1024,256);ctx.fillStyle='#eef0e9';ctx.textAlign='center';ctx.font='bold 180px Arial';ctx.fillText('MetLife',512,192);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const signmat=new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.4,roughness:.6,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.25});
 for(let level=0;level<3;level++){const g=new T.Group();lod.addLevel(g,[0,1000,3200][level],.15);
 const box=(w,h,d,x,y,z,mat=stone,rot=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.rotation.y=rot;g.add(o);};
 const slab=(y,h,scale,mat)=>{const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x*scale,-z*scale))),geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);geo.translate(0,y,0);g.add(new T.Mesh(geo,mat));};
 slab(-4,20,1.03,stone);slab(16,215,.992,dark);slab(231,14.7,.97,dark);slab(245.7,.6,1,metal);
 for(const e of facadeEdges({p:ring,h:246.3})){const midX=(e.a[0]+e.c[0])/2,midZ=(e.a[1]+e.c[1])/2,columns=Math.max(2,Math.round(e.length/1.7));const geo=new T.PlaneGeometry(e.length,215),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*columns,uv.getY(i)*54);const mesh=new T.Mesh(geo,glass);mesh.position.set(midX,123.5,midZ);mesh.rotation.y=e.rotation;g.add(mesh);
  for(let floor=0;floor<=54;floor++){const y=16+floor*215/54;if(level<2||floor%9===0)box(e.length,.38,.32,midX+e.nx*.10,y,midZ+e.nz*.10,stone,e.rotation);}
  for(let j=0;j<=columns;j++){const t=j/columns,x=e.a[0]+e.dx*t,z=e.a[1]+e.dz*t;if(level===0||j%3===0)box(.13,215,.28,x+e.nx*.1,123.5,z+e.nz*.1,stone,e.rotation);if(level<2)box(.16,14,.25,x,238,z,metal,e.rotation);if(j%3===0){box(.5,13,.6,x,5,z,stone,e.rotation);}}
  for(let j=0;j<columns;j+=3){const t=(j+1.5)/columns,x=e.a[0]+e.dx*t,z=e.a[1]+e.dz*t;box(3.5,9,.12,x+e.nx*.13,5,z+e.nz*.13,dark,e.rotation);}
 }
 slab(163,.85,1.005,dark);slab(164,.35,1.01,stone);for(const side of[-1,1]){const sign=new T.Mesh(new T.PlaneGeometry(25,6.25),signmat);sign.position.set(0,238.5,side*17.2);sign.rotation.y=side<0?Math.PI:0;g.add(sign);}
 const buckets=new Map();for(const mesh of[...g.children]){mesh.updateMatrix();const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);buckets.get(mesh.material).push(geo);mesh.geometry.dispose();g.remove(mesh);}for(const[mat,geos]of buckets){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);geos.forEach(x=>x.dispose());}
 }
}
