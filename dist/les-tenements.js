import {neighborhoodArchitecture} from './neighborhood-architecture.js';
export function isLesTenement(b){
 return !!b.p&&!b.landmark&&b.h>=12&&b.h<=48&&Math.hypot(b.x-724.079,b.z-4856.876)<230;
}
export function lesTenementProfile(b){
 if(!isLesTenement(b))return null;
 const p=neighborhoodArchitecture({...b,h:Math.min(b.h,38)},'Lower East Side');
 // Preserve surveyed envelope; rebuild the architectural treatment as narrow
 // masonry bays, recessed sash windows and a bracketed prewar cornice.
 const palette=[0xa16d55,0x895b46,0xb18465,0x8e6955,0x9c735b];
 return {...p,family:'lower-east-side',archetype:'eldridge-prewar-tenement',style:'tenement',material:2,
  color:palette[Math.floor(p.seed*palette.length)%palette.length],bay:2.65,floor:3.1,opening:[.48,.62],
  fireEscape:true,storefront:true,cornice:'bracketed',residential:true,physicalTenement:true};
}
// Return a bounded grid of recessed openings, shared with the shader and trim.
export function tenementWindows(e,b){
 const result=[],bottom=b.bottom??-4,top=b.h-4;
 if(e.length<3||e.length>80)return result;
 for(let col=0;col<e.bays;col++)for(let row=0;row<Math.ceil((top+4)/e.floor);row++){
  const u=(col+.5)*e.pitch,y=-4+(row+.5)*e.floor;
  const w=e.pitch*e.opening[0],h=e.floor*e.opening[1];
  if(y-h/2<Math.max(bottom,1)||y+h/2>top-.65)continue;
  result.push({u,y,w,h,u0:col*e.pitch,u1:(col+1)*e.pitch,y0:Math.max(bottom,-4+row*e.floor),y1:Math.min(top,-4+(row+1)*e.floor)});
 }
 return result;
}

export function referenceRoofAnchor(b,inside){
 if(!b.referenceLes)return b;
 const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]),candidates=[];
 for(let x=Math.min(...xs)+4.5;x<=Math.max(...xs)-4.5;x+=2)for(let z=Math.min(...zs)+4.5;z<=Math.max(...zs)-4.5;z+=2){
  if([-4,0,4].every(dx=>[-4,0,4].every(dz=>inside(b,x+dx,z+dz))))candidates.push({x,z});
 }
 candidates.sort((a,c)=>(a.x-b.x)**2+(a.z-b.z)**2-((c.x-b.x)**2+(c.z-b.z)**2));
 return candidates.length?{...b,...candidates[0]}:b;
}

export function referenceRoofTank(b,inside,shelter){
 if(!b.referenceLes)return null;
 const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);
 for(let x=Math.min(...xs)+2.8;x<Math.max(...xs)-2.8;x+=2)for(let z=Math.min(...zs)+2.8;z<Math.max(...zs)-2.8;z+=2){
  if(Math.hypot(x-shelter.x,z-shelter.z)<7)continue;
  if([-2.3,0,2.3].every(dx=>[-2.3,0,2.3].every(dz=>inside(b,x+dx,z+dz))))return {x,z};
 }
 return null;
}
