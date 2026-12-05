import {createStandReflection} from './arrival-stand-reflection.js';
import {createArrivalFoodStand} from './arrival-food-stand.js';
import {createArrivalDockProps} from './arrival-dock-props.js';
import {addDockDetail} from './dock-detail.js';
// Axis-aligned bounds are shared by the map, deck collision and resident patrol.
export function arrivalDockPlan(route){
 const x=route.end.x,z=route.end.z-11.5,w=18,d=12.8,height=1.35;
 return {x,z,w,d,height,arrival:true,route:[[x-5,z-2],[x+5,z-2],[x+5,z+1],[x-5,z+1]]};
}
export function arrivalDockPlatform(scene,plan){
 const offsets=[[-7.5,-4.5],[-7.5,4.5],[7.5,-4.5],[7.5,4.5]];
 const root=addDockDetail(scene,plan.x,plan.z,plan.w,plan.d,true,false,offsets);
 root.position.y=plan.height-3;
 const posts=offsets.map(([dx,dz])=>({x:plan.x+dx,z:plan.z+dz}));
 return {root,posts};
}
export function createArrivalDock(scene,docks,route){
 const plan=arrivalDockPlan(route),{root,posts}=arrivalDockPlatform(scene,plan);
 root.name='financial-district-arrival-dock';docks.push(plan);
 const stand=createArrivalFoodStand(plan);
 const props=createArrivalDockProps(scene,plan,stand.blocked);
 props.root.add(stand.root);
 const reflection=createStandReflection(scene,stand.root,plan);
 return {plan,root,props,updateReflection:reflection.update,blocked(from,to,r=.36,height=1.75){return props.blocked(from,to,r,height)||to.y<plan.height+.65&&to.y+height>plan.height&&posts.some(p=>Math.hypot(to.x-p.x,to.z-p.z)<r+.35);}};
}
