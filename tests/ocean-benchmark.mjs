import {wave} from '../dist/ocean-waves.js';
const oldWaves=[{a:.35,k:.085,s:1.1,x:1,z:.3},{a:.18,k:.18,s:1.5,x:.3,z:1},{a:.09,k:.43,s:2.2,x:-.7,z:.6}];
const old=(x,z,t)=>oldWaves.reduce((v,w)=>v+w.a*Math.sin((x*w.x+z*w.z)*w.k+t*w.s),0);
let checksum=0;function run(fn){const t=performance.now();for(let i=0;i<200000;i++)checksum+=fn(i%1000,(i*7)%2000,i*.0001);return performance.now()-t;}
for(let i=0;i<5;i++){run(old);run(wave);}const before=[],after=[];
for(let i=0;i<15;i++){if(i%2){after.push(run(wave));before.push(run(old));}else{before.push(run(old));after.push(run(wave));}}
before.sort((a,b)=>a-b);after.sort((a,b)=>a-b);
console.log(JSON.stringify({scope:'Node CPU wave sampler only; not GPU/FPS',samplesPerRun:200000,runs:15,legacyMedianMs:before[7],sharedMedianMs:after[7],checksum},null,2));
