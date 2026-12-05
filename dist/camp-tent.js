import * as T from './vendor/three.module.js';

let maps;
export function tentCanvas(){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,side:T.DoubleSide});
 if(typeof document!=='undefined'){
  if(!maps){const loader=new T.TextureLoader();maps=['fly','weave'].map(n=>loader.load('./assets/camp/tent-'+n+'.webp'));maps[0].colorSpace=T.SRGBColorSpace;}
  [m.map,m.normalMap]=maps;m.normalScale.set(.39,.39);
 }
 m.onBeforeCompile=s=>{
  s.uniforms.campTime={value:0};m.userData.shader=s;
  s.vertexShader='attribute vec3 campState;uniform float campTime;varying float flySeed;varying float wick;varying float ochre;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   ochre=smoothstep(.18,.84,normal.z)*smoothstep(.22,.78,position.z);flySeed=campState.x;wick=step(1.5,uv.x);
   float tension=sin(3.14159*clamp(uv.x,0.,1.))*sin(3.14159*uv.y);
   transformed+=normal*tension*(.008+.055*campState.y)*sin(position.z*4.+campTime*1.65+flySeed*13.);`);
  s.fragmentShader='varying float flySeed;varying float wick;varying float ochre;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb*=mix(vec3(.68,.75,.53),vec3(1.,.8,.49),min(1.,flySeed*.65+ochre*.70));`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=wick*vec3(1.9,.79,.14);`);
 };
 return m;
}

export function buildCampTent(level,{add,box,rod,curve,fly,dark,metal}){
 const pos=[],uv=[],idx=[];
 // Panels meet on the diagonal pole arcs. Slight inward sag follows the tension between poles.
 function point(face,u,t){
  const angle=t*Math.PI/2,r=Math.cos(angle),q=u*2-1;
  const faceRadius=r*(1-.075*(1-q*q)*Math.sin(t*Math.PI));
  const x=face%2===0?q*r:faceRadius,z=face%2===0?faceRadius:q*r;
  return [(face>=2?-x:x)*1.134,-.775+1.525*Math.sin(angle),(face>=2?-z:z)*1.481];
 }
 const rows=level?4:8,cols=8;
 for(let f=0;f<4;f++){
  const start=pos.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   pos.push(...point(f,i/cols,j/rows));uv.push(i/cols,j/rows);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   if(f===0&&j<rows/2&&i>=2&&i<6)continue;
   const a=start+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
   const triangles=f%2===0?[a,b,c,b,d,c]:[a,c,b,b,c,d];
   idx.push(...(j===rows-1?triangles.slice(0,3):triangles));
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();add(g,fly);
 box(2.22,.026,2.89,[0,-.76,0],dark);
 for(const u of [0,1])for(const face of [0,2]){
  const arc=[];for(let i=0;i<=8;i++){const p=point(face,u,i/8);p[1]+=.014;arc.push(p);}
  add(new T.TubeGeometry(new T.CatmullRomCurve3(arc.map(p=>new T.Vector3(...p))),level?6:12,.013,level?3:5,false),dark);
  if(!level){for(const t of [.22,.56,.81]){const a=point(face,u,t),b=point(face,u,t+.025);rod(a,b,.021,metal);}
   const foot=point(face,u,0);box(.09,.025,.085,[foot[0]*.98,-.762,foot[2]*.98],metal);}
 }
 for(const u of [.25,.75]){const seam=[];for(let i=0;i<=4;i++)seam.push(point(0,u,i/8));curve(seam,.011,dark);}
 const [x,y,z]=point(0,.75,.5);
 add(new T.CylinderGeometry(.059,.063,2*x+.045,level?6:10),fly,[0,y,z],[0,0,Math.PI/2]);
 for(const s of [-1,1])add(new T.CylinderGeometry(.065,.066,.035,8),dark,[s*x*.78,y,z],[0,0,Math.PI/2]);
 if(!level){
  box(.56,.064,1.56,[-.41,-.707,-.17],dark);
  add(new T.CylinderGeometry(.132,.126,.51,10),fly,[-.41,-.56,-.72],[0,0,Math.PI/2]);
  box(.40,.25,.45,[.58,-.628,-.57],dark);
  for(const dx of [-.12,.12])box(.035,.263,.46,[.58+dx,-.628,-.57],metal);
  rod([0,.65,.32],[0,.43,.32],.007,dark);
  const lamp=new T.CylinderGeometry(.048,.057,.102,8);for(let i=0;i<lamp.attributes.uv.count;i++)lamp.attributes.uv.setX(i,2);
  add(lamp,fly,[0,.37,.32]);for(const h of [.304,.436])add(new T.CylinderGeometry(.064,.062,.024,8),dark,[0,h,.32]);
 }
}
