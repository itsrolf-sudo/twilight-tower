// Layered rifle transient, low-frequency body and short urban reflections.
export class GunshotAudio {
 constructor(){this.context=null;this.noise=null;}
 play({distance=0,pan=0}={}){try{
 const c=this.context??=new AudioContext();if(c.state==='suspended')c.resume();
 if(!this.noise){this.noise=c.createBuffer(1,c.sampleRate*.7,c.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
 const now=c.currentTime,variation=.96+Math.random()*.08;
 const master=c.createGain();master.gain.value=.55/(1+Math.max(0,distance)*.045);const spatial=c.createStereoPanner();spatial.pan.value=Math.max(-1,Math.min(1,pan));master.connect(spatial);spatial.connect(c.destination);
 const burst=(delay,duration,volume,frequency)=>{const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=this.noise;source.playbackRate.value=variation;filter.type='lowpass';filter.frequency.value=frequency;gain.gain.setValueAtTime(volume,now+delay);gain.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);source.connect(filter);filter.connect(gain);gain.connect(master);source.start(now+delay);source.stop(now+delay+duration);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};};
 burst(0,.065,.65,9500);burst(.012,.18,.32,1800);burst(.085,.18,.12,2600);burst(.165,.3,.065,1300);
 const body=c.createOscillator(),gain=c.createGain();body.frequency.setValueAtTime(155*variation,now);body.frequency.exponentialRampToValueAtTime(48,now+.15);gain.gain.setValueAtTime(.35,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.18);body.connect(gain);gain.connect(master);body.start(now);body.stop(now+.18);body.onended=()=>{body.disconnect();gain.disconnect()};setTimeout(()=>{master.disconnect();spatial.disconnect();},750);
 }catch{}}
}
