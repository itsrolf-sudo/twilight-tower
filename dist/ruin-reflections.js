import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {buildingSections} from './neighborhood-architecture.js';
import {shell} from './building-shell.js';
import {destructionProfile} from './structural-decay.js';
// Called only on a probe refresh (>300m travel), never per water pixel or each frame.
// Cache lightweight position-only silhouettes; bound each probe to 24k triangles.
const cache=new WeakMap();
export function registerRuinReflection(b,sections){
 if(!sections.some(g=>g.userData.hasCavity)){cache.set(b,null);return;}
 const parts=sections.map(g=>{const p=new T.BufferGeometry();p.setAttribute('position',g.attributes.position.clone());return p;});
 cache.set(b,mergeGeometries(parts,false));parts.forEach(g=>g.dispose());
}
export function* ruinedReflectionSteps(buildings,pos,budget=24000){
 const candidates=buildings.filter(b=>!b.landmark&&b.p&&destructionProfile(b).level>1&&Math.hypot(b.x-pos.x,b.z-pos.z)<1000).sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z));
 const parts=[],included=new Set();let triangles=0;
 for(const b of candidates.slice(0,160)){
  yield; // Build at most one building per scheduler step.
  if(included.size>=96)break;
  let g=cache.get(b);
  if(g===undefined){const sections=buildingSections(b).map(shell);if(!sections.some(g=>g.userData.hasCavity)){sections.forEach(g=>g.dispose());cache.set(b,null);continue;}
   for(const part of sections)for(const name of Object.keys(part.attributes))if(name!=='position')part.deleteAttribute(name);
   g=mergeGeometries(sections,false);sections.forEach(g=>g.dispose());cache.set(b,g);
  }
  if(!g)continue;const count=g.attributes.position.count/3;if(triangles+count>budget)continue;triangles+=count;parts.push(g);included.add(b);
 }
 return {geometry:parts.length?mergeGeometries(parts,false):null,included,triangles};
}

export function ruinedReflectionGeometry(...args){const job=ruinedReflectionSteps(...args);let result;do{result=job.next();}while(!result.done);return result.value;}
