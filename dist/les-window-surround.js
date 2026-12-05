import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
const cache=new Map();
// Local facade coordinates: x across the opening, y upward, z toward the street.
// A single merged stone surround supplies a molded hood, keystone, scroll relief,
// jambs, projecting sill and paired corbels, rather than stacked plain blocks.
export function lesWindowSurround(width,height=2.65,variant=0){
 const key=[width.toFixed(4),height,variant].join(':');if(cache.has(key))return cache.get(key);
 const parts=[],lo=-height/2,hi=height/2;
 const add=g=>parts.push(g.index?g.toNonIndexed():g);
 const box=(x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d).translate(x,y,z));
 function profile(points,depth,z){const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:4}).translate(0,0,z));}
 for(const s of[-1,1]){
  box(s*(width/2+.05),0,-.035,.10,height+.13,.31);
  // Narrow raised jamb bead and an inset reveal produce readable frame depth.
  box(s*(width/2+.025),0,.14,.028,height+.10,.045);
  const x=s*(width/2-.09);
  profile([[x-.07,lo-.43],[x+.07,lo-.43],[x+.10,lo-.28],[x+.12,lo-.12],[x-.12,lo-.12],[x-.09,lo-.29]],.20,.02);
 }
 box(0,lo-.06,.11,width+.30,.14,.47);
 box(0,lo-.16,.055,width+.17,.07,.32);
 box(0,lo+.025,.16,width+.34,.035,.49);
 const half=width/2+.19,crest=variant===1?.37:.30;
 profile([[-half,hi+.02],[half,hi+.02],[half+.035,hi+.20],[half-.03,hi+.27],[.20,hi+.24],[.14,hi+crest],[-.14,hi+crest],[-.20,hi+.24],[-half+.03,hi+.27],[-half-.035,hi+.20]],.18,.005);
 box(0,hi+.015,.085,width+.25,.065,.32);
 // A raised, tapered center stone and twin shallow scrolls match prewar lintels.
 profile([[-.075,hi+.045],[.075,hi+.045],[.13,hi+.25],[-.13,hi+.25]],.055,.19);
 for(const s of[-1,1]){
  const points=[];for(let j=0;j<=8;j++){const t=j/8,a=t*Math.PI*1.7,r=.07*(1-t*.60);points.push(new T.Vector3(s*(.23+t*.17+Math.cos(a)*r),hi+.14+Math.sin(a)*r,.20));}
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points),8,.012,3,false));
 }
 // End blocks keep the hood visually supported rather than floating on brick.
 for(const s of[-1,1])box(s*(width/2+.10),hi-.02,.09,.16,.20,.24);
 const geometry=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());geometry.computeBoundingSphere();cache.set(key,geometry);return geometry;
}
