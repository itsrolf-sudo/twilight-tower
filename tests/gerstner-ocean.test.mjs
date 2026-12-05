import assert from 'node:assert/strict';
import {wave,waves,sampleOcean,gerstnerPoint} from '../dist/ocean-waves.js';
import {setRenderSetting,resetRenderSettings} from '../dist/render-settings.js';
let maxHeight=0,maxNormal=0;
for(const amplitude of [0,1,1.5])for(const wind of [-130,0,92]){
 setRenderSetting('amplitude',amplitude);setRenderSetting('wind',wind);
 for(let i=0;i<800;i++){
  const x=Math.sin(i*1.72)*12000,z=Math.cos(i*.47)*12000,t=i*.071;
  const point=gerstnerPoint(x,z,t),s=sampleOcean(point.x,point.z,t);
  maxHeight=Math.max(maxHeight,Math.abs(s.height-point.height));assert(Math.abs(wave(point.x,point.z,t)-point.height)<.001);
  const e=.002,dx=(wave(point.x+e,point.z,t)-wave(point.x-e,point.z,t))/(2*e),dz=(wave(point.x,point.z+e,t)-wave(point.x,point.z-e,t))/(2*e);
  maxNormal=Math.max(maxNormal,Math.abs(s.normalX/s.normalY+dx),Math.abs(s.normalZ/s.normalY+dz));
  assert(Object.values(s).every(Number.isFinite));assert(Math.abs(s.normalX/s.normalY+dx)<.003);assert(Math.abs(s.normalZ/s.normalY+dz)<.003);
 }
}
resetRenderSettings();assert(waves.reduce((s,w)=>s+w.a*w.q*w.magnitude*1.5,0)<.22);
console.log('PASS Gerstner inverse, shared render/physics surface, finite normals, amplitude/wind limits:',{maxHeight,maxNormal});
