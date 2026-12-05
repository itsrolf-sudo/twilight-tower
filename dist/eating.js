export const EATING_DURATION=2.8;
export function eatingPose(progress){
 const smooth=(a,b,t)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
 const weight=smooth(0,.18,progress)*(1-smooth(.80,1,progress));
 return {weight,bite:Math.sin(progress*Math.PI*10)*.012*weight};
}
export function createEatingAction({pose,heal,sound}){
 let elapsed=null,nextBite=0,drinking=false;const bites=[.7,1.35,1.95];
 function cancel(){elapsed=null;nextBite=0;pose(null);sound.stop();}
 return {get active(){return elapsed!==null;},cancel,
  start(kind='food'){if(elapsed!==null)return false;drinking=kind==='water';elapsed=0;nextBite=0;pose(0);sound.unlock();return true;},
  update(dt,{running=true,valid=true,audible=true}={}){
   if(elapsed===null)return;if(!valid){cancel();return;}if(!running){sound.stop();return;}
   if(!audible)sound.stop();const duration=drinking?4.1:EATING_DURATION;elapsed=Math.min(duration,elapsed+Math.max(0,dt));pose(elapsed/duration);
   while(!drinking&&nextBite<bites.length&&elapsed>=bites[nextBite]){if(audible)sound.bite(nextBite);nextBite++;}
   if(elapsed>=duration){cancel();heal();}
  }
 };
}
// Reused, quiet produce-crunch buffer with a softer chewing layer; no downloads.
export class EatingAudio{
 constructor(AudioContextClass=globalThis.AudioContext??globalThis.webkitAudioContext){this.AudioContextClass=AudioContextClass;this.context=null;this.sources=new Set();}
 unlock(){try{if(!this.context&&this.AudioContextClass){const c=this.context=new this.AudioContextClass(),b=this.buffer=c.createBuffer(1,Math.ceil(c.sampleRate*.24),c.sampleRate),data=b.getChannelData(0);let seed=1977,last=0;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;last=last*.55+noise*.45;const t=i/c.sampleRate;data[i]=(noise*.45+last*.55)*Math.exp(-t*19)*(.6+.4*Math.sin(t*930)**2);}}this.context?.resume()?.catch(()=>{});}catch{}}
 bite(index){const c=this.context;if(!c||c.state==='closed')return;this.stop();
  for(const [delay,volume,rate]of[[0,.18,1+index*.045],[.095,.065,.65]]){const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=this.buffer;source.playbackRate.value=rate;filter.type='bandpass';filter.frequency.value=delay?650:1700;filter.Q.value=.65;gain.gain.value=volume;source.connect(filter);filter.connect(gain);gain.connect(c.destination);this.sources.add(source);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();this.sources.delete(source);};source.start(c.currentTime+delay);}
 }
 stop(){for(const s of this.sources){try{s.stop();}catch{} }this.sources.clear();}
 dispose(){this.stop();this.context?.close();this.context=null;}
}
