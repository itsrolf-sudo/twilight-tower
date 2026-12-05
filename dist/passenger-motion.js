// Native running-jump contact landmarks in the passenger's 30 Hz clip.
export const passengerJump={start:0,push:2,apex:10,contact:21,end:27,fps:30};
export function passengerTake(source,name,anchor){
 const clip=source.clone();
 clip.name=name;
 const hip=clip.tracks.find(track=>track.name==='Hips.position');
 const first=hip.values.slice(0,3),last=hip.values.slice(-3);
 const localPace=Math.hypot(last[0]-first[0],last[2]-first[2])/clip.duration;
 // Traversal owns world travel. Retain the vertical stride and native rotations.
 for(let i=0;i<hip.values.length;i+=3){
  hip.values[i]=anchor.x;
  hip.values[i+2]=anchor.z;
  if(name==='HumanRunningJump')hip.values[i+1]=first[1];
 }
 return {clip,localPace};
}
