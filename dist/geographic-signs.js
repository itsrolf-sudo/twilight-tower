import {facadeEdges} from './facade-layout.js';
export let streetMapSegments=[];
const reports=[];
export function resolveStreetSigns(data,nearby,inside,occupied=()=>false){return data.intersections.map(node=>{const streets=node.streets;const names=streets.map(s=>s.name.toUpperCase().replace(/STREET/g,'ST').trim());if(names.includes('STATE ST')&&names.includes('PEARL ST'))return {...node,status:'disabled-street-association',reason:'State/Pearl paired interaction disabled; street geometry and map segments retained'};if(streets.length>4)return {...node,status:'complex-junction-needs-review'};for(const [x,z]of node.candidates){const close=nearby(x,z,40);if(!close.length)continue;if(close.some(b=>inside(b,x,z,1.5))||occupied(x,z,1.1))continue;
 let conflict=false;for(const b of close){if(!b.p)continue;for(const e of facadeEdges(b)){if(e.length<9||e.length>100)continue;const lamp=[e.a[0]+e.dx*.2+e.nx*3.1,e.a[1]+e.dz*.2+e.nz*3.1],tree=[e.a[0]+e.dx*.74+e.nx*3.5,e.a[1]+e.dz*.74+e.nz*3.5];if(Math.hypot(x-tree[0],z-tree[1])<3||Math.hypot(x-lamp[0],z-lamp[1])<1)conflict=true;}}if(conflict)continue;
 const raised=streets.some(s=>s.width>14),height=raised?2.1:-.65;return {...node,signX:x,signZ:z,height,mount:raised?'inferred signal-pole mount':'standard post mount',status:height<0?'placed-submerged':'placed'};}return {...node,status:'no-safe-curb-placement'};});}
// Retain the street network for maps, route placement and patrols, but create
// no flooded-street sign panels, posts, textures or streaming groups.
export async function loadGeographicSigns(){
 const response=await fetch('./assets/manhattan/streets.json');
 if(!response.ok)throw new Error('Street data unavailable');
 const data=await response.json();streetMapSegments=data.segments;
 reports.length=0;
 reports.push(...data.intersections.map(node=>({...node,status:'removed-flooded-street-sign'})));
 return {intersections:reports.length,placed:0,rejected:reports.length};
}
export function updateGeographicSigns(){}
export function geographicSignReport(){return reports;}
