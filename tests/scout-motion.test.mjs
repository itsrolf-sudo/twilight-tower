import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {SCOUT_STEP,scoutVisualPosition,scoutGaitSpeed} from '../dist/scout-motion.js';
for(const fps of [30,60,144]){
 const p=new T.Vector3(),previous=p.clone(),visual=p.clone();let remainder=0,gait=0,lo=Infinity,hi=0;
 for(let frame=0;frame<fps*5;frame++){
  const old=visual.x;remainder+=1/fps;
  while(remainder>=SCOUT_STEP){previous.copy(p);p.x+=8.5*SCOUT_STEP;remainder-=SCOUT_STEP;}
  scoutVisualPosition(visual,previous,p,remainder);
  gait=scoutGaitSpeed(gait,Math.abs(visual.x-old),1/fps);
  if(frame>fps){lo=Math.min(lo,(visual.x-old)*fps);hi=Math.max(hi,(visual.x-old)*fps);}
 }
 assert(hi-lo<1e-8,`${fps} Hz visible velocity must not pulse`);
 assert(Math.abs(gait-8.5)<1e-6);assert(visual.x<=p.x&&visual.x>=previous.x);
 for(let i=0;i<fps;i++)gait=scoutGaitSpeed(gait,0,1/fps);
 assert(gait<.001,'stopped scouts settle into idle');
}
console.log('PASS continuous scout motion and stable stride cadence at 30/60/144 Hz; no extrapolation; stop recovery');
