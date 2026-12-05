import {wetLesDeck} from './les-surface-materials.js';
import {addDockDetail,harborDeckMaterial,landingMaterial} from './harbor-platform.js';

// Use the same surveyed junction as the in-game street map, not a nearby district centroid.
export function lowerEastSideLanding(intersections){
 const junction=intersections.find(n=>['ELDRIDGE ST','CANAL ST'].every(name=>n.streets.some(s=>s.name===name)));
 if(!junction)throw new Error('Eldridge / Canal junction is missing from the street map');
 const street=junction.streets.find(s=>s.name==='ELDRIDGE ST');
 return {id:'eldridge-canal',name:'Lower East Side · Eldridge & Canal',x:junction.x,z:junction.z,w:7,d:21,height:3,yaw:Math.atan2(-street.dx,-street.dz)};
}
export function createLowerEastSideLanding(scene,docks,intersections){
 const plan=lowerEastSideLanding(intersections);
 const mesh=addDockDetail(scene,plan.x,plan.z,plan.w,plan.d);
 mesh.name='eldridge-canal-fast-travel-landing';
 // Reuse the detailed landing's steel, normal and surface-response maps.
 const deckMaterial=wetLesDeck(landingMaterial());
 mesh.traverse(o=>{if(o.isMesh&&o.material===harborDeckMaterial())o.material=deckMaterial;});
 docks.push(plan);
 return plan;
}

// A quiet pocket beside the extension; keep the central spawn/boarding lane clear.
export function lowerEastSideResidentPlacement(plan){
 return {residentPosition:{x:plan.x+1.5,y:plan.height,z:plan.z-plan.d/2+3.7},heading:-Math.PI/2};
}
