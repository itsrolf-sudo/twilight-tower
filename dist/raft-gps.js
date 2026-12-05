export function raftGPS(raft,point,large){
 if(!raft?.route?.end)return null;
 const destination=point(raft.route.end.x,raft.route.end.z),marker=[...destination];let offscreen=false;
 if(!large){const dx=marker[0]-256,dy=marker[1]-256,d=Math.hypot(dx,dy);if(d>188){marker[0]=256+dx/d*188;marker[1]=256+dy/d*188;offscreen=true;}}
 return {start:point(raft.x,raft.z),destination,marker,offscreen,traveling:!raft.arrived};
}
export function drawRaftGPS(ctx,gps,large){if(!gps)return;ctx.save();
 if(gps.traveling){ctx.lineCap='round';ctx.strokeStyle='#051c38';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(...gps.start);ctx.lineTo(...gps.destination);ctx.stroke();ctx.strokeStyle='#3298ff';ctx.lineWidth=3;ctx.stroke();}
 const [x,y]=gps.marker;ctx.fillStyle='#1678e8';ctx.strokeStyle='#d9efff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x+4,y);ctx.moveTo(x,y-4);ctx.lineTo(x,y+4);ctx.stroke();
 ctx.font=large?'bold 12px Arial':'bold 14px Arial';ctx.textBaseline='middle';ctx.textAlign=large||x<256?'left':'right';const offset=large||x<256?13:-13;
 const label=gps.traveling?'GPS · ARRIVAL DOCK':'ARRIVAL DOCK · ARRIVED';ctx.strokeStyle='#071019';ctx.lineWidth=4;ctx.strokeText(label,x+offset,y+18);ctx.fillStyle='#78baff';ctx.fillText(label,x+offset,y+18);ctx.restore();}
