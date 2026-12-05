// Enable the optional depth/film path only after measured spare GPU headroom.
// Unsupported timer-query devices stay on the proven direct path unless opted in.
export function createRenderBudget(){
 let enabled=false,good=0,slow=0,cooldown=0;
 return {update(dt,gpu,quality,mode='auto'){
  if(mode==='off'||quality==='low'){enabled=false;good=slow=0;return false;}
  if(mode==='on')return true;
  cooldown=Math.max(0,cooldown-Math.min(Math.max(dt,0),.25));
  const cost=gpu?.results?.scene;
  if(!gpu?.supported||!cost||cost.samples<4){enabled=false;return false;}
  const total=cost.lastMs+(gpu.results.reflection?.lastMs??0)+(gpu.results.localShadows?.lastMs??0);
  slow=enabled&&(total>15||dt>.020)?slow+1:0;
  if(enabled&&(total>17||dt>.035||slow>=8)){enabled=false;cooldown=12;good=slow=0;}
  if(!enabled&&!cooldown){good=total<10&&dt<.0185?good+1:0;if(good>=180){enabled=true;good=0;}}
  return enabled;
 },get active(){return enabled;}};
}
