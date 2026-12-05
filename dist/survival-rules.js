export const WEAPON=Object.freeze({capacity:24,initial:12,interval:.14,reload:1.5,range:220,hitsToKill:3});
export const bulletDamage=100/WEAPON.hitsToKill;
export function inventory(){return {ammo:WEAPON.initial,reserve:0,water:0,hydration:100,hp:100,hits:0,dead:false,shotIDs:new Set()};}
export function bulletHit(actor,id){if(actor.dead||actor.shotIDs.has(id))return false;actor.shotIDs.add(id);actor.hits++;actor.hp=Math.max(0,actor.hp-bulletDamage);if(actor.hp<1e-6){actor.hp=0;actor.dead=true;}return true;}
export function spendRound(actor){if(actor.dead||actor.ammo<=0)return false;actor.ammo--;return true;}
export function reloadRounds(actor){const n=Math.min(WEAPON.capacity-actor.ammo,actor.reserve);actor.ammo+=n;actor.reserve-=n;return n;}
export function claimSupply(item,actor,kind){if(actor.dead||item.collected)return false;item.collected=true;if(item.mesh)item.mesh.visible=false;if(kind==='ammo')actor.reserve+=item.rounds??48;else actor.water++;return true;}
export function lootBody(body,recipient){if(!body.dead||recipient.dead)return {ammo:0,water:0};const ammo=body.ammo+body.reserve,water=body.water;recipient.reserve+=ammo;recipient.water+=water;body.ammo=body.reserve=body.water=0;return {ammo,water};}

// Preserve bullet IDs so delayed duplicate hits cannot damage a healed player twice.
export function eatGreenhouseFood(actor){if(actor.dead||actor.hp<=0||actor.hp>=100)return false;actor.hp=100;actor.hits=0;return true;}
