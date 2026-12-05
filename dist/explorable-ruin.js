import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {indexCollisionMesh} from './collision-index.js';
const FLOOR=3.6,LEVELS=18,BASE=1.35;
const noise=n=>{const a=Math.sin(n*127.13+17.7)*43758.5453;return a-Math.floor(a);};
export function ruinPlacement(buildings,docks,streets,origin,excluded=[]){
 // Clear all existing footprints and mapped street corridors, never remove a building.
 const candidates=[];for(let ring=80;ring<=1200;ring+=25)for(let i=0;i<48;i++){const angle=i*Math.PI/24;candidates.push({x:origin.x+Math.cos(angle)*ring,z:origin.z+Math.sin(angle)*ring});}
 const overlaps=(a,b,pad=0)=>Math.abs(a.x-b.x)<a.w/2+(b.w??10)/2+pad&&Math.abs(a.z-b.z)<a.d/2+(b.d??10)/2+pad;
 const streetHit=(site,s)=>{for(let i=1;i<s.p.length;i++){const a=s.p[i-1],b=s.p[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;if(Math.abs(x-site.x)<site.w/2+10&&Math.abs(z-site.z)<site.d/2+10)return true;}}return false;};
 for(const c of candidates){const site={x:c.x+7,z:c.z+4,w:46,d:36};if(buildings.some(b=>overlaps(site,b,6))||docks.some(d=>overlaps(site,d,12))||excluded.some(o=>overlaps(site,o,8))||streets.some(s=>streetHit(site,s)))continue;return {...c,base:BASE,floors:LEVELS,height:LEVELS*FLOOR};}throw Error('No unobstructed site for explorable ruin');
}
export function createExplorableRuin(scene,site,{textures=true}={}){
 const root=new T.Group();root.name='Abandoned Exchange · explorable ruin';root.position.set(site.x,0,site.z);scene.add(root);const collision=[],ramps=[],floorRoutes=[],detail=[];
 const material=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const concrete=material(0x888578,.93),steel=material(0x624535,.8,.68),dark=material(0x353c3d,.7,.4),glass=material(0x334747,.3,.25),fabric=material(0x455446,.95),leaf=material(0x3b4930,.95);leaf.side=T.DoubleSide;
 if(textures){for(const [prop,suffix]of[['map','Color'],['normalMap','NormalGL'],['roughnessMap','Roughness'],['aoMap','AmbientOcclusion']]){const map=new T.TextureLoader().load('./assets/materials/aged-concrete-'+suffix+'.webp');map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;if(prop==='map')map.colorSpace=T.SRGBColorSpace;concrete[prop]=map;}concrete.normalScale.set(.6,.6);}
 for(const mat of[concrete,steel]){mat.onBeforeCompile=s=>{s.vertexShader='varying vec3 ruinP;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ruinP=position;');s.fragmentShader='varying vec3 ruinP;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float streak=pow(.5+.5*sin(ruinP.x*19.7+ruinP.z*17.3+sin(ruinP.y*.31)*.4),9.);float weather=.5+.5*sin(ruinP.y*2.7+sin(ruinP.x*6.)+sin(ruinP.z*4.));diffuseColor.rgb*=.72+.23*weather-.18*streak;');};mat.customProgramCacheKey=()=> 'ruin-weather-v1';}
 const shell=new Map();let bucket=shell;
 function put(g,m,solid=false){const geo=g.index?g.toNonIndexed():g;if(geo!==g)g.dispose();if(!bucket.has(m))bucket.set(m,[]);bucket.get(m).push(geo);if(solid)collision.push(geo.clone());}
 function box(x,y,z,w,h,d,m=concrete,solid=false){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);put(g,m,solid);}
 function beam(a,b,r,m=steel,solid=false){const v=b.clone().sub(a),g=new T.CylinderGeometry(r,r,v.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());put(g,m,solid);}
 function cable(a,b,sag,r=.018){const curve=new T.QuadraticBezierCurve3(a,a.clone().lerp(b,.5).add(new T.Vector3(0,-sag,0)),b);put(new T.TubeGeometry(curve,9,r,4,false),dark);}
 function panel(x,y,z,w,h,angle,seed,fractured=false){const shape=new T.Shape();shape.moveTo(-w/2,-h/2);shape.lineTo(w/2,-h/2);shape.lineTo(w/2,h/2);shape.lineTo(-w/2,h/2);shape.closePath();if(fractured){const hole=new T.Path();for(let i=0;i<11;i++){const theta=-i/10*Math.PI*2,r=.55+noise(seed+i)*.35,px=Math.cos(theta)*w*.43*r,py=Math.sin(theta)*h*.43*r;i?hole.lineTo(px,py):hole.moveTo(px,py);}shape.holes.push(hole);}const g=new T.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.045,bevelThickness:.035});g.rotateY(angle);g.translate(x,y,z);put(g,concrete,true);}
 function ramp(x,z0,z1,y0,y1,width){const g=new T.BoxGeometry(width,.12,Math.abs(z1-z0)).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i)+(z0+z1)/2;p.setXYZ(i,p.getX(i)+x,p.getY(i)-.06+y0+(z-z0)/(z1-z0)*(y1-y0),z);}g.computeVertexNormals();collision.push(g);ramps.push({x,z0,z1,y0,y1,width});}
 function stairs(x,z0,z1,y0,y1){const count=10;for(let i=0;i<count;i++){const t=(i+.5)/count,z=z0+(z1-z0)*t,y=y0+(y1-y0)*(i+1)/count;box(x,y-.1,z,2.5,.2,Math.abs(z1-z0)/count,concrete);}ramp(x,z0,z1,y0,y1,2.5);for(const side of[-1,1]){const a=new T.Vector3(x+side*1.22,y0+1,z0),b=new T.Vector3(x+side*1.22,y1+1,z1);beam(a,b,.035,steel,true);for(let i=1;i<5;i++){const t=i/5,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;beam(new T.Vector3(x+side*1.22,y,z),new T.Vector3(x+side*1.22,y+1,z),.025,steel,true);}}}
 function flush(b,target,shadow=false){for(const [mat,geos]of b){if(!geos.length)continue;const geometry=mergeGeometries(geos,false);const uv=geometry.attributes.uv;if(uv){for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.3,uv.getY(i)*.3);geometry.setAttribute('uv1',uv.clone());}geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,mat);mesh.castShadow=shadow;mesh.receiveShadow=true;target.add(mesh);geos.forEach(g=>g.dispose());}}
 // Ground slab and a waterline approach. The new foundation is independent of city streets.
 box(7,BASE-3,2,44,6,28,concrete,true);ramp(-8,20,16,-.5,BASE,4);for(let i=0;i<8;i++)box(-8,-.5+(BASE+.5)*(i+.5)/8-.08,20-4*(i+.5)/8,4,.16,.5,concrete);
 for(let level=0;level<=LEVELS;level++){const y=BASE+level*FLOOR;
  // Slabs surround the stairwell and retain a continuous perimeter around damaged floor openings.
  if(level>0){box(-13,y-.14,0,2,.28,20,concrete,true);box(-8.5,y-.14,6,7,.28,8,concrete,true);box(-8.5,y-.14,-9,7,.28,2,concrete,true);
   if(level%4===2&&level<LEVELS){box(-1,y-.14,0,8,.28,20,concrete,true);box(10,y-.14,0,8,.28,20,concrete,true);box(4.5,y-.14,-6,3,.28,8,concrete,true);box(4.5,y-.14,6,3,.28,8,concrete,true);}else box(4.5,y-.14,0,19,.28,20,concrete,true);}
  for(const x of[-13.5,-5,4.5,13.5])for(const z of[-9.5,9.5]){if(level<LEVELS){box(x,y+FLOOR/2,z,.28,FLOOR,.42,steel,true);box(x,y+FLOOR/2,z,.65,FLOOR,.11,steel);}if(level>0)box(x,y-.42,0,.26,.55,20,steel);}
  for(const z of[-9.5,0,9.5])box(0,y-.4,z,28,.55,.25,steel);
  if(level<LEVELS){stairs(-10.25,2,-5,y,y+FLOOR/2);box(-8.5,y+FLOOR/2-.14,-6,6,.28,2,concrete,true);stairs(-6.75,-5,2,y+FLOOR/2,y+FLOOR);
   floorRoutes.push([new T.Vector3(-10.25,y,3),new T.Vector3(-10.25,y,2),new T.Vector3(-10.25,y+FLOOR/2,-5),new T.Vector3(-10.25,y+FLOOR/2,-6),new T.Vector3(-6.75,y+FLOOR/2,-6),new T.Vector3(-6.75,y+FLOOR/2,-5),new T.Vector3(-6.75,y+FLOOR,2),new T.Vector3(-6.75,y+FLOOR,3),new T.Vector3(-10.25,y+FLOOR,3)]);
   // Front and rear concrete remnants with actual window and fractured openings.
   for(const z of[-10,10])for(let bay=0;bay<8;bay++){if(level===0&&z===10&&(bay===1||bay===2))continue;const x=-12.25+bay*3.5,fracture=((x-1)/11)**2+((level-9)/7)**2<1,open=fracture||bay>5&&level>2;
    if(!open){panel(x,y+.45,z,3.45,.9,0,level*40+bay);panel(x,y+3.25,z,3.45,.65,0,level*40+bay);for(const side of[-1,1])panel(x+side*1.45,y+1.95,z,.45,2.1,0,0);if(noise(level*11+bay)>.7)box(x,y+1.5,z,1.1,.8,.025,glass);}else if(noise(level*9+bay+(z>0?3:0))>.63)panel(x,y+.7,z,2.8,1.4,0,level*40+bay,true);
   }
   for(let bay=0;bay<5;bay++){const z=-8+bay*4;for(const x of[-14,14])if(x<0||bay===0){panel(x,y+.45,z,3.9,.9,Math.PI/2,0);panel(x,y+3.25,z,3.9,.65,Math.PI/2,0);panel(x,y+1.95,z-1.7,.45,2.1,Math.PI/2,0);}}
  }
  // Nearby-only interior detail: offices, pipes, severed cables, rebar and debris.
  bucket=new Map();const g=new T.Group();g.name='ruin floor '+level;root.add(g);detail.push({group:g,y});
  if(level<LEVELS){for(let i=0;i<14;i++){const x=-3+noise(level*99+i)*16,z=-9+noise(level*88+i+7)*17;if(Math.abs(z-5)<2||x<0&&Math.abs(z)<5)continue;const size=.15+noise(i+level)*.4;const rubble=new T.DodecahedronGeometry(size,0);rubble.scale(1,.4,1);rubble.rotateY(i);rubble.translate(x,y+size*.3,z);put(rubble,concrete);}
   for(const z of[-7,7]){box(8,y+1.3,z,5,.08,1.3,dark,true);for(const x of[6,10])box(x,y+.65,z,.065,1.3,.065,steel,true);box(8,y+1.65,z+.25,.7,.5,.1,dark);box(6,y+2,z>0?9:-9,.65,1,.18,dark);}
   // Partition remnants leave a broad passage from stair landing through the office.
   box(1,y+1.3,-5,.16,2.6,5,concrete,true);box(1,y+1.3,8,.16,2.6,4,concrete,true);
   for(let i=0;i<8;i++){const x=-2+i*2,z=i%2?9.4:-9.4;const drop=.8+noise(level*13+i)*2.2;cable(new T.Vector3(x,y+3.3,z),new T.Vector3(x+.4,y+3.3-drop,z-.2),.45);beam(new T.Vector3(x,y+.1,z),new T.Vector3(x+.25,y+.45,z+.2),.015,steel);}
   beam(new T.Vector3(12,y+.3,-9),new T.Vector3(12,y+3.4,-9),.09,dark);box(5,y+3.15,-6,8,.35,.6,dark);
   for(let i=0;i<5;i++){const x=11+noise(level+i)*2,z=-8+noise(level*3+i)*16;for(let j=0;j<5;j++){const leafGeo=new T.ConeGeometry(.12,.45,3);leafGeo.rotateZ(j*.5);leafGeo.translate(x+Math.sin(j)*.18,y+.18,z+Math.cos(j)*.18);put(leafGeo,leaf);}}
  }else{for(const x of[-2,7]){box(x,y+.65,-5,3,1.3,2,dark,true);for(let i=0;i<10;i++)box(x-1.3+i*.28,y+1.33,-5,.08,.04,1.7,steel);}beam(new T.Vector3(11,y,7),new T.Vector3(11,y+4,7),.05,steel);for(let j=0;j<5;j++)beam(new T.Vector3(10.3,y+1+j*.5,7),new T.Vector3(11.7,y+1+j*.5,7),.018,steel);}
  flush(bucket,g);bucket=shell;
 }
 // Four-storey attached podium on the right, open entrances and a walkable roof.
 for(let f=0;f<=4;f++){const y=BASE+f*FLOOR;box(21,y-.14,0,14,.28,20,concrete,true);for(const x of[15,21,27])for(const z of[-9,9])if(f<4)box(x,y+1.8,z,.42,3.6,.42,concrete,true);if(f<4)for(const z of[-10,10])for(const x of[17,24]){panel(x,y+3.2,z,6.9,.7,0,0);if(f>0)panel(x,y+.5,z,6.9,.9,0,f,true);}}
 // External service stacks and rooftop machinery preserve the reference silhouette.
 for(const z of[-5,5])beam(new T.Vector3(-14.4,BASE,z),new T.Vector3(-14.4,BASE+LEVELS*FLOOR-2,z),.19,dark);
 flush(shell,root,true);root.updateWorldMatrix(true,true);
 const collisionGeometry=mergeGeometries(collision,false);collision.forEach(g=>g.dispose());collisionGeometry.translate(site.x,0,site.z);collisionGeometry.computeBoundingBox();collisionGeometry.computeBoundingSphere();const mesh=indexCollisionMesh(new T.Mesh(collisionGeometry,new T.MeshBasicMaterial({side:T.DoubleSide})));mesh.updateMatrixWorld();
 const building={name:'Abandoned Exchange',x:site.x+7,z:site.z+4,w:46,d:36,h:BASE+LEVELS*FLOOR+4,p:[[site.x-16,site.z-11],[site.x+30,site.z-11],[site.x+30,site.z+19],[site.x-16,site.z+19]],traversalMesh:mesh,explorable:true,landmark:'Abandoned Exchange'};
 const toWorld=p=>p.clone().add(new T.Vector3(site.x,0,site.z));
 return {root,building,site,floors:LEVELS+1,routes:floorRoutes.map(route=>route.map(toWorld)),entry:toWorld(new T.Vector3(-8,BASE,12)),
 step(from,x,z){const lx=x-site.x,lz=z-site.z,fx=from.x-site.x,fz=from.z-site.z;for(const r of ramps){const lo=Math.min(r.z0,r.z1),hi=Math.max(r.z0,r.z1);if(Math.abs(lx-r.x)>r.width/2||Math.abs(fx-r.x)>r.width/2+.1||lz<lo-.12||lz>hi+.12||fz<lo-.2||fz>hi+.2)continue;const height=z=>r.y0+T.MathUtils.clamp((z-r.z0)/(r.z1-r.z0),0,1)*(r.y1-r.y0);if(Math.abs(from.y-height(fz))>.35)continue;return {y:height(lz),speed:1/Math.sqrt(1+((r.y1-r.y0)/(r.z1-r.z0))**2)};}return null;},
 update(pos,mode){const distance=Math.hypot(pos.x-site.x,pos.z-site.z);root.visible=distance<4000;for(const d of detail)d.group.visible=distance<(mode==='low'?85:mode==='max'?220:150)&&Math.abs(pos.y-d.y)<(mode==='max'?18:11);root.children.forEach(o=>{if(o.isMesh)o.castShadow=distance<180&&mode!=='low';});}};
}
