import {oceanUniforms} from './render-settings.js';
// Six dispersive Gerstner bands. Sum of horizontal steepness remains < .22,
// including the maximum developer amplitude, so the inverse is single-valued.
export const waves=[
 {a:.35,k:.085,x:1,z:.3,q:.62},{a:.18,k:.18,x:.3,z:1,q:.56},
 {a:.09,k:.43,x:-.7,z:.6,q:.46},{a:.045,k:.84,x:.8,z:-.6,q:.38},
 {a:.022,k:1.42,x:-.4,z:-.92,q:.30},{a:.010,k:2.31,x:.96,z:.28,q:.22}
].map(w=>({...w,s:Math.sqrt(9.81*w.k*Math.hypot(w.x,w.z)),magnitude:w.k*Math.hypot(w.x,w.z),dx:w.x/Math.hypot(w.x,w.z),dz:w.z/Math.hypot(w.x,w.z)}));
const scratch={};
export function gerstnerPoint(x,z,t,out={}){
 const amp=oceanUniforms.oceanAmplitude.value,[c,s]=oceanUniforms.oceanWind.value;
 let ox=0,oz=0,y=0,gx=0,gz=0,jxx=1,jxz=0,jzz=1,vy=0,vx=0,vz=0,compression=0;
 for(const w of waves){
  const dx=w.dx*c-w.dz*s,dz=w.dx*s+w.dz*c,k=w.magnitude;
  const phase=(x*dx+z*dz)*k+t*w.s,sn=Math.sin(phase),cs=Math.cos(phase),a=w.a*amp;
  y+=a*sn;ox+=dx*w.q*a*cs;oz+=dz*w.q*a*cs;
  gx+=a*k*dx*cs;gz+=a*k*dz*cs;const bend=w.q*a*k*sn;
  jxx-=bend*dx*dx;jxz-=bend*dx*dz;jzz-=bend*dz*dz;
  vy+=a*w.s*cs;vx-=w.q*a*w.s*dx*sn;vz-=w.q*a*w.s*dz*sn;compression+=a*k*sn;
 }
 const det=jxx*jzz-jxz*jxz,dx=(jzz*gx-jxz*gz)/det,dz=(jxx*gz-jxz*gx)/det,len=Math.hypot(dx,1,dz);
 out.x=x+ox;out.z=z+oz;out.height=y;out.normalX=-dx/len;out.normalY=1/len;out.normalZ=-dz/len;out.velocityY=vy-dx*vx-dz*vz;out.compression=compression;return out;
}
function inverseOcean(x,z,t){
 const amp=oceanUniforms.oceanAmplitude.value,[c,s]=oceanUniforms.oceanWind.value;let qx=x,qz=z;
 for(let i=0;i<4;i++){
  let ox=0,oz=0;
  for(const w of waves){const dx=w.dx*c-w.dz*s,dz=w.dx*s+w.dz*c,offset=w.q*w.a*amp*Math.cos((qx*dx+qz*dz)*w.magnitude+t*w.s);ox+=dx*offset;oz+=dz*offset;}
  qx=x-ox;qz=z-oz;
 }
 scratch.x=qx;scratch.z=qz;return scratch;
}
export function sampleOcean(x,z,t,out={}){const q=inverseOcean(x,z,t);return gerstnerPoint(q.x,q.z,t,out);}
export function wave(x,z,t){
 const q=inverseOcean(x,z,t),[c,s]=oceanUniforms.oceanWind.value;let h=0;
 for(const w of waves){const dx=w.dx*c-w.dz*s,dz=w.dx*s+w.dz*c;h+=w.a*Math.sin((q.x*dx+q.z*dz)*w.magnitude+t*w.s);}
 return h*oceanUniforms.oceanAmplitude.value;
}
const f=n=>Number.isInteger(n)?n.toFixed(1):Number(n.toPrecision(12)).toString();
export const oceanWaveGLSL=`uniform float oceanAmplitude;uniform vec2 oceanWind;
void gerstnerPoint(vec2 p,float t,out vec3 displaced,out vec3 normal,out float compression){
 vec2 offset=vec2(0.),gradient=vec2(0.);float height=0.,jxx=1.,jxz=0.,jzz=1.;compression=0.;
 ${waves.map((w,i)=>`{
 vec2 d=mat2(oceanWind.x,oceanWind.y,-oceanWind.y,oceanWind.x)*vec2(${f(w.dx)},${f(w.dz)});
 float k=${f(w.k*Math.hypot(w.x,w.z))},a=${f(w.a)}*oceanAmplitude,q=${f(w.q)};
 float phase=dot(p,d)*k+t*${f(w.s)},sn=sin(phase),cs=cos(phase);
 height+=a*sn;offset+=d*q*a*cs;gradient+=d*a*k*cs;
 float bend=q*a*k*sn;jxx-=bend*d.x*d.x;jxz-=bend*d.x*d.y;jzz-=bend*d.y*d.y;compression+=a*k*sn;
 }`).join('\n')}
 float det=jxx*jzz-jxz*jxz;vec2 slope=vec2(jzz*gradient.x-jxz*gradient.y,jxx*gradient.y-jxz*gradient.x)/det;
 normal=normalize(vec3(-slope.x,1.,-slope.y));displaced=vec3(p.x+offset.x,height,p.y+offset.y);
}
void sampleOcean(vec2 p,float t,out float height,out vec3 normal,out float compression){
 vec2 q=p;vec3 displaced;
 for(int i=0;i<4;i++){gerstnerPoint(q,t,displaced,normal,compression);q+=p-displaced.xz;}
 gerstnerPoint(q,t,displaced,normal,compression);height=displaced.y;
}`;
