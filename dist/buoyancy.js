// Damped suspension at four hull probes, using the exact rendered water height function.
export function updateBuoyancy(v,time,dt,wave){
 dt=Math.max(0,Math.min(dt,.1));
 const f={x:-Math.sin(v.yaw),z:-Math.cos(v.yaw)},r={x:Math.cos(v.yaw),z:-Math.sin(v.yaw)};
 const sample=(forward,side,t)=>wave(v.x+f.x*forward+r.x*side,v.z+f.z*forward+r.z*side,t);
 if(!v.buoyancy)v.buoyancy={y:wave(v.x,v.z,time)+.12,vy:0,pitch:0,vp:0,roll:0,vr:0};
 const b=v.buoyancy,steps=Math.max(1,Math.ceil(dt/(1/120))),h=dt/steps;
 for(let i=0;i<steps;i++){
  const t=time-dt+(i+1)*h,front=sample(1.2,0,t),back=sample(-1.2,0,t),left=sample(0,-.52,t),right=sample(0,.52,t);
  const targetY=(front+back+left+right)/4+.12;
  const targetPitch=Math.atan2(front-back,2.4)+Math.min(Math.abs(v.speed)*.0018,.065);
  const targetRoll=-Math.atan2(right-left,1.04)+(v.roll||0)*.5;
  b.vy+=((targetY-b.y)*42-b.vy*9)*h;b.y+=b.vy*h;
  b.vp+=((targetPitch-b.pitch)*50-b.vp*10)*h;b.pitch+=b.vp*h;
  b.vr+=((targetRoll-b.roll)*45-b.vr*9)*h;b.roll+=b.vr*h;
 }
 v.mesh.position.set(v.x,b.y,v.z);v.mesh.rotation.order='YXZ';v.mesh.rotation.set(b.pitch,v.yaw,b.roll);
}
