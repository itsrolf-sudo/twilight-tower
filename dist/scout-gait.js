import * as T from './vendor/three.module.js';
// Derive authored travel speed from the low (stance) part of each foot cycle.
// Sample once per shared clip, after removing horizontal root translation.
export function measureGait(model,source,fallback){
 const clip=source.clone();for(const t of clip.tracks)if(/(Hips|Armature)\.position$/.test(t.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2];}
 model.updateMatrixWorld(true);const scale=1.86/new T.Box3().setFromObject(model,true).getSize(new T.Vector3()).y;
 const feet=['LeftFoot','RightFoot'].map(n=>model.getObjectByName(n)).filter(Boolean);if(feet.length!==2)return fallback;
 const mixer=new T.AnimationMixer(model),action=mixer.clipAction(clip);action.play();const samples=[[],[]],steps=120,dt=clip.duration/steps;
 for(let i=0;i<steps;i++){mixer.setTime(i*dt);model.updateMatrixWorld(true);feet.forEach((f,j)=>samples[j].push(f.getWorldPosition(new T.Vector3())));}
 mixer.stopAllAction();mixer.uncacheRoot(model);const speeds=[];
 for(const list of samples){const lo=Math.min(...list.map(p=>p.y)),hi=Math.max(...list.map(p=>p.y));for(let i=1;i<list.length;i++){const a=list[i-1],b=list[i];if(Math.max(a.y,b.y)<lo+(hi-lo)*.3){const speed=Math.hypot(b.x-a.x,b.z-a.z)*scale/dt;if(speed>.25&&speed<12)speeds.push(speed);}}}
 speeds.sort((a,b)=>a-b);return speeds.length>5?T.MathUtils.clamp(speeds[Math.floor(speeds.length/2)],.5,8):fallback;
}
