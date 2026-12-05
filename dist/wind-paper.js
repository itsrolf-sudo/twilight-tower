// Thin sheets lose lift as a gust passes. Ground friction arrests translation and rotation.
export function stepPaper(p,time,dt,clear){
 const phase=p.seed,wind=Math.sin(time*.72+p.x*.045+p.z*.021)+.58*Math.sin(time*1.43+phase);
 const gust=Math.max(0,wind-.12),air=p.y>p.base+.045;
 const direction=.65+2.05*Math.sin(time*.23+p.z*.014)+.34*Math.sin(time*.87+phase);
 const drag=air?2.6:4.8;
 p.vx+=(Math.cos(direction)*gust*4.6-p.vx*drag)*dt;
 p.vz+=(Math.sin(direction)*gust*4.6-p.vz*drag)*dt;
 const flutter=Math.sin(time*7.2+phase);
 p.vy+=(gust*(8.4+1.7*flutter)/(1+2.4*Math.max(0,p.y-p.base))-6.1-2*p.vy)*dt;
 const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
 if(Math.hypot(x-p.safeX,z-p.safeZ)<.18||clear(x,z)){
  if(Math.hypot(x-p.safeX,z-p.safeZ)>=.18){p.safeX=x;p.safeZ=z;}
  p.x=x;p.z=z;
 }else{// Let a glancing sheet skid along a curb instead of pinning both axes.
  if(clear(x,p.z)){p.safeX=p.x=x;p.vz*=-.22;}
  else if(clear(p.x,z)){p.safeZ=p.z=z;p.vx*=-.22;}
  else{p.vx*=-.28;p.vz*=-.28;}}
 p.spin+=((air?2.8:.5)*gust*flutter-p.spin*(air?1.4:5))*dt;
 p.yaw+=p.spin*dt;
 p.roll+=((air?1.55:.12)*gust*Math.sin(time*5.3+phase)-p.roll)*Math.min(1,dt*5);
 p.pitch+=((air?.65:.09)*gust*flutter-p.pitch)*Math.min(1,dt*6);
 const contact=p.base+p.scale*(.17*Math.abs(Math.sin(p.pitch))+.12*Math.abs(Math.sin(p.roll)));
 p.y+=p.vy*dt;
 if(p.y<=contact){p.y=contact;p.vy=Math.max(0,-.10*p.vy);}
}
