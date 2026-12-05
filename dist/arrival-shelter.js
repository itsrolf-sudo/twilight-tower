import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {fallbackRoofOccupied} from './ammo-loot.js';

export function shelterSite(building,landing,inside,occupied,floor){
 const roof={...building,p:building.tiers?.at(-1)?.p??building.p},y=building.h-4;
 const xs=roof.p.map(p=>p[0]),zs=roof.p.map(p=>p[1]);
 const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
 const sites=[];
 for(let x=Math.min(...xs)+2;x<Math.max(...xs)-2;x+=.75)
  for(let z=Math.min(...zs)+2;z<Math.max(...zs)-2;z+=.75)
   sites.push({x,z,d:(x-cx)**2+(z-cz)**2});
 sites.sort((a,b)=>a.d-b.d);
 for(const scale of [1,.86,.72])for(const site of sites){
  const facing=Math.atan2(landing.x-site.x,landing.z-site.z);
  for(const offset of [0,.4,-.4,Math.PI/2]){
   const yaw=facing+offset,c=Math.cos(yaw),s=Math.sin(yaw);
   let fits=true;
   for(let i=-5;i<=5&&fits;i++)for(let j=-4;j<=4&&fits;j++){
    const u=i*.80*scale,v=(j*.79+.27)*scale,x=site.x+c*u+s*v,z=site.z-s*u+c*v;
    const height=floor(x,z,y+.25);
    fits=inside(roof,x,z)&&height!=null&&Math.abs(height-y)<.12&&
     Math.hypot(landing.x-x,landing.z-z)>1.7&&!fallbackRoofOccupied(building,inside,x,z,.58)&&!occupied(x,z,.65,y,4);
   }
   if(fits)return {...site,y,yaw,scale};
  }
 }
 return null;
}

export function shelterContains(site,x,z,r,y,h){
 if(!site||y+h<site.y||y>=site.y+3.38*site.scale)return false;
 const dx=x-site.x,dz=z-site.z;
 if(Math.abs(dx)>6+r||Math.abs(dz)>6+r)return false;
 const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
 const u=Math.abs(c*dx-s*dz),v=s*dx+c*dz;
 return u<3.70*site.scale+r&&Math.abs(v)<2.58*site.scale+r||
  u<1.22*site.scale+r&&v>=0&&v<3.18*site.scale+r;
}

export function createShelter(site){
 const root=new T.Group(),parts=new Map();
 root.name='Arrival rooftop field shelter';root.position.set(site.x,site.y,site.z);root.rotation.y=site.yaw;root.scale.setScalar(site.scale);
 const surface=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,vertexColors:true});
 const armor=surface(0xffffff,.64,.48),canvas=surface(0xffffff,.02,.87),glass=surface(0x40382b,.52,.18);
 const finish=surface(0xffffff,.28,.57);finish.side=T.DoubleSide;
 const lamp=new T.MeshStandardMaterial({color:0xffdfac,emissive:0xffaa49,emissiveIntensity:2.1,vertexColors:true});
 if(typeof document!=='undefined'){
  finish.map=new T.TextureLoader().load('./assets/camp/field-shelter.webp');finish.map.colorSpace=T.SRGBColorSpace;finish.map.anisotropy=4;
  const map=new T.TextureLoader().load('./assets/camp/tent-weave.webp');map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,2);
  canvas.bumpMap=map;canvas.bumpScale=.018;
  canvas.map=new T.TextureLoader().load('./assets/camp/shelter-canvas.webp');canvas.map.colorSpace=T.SRGBColorSpace;canvas.map.anisotropy=4;
 }
 const iron=0x55554d,trim=0x323531,clay=0x988d77;
 function add(g,m,tint){
  const geo=g.index?g.toNonIndexed():g,colors=[],color=new T.Color(tint);
  for(let i=0;i<geo.attributes.position.count;i++)colors.push(color.r,color.g,color.b);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(!parts.has(m))parts.set(m,[]);parts.get(m).push(geo);
 }
 function box(x,y,z,w,h,d,color=iron,mat=armor,angle=0){
  add(new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z),mat,color);
 }
 function strut(a,b,r,color=iron){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),delta=to.clone().sub(from);
  const g=new T.CylinderGeometry(r,r,delta.length(),8);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
  g.translate(...from.lerp(to,.5).toArray());add(g,armor,color);
 }
 // Guard bands keep mipmapped material samples from bleeding across atlas cells.
 function skin(g,tile,tint=0xffffff){
  const uv=g.attributes.uv,col=tile%3,row=Math.floor(tile/3);
  for(let i=0;i<uv.count;i++){
   uv.setXY(i,(col+.02+.96*uv.getX(i))/3,1-(row+.98-.96*uv.getY(i))/2);
  }
  add(g,finish,tint);
 }
 function plate(tile,x,y,z,w,h,rx=0,ry=0,rz=0){
  const g=new T.PlaneGeometry(w,h);
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);skin(g,tile);
 }
 // Tensioned fabric between the rigid frames. Folds flatten at the stitched hems.
 function fabric(a,b,c,d,tint,seed,tile=null){
  const g=new T.PlaneGeometry(1,1,20,9),pos=g.attributes.position,uv=g.attributes.uv;
  const corners=[a,b,c,d].map(p=>new T.Vector3(...p)),low=new T.Vector3(),high=new T.Vector3();
  const normal=corners[1].clone().sub(corners[0]).cross(corners[3].clone().sub(corners[0])).normalize();
  for(let i=0;i<pos.count;i++){
   const u=uv.getX(i),v=uv.getY(i);
   const wrinkle=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)*(.047*Math.sin(30*u+8*v+seed)+.028*Math.sin(49*u-12*v)+.045);
   low.lerpVectors(corners[0],corners[1],u);high.lerpVectors(corners[3],corners[2],u);
   low.lerp(high,v).addScaledVector(normal,wrinkle);pos.setXYZ(i,low.x,low.y,low.z);
  }
  g.computeVertexNormals();if(tile===null)add(g,canvas,tint);else skin(g,tile,tint);
 }
 canvas.side=T.DoubleSide;
 box(0,.14,0,7.15,.28,4.85,trim);
 // Hexagonal gabled enclosure with a shallow central ridge.
 const xs=[-3.52,-2.75,0,2.75,3.52],ys=[.23,2.65,3.26,2.65,.23];
 for(let i=0;i<4;i++){
  for(let bay=0;bay<3;bay++){
   const z=-2.35+bay*1.57;
   fabric([xs[i],ys[i],z],[xs[i],ys[i],z+1.57],[xs[i+1],ys[i+1],z+1.57],[xs[i+1],ys[i+1],z],bay===1?0xa59b85:clay,i+bay);
  }
  for(const z of[-2.42,-.82,.82,2.42])strut([xs[i],ys[i],z],[xs[i+1],ys[i+1],z],.092,trim);
 }
 for(const z of[-2.32,2.32]){
  for(const side of[-1,1]){
   fabric([side*.85,.24,z],[side*3.49,.24,z],[side*2.72,2.65,z],[side*.85,3.04,z],clay,side);
   strut([side*3.55,.14,z],[side*2.7,2.69,z],.11);
  }
  box(0,1.6,z,1.95,2.95,.15,trim);
 }
 // Sealed pressure door, glowing transom, external access terminal and grated sill.
 box(0,1.38,2.45,1.63,2.48,.12,iron);
 box(0,1.44,2.53,1.28,2.12,.06,trim);
 box(0,1.82,2.58,1.04,.92,.04,0xb6a689,glass);
 box(0,2.82,2.47,1.18,.08,.09,0xffffff,lamp);
 box(1.10,1.40,2.40,.27,.44,.13,trim);box(1.10,1.44,2.48,.17,.19,.02,0x56889a);
 box(0,.12,2.79,2.42,.23,.74,iron);
 for(let i=-8;i<=8;i++)box(i*.122,.242,2.80,.072,.016,.62,trim);
 for(const side of[-1,1]){
  for(const z of[-1.58,0,1.58]){
   const angle=side*.307;
   box(side*3.10,1.65,z,.14,.99,1.36,trim,armor,angle);
   box(side*3.17,1.67,z,.085,.79,1.18,0xbda989,glass,angle);
   box(side*3.07,2.00,z,.10,.045,.98,0xffffff,lamp,angle);
   box(side*3.22,1.58,z,.10,.85,.038,iron,armor,angle);
  }
  for(const z of[-2.41,-.82,.82,2.41])box(side*3.53,.12,z,.32,.24,.32,iron);
 }
 // Framed smoky glazing beneath the overhanging front fly.
 for(const side of[-1,1]){
  const x=side*2.02;
  box(x,1.69,2.36,1.72,1.01,.075,trim);
  box(x,1.69,2.41,1.55,.82,.038,0xc2ad82,glass);
  box(x,2.02,2.44,1.43,.038,.023,0xffffff,lamp);
  for(const dx of[-.39,.39])box(x+dx,1.69,2.46,.051,.88,.05,iron,armor,-.11);
  fabric([x-.88,2.13,2.60],[x+.88,2.13,2.60],[x+.83,2.43,2.34],[x-.83,2.43,2.34],0xa39a85,side);
 }
 // Modular photovoltaic panel with a raised grid, antenna pair and dish.
 box(-1.28,3.02,-.28,2.17,.11,2.45,iron,armor,.216);
 for(let i=0;i<5;i++)for(let j=0;j<6;j++){
  const x=-2.11+i*.41;
  box(x,3.096+(x+1.28)*.22,-1.28+j*.40,.39,.035,.38,0x343f50,armor,.216);
 }
 for(const [x,h] of [[.64,1.10],[.87,.73]])strut([x,3.07,-1.56],[x,3.07+h,-1.56],.027);
 strut([1.65,2.90,-1.12],[1.65,3.44,-1.12],.045);
 const dish=new T.SphereGeometry(.47,18,6,0,2*Math.PI,0,.96);
 dish.scale(1,.45,1).rotateX(.84).translate(1.65,3.47,-1.12);add(dish,armor,0xb0a897);
 for(const x of[-2.55,-1.65]){
  box(x,.44,2.50,.79,.74,.56,0x646153);
  box(x,.84,2.50,.83,.09,.60,iron);
  for(const dx of[-.28,.28])box(x+dx,.45,2.80,.047,.73,.035,trim);
 }
 // Pressure seal, locking dogs and service hardware around the entrance.
 for(const side of[-1,1]){
  box(side*.73,1.43,2.59,.077,2.00,.067,0x777363);
  for(const y of[.58,1.18,2.17])box(side*.77,y,2.64,.15,.115,.082,trim);
  strut([side*.72,2.43,2.58],[side*.55,2.62,2.58],.047);
  box(side*1.03,.32,2.51,.31,.13,.12,trim);
  box(side*1.03,.33,2.58,.21,.054,.02,0xffffff,lamp);
  for(const z of[-1.58,0,1.58]){
   box(side*3.42,.61,z,.072,.135,1.24,0x996238,armor,side*.307);
   for(const dz of[-.52,.52])strut([side*3.46,.29,z+dz],[side*3.43,.54,z+dz],.028);
  }
 }
 add(new T.CapsuleGeometry(.26,.60,5,14).translate(-3.15,.63,2.44),armor,0x9c998b);
 for(const y of[.42,.85])add(new T.TorusGeometry(.265,.025,5,16).rotateX(Math.PI/2).translate(-3.15,y,2.44),armor,trim);
 box(-3.15,1.23,2.44,.22,.12,.2,trim);
 // The long patched storm fly and its hanging skirt give the front an asymmetric silhouette.
 fabric([-3.27,2.06,2.80],[-1.17,2.12,2.82],[-.94,2.96,2.40],[-2.71,2.65,2.36],0xe5dbca,3);
 fabric([-2.94,.80,2.73],[-1.38,.80,2.76],[-1.06,2.14,2.64],[-2.53,2.10,2.64],0xf5f1e6,5,0);
 // Articulated portal buttresses, pivot pins, tie-down feet and weather seals.
 for(const side of[-1,1]){
  const foot=side*1.40,shoulder=side*1.01;
  box(foot,.11,2.62,.36,.20,.49,trim);
  strut([foot,.18,2.65],[shoulder,2.77,2.51],.116,iron);
  strut([shoulder,2.77,2.51],[side*.79,2.94,2.48],.123);
  for(const y of[.38,1.02,2.60]){
   const x=foot+(shoulder-foot)*(y-.18)/2.59;
   box(x,y,2.67,.19,.16,.15,trim,armor,side*.15);
   add(new T.CylinderGeometry(.047,.047,.028,8).rotateX(Math.PI/2).translate(x,y,2.76),armor,0x99958a);
  }
 }
 // Extruded octagonal metal surrounds cast a real shadow across the glazed door.
 function sealPath(path,w,h,cut){
  const pts=[[-w+cut,-h],[w-cut,-h],[w,-h+cut],[w,h-cut],[w-cut,h],[-w+cut,h],[-w,h-cut],[-w,-h+cut]];
  pts.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
 }
 const surround=new T.Shape(),aperture=new T.Path();
 sealPath(surround,.72,1.13,.14);sealPath(aperture,.52,.98,.10);surround.holes.push(aperture);
 add(new T.ExtrudeGeometry(surround,{depth:.055,bevelSize:.018,bevelThickness:.016,bevelSegments:1}).translate(0,1.45,2.61),armor,0x817c6e);
 plate(1,0,1.45,2.605,1.16,2.04);
 plate(2,2.02,1.69,2.434,1.50,.78);
 for(const x of[-2.55,-1.65])plate(3,x,.44,2.787,.69,.62);
 // Mesh tread broken into two access plates, with flush amber toe lights.
 for(const x of[-.55,.55]){
  box(x,.252,2.80,1.02,.019,.63,trim);
  for(let j=0;j<9;j++)box(x,.268,2.54+j*.064,.95,.012,.022,iron);
  box(x*1.82,.279,2.88,.064,.021,.24,0xffffff,lamp);
 }
 for(const z of[-1.50,-.60,.50,1.35]){
  for(const side of[-1,1])plate(2,side*3.21,1.65,z,.52,.59,0,side*Math.PI/2,side*.307);
 }
 // Dish feed horn and coax line between the roof radio and antenna mast.
 strut([1.65,3.49,-1.12],[1.65,3.70,-.91],.022);
 box(.58,3.21,-1.44,.65,.21,.37,iron);
 strut([.33,3.22,-1.40],[-.32,3.29,-1.36],.025,trim);
 for(const [mat,geos] of parts){
  const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  geos.forEach(g=>g.dispose());
 }
 return root;
}
