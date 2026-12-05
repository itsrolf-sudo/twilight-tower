import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

export function createLibertyTender(scene,site,berth,wave){
 const yaw=Math.atan2(berth.x-site.x,berth.z-site.z),along=12,side=2.62;
 const mesh=new T.Group();mesh.name='liberty-rescue-tender';mesh.rotation.order='YXZ';
 mesh.position.set(site.x+along*Math.sin(yaw)+side*Math.cos(yaw),0,site.z+along*Math.cos(yaw)-side*Math.sin(yaw));mesh.rotation.y=yaw;
 const finish=(color,roughness,metalness)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const ivory=finish(0xd3d3c9,.42,.36),rubber=finish(0x24262a,.66,.16),graphite=finish(0x51575a,.54,.64),orange=finish(0xff9a1d,.42,.25),cyan=new T.MeshStandardMaterial({color:0xa0faff,emissive:0x14bce9,emissiveIntensity:1.9});
 const batches=new Map(),deckHeight=.45;
 function add(g,m,x,y,z){g.translate(x,y,z);const flat=g.index?g.toNonIndexed():g;if(!batches.has(m))batches.set(m,[]);batches.get(m).push(flat);if(flat!==g)g.dispose();}
 function box(x,y,z,w,h,d,m){add(new T.BoxGeometry(w,h,d),m,x,y,z);}
 function rod(a,b,r,m){const v=b.clone().sub(a),g=new T.CylinderGeometry(r,r,v.length(),8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));add(g,m,...a.clone().lerp(b,.5));}
 const pt=(x,y,z)=>new T.Vector3(x,y,z);
 for(const s of [-1,1]){
  const x=s*1.08;
  add(new T.CapsuleGeometry(.32,2.75,5,24).rotateX(Math.PI/2),ivory,x,.045,0);
  box(x+s*.315,.07,0,.028,.061,2.74,orange);
  for(const z of [-1.12,1.07])add(new T.CylinderGeometry(.336,.336,.17,32).rotateX(Math.PI/2),rubber,x,.045,z);
  box(x+s*.33,.018,0,.055,.15,.86,rubber);box(x+s*.36,.02,0,.011,.034,.66,cyan);
  for(const z of [-1.2,1.24])rod(pt(s*.99,.42,z),pt(s*.99,.65,z*.8),.033,rubber);
  rod(pt(s*.99,.65,-.96),pt(s*.99,.65,.992),.033,rubber);
 }
 box(0,.32,0,2.14,.19,3.0,rubber);
 for(const z of [-.98,0,.98])box(0,.43,z,1.99,.04,.966,graphite);
 for(let j=0;j<28;j++)for(const x of [-.91,.91])box(x,.452,-1.35+j*.1,.11,.004,.016,rubber);
 box(0,.63,1.2,.69,.36,.42,ivory);box(0,.814,1.2,.71,.044,.44,rubber);
 for(const x of [-.244,.244])box(x,.63,1.2,.055,.37,.44,rubber);
 box(0,.62,.984,.23,.032,.012,cyan);
 rod(pt(.77,.45,1.22),pt(.77,1.16,1.22),.033,rubber);box(.77,1.22,1.22,.18,.17,.072,rubber);box(.77,1.22,1.18,.123,.098,.012,cyan);
 for(const [mat,parts] of batches){const part=new T.Mesh(mergeGeometries(parts),mat);part.receiveShadow=true;mesh.add(part);parts.forEach(g=>g.dispose());}
 scene.add(mesh);mesh.userData.deckObstacles=[{x:0,z:1.2,w:.71,d:.44,h:.39}];
 const inverse=new T.Matrix4(),probe=new T.Vector3(),normal=new T.Vector3(),center=new T.Vector3();
 function update(t){const {x,z}=mesh.position;mesh.position.y=wave(x,z,t);mesh.rotation.x=.04*(wave(x+Math.sin(yaw),z+Math.cos(yaw),t)-mesh.position.y);mesh.rotation.z=.04*(wave(x+Math.cos(yaw),z-Math.sin(yaw),t)-mesh.position.y);mesh.updateMatrixWorld(true);inverse.copy(mesh.matrixWorld).invert();normal.set(0,1,0).applyQuaternion(mesh.quaternion);center.set(0,deckHeight,0).applyMatrix4(mesh.matrixWorld);}
 update(0);
 return {mesh,deckHeight,doctorZ:-.22,update,floor(x,z,ceiling){if(Math.abs(x-mesh.position.x)>2||Math.abs(z-mesh.position.z)>2)return null;const y=center.y-(normal.x*(x-center.x)+normal.z*(z-center.z))/normal.y;probe.set(x,y,z).applyMatrix4(inverse);return y<=ceiling&&Math.abs(probe.x)<=1&&Math.abs(probe.z)<=1.46?y:null;},
 blocked(p,r,h){if(Math.abs(p.x-mesh.position.x)>3||Math.abs(p.z-mesh.position.z)>3)return false;probe.copy(p).applyMatrix4(inverse);return mesh.userData.deckObstacles.some(o=>probe.y<deckHeight+o.h&&probe.y+h>deckHeight&&Math.abs(probe.x-o.x)<o.w/2+r&&Math.abs(probe.z-o.z)<o.d/2+r);}};
}
