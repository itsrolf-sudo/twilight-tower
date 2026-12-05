import {architecture} from './facade-layout.js';
import * as T from './vendor/three.module.js';
// Actual city footprints, not axis-aligned substitute boxes. Static and shared.
export function reflectionFootprints(buildings){const positions=[],colors=[],windowGrid=[],windowShape=[];for(const b of buildings){const p=b.p?.length>=3?b.p:[[b.x-b.w/2,b.z-b.d/2],[b.x+b.w/2,b.z-b.d/2],[b.x+b.w/2,b.z+b.d/2],[b.x-b.w/2,b.z+b.d/2]];if(!p.flat().every(Number.isFinite))continue;const lo=-4,hi=b.h-4,spec=architecture(b),seed=Math.abs(Math.sin(b.x*12.1+b.z*7.3))*100;
 // Bake broad sunset exposure into the small mirror capture. Face winding
 // varies between map sources, so determine the exterior normal per footprint.
 const winding=Math.sign(p.reduce((area,a,i)=>{const c=p[(i+1)%p.length];return area+(a[0]-b.x)*(c[1]-b.z)-(c[0]-b.x)*(a[1]-b.z);},0))||1;
 const variation=.86+.14*Math.sin(b.x*.37+b.z*.19);
 for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];
 const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),bays=Math.max(1,Math.floor(length/spec.bay));
 const enabled=!b.referenceLes&&!b.lesReplacement&&length>=3;
 for(const [u,y]of [[0,lo],[bays,lo],[bays,hi],[0,lo],[bays,hi],[0,hi]]){windowGrid.push(u,(y+4)/spec.floor,enabled?1:0,seed);windowShape.push(spec.opening[0],spec.opening[1],y-((b.fullHeight??b.h)*.5-4));}
 const sun=Math.max(0,winding*(dx-.4*dz)/(1.077*Math.max(.001,Math.hypot(dx,dz))));
 for(const height of [.78,.78,1,.78,1,1]){
  const gain=variation*height;
  colors.push(Math.round((6+21*sun)*gain),Math.round((8+9*sun)*gain),Math.round((12+2*sun)*gain));
 }
 positions.push(a[0],lo,a[1],c[0],lo,c[1],c[0],hi,c[1],a[0],lo,a[1],c[0],hi,c[1],a[0],hi,a[1]);}
 for(const tri of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(...v)),[]))for(const i of tri){positions.push(p[i][0],hi,p[i][1]);colors.push(18,17,18);windowGrid.push(0,0,0,0);windowShape.push(0,0,0);}}
 const g=new T.BufferGeometry();g.setAttribute('mirrorWindowGrid',new T.Float32BufferAttribute(windowGrid,4));g.setAttribute('mirrorWindowShape',new T.Float32BufferAttribute(windowShape,3));g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));g.computeBoundingSphere();return g;}
