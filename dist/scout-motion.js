// Fixed navigation snapshots rendered continuously, without changing collision positions.
export const SCOUT_STEP=1/30;
export function scoutVisualPosition(out,previous,current,remainder){
 const alpha=Math.max(0,Math.min(1,remainder/SCOUT_STEP));
 return out.copy(previous).lerp(current,alpha);
}
export function scoutGaitSpeed(previous,distance,dt){
 const measured=distance/Math.max(dt,.001);
 return previous+(measured-previous)*(1-Math.exp(-dt*14));
}
