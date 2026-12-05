import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {facadeEdges} from './facade-layout.js';
import {buildingIntersection} from './shot-intersections.js';
export function bridgeConnections(buildings){const result=[],neighborCache=new Map();
 const neighbors=a=>{if(!neighborCache.has(a))neighborCache.set(a,buildings.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<260+Math.max(b.w||0,b.d||0)));return neighborCache.get(a);};
 const targets=[-650,0,650].flatMap(x=>[-380,200,850,1500,2250,3000,3600,4200].map(z=>[x,z]));
 // Keep the existing network first, then populate occupied sectors city-wide.
 const sectors=new Map();for(const b of buildings){if(!b.p||b.landmark||b.h<36)continue;const x=Math.floor(b.x/280),z=Math.floor(b.z/280);sectors.set(x+','+z,[x*280+140,z*280+140]);}
 const sectorOrder=p=>{const n=Math.sin(p[0]*.0129898+p[1]*.078233)*43758.5453;return n-Math.floor(n);};
 targets.push(...[...sectors.values()].sort((a,b)=>sectorOrder(a)-sectorOrder(b)));
 // Preserve the first 96 links, then fill northern sectors before moving south.
 const northFirst=[...sectors.values()].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 for(const [phase,list] of [targets,northFirst].entries())for(const [targetX,targetZ] of list){if(result.length>=(phase===0?96:192))break;let best=null;
  for(const a of buildings.filter(a=>Math.hypot(a.x-targetX,a.z-targetZ)<500).sort((a,b)=>Math.hypot(a.x-targetX,a.z-targetZ)-Math.hypot(b.x-targetX,b.z-targetZ))){if(result.some(r=>r.a===a||r.b===a)||a.traversalMesh||!a.p||a.h<36||Math.hypot(a.x-targetX,a.z-targetZ)>500)continue;
   for(const e of facadeEdges(a)){if(e.length<9)continue;const origin=new T.Vector3((e.a[0]+e.c[0])/2+e.nx*.1,25,(e.a[1]+e.c[1])/2+e.nz*.1),direction=new T.Vector3(e.nx,0,e.nz);let hit=null,distance=160;
    for(const b of neighbors(a)){if(a===b||b.h<31)continue;const d=buildingIntersection(origin,direction,b,distance);if(d!==null){distance=d;hit=b;}}
    if(!hit||hit.traversalMesh||Math.abs(a.h-hit.h)>Math.min(4,distance*.065)||distance<10||result.some(r=>r.a===a||r.b===a||r.a===hit||r.b===hit))continue;
    // Both rails must terminate on the same destination facade, not miss a corner.
    let valid=true;for(const side of[-2.5,2.5]){const o=origin.clone().add(new T.Vector3(-direction.z*side,0,direction.x*side));const d=buildingIntersection(o,direction,hit,160);if(d===null||Math.abs(d-distance)>.6)valid=false;}if(!valid)continue;
    for(const r of result){const vx=r.end.x-r.start.x,vz=r.end.z-r.start.z,ll=vx*vx+vz*vz;for(let t=0;t<=distance;t+=2){const x=origin.x+direction.x*t,z=origin.z+direction.z*t,u=Math.max(0,Math.min(1,((x-r.start.x)*vx+(z-r.start.z)*vz)/ll));if(Math.hypot(x-r.start.x-u*vx,z-r.start.z-u*vz)<8&&Math.abs(a.h-4-(r.start.y+(r.end.y-r.start.y)*u))<10)valid=false;}}if(!valid)continue;
    // Reject spans whose walking volume clips a third building at roof level.
    const slope=(hit.h-a.h)/(distance+3.6),travel=new T.Vector3(direction.x,slope,direction.z).normalize();
    for(const side of[-3.7,0,3.7])for(const height of[.3,3.8]){const probe=origin.clone().add(new T.Vector3(-direction.z*side,0,direction.x*side));probe.y=a.h-4+height;for(const other of neighbors(a)){if(other===a||other===hit)continue;if(buildingIntersection(probe,travel,other,distance)!==null){valid=false;break;}}}if(!valid)continue;
    const score=Math.hypot(origin.x-targetX,origin.z-targetZ)+distance*.4;if(!best||score<best.score)best={a,b:hit,start:origin.clone().addScaledVector(direction,-1.8),end:origin.clone().addScaledVector(direction,distance+1.8),score};
   }
  }if(best){best.start.y=best.a.h-4+.12;best.end.y=best.b.h-4+.12;result.push(best);}
 }return result;
}
export const bridgeSurfaces=[];
const bridgeCells=new Map();let indexedCount=-1;
function nearbyBridges(x,z,r=0){
 if(indexedCount!==bridgeSurfaces.length){bridgeCells.clear();indexedCount=bridgeSurfaces.length;for(const b of bridgeSurfaces){const ex=b.start.x+b.dx*b.length,ez=b.start.z+b.dz*b.length;for(let i=Math.floor((Math.min(b.start.x,ex)-4)/64);i<=Math.floor((Math.max(b.start.x,ex)+4)/64);i++)for(let j=Math.floor((Math.min(b.start.z,ez)-4)/64);j<=Math.floor((Math.max(b.start.z,ez)+4)/64);j++){const k=i+','+j;if(!bridgeCells.has(k))bridgeCells.set(k,[]);bridgeCells.get(k).push(b);}}}
 // Normal character radii fit the expanded cells; retain exact behavior for larger probes.
 return r>1.4?bridgeSurfaces:(bridgeCells.get(Math.floor(x/64)+','+Math.floor(z/64))||[]);
}
function coordinates(b,x,z){const dx=x-b.start.x,dz=z-b.start.z;return {along:dx*b.dx+dz*b.dz,side:-dx*b.dz+dz*b.dx};}
export function bridgeFloor(x,z,ceiling){let y=null;for(const b of nearbyBridges(x,z)){const p=coordinates(b,x,z);if(p.along< -1||p.along>b.length+1||Math.abs(p.side)>2.4)continue;const deck=b.y+(b.slope||0)*p.along;for(const top of[deck,deck+4.3])if(top<=ceiling&&(y===null||top>y))y=top;}return y;}
export function bridgeBlocked(x,y,z,r,height){for(const b of nearbyBridges(x,z,r)){const p=coordinates(b,x,z);if(p.along<0||p.along>b.length)continue;const deck=b.y+(b.slope||0)*p.along;if(y<deck+4.2&&y+height>deck+.1&&Math.abs(p.side)>2.15-r&&Math.abs(p.side)<2.6+r)return true;}return false;}
export function bridgeCeiling(x,y,z){for(const b of nearbyBridges(x,z)){const p=coordinates(b,x,z);const deck=b.y+(b.slope||0)*p.along;if(p.along>=0&&p.along<=b.length&&Math.abs(p.side)<2.4&&y<deck+4.05&&y>deck-.1)return deck+4.05;}return null;}
export function addSkybridges(scene,buildings,connections=bridgeConnections(buildings)){bridgeSurfaces.length=0;indexedCount=-1;const group=new T.Group();group.name='facade-anchored-bridges';const metal=new T.MeshStandardMaterial({color:0x414951,metalness:.72,roughness:.56}),dark=new T.MeshStandardMaterial({color:0x252e34,roughness:.76,metalness:.4}),light=new T.MeshStandardMaterial({color:0x79eeff,emissive:0x12dfff,emissiveIntensity:0}),glass=new T.MeshPhysicalMaterial({color:0x9eafb6,roughness:.25,metalness:.05,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide});
 const pink=new T.MeshStandardMaterial({color:0xff8bd5,emissive:0xff168f,emissiveIntensity:0,roughness:.4});
 for(const c of connections){const delta=c.end.clone().sub(c.start),span=Math.hypot(delta.x,delta.z),slope=delta.y/span,g=new T.Group();g.position.copy(c.start);g.rotation.y=-Math.atan2(delta.z,delta.x);group.add(g);bridgeSurfaces.push({start:c.start.clone(),length:span,dx:delta.x/span,dz:delta.z/span,y:c.start.y,slope});
 const box=(w,h,d,x,y,z,mat=metal)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);g.add(mesh);return mesh;};
 const rod=(a,b,r=.1)=>{const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),6),metal);o.position.copy(new T.Vector3(...a).addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(o);};
 box(span+2,.5,5,span/2,-.25,0,dark);box(span, .25,5,span/2,4.175,0,metal);
 const bays=Math.ceil(span/4),pitch=span/bays;
 for(const side of[-1,1]){const z=side*2.4;for(const y of[.18,3.95])box(span,.28,.26,span/2,y,z);box(span,.05,.06,span/2,3.82,side*2.1,side===1?pink:light);box(span,.07,.09,span/2,.12,side*1.92,side===1?pink:light);box(span,.08,.08,span/2,1.1,side*2.12);rod([0,4.5,side*1.7],[span,4.5,side*1.7],.07);
 const panel=new T.Mesh(new T.PlaneGeometry(span,3.5),glass);panel.position.set(span/2,2,z);g.add(panel);
 for(let i=0;i<=bays;i++){const x=i*pitch;box(.22,4,.3,x,2,z);box(.48,.42,.38,x,.25,z);box(.48,.42,.38,x,3.8,z);if(i<bays)rod([x,i%2?3.7:.4,z+.12*side],[x+pitch,i%2?.4:3.7,z+.12*side],.12);}}
 for(let i=0;i<bays;i++){const x=(i+.5)*pitch;box(1.1,.08,.35,x,3.94,0,light);box(.06,.025,4.2,x,.02,0);if(i%3===0){box(1.6,.65,1.3,x,4.6,0,dark);for(let j=0;j<6;j++)box(1.4,.05,.08,x,4.4+j*.08,.68);}}
 // Open roof-access portals retain a clear central walking path.
 for(const x of[0,span]){for(const side of[-1,1]){box(1.5,7,1.2,x,2,side*3);box(.12,5,.14,x+(x===0?.78:-.78),2,side*2.7,light);box(.4,2,.8,x,5.8,side*3,dark);rod([x,6.8,side*3],[x,8.5,side*3],.045);for(let k=0;k<9;k++)box(.1,.08,.8,x+(x===0?.8:-.8),1+k*.24,side*3);rod([x,0,side*2.6],[x+(x===0?3:-3),-.9,side*2.6],.18);}box(2,.5,7,x,5.1,0);}
 // Batch only within each span, retaining per-bridge frustum culling.
 const buckets=new Map();for(const o of[...g.children]){o.updateMatrix();const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix);const position=geo.attributes.position;for(let i=0;i<position.count;i++)position.setY(i,position.getY(i)+slope*position.getX(i));geo.computeVertexNormals();if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(geo);g.remove(o);o.geometry.dispose();}for(const[mat,geos]of buckets){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.castShadow=mat===metal||mat===dark;mesh.receiveShadow=true;g.add(mesh);geos.forEach(x=>x.dispose());}

 const far=new T.Group(),farParts=new Map();
 function simple(w,h,d,x,y,z,mat=metal){const geo=new T.BoxGeometry(w,h,d).toNonIndexed();geo.translate(x,y,z);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+slope*pos.getX(i));geo.computeVertexNormals();if(!farParts.has(mat))farParts.set(mat,[]);farParts.get(mat).push(geo);}
 simple(span+2,.5,5,span/2,-.25,0);simple(span,.25,5,span/2,4.175,0);
 for(const side of[-1,1]){const neon=side<0?light:pink;simple(span,.12,.12,span/2,3.82,side*2.1,neon);simple(span,.1,.12,span/2,.12,side*1.92,neon);for(let i=0;i<=bays;i+=2)simple(.22,4,.3,i*pitch,2,side*2.4);for(const x of[0,span])simple(1.5,7,1.2,x,2,side*3);}
 for(const[mat,parts]of farParts){far.add(new T.Mesh(mergeGeometries(parts,false),mat));parts.forEach(p=>p.dispose());}
 const lod=new T.LOD();lod.position.copy(g.position);lod.quaternion.copy(g.quaternion);g.position.set(0,0,0);g.quaternion.identity();group.remove(g);lod.addLevel(g,0);lod.addLevel(far,650,.15);group.add(lod);
 }scene.add(group);return group;
}
