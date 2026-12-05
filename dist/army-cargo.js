import {containerGlow} from './container-glow.js';
import {fallbackRoofOccupied} from './ammo-loot.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

const length=6.4,width=2.45,height=2.58,scale=1.12;
export const cargoHeight=height*scale;
export function armyCargoSite(building,cat,inside,occupied,floor){
 const poly=building.tiers?.at(-1)?.p??building.p,roof={...building,p:poly};
 const xs=poly.map(v=>v[0]),zs=poly.map(v=>v[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
 let edge=0,longest=0;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>longest){longest=d;edge=Math.atan2(a[1]-b[1],b[0]-a[0]);}}
 const options=[];
 for(let x=minX+1.4;x<maxX;x+=1)for(let z=minZ+1.4;z<maxZ;z+=1){
  if(Math.hypot(cat.x-x,cat.z-z)<5)continue;
  options.push({x,z,score:(x-cx)**2+(z-cz)**2});
 }
 options.sort((a,b)=>a.score-b.score);
 function fits(x,z,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw);let clear=true;
  for(let i=-4;i<=4&&clear;i++)for(let j=-2;j<=2&&clear;j++){
   const u=i*(length*scale/2+.35)/4,v=j*(width*scale/2+.35)/2,px=x+c*u+s*v,pz=z-s*u+c*v;
   if(!inside(roof,px,pz)||fallbackRoofOccupied(building,inside,px,pz,.42)){clear=false;break;}
   const y=floor(px,pz,cat.y+.28);
   clear=y!=null&&Math.abs(y-cat.y)<.18&&!occupied(px,pz,.58,cat.y,cargoHeight);
  }
  return clear;
 }
 for(const {x,z} of options)for(const yaw of [edge,edge+Math.PI/2]){
  if(!fits(x,z,yaw))continue;
  // Put the rear unit farther from the arrival companion, with a clear aisle.
  const side=Math.sin(yaw)*(x-cat.x)+Math.cos(yaw)*(z-cat.z)>=0?1:-1;
  for(const sign of [side,-side])for(const stagger of [0,1.4,-1.4]){
   const offset=sign*(width*scale+1.35);
   const rx=x+Math.sin(yaw)*offset+Math.cos(yaw)*stagger;
   const rz=z+Math.cos(yaw)*offset-Math.sin(yaw)*stagger;
   if(Math.hypot(rx-cat.x,rz-cat.z)>=5&&fits(rx,rz,yaw))
    return {x,z,y:cat.y,yaw,rear:{x:rx,z:rz,y:cat.y,yaw}};
  }
 }
 return null;
}
export function cargoContains(site,x,z,r,y,h){
 if(site?.rear&&cargoContains(site.rear,x,z,r,y,h))return true;
 if(!site||y>=site.y+cargoHeight-.015||y+h<site.y)return false;
 const dx=x-site.x,dz=z-site.z;if(Math.abs(dx)>4.4+r||Math.abs(dz)>4.4+r)return false;
 const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
 return Math.abs(c*dx-s*dz)<length*scale/2+r&&Math.abs(s*dx+c*dz)<width*scale/2+r;
}
export function createArmyCargo(site){
 const root=new T.Group();root.name='US ARMY rooftop shipping container';root.position.set(site.x,site.y,site.z);root.rotation.y=site.yaw;
 const buckets=new Map(),loader=new T.TextureLoader();
 function finish(color,metalness,roughness){return new T.MeshStandardMaterial({color,metalness,roughness});}
 function skin(name){const tex=loader.load('./assets/army-cargo/'+name+'.webp');tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return new T.MeshStandardMaterial({map:tex,metalness:.34,roughness:.64});}
 const side=skin('side'),door=skin('doors'),olive=finish(0x444639,.36,.7),rail=finish(0x393a30,.58,.55),hardware=finish(0x57584a,.75,.47);
 const glow=containerGlow(0xff952d);
 const marker=finish(0x98571c,.18,.38);marker.emissive.setHex(0xff951f);
 root.userData.updateLights=time=>{
  const phase=.5-.5*Math.cos(time*(2*Math.PI/3.2));
  const pulse=phase*phase*(3-2*phase);
  marker.emissiveIntensity=.80+3.80*pulse;glow.power.value=.32+1.88*pulse;
 };
 root.userData.updateLights(0);
 function part(mat,g,x,y,z,angle=0){g.rotateY(angle);g.translate(x,y,z);if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(g);}
 function box(mat,x,y,z,w,h,d){part(mat,new T.BoxGeometry(w,h,d),x,y,z);}
 box(olive,0,height/2,0,length-.12,height-.10,width-.14);
 for(const sign of [-1,1]){
  const g=new T.PlaneGeometry(length-.2,height-.32,116,1),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){const phase=i%117%4;pos.setZ(i,phase===1||phase===2?.032:0);}
  g.computeVertexNormals();part(side,g,0,height/2,sign*(width/2-.048),sign>0?0:Math.PI);
  part(door,new T.PlaneGeometry(width-.14,height-.22),sign*(length/2-.045),height/2,0,sign*Math.PI/2);
  for(const y of [.105,height-.105])box(rail,0,y,sign*(width/2-.065),length,.21,.13);
  box(marker,sign*(length/2+.004),height-.095,0,.018,.041,.44);
  glow.patch(sign*(length/2+.02),height-.095,0,1.12,.53,sign*Math.PI/2,.58);
  for(const z of [-.58,.58]){
   part(hardware,new T.CylinderGeometry(.026,.026,height-.46,8),sign*(length/2-.014),height/2,z);
   box(hardware,sign*(length/2-.012),.71,z+.10,.045,.045,.27);
   for(const y of [.33,1.25,2.20])box(rail,sign*(length/2-.009),y,z,.065,.085,.14);
   for(const y of [.53,1.97])box(hardware,sign*(length/2-.02),y,Math.sign(z)*1.01,.065,.105,.23);
  }
  for(const x of [-1,1]){
   box(rail,x*(length/2-.09),height/2,sign*(width/2-.09),.18,height,.18);
   for(const y of [.14,height-.14])box(rail,x*(length/2-.12),y,sign*(width/2-.08),.25,.26,.21);
   for(const y of [.34,height-.34]){
    const stripe=new T.BoxGeometry(.15,.042,.014);stripe.rotateZ(x*sign*.76);
    part(marker,stripe,x*(length/2-.09),y,sign*(width/2+.005));
   }
   for(const y of [.18,height-.18]){
    const mx=x*(length/2-.23),sideYaw=sign>0?0:Math.PI;
    glow.patch(mx,y,sign*(width/2+.05),.83,.48,sideYaw,.53);
    if(y<1)glow.patch(mx,.026,sign*(width/2+.18),.97,.82,sideYaw,.31,true);
   }
   for(const y of [.18,height-.18])box(marker,x*(length/2-.23),y,sign*(width/2+.033),.13,.045,.018);
  }
 }
 for(let i=-12;i<=12;i++)box(rail,i*.239,height-.032,0,.056,.06,width-.24);
 const dx=site.rear.x-site.x,dz=site.rear.z-site.z,c=Math.cos(site.yaw),s=Math.sin(site.yaw);
 const first=new T.Matrix4().makeScale(scale,scale,scale);
 const matrices=[first,first.clone().setPosition(c*dx-s*dz,0,s*dx+c*dz)];
 for(const [mat,parts] of buckets){
  const merged=mergeGeometries(parts),mesh=new T.InstancedMesh(merged,mat,2);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=mesh.receiveShadow=true;
  root.add(mesh);parts.forEach(g=>g.dispose());
 }
 glow.finish(root,matrices);
 return root;
}
