import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
const mat=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export function createCrownPantry(room,deck){
 function map(name,color=false){
  if(typeof document==='undefined')return null;
  const t=new T.TextureLoader().load('./assets/crown/'+name);if(color)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
 }
 const dew=map('jug-dew.webp');if(dew)dew.repeat.set(2,1);
 const jugMat=new T.MeshPhysicalMaterial({color:0x2867a1,roughness:.21,metalness:0,ior:1.57,
  clearcoat:.72,clearcoatRoughness:.095,transparent:true,opacity:.64,depthWrite:false,normalMap:dew,normalScale:new T.Vector2(.64,.64)});
 const liquid=mat(0x1e507e,.19);liquid.transparent=true;liquid.opacity=.60;liquid.depthWrite=false;
 const capMat=mat(0x123475,.34),card=mat(0xddc4aa,.94),tin=mat(0xc6c4b8,.33,.81);
 card.map=map('kraft.webp',true);card.vertexColors=true;if(!card.map)card.color.set(0x95704a);
 const rolled=(profile,segments=48)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
 // Recessed base, heel ring, molded bands, domed shoulder and neck collar.
 const body=rolled([[.001,.026],[.068,.022],[.111,.001],[.129,.002],[.142,.015],[.15,.035],[.15,.053],[.145,.064],[.139,.071],
 [.14,.097],[.15,.102],[.153,.113],[.152,.133],[.143,.141],[.141,.149],[.142,.23],[.151,.239],[.154,.252],[.152,.268],[.143,.276],
 [.143,.3],[.152,.306],[.153,.32],[.145,.336],[.131,.35],[.106,.367],[.068,.39],[.042,.407],[.036,.419],[.036,.429],[.042,.431],[.042,.438],[.035,.44],[.035,.456]],64);
 // Shallow grip channels are recessed between the molded hoops. The lobed
 // underside rises between the supporting feet, keeping the jug on the floor.
 const bp=body.attributes.position;
 for(let j=0;j<bp.count;j++){
  const x=bp.getX(j),y=bp.getY(j),z=bp.getZ(j),angle=Math.atan2(x,z);
  const grip=y>=.149&&y<=.23?.0035*(.5+.5*Math.cos(12*angle))**3:0;
  const heel=y<.036?.011*(.5+.5*Math.cos(5*angle))**2*Math.min(1,Math.hypot(x,z)/.09):0;
  const scale=1-grip/Math.max(.001,Math.hypot(x,z));
  bp.setXYZ(j,x*scale,y+heel,z*scale);
 }
 body.computeVertexNormals();
 const water=rolled([[.001,.03],[.11,.014],[.135,.033],[.136,.287],[.139,.295],[.13,.293],[.001,.293]]);
 const cap=rolled([[.001,.438],[.038,.438],[.041,.443],[.04,.449],[.038,.45],[.041,.453],[.042,.483],[.039,.489],[.001,.489]],96);
 const cp=cap.attributes.position;
 for(let j=0;j<cp.count;j++){const y=cp.getY(j);if(y<.451||y>.484)continue;const k=1+(Math.floor(j/9)%2)*.027;cp.setXYZ(j,cp.getX(j)*k,y,cp.getZ(j)*k);}cap.computeVertexNormals();
 const jugs=[];
 for(let i=0;i<3;i++){
  const group=new T.Group();group.rotation.y=i*1.31;group.position.set(-2.48-i*.31,deck,2.95-i*.19);
  const skin=new T.Mesh(body,jugMat),fill=new T.Mesh(water,liquid);skin.renderOrder=2;fill.renderOrder=1;skin.castShadow=true;skin.userData.surfaceShadowTransparent=true;
  const lid=new T.Mesh(cap,capMat);lid.castShadow=true;lid.name='jug-cap';fill.name='jug-water';
  const bottle=new T.Group();bottle.name='Crown drinking jug';bottle.add(fill,skin,lid);group.add(bottle);room.add(group);jugs.push(group);
 }
 const box=new T.Group();box.position.set(-1.55,deck,3.84);box.rotation.y=-.28;room.add(box);
 const boards=[];
 function panel(w,h,d,x,y,z,rx=0,rz=0){
  const g=new T.BoxGeometry(w,h,d);
  const pos=g.attributes.position,normals=g.attributes.normal,colors=[];
  for(let i=0;i<pos.count;i++){
   const edge=(w<.01&&Math.abs(normals.getX(i))<.5)||(d<.01&&Math.abs(normals.getZ(i))<.5);
   const shade=edge?1.12:(rx||rz)&&pos.getY(i)<0?.80:1;
   colors.push(shade,shade,shade);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);boards.push(g);
 }
 panel(.57,.012,.39,0,.006,0);
 for(const sign of [-1,1]){
  panel(.57,sign<0?.121:.164,.007,0,sign<0?.068:.089,sign*.195);panel(.007,.164,.39,sign*.284,.089,0);
  const tilt=.53;panel(.006,.118,.382,sign*(.284+.059*Math.sin(tilt)),.171+.059*Math.cos(tilt),0,0,-sign*tilt);
 }
 panel(.564,.133,.007,0,.171+.0665*Math.cos(.39),.195+.0665*Math.sin(.39),.39);
 const carton=new T.Mesh(mergeGeometries(boards),card);boards.forEach(g=>g.dispose());carton.castShadow=carton.receiveShadow=true;box.add(carton);
 const texture=map('pantry-labels.webp',true);
 const label=new T.MeshStandardMaterial({color:texture?0xefede5:0xbb8844,map:texture,roughness:.56});
 const labels=new T.CylinderGeometry(.059,.059,.148,32,1,true);
 // Recess the metal barrel beneath the printed sleeve. Only the rolled rim,
 // stamped lid and pull ring should project past the paper.
 const can=rolled([[.001,-.081],[.06,-.081],[.061,-.078],[.06,-.074],[.057,-.072],[.057,.072],[.061,.075],[.061,.081],[.058,.081],[.056,.077],[.049,.076],[.047,.074],[.044,.076],[.031,.076],[.029,.074],[.001,.074]],32);
 const tab=new T.TorusGeometry(.012,.0026,5,16).scale(1,.65,1).rotateX(-Math.PI/2).translate(0,.079,-.009);
 const rivet=new T.CylinderGeometry(.003,.0035,.003,10).translate(0,.078,.001);
 const lids=mergeGeometries([can,tab,rivet]);can.dispose();tab.dispose();rivet.dispose();
 const cans=new T.InstancedMesh(labels,label,12),metal=new T.InstancedMesh(lids,tin,12);metal.castShadow=metal.receiveShadow=true;cans.receiveShadow=true;
 const dummy=new T.Object3D(),layer=new T.InstancedBufferAttribute(Float32Array.from({length:12},(_,i)=>i%8),1);
 labels.setAttribute('pantryRow',layer);
 label.onBeforeCompile=s=>{s.vertexShader='attribute float pantryRow;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.y=(pantryRow+.015+vMapUv.y*.97)*.125;\n#endif');};
 for(let i=0;i<12;i++){dummy.position.set(((i%4)-1.5)*.132,.093,(Math.floor(i/4)-1)*.128);dummy.rotation.y=2.32+.25*Math.sin(i*8.9);dummy.updateMatrix();cans.setMatrixAt(i,dummy.matrix);metal.setMatrixAt(i,dummy.matrix);}
 box.add(cans,metal);
 for(const root of [...jugs,box])root.traverse(o=>{if(o.isMesh)o.userData.interiorSupplyShadow=true;});
 const entries=[...jugs.map(mesh=>({kind:'water',mesh})),{kind:'food',mesh:box}];
 return {reset(){for(const jug of jugs)jug.visible=true;cans.count=metal.count=12;},
 nearest(p){if(Math.abs(p.y-deck)>.7)return null;let best=null,limit=1.35**2;
  for(const item of entries){if(!item.mesh.visible||(item.kind==='food'&&!cans.count))continue;const d=(p.x-item.mesh.position.x)**2+(p.z-item.mesh.position.z)**2;if(d<limit){limit=d;best=item;}}return best;},
 use(item){if(!entries.includes(item))return false;if(item.kind==='food'){if(!cans.count)return false;metal.count=--cans.count;}else{if(!item.mesh.visible)return false;item.mesh.visible=false;}return true;}
 };
}
