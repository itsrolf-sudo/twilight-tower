import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

// Shared static geometry and a single atlas: four material batches per dumpster,
// no extra lights, reflection probes, physics ticks, or per-frame allocations.
let template;
export function createDumpster(){
 if(!template)template=buildDumpster();
 const root=new T.Group();root.name='NYC graffiti dumpster';
 for(const mesh of template.children){const copy=mesh.clone();copy.castShadow=copy.receiveShadow=true;root.add(copy);}
 return root;
}
function buildDumpster(){
 const atlas=typeof document==='undefined'?null:new T.TextureLoader().load(new URL('./assets/dumpster-atlas.png',import.meta.url).href);
 if(atlas){atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;}
 const steel=new T.MeshStandardMaterial({map:atlas,bumpMap:atlas,bumpScale:.002,color:0xffffff,metalness:.42,roughness:.72});
 const plastic=new T.MeshStandardMaterial({map:atlas,bumpMap:atlas,bumpScale:.001,color:0xbac5cf,metalness:.08,roughness:.59});
 const hardware=new T.MeshStandardMaterial({vertexColors:true,metalness:.66,roughness:.48});
 const rubber=new T.MeshStandardMaterial({vertexColors:true,metalness:.02,roughness:.92});
 steel.userData.dumpsterAtlas=plastic.userData.dumpsterAtlas=true;
 const parts=new Map(),root=new T.Group();
 function add(mat,g,x=0,y=0,z=0,tile=2,color=0xffffff){
  g=g.index?g.toNonIndexed():g;g.translate(x,y,z);
  if(mat===steel||mat===plastic){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(tile%2)*.5+.004+Math.max(0,Math.min(1,uv.getX(i)))*.492,(1-Math.floor(tile/2))*.5+.004+Math.max(0,Math.min(1,uv.getY(i)))*.492);}
  else{const c=new T.Color(color),colors=[];for(let i=0;i<g.attributes.position.count;i++)colors.push(c.r,c.g,c.b);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));}
  if(!parts.has(mat))parts.set(mat,[]);parts.get(mat).push(g);
 }
 const box=(m,x,y,z,w,h,d,t=2,c=0xffffff)=>add(m,new T.BoxGeometry(w,h,d),x,y,z,t,c);
 function rod(a,b,r,color=0x67695b){const from=new T.Vector3(...a),to=new T.Vector3(...b),delta=to.clone().sub(from);const g=new T.CylinderGeometry(r,r,delta.length(),10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));const p=from.add(to).multiplyScalar(.5);add(hardware,g,p.x,p.y,p.z,0,color);}
 function panel(v,tile){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...v[0],...v[1],...v[2],...v[0],...v[2],...v[3]],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));g.computeVertexNormals();add(steel,g,0,0,0,tile);}
 // Bottom narrower than the rolled upper rim, with genuinely sloping steel sides.
 panel([[-.86,.29,.46],[.86,.29,.46],[1,1.36,.57],[-1,1.36,.57]],0);
 panel([[.86,.29,-.46],[-.86,.29,-.46],[-1,1.36,-.57],[1,1.36,-.57]],2);
 panel([[.86,.29,.46],[.86,.29,-.46],[1,1.36,-.57],[1,1.36,.57]],1);
 panel([[-.86,.29,-.46],[-.86,.29,.46],[-1,1.36,.57],[-1,1.36,-.57]],1);
 box(steel,0,.29,0,1.74,.055,.94);
 for(const sign of [-1,1]){
  box(steel,0,1.34,sign*.573,2.04,.10,.045);
  box(steel,sign*1.005,1.34,0,.045,.10,1.16);
  box(steel,0,.32,sign*.468,1.75,.065,.04);
  rod([sign*.86,.30,.474],[sign*1,1.33,.582],.012,0x725e39);
  rod([sign*.86,.30,-.474],[sign*1,1.33,-.582],.012,0x725e39);
  for(const z of [-.34,.34])box(steel,sign*.927,.80,z,.035,1.0,.034);
 }
 // Closed molded side skirts: flat seated bottom and crowned upper edge.
 // These fill the open crescent beneath the thin lid and form its rolled lip.
 for(const side of [-1,1]){
  const shape=new T.Shape();shape.moveTo(-.59,0);shape.lineTo(.59,0);
  for(let i=16;i>=0;i--){const z=-.59+i*1.18/16;shape.lineTo(z,.051+.072*(1-Math.pow(z/.60,2)));}shape.closePath();
  const skirt=new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:2,steps:1,curveSegments:16});
  skirt.rotateY(Math.PI/2);add(plastic,skirt,side>0?1.006:-1.034,1.398,0,3);
  box(plastic,side*1.024,1.399,0,.046,.025,1.20,3);
 }
 // Twin molded lids, with rounded ribs and handles raised above the steel rim.
 for(const side of [-1,1]){
  const g=new T.BoxGeometry(1.015,.055,1.18,1,1,12),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setY(i,p.getY(i)+.072*(1-Math.pow(z/.60,2)));}g.computeVertexNormals();add(plastic,g,side*.513,1.425,0,3);
  for(let i=0;i<5;i++){
   const rib=new T.CapsuleGeometry(.019,1.00,2,6);rib.rotateX(Math.PI/2);const rp=rib.attributes.position;for(let j=0;j<rp.count;j++)rp.setY(j,rp.getY(j)+.072*(1-Math.pow(rp.getZ(j)/.60,2)));rib.computeVertexNormals();add(plastic,rib,side*.513+(i-2)*.18,1.459,0,3);
  }
  box(plastic,side*.51,1.47,.52,.26,.055,.085,3);
  box(rubber,side*.51,1.449,.565,.16,.018,.012,0,0x151819);
 }
 rod([-1.06,1.39,-.59],[1.06,1.39,-.59],.024,0x6f715d);
 for(const side of [-1,1]){
  add(hardware,new T.CylinderGeometry(.049,.049,.032,12).rotateZ(Math.PI/2),side*1.065,1.39,-.59,0,0xc49a23);
  box(hardware,side*.91,1.29,-.60,.11,.13,.034,0,0x9c7a27);
  for(const z of [-.37,.37]){
   const x=side*.76;
   box(hardware,x,.282,z,.24,.033,.22,0,0x74745c);
   add(hardware,new T.CylinderGeometry(.065,.065,.055,12),x,.24,z,0,0x7b7e71);
   for(const s of [-1,1])box(hardware,x+s*.062,.16,z,.018,.17,.14,0,0x6b6f66);
   add(rubber,new T.TorusGeometry(.096,.029,6,16).rotateY(Math.PI/2),x,.126,z,0,0x272b29);
   add(hardware,new T.CylinderGeometry(.068,.068,.09,16).rotateZ(Math.PI/2),x,.126,z,0,0x737365);
   rod([x-.083,.126,z],[x+.083,.126,z],.018,0x343d3d);
  }
 }
 // Chain hangs along the tagged right side. Alternating links have real depth.
 for(let i=0;i<27;i++){
  const a=i/26*Math.PI*2,z=.15+Math.cos(a)*.095,y=.91+Math.sin(a)*.37;
  const link=new T.TorusGeometry(.022,.0055,5,8);link.scale(1,1.5,1);link.rotateY(Math.PI/2+(i%2)*Math.PI/2);add(hardware,link,1.004-(1.36-y)*.11,y,z,0,0xa6aaa0);
 }
 rod([1.025,1.27,.04],[1.025,1.27,.27],.018);
 const shackle=new T.TorusGeometry(.034,.008,6,12,Math.PI);shackle.rotateY(Math.PI/2);add(hardware,shackle,1.04,1.21,.15,0,0xa3a99e);
 box(hardware,1.045,1.17,.15,.041,.09,.08,0,0xc49527);
 box(rubber,1.068,1.162,.15,.002,.012,.006,0,0x25251d);
 for(const [mat,geos]of parts){const g=mergeGeometries(geos);g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);geos.forEach(g=>g.dispose());}
 return root;
}
export function addDockDumpsters(scene,crown,les){
 const liberty=createDumpster(),eastSide=createDumpster();
 // Liberty cargo sits on the opposite (positive-X) edge. This keeps the
 // resident, gangway, boarding area and the 7m LES centre passage unobstructed.
 liberty.name='Statue of Liberty dock graffiti dumpster';
 liberty.position.set(-6.7,crown.paperDeck.height,crown.paperDeck.z-2.4);liberty.rotation.y=.12;crown.pier.add(liberty);
 eastSide.name='Lower East Side dock graffiti dumpster';
 eastSide.position.set(les.x+2.08,les.height,les.z-.15);eastSide.rotation.y=-Math.PI/2;scene.add(eastSide);
 const props=[liberty,eastSide],bounds=props.map(root=>{root.updateWorldMatrix(true,false);return {inverse:root.matrixWorld.clone().invert(),center:root.getWorldPosition(new T.Vector3())};});
 const p=new T.Vector3();
 return {props,blocked(from,to,r=.36,height=1.75){
  for(const b of bounds){if(Math.abs(to.x-b.center.x)>2+r||Math.abs(to.z-b.center.z)>2+r||to.y>=b.center.y+1.54||to.y+height<=b.center.y)continue;
   p.copy(to).applyMatrix4(b.inverse);if(Math.abs(p.x)<1.11+r&&Math.abs(p.z)<.62+r)return true;
  }return false;
 }};
}
