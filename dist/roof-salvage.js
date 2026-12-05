import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

// Each assembly fits inside one checked litter footprint. Surface response
// travels with its vertices so wet vinyl, steel and clay can share a batch.
export function roofSalvage(){
 const templates=[],pieces=[];
 function add(g,x,y,z,tint,rough=.78,metal=0){
  if(g.index){const flat=g.toNonIndexed();g.dispose();g=flat;}
  g.translate(x,y,z);const p=g.attributes.position,c=new T.Color(tint);
  const colors=new Float32Array(p.count*3),response=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
   const light=.84+.16*Math.min(1,p.getY(i)*3+.12);
   colors.set([c.r*light,c.g*light,c.b*light],3*i);response.set([rough,metal],2*i);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('finish',new T.BufferAttribute(response,2));g.deleteAttribute('uv');pieces.push(g);
 }
 function box(x,y,z,w,h,d,c,r,m){add(new T.BoxGeometry(w,h,d),x,y,z,c,r,m);}
 function lathe(x,y,z,profile,color,r,m,segments=12){
  add(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),segments),x,y,z,color,r,m);
 }
 function finish(){templates.push(mergeGeometries(pieces));pieces.forEach(g=>g.dispose());pieces.length=0;}
 function bag(x,z,w,h,phase){
  const g=new T.SphereGeometry(1,14,9),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const v=(p.getY(i)+1)/2,a=Math.atan2(p.getZ(i),p.getX(i));
   const crease=1+.09*Math.sin(7*a+3*v+phase)+.055*Math.sin(11*a-6*v);
   const pinch=1-.65*T.MathUtils.smoothstep(v,.55,.95);
   p.setXYZ(i,p.getX(i)*w*crease*pinch+.035*v*v,v*h,p.getZ(i)*w*.85*crease*pinch);
  }
  g.computeVertexNormals();add(g,x,0,z,0x282a29,.31);
  lathe(x+.035,h-.016,z,[[.016,0],[.022,.018],[.045,.045]],0x373a37,.4,0,8);
 }
 bag(-.13,-.06,.23,.38,1);bag(.17,.025,.16,.25,2.6);
 lathe(-.23,.005,.19,[[.043,0],[.046,.009],[.041,.018],[.043,.10],[.040,.11],[.030,.11]],0x849695,.32,.76);
 lathe(.02,.005,.21,[[.034,0],[.039,.018],[.034,.095],[.038,.13],[.019,.152],[.017,.174]],0x739186,.27,.10);
 box(.02,.184,.21,.034,.018,.034,0x40617c,.44);finish();
 // A folded tarpaulin with a sagging hem over a slatted storage crate.
 box(0,.026,0,.58,.052,.43,0x414647);
 for(const x of[-.28,.28])for(const z of[-.2,.2])box(x,.18,z,.035,.32,.035,0x465453);
 for(const y of[.10,.20,.30])for(const z of[-.21,.21])box(0,y,z,.58,.048,.025,0x546764);
 const cover=new T.PlaneGeometry(.69,.75,10,12);cover.rotateX(-Math.PI/2);
 const p=cover.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),over=Math.max(0,Math.abs(z)-.19);
  p.setXYZ(i,x,.351+.012*Math.sin(x*30+z*9)-over*(1.18+.22*Math.cos(x*22)),Math.sign(z)*(Math.min(Math.abs(z),.19)+over*.25));
 }
 cover.computeVertexNormals();add(cover,0,0,0,0x2d4c62,.41);finish();
 // Discarded planting supplies beside a coil of drip hose.
 lathe(-.19,.005,-.02,[[.105,0],[.12,.02],[.124,.235],[.115,.258],[.076,.264],[.066,.284]],0x8c9685,.55);
 lathe(-.19,.285,-.02,[[.072,0],[.072,.023],[0,.023]],0x495747,.6);
 box(-.19,.14,.099,.144,.105,.007,0xc2ba96);box(-.19,.15,.104,.10,.012,.004,0x58704c);
 for(let i=0;i<3;i++)add(new T.TorusGeometry(.105+i*.025,.011,5,22).rotateX(Math.PI/2),.15,.014,.10,0x353c37,.49);
 const pot=new T.CylinderGeometry(.098,.066,.12,10,1,true,.55,4.8);
 add(pot,.17,.062,-.17,0xa56b4e);finish();
 // Rusted waste drum, battered pipe offcut, and a shallow food carton.
 lathe(-.12,.005,-.07,[[.143,0],[.153,.015],[.145,.035],[.146,.13],[.155,.14],[.146,.152],[.146,.28],[.155,.29],[.146,.303],[.145,.41],[.153,.423],[.135,.43],[.131,.415],[0,.415]],0x85523b,.67,.43);
 add(new T.CylinderGeometry(.042,.042,.28,9,1,true).rotateZ(Math.PI/2),.13,.042,.17,0x79817a,.51,.67);
 box(.19,.034,-.04,.17,.068,.15,0x997a58);finish();
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 finish;varying vec2 salvageFinish;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n salvageFinish=finish;');
  s.fragmentShader='varying vec2 salvageFinish;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=salvageFinish.y;roughnessFactor=salvageFinish.x;');
 };
 return {templates,material};
}
