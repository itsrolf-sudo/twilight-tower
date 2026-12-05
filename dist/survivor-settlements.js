import {campHash,CAMP_SHAPES} from './rooftop-camp-plan.js';
import {fallbackRoofOccupied} from './ammo-loot.js';
export function planSettlements(farms,inside,occupied,floor,ammo=[]){
 const camps=[],items=[],report={eligible:farms.length,selected:0,rejected:0};
 for(const farm of farms){const b=farm.building;if(!b){report.rejected++;continue;}const outline={...b,p:b.tiers?.at(-1)?.p??b.p},roof=farm.y,adjacent=farms.filter(f=>Math.abs(f.y-farm.y)<3&&Math.hypot(f.x-farm.x,f.z-farm.z)<35);let chosen=null;
 for(let attempt=0;attempt<96&&!chosen;attempt++){
  const angle=attempt*Math.PI/12+campHash(farm.x,farm.z)*.3,dx=Math.cos(angle),dz=Math.sin(angle),distance=Math.hypot(farm.w,farm.d)/2+3.1+(attempt%3)*.7,fx=farm.x+dx*distance,fz=farm.z+dz*distance;
  const layout=[{kind:'can',x:fx,z:fz},{kind:'tent',x:fx+dx*4.2,z:fz+dz*4.2},{kind:'chair',x:fx-dz*2.3+dx*.25,z:fz+dx*2.3+dz*.25},{kind:'chair',x:fx+dz*2.3+dx*.25,z:fz-dx*2.3+dz*.25}];
  let valid=true;for(const p of layout){const r=CAMP_SHAPES[p.kind].radius;
   if(Math.abs(p.x-b.x)<1.4+r||Math.abs(p.z-b.z)<1.4+r){valid=false;break;}
   for(let i=0;i<20;i++){const a=i*Math.PI/10;if(!inside(outline,p.x+Math.cos(a)*(r+1.6),p.z+Math.sin(a)*(r+1.6)))valid=false;}
   if(occupied(p.x,p.z,r+.35,roof,2.5)||fallbackRoofOccupied(b,inside,p.x,p.z,r+.35))valid=false;
   for(const f of adjacent)if(Math.abs(f.y-roof)<3){const x=Math.max(0,Math.abs(p.x-f.x)-f.w/2),z=Math.max(0,Math.abs(p.z-f.z)-f.d/2);if(Math.hypot(x,z)<r+(p.kind==='can'?2:1.2))valid=false;
    // Preserve the entire 1.5m-wide entrance approach, including its threshold.
    const front=f.yaw===0?1:-1;if(Math.abs(p.x-f.x)<r+.9&&(p.z-f.z)*front>f.d/2-r&&(p.z-f.z)*front<f.d/2+3+r)valid=false;
   }
   if(ammo.some(a=>a.kind==='roof'&&Math.abs(a.y-roof)<3&&Math.hypot(a.x-p.x,a.z-p.z)<r+2))valid=false;
   for(const [sx,sz]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(Math.abs((floor(p.x+sx,p.z+sz,roof+.1)??-999)-roof)>.05)valid=false;
  }if(valid)chosen=layout;
 }
 if(!chosen){report.rejected++;continue;}const camp={id:camps.length,roof,building:b,greenhouse:farm,items:[]};const fire=chosen[0];for(const p of chosen){const shape=CAMP_SHAPES[p.kind],item={...p,id:items.length,camp:camp.id,roof,y:roof+shape.half[1],radius:shape.radius,yaw:Math.atan2(fire.x-p.x,fire.z-p.z),variant:0,seed:campHash(p.x,p.z,9)};items.push(item);camp.items.push(item);}camps.push(camp);report.selected++;
 }return {camps,items,report};
}
