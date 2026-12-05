import * as T from './vendor/three.module.js';
// Camera-relative bearing: front=0, right=PI/2, rear=PI.
export function damageBearing(dx,dz,fx,fz){return Math.atan2(dx*(-fz)+dz*fx,dx*fx+dz*fz);}
export function createDamageDirections(parent){
 const forward=new T.Vector3();let next=0;
 const slots=Array.from({length:6},()=>{const el=document.createElement('div');el.className='damage-direction';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 200 200"><path d="M 64 24 A 84 84 0 0 1 136 24"/><path class="hit-tip" d="M 94 12 L 100 5 L 106 12"/></svg>';parent.appendChild(el);return{el,source:new T.Vector3(),life:0};});
 return{hit(source){const slot=slots[next++%slots.length];slot.source.copy(source);slot.life=1.25;},clear(){for(const s of slots){s.life=0;s.el.style.opacity=0;}},update(dt,camera,player,visible){camera.getWorldDirection(forward);for(const s of slots){s.life=Math.max(0,s.life-dt);if(!visible||s.life===0){s.el.style.opacity=0;continue;}const angle=damageBearing(s.source.x-player.x,s.source.z-player.z,forward.x,forward.z);s.el.style.transform=`translate(-50%,-50%) rotate(${angle}rad)`;s.el.style.opacity=Math.min(1,s.life/.65);}}};
}
