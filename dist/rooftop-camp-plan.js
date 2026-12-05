import {fallbackRoofOccupied} from './ammo-loot.js';
export const campHash=(x,z,s=0)=>{const v=Math.sin(x*12.9898+z*78.233+s*37.719)*43758.5453;return v-Math.floor(v);};
export const CAMP_SHAPES={can:{half:[.34,.48,.34],radius:.5,mass:13},chair:{half:[.39,.48,.42],radius:.62,mass:4},tent:{half:[1.15,.78,1.5],radius:1.9,mass:12}};
export function planRooftopCamps(buildings,inside,occupied,floor,ammo=[]){
 const camps=[],items=[],report={eligible:0,selected:0,rejected:0};
 for(const b of buildings){
  if(!b.p||b.landmark||b.bridgeAnchor||b.h<16)continue;
  const outline={...b,p:b.tiers?.at(-1)?.p??b.p},roof=b.h-4,seed=campHash(b.x,b.z),local=[];
  const clear=(x,z,r)=>{
   // Edge apron and a cross-shaped walking/landing corridor remain empty.
   if(Math.abs(x-b.x)<1.4+r||Math.abs(z-b.z)<1.4+r)return false;
   for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!inside(outline,x+Math.cos(a)*(r+2.2),z+Math.sin(a)*(r+2.2)))return false;}
   if(occupied(x,z,r+.4,roof,2.4)||fallbackRoofOccupied(b,inside,x,z,r+.4))return false;
   if(ammo.some(a=>a.kind==='roof'&&Math.abs(a.y-roof)<2&&Math.hypot(a.x-x,a.z-z)<r+2))return false;
   if(local.some(p=>Math.hypot(p.x-x,p.z-z)<r+p.radius+1))return false;
   const y=floor(x,z,roof+.1);return y!==null&&Math.abs(y-roof)<.05;
  };
  const candidates=[];for(let i=0;i<40;i++){const x=b.x+(campHash(b.x,b.z,i+1)-.5)*b.w*.84,z=b.z+(campHash(b.z,b.x,i+71)-.5)*b.d*.84;candidates.push({x,z});}
  const fire=candidates.find(p=>clear(p.x,p.z,.5));if(!fire){report.rejected++;continue;}const startIndex=items.length;
  const camp={id:camps.length,roof,building:b,items:local};
  const put=(kind,p)=>{const shape=CAMP_SHAPES[kind],item={id:items.length,camp:camp.id,kind,x:p.x,z:p.z,roof,y:roof+shape.half[1],radius:shape.radius,yaw:campHash(p.x,p.z,7)*Math.PI*2,variant:Math.floor(campHash(p.x,p.z,3)*4),seed:campHash(p.x,p.z,9)};local.push(item);items.push(item);};
  put('can',fire);
  {const site=candidates.find(p=>clear(p.x,p.z,1.9));if(site)put('tent',site);}
  for(let j=0;j<2;j++){const site=candidates.filter(p=>clear(p.x,p.z,.62)).sort((a,b)=>Math.hypot(a.x-fire.x,a.z-fire.z)-Math.hypot(b.x-fire.x,b.z-fire.z))[0];if(site){put('chair',site);local.at(-1).yaw=Math.atan2(fire.x-site.x,fire.z-site.z);}}
  if(local.filter(p=>p.kind==='chair').length!==2||!local.some(p=>p.kind==='tent')){items.length=startIndex;report.rejected++;continue;}
  report.eligible++;if(seed>=.78){items.length=startIndex;continue;}
  camps.push(camp);report.selected++;
 }
 return {camps,items,report};
}
