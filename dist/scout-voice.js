export function createScoutVoice(makeAudio=url=>new Audio(url),random=Math.random){
 const clips=[1,2,3].map(i=>{const a=makeAudio('./assets/scout-voices/voice-'+i+'.mp3');a.preload='auto';return a;});let cooldown=0,speaker=null,current=null;const touching=new Set();
 return {reset(){for(const a of clips){a.pause();a.currentTime=0;}cooldown=0;speaker=current=null;touching.clear();},
 update(dt,actors,bumps,player,enabled){cooldown=Math.max(0,cooldown-dt);
 for(const id of touching){const a=actors.find(a=>a.id===id);if(!a||a.dead||a.p.distanceTo(player)>1.2)touching.delete(id);}
 if(!enabled||speaker?.dead){current?.pause();current=null;speaker=null;}
 for(const id of bumps??[]){const a=actors.find(a=>a.id===id);if(a?.authoredPassenger)continue;if(a&&!a.dead&&!touching.has(id)&&enabled&&!cooldown&&(!current||current.paused)){speaker=a;current=clips[Math.min(2,Math.floor(random()*3))];current.currentTime=0;current.volume=.85;current.play().catch(()=>{});cooldown=12;}touching.add(id);}bumps?.clear();
 if(current&&speaker)current.volume=.85*Math.max(0,1-speaker.p.distanceTo(player)/22);
 }};
}
