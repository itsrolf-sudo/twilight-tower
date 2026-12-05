import * as T from './vendor/three.module.js';
// The map is rotated 29 degrees relative to north. Local sculpture front is +Z.
// Turn 15 degrees farther south into the open harbor from the previous SE heading.
export const LIBERTY_OCEAN_YAW=59*Math.PI/180;
const gauss=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
export function sculptedHead(level){
 const g=new T.SphereGeometry(1,[64,40,24][level],[48,28,18][level]),a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const px=a.getX(i),py=a.getY(i),pz=a.getZ(i),y=18.08+py*2.7;
  let x=px*1.72*(1-.16*Math.max(0,-py)),z=pz*1.58;
  if(pz>0){
   const f=Math.min(1,pz*4),ax=Math.abs(x);
   // Continuous cheek, jaw and brow planes, recessed sockets and projecting nose.
   z+=f*(.25*gauss(ax,y,.9,17.85,.55,.65)+.22*gauss(x,y,0,16.0,.8,.35)
    +.27*gauss(ax,y,.65,18.95,.6,.19)-.25*gauss(ax,y,.67,18.59,.48,.25)
    +.44*gauss(x,y,0,18.35,.22,.76)+.57*gauss(x,y,0,17.87,.29,.24)
    +.16*gauss(ax,y,.30,17.82,.16,.16)-.09*gauss(ax,y,.25,17.72,.12,.09)
    +.13*gauss(x,y,0,17.10,.52,.09)+.15*gauss(x,y,0,16.92,.5,.10)
    -.11*gauss(x,y,0,17.00,.52,.04)+.08*gauss(x,y,0,16.65,.58,.22));
  }
  a.setXYZ(i,x,y,z+.2);
 }
 g.computeVertexNormals();return g;
}
export function sculptedRobe(level){
 // Smooth spline silhouette, asymmetrical hanging pleats and overlapping mantle relief.
 const points=[new T.Vector3(7.4,-18,0),new T.Vector3(7,-12,0),new T.Vector3(6.3,-6,0),new T.Vector3(5.7,0,0),new T.Vector3(5.2,5,0),new T.Vector3(6.0,10,0),new T.Vector3(5.3,13.5,0),new T.Vector3(1.45,15.5,0)];
 const curve=new T.CatmullRomCurve3(points),rows=[80,48,28][level],sides=[96,64,40][level];
 const profile=[];for(let i=0;i<=rows;i++){const p=curve.getPoint(i/rows);profile.push(new T.Vector2(p.x,p.y));}
 const g=new T.LatheGeometry(profile,sides),a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),z=a.getZ(i),y=a.getY(i),angle=Math.atan2(z,x),front=Math.max(0,Math.sin(angle));
  const vertical=.19*Math.sin(angle*17+y*.045)+.12*Math.sin(angle*27-y*.08);
  const diagonal=front**3*(.34*Math.sin((y-x*.68)*1.2)+.09*Math.sin((y-x*.68)*2.4));
  const fold=vertical+diagonal*T.MathUtils.smoothstep(y,-1,9);
  a.setXYZ(i,x+Math.cos(angle)*fold+.18*Math.sin(y*.13),y,z*.68+Math.sin(angle)*fold);
 }
 g.computeVertexNormals();return g;
}
export function copperTextures(){
 const size=256,height=new Float32Array(size*size),rough=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4);
 const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
 const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,s=u*u*(3-2*u),t=v*v*(3-2*v);return T.MathUtils.lerp(T.MathUtils.lerp(hash(ix,iy),hash(ix+1,iy),s),T.MathUtils.lerp(hash(ix,iy+1),hash(ix+1,iy+1),s),t);};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)height[y*size+x]=noise(x*.12,y*.12)*.55+noise(x*.43,y*.43)*.28+hash(x,y)*.17;
 const get=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,h=get(x,y),n=new T.Vector3((get(x-1,y)-get(x+1,y))*.65,(get(x,y-1)-get(x,y+1))*.65,1).normalize();normal.set([Math.round((n.x*.5+.5)*255),Math.round((n.y*.5+.5)*255),Math.round((n.z*.5+.5)*255),255],i);const r=Math.round(210+h*36);rough.set([r,r,r,255],i);}
 const texture=data=>{const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,5);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;};
 return {normal:texture(normal),roughness:texture(rough)};
}
// Stroke inscription is merged into the sculpture, with no extra texture or draw call.
export function tabletInscription(stroke){
 const glyphs={J:[[[1,1],[1,.2],[.7,0],[.2,0],[0,.2]]],U:[[[0,1],[0,.2],[.2,0],[.8,0],[1,.2],[1,1]]],L:[[[0,1],[0,0],[1,0]]],Y:[[[0,1],[.5,.5],[1,1]],[[.5,.5],[.5,0]]],I:[[[.15,1],[.85,1]],[[.5,1],[.5,0]],[[.15,0],[.85,0]]],V:[[[0,1],[.5,0],[1,1]]],M:[[[0,0],[0,1],[.5,.4],[1,1],[1,0]]],D:[[[0,0],[0,1],[.65,1],[1,.7],[1,.3],[.65,0],[0,0]]],C:[[[1,.85],[.8,1],[.2,1],[0,.8],[0,.2],[.2,0],[.8,0],[1,.15]]],X:[[[0,1],[1,0]],[[1,1],[0,0]]]};
 for(const [line,text]of ['JULY IV','MDCCLXXVI'].entries()){
  const pitch=.36,width=.25,start=-(text.length*pitch)/2;
  [...text].forEach((char,i)=>{for(const path of glyphs[char]||[])stroke(path.map(([x,y])=>[start+i*pitch+x*width,1.8-line*.85+y*.5,.35]));});
 }
}
export function drapedSleeve(start,end,radius,level,loose=true){
 const a=new T.Vector3(...start),b=new T.Vector3(...end),axis=b.clone().sub(a),length=axis.length(),rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 const rows=[24,16,10][level],sides=[40,24,16][level],points=[];
 for(let i=0;i<=rows;i++){const t=i/rows;points.push(new T.Vector2(radius*(1-.28*t)+(loose?.4*Math.sin(t*Math.PI):.10*Math.sin(t*Math.PI)),t*length));}
 const g=new T.LatheGeometry(points,sides),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),t=y/length,angle=Math.atan2(z,x),fold=loose?(.14*Math.sin(angle*10+t*4)+.07*Math.sin(angle*17-t*8))*Math.sin(t*Math.PI):.025*Math.sin(angle*9);p.setXYZ(i,x+Math.cos(angle)*fold,y,z+Math.sin(angle)*fold);}
 g.computeVertexNormals();g.applyQuaternion(rotation);g.translate(...a.toArray());return g;
}
