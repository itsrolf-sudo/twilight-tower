import {createApproachGuard,patrolProfile} from './patrol-safety.js';
// Deterministic, boat-accessible sites resolved against the loaded city.
export function findOpenWater(target,clear,reserved=[],patrol=false){
 for(let radius=0;radius<=480;radius+=12){const count=Math.max(1,Math.ceil(radius*.55));for(let i=0;i<count;i++){const angle=i/count*Math.PI*2+.37,x=target.x+Math.cos(angle)*radius,z=target.z+Math.sin(angle)*radius;if(reserved.some(p=>Math.hypot(x-p.x,z-p.z)<80))continue;let valid=clear(x,z,patrol?3:5);const reach=patrol?36:9;for(let j=0;j<16&&valid;j++)valid=clear(x+Math.cos(j*Math.PI/8)*reach,z+Math.sin(j*Math.PI/8)*reach,patrol?3:2);if(valid)return {x,z};}}
 throw Error('No accessible water site near encounter target');
}
export function distributeEncounters(crates,drones,geo,clear,roofHeight=()=>0){
 const approach=createApproachGuard(geo);
 const cargoTargets=[[-74.010,40.744],[-73.973,40.712],[-74.018,40.704]],patrolTargets=[[-74.019,40.710],[-74.014,40.724],[-74.012,40.739],[-74.008,40.751],[-74.002,40.765],[-73.996,40.779],[-73.986,40.796],[-73.976,40.811],[-73.955,40.815],[-73.938,40.803],[-73.938,40.789],[-73.945,40.775],[-73.951,40.761],[-73.964,40.746],[-73.970,40.731],[-73.973,40.716],[-73.991,40.706],[-74.009,40.700]],cargoSites=[],droneSites=[];
 for(let i=0;i<crates.length;i++)cargoSites.push(findOpenWater(geo(...cargoTargets[i%cargoTargets.length]),clear,cargoSites));
 for(let i=0;i<Math.min(18,drones.length);i++)droneSites.push(findOpenWater(geo(...patrolTargets[i%patrolTargets.length]),(x,z,r)=>approach.allows(x,z,r+5)&&clear(x,z,r),droneSites,true));
 const cityTargets=[[-74.008,40.708],[-74.005,40.716],[-73.991,40.720],[-73.999,40.725],[-74.002,40.742],[-73.988,40.748],[-73.985,40.756],[-73.975,40.758],[-73.980,40.767],[-73.964,40.775],[-73.956,40.789],[-73.948,40.802]];
 for(let i=18;i<drones.length;i++){const p=geo(...cityTargets[(i-18)%cityTargets.length]);if(!approach.allows(p.x,p.z,45))throw Error('City patrol overlaps arrival route');let top=0;for(let j=0;j<16;j++)top=Math.max(top,roofHeight(p.x+Math.cos(j*Math.PI/8)*35,p.z+Math.sin(j*Math.PI/8)*35));top=Math.max(top,roofHeight(p.x,p.z));droneSites.push({...p,altitude:top+18+(i%3)*4,city:true});}
 // Commit only after all candidates pass clearance.
 crates.forEach((c,i)=>{const p=cargoSites[i];c.x=p.x;c.z=p.z;c.mesh.position.set(p.x,1,p.z);});
 drones.forEach((d,i)=>{const p=droneSites[i];d.patrol=patrolProfile(i);d.cityPatrol=!!p.city;d.home.set(p.x,p.altitude??d.patrol.altitude,p.z);d.mesh.position.copy(d.home);d.flightVelocity?.set(0,0,0);});return {cargoSites,droneSites};
}
