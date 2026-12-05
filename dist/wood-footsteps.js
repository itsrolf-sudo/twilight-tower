// Shared noise buffer; brief surface-specific heel/toe transients, never a loop.
const profiles={
 metal:{noise:[[0,.31,.033,1750],[.037,.12,.048,2650]],body:[[128,.16,.14],[364,.064,.105],[812,.025,.067]]},
 wood:{noise:[[0,.4,.055,850],[.045,.17,.045,1800]],body:[[105,.18,.18],[230,.075,.11],[470,.035,.07]]},
 roof:{noise:[[0,.3,.032,1250],[.035,.19,.075,3200]],body:[[76,.16,.085],[155,.055,.055],[310,.018,.035]]}
};
export class WoodFootsteps {
 start(){try{this.context??=new AudioContext();const c=this.context;if(c.state==='suspended')c.resume();if(!this.noise){this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;this.master=c.createGain();this.master.connect(c.destination);}}catch{}}
 enabled(value){if(this.master)this.master.gain.setTargetAtTime(value?.6:0,this.context.currentTime,.012);}
 play(sprint=false,surface='wood'){this.start();const c=this.context;if(!c||!this.noise)return;const t=c.currentTime,variation=.88+Math.random()*.24,force=sprint?1:.72,profile=profiles[surface]??profiles.wood;
  for(const[delay,level,duration,frequency]of profile.noise){const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();src.buffer=this.noise;src.playbackRate.value=variation;filter.type='lowpass';filter.frequency.value=frequency*variation;gain.gain.setValueAtTime(level*force,t+delay);gain.gain.exponentialRampToValueAtTime(.0001,t+delay+duration);src.connect(filter);filter.connect(gain);gain.connect(this.master);src.start(t+delay,Math.random()*.4);src.stop(t+delay+duration);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};}
  for(const[f,level,tail]of profile.body){const osc=c.createOscillator(),gain=c.createGain();osc.frequency.setValueAtTime(f*variation,t);osc.frequency.exponentialRampToValueAtTime(f*variation*.88,t+tail);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level*force,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+tail);osc.connect(gain);gain.connect(this.master);osc.start(t);osc.stop(t+tail);osc.onended=()=>{osc.disconnect();gain.disconnect();};}
 }
}
export function advanceWoodStride(distance,travel,grounded,sprint){if(!grounded)return{distance:0,step:false};const stride=sprint?2.3:1.8,total=distance+travel;return{distance:total%stride,step:total>=stride};}

// Match contact height as well as footprint: a bridge can pass above another roof.
export function footstepSurface(pos,floor,plank,docks,allowed=true){
 if(!allowed||floor==null||Math.abs(pos.y-floor)>.18)return null;
 if(plank!=null&&Math.abs(pos.y-plank)<.18)return 'metal';
 for(const d of docks)if(Math.abs(pos.x-d.x)<d.w/2&&Math.abs(pos.z-d.z)<d.d/2&&Math.abs(pos.y-(d.height??3))<.18)return 'wood';
 return 'roof';
}
