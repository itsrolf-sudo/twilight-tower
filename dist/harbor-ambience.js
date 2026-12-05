const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function harborMix(remaining,raftDistance,dockDistance,arrived,intro,dialogue){
 const approach=arrived?1:smooth((85-remaining)/77);
 const journey=intro?1:1-smooth((raftDistance-24)/100);
 const nearDock=1-smooth((dockDistance-12)/65);
 const duck=(intro||dialogue)?.45:1;
 return {wind:.65*journey*(1-.8*approach)*duck,ocean:.8*(journey*(1-.78*approach)+nearDock*approach*.12)*duck,dock:.85*nearDock*approach*duck};
}
export class HarborAmbience{
 constructor(fetcher=(...args)=>globalThis.fetch(...args)){this.fetcher=fetcher;this.layers=[];this.last=-Infinity;this.enabled=false;this.ready=null;}
 prepare(context){
  if(this.ready)return this.ready;
  if(!context)return Promise.resolve();
  this.context=context;
  this.ready=Promise.all(['wind','ocean','dock'].map(async(name)=>{
   const response=await this.fetcher('./assets/harbor-audio/'+name+'.mp3',{signal:globalThis.AbortSignal?.timeout?.(12000)});if(!response.ok)throw Error('Harbor audio unavailable');
   return {name,buffer:await context.decodeAudioData(await response.arrayBuffer())};
  })).then(buffers=>{
   const master=this.master=context.createGain();master.gain.value=0;master.connect(context.destination);
   for(const {name,buffer} of buffers){const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.loop=true;gain.gain.value=0;source.connect(gain);
    let pan=null;if(name==='dock'){pan=context.createStereoPanner();gain.connect(pan);pan.connect(master);}else gain.connect(master);
    source.start();this.layers.push({name,source,gain,pan});
   }
  }).catch(()=>{this.ready=null;}); // Audio failure must not prevent the game starting.
  return this.ready;
 }
 mute(){this.enabled=false;if(this.master){const now=this.context.currentTime;this.master.gain.cancelScheduledValues(now);this.master.gain.setTargetAtTime(0,now,.04);}}
 reset(){this.last=-Infinity;this.mute();}
 update(raft,dock,listener,camera,enabled,intro=false,dialogue=false){
  if(!this.master)return;
  const c=this.context,now=c.currentTime;
  if(!enabled||!raft||!dock){if(this.enabled)this.mute();return;}
  if(!this.enabled){this.enabled=true;this.last=-Infinity;this.master.gain.setTargetAtTime(1,now,.7);}
  if(now-this.last<.1)return;this.last=now;
  const remaining=Math.hypot(raft.route.end.x-raft.mesh.position.x,raft.route.end.z-raft.mesh.position.z);
  const rd=Math.hypot(listener.x-raft.mesh.position.x,listener.y-raft.mesh.position.y,listener.z-raft.mesh.position.z);
  const dx=dock.x-listener.x,dz=dock.z-listener.z,dd=Math.hypot(dx,listener.y-dock.height,dz);
  const levels=harborMix(remaining,rd,dd,raft.arrived,intro,dialogue);
  for(const layer of this.layers){layer.gain.gain.setTargetAtTime(levels[layer.name],now,dialogue||intro?.4:1.5);
   if(layer.pan){const e=camera.matrixWorld.elements;layer.pan.pan.setTargetAtTime(Math.max(-.75,Math.min(.75,(dx*e[0]+dz*e[2])/Math.max(10,dd))),now,.3);}
  }
 }
 dispose(){this.mute();for(const layer of this.layers){layer.source.stop();layer.source.disconnect();layer.gain.disconnect();layer.pan?.disconnect();}this.master?.disconnect();this.layers=[];this.ready=null;this.master=null;}
}
