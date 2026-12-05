import {WEAPON} from './survival-rules.js';
export function advanceReload(remaining,dt){return Math.max(0,remaining-Math.max(0,dt));}

function ease(t,a,b){
 const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return x*x*(3-2*x);
}
export const magazineReleasePhase=.42;
export const reloadCues=[.24,.65,.86];
export function reloadMotion(remaining){
 const t=1-remaining/WEAPON.reload;
 return {
  tilt:ease(t,0,.2)*(1-ease(t,.88,1)),
  reach:ease(t,.06,.24)*(1-ease(t,.68,.79)),
  withdraw:ease(t,.24,.42)*(1-ease(t,.47,.65)),
  exchanged:t>=magazineReleasePhase&&t<.47,
  bolt:ease(t,.68,.78)*(1-ease(t,.87,.98)),
  rack:ease(t,.78,.85)*(1-ease(t,.86,.90))
 };
}

// Short mechanical foley samples are synthesized once per audio context.
let context;
const clips=[];
const layers=[
 [[0,.026,2200,.28],[.016,.105,790,.13]],
 [[0,.065,480,.34],[.013,.028,1850,.32],[.033,.045,980,.12]],
 [[0,.036,1450,.22],[.025,.023,3200,.27],[.043,.058,840,.15]]
];
export function reloadClick(stage){
 try{
  context??=new AudioContext();
  if(context.state==='suspended')context.resume().catch(()=>{});
  if(!clips[stage]){
   const hz=context.sampleRate,buffer=context.createBuffer(1,Math.ceil(hz*.17),hz);
   const data=buffer.getChannelData(0);
   for(const [delay,duration,frequency,level] of layers[stage]){
    let low=0;
    const offset=Math.round(delay*hz),alpha=1-Math.exp(-2*Math.PI*frequency/hz);
    for(let i=0;i<duration*hz;i++){
     const t=i/hz;low+=alpha*(Math.random()*2-1-low);
     const env=Math.min(1,t/.0015)*Math.exp(-6*t/duration);
     data[offset+i]+=level*env*(low+.3*Math.sin(2*Math.PI*frequency*.31*t));
    }
   }
   clips[stage]=buffer;
  }
  const source=context.createBufferSource();
  source.buffer=clips[stage];source.connect(context.destination);
  source.onended=()=>source.disconnect();source.start();
 }catch{}
}
