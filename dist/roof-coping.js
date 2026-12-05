import * as T from './vendor/three.module.js';

// Cross section from the outboard drip edge, over the cap, to the roof flashing.
// V ranges select the top, exposed stone face, sheet metal and masonry atlas bands.
export function copingGeometry(){
 const contour=[[-.146,0],[-.146,.36],[-.167,.37],[-.167,.49],[-.188,.495],[-.188,.508],[-.166,.518],[-.166,.545],[-.213,.554],[-.213,.746],[-.197,.772],[.191,.766],[.210,.748],[.210,.556],[.145,.546],[.145,.17],[.178,.16],[.178,0]];
 const strips=[[.01,.25],[.26,.43],[.26,.43],[.26,.43],[.26,.43],[.26,.43],[.26,.43],[.44,.49],[.46,.61],[.61,.64],[.66,.98],[.61,.64],[.46,.61],[.44,.49],[.01,.25],[.26,.43],[.26,.43],[.01,.25]];
 const p=[],uv=[];
 const point=(x,k,u,v)=>{const [z,y]=contour[k];p.push(x,y,z);uv.push(u,v);};
 for(let i=0;i<contour.length;i++){
  const j=(i+1)%contour.length,[v,w]=strips[i];
  point(-.5,i,0,v);point(-.5,j,0,w);point(.5,j,1,w);
  point(-.5,i,0,v);point(.5,j,1,w);point(.5,i,1,v);
 }
 // Close the end grain at the cut for a bridge or landing.
 const outline=contour.map(([z,y])=>new T.Vector2(z,y));
 for(const x of [-.5,.5])for(const face of T.ShapeUtils.triangulateShape(outline,[])){
  for(const i of x>0?face.slice().reverse():face){const [z,y]=contour[i];point(x,i,.5+z,.455+y*.22);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}

export function copingMaterial(){
 const m=new T.MeshStandardMaterial({roughness:1,metalness:1});
 if(typeof document==='undefined')return m;
 const loader=new T.TextureLoader();
 function atlas(name){const t=loader.load('./assets/roofs/coping-'+name+'.webp');t.wrapS=T.RepeatWrapping;t.anisotropy=4;return t;}
 m.map=atlas('stone');m.map.colorSpace=T.SRGBColorSpace;m.roughnessMap=m.metalnessMap=atlas('finish');
 m.normalMap=atlas('normal');m.normalScale.set(.48,.48);
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 #ifdef USE_INSTANCING
 float span=length(instanceMatrix[0].xyz);
 float tiles=span/4.8;
 float along=abs(normal.x)>.9?uv.x:uv.x*tiles;
 vMapUv.x=along;vNormalMapUv.x=along;vRoughnessMapUv.x=along;vMetalnessMapUv.x=along;
 #endif`);};
 return m;
}
