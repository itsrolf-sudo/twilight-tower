export function npcBlocks(from,to,center,r=.36,height=1.75){
 if(to.y>=center.y+1.8||to.y+height<=center.y+.05)return false;
 const dx=to.x-from.x,dz=to.z-from.z,length=dx*dx+dz*dz,t=length?Math.max(0,Math.min(1,((center.x-from.x)*dx+(center.z-from.z)*dz)/length)):0;
 const near=Math.hypot(from.x+t*dx-center.x,from.z+t*dz-center.z),old=Math.hypot(from.x-center.x,from.z-center.z),next=Math.hypot(to.x-center.x,to.z-center.z);
 // Permit separation if an existing contact is already within the capsule.
 return near<r+.42&&!(old<r+.42&&next>old+.00001);
}
