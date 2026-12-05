// Sample the visible sky's lower cloud deck along the solar direction.
// This scalar couples the direct light and lens bloom to the moving clouds.
const fract=x=>x-Math.floor(x);
const hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453);
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y);
 let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function clouds(x,y,octaves){
 let sum=0,weight=.5;
 for(let i=0;i<octaves;i++){
  sum+=noise(x,y)*weight;
  [x,y]=[(.8*x+.6*y)*2.03+17.3,(-.6*x+.8*y)*2.03+17.3];
  weight*=.5;
 }
 return sum;
}
export function solarTransmission(time,octaves){
 const divisor=.04333333+.16*Math.hypot(.4,.04333333,1);
 const x=-.4/divisor*3.1+time*.0007,y=-1/divisor*3.1+time*.00018;
 const u=x+(noise(x*.48+3.7,y*.48+3.7)-.5)*.85;
 const v=y+(noise(x*.48-8.1,y*.48-8.1)-.5)*.85;
 const broad=clouds(u,v,octaves),detail=clouds(u*3.7+broad*.9,v*3.7+4,octaves);
 const t=Math.max(0,Math.min(1,(broad-.48)/.17));
 const erosion=(1-detail)*.065*(1-t*t*(3-2*t));
 return Math.exp(-Math.max(0,broad*.78+detail*.22+.055*(1-Math.abs(2*detail-1))*(broad-.4)-erosion-.375)*32.4);
}
