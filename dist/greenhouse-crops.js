import * as T from './vendor/three.module.js';

// Build all the leaves and stems of a greenhouse in one shared vertex buffer.
export function greenhouseCrops() {
 const positions=[], colors=[], uvs=[], indices=[];
 const palette=['#43662f','#77913b','#537b34','#90a647','#718638'].map(hex=>new T.Color(hex));
 const stemColor=new T.Color('#638448'),cane=new T.Color('#917745'),blossom=new T.Color('#e1ba3d');
 function vertex(x,y,z,color,shade,u,v) {
  positions.push(x,y,z);colors.push(color.r*shade,color.g*shade,color.b*shade);uvs.push(u,v);
  return positions.length/3-1;
 }
 function stem(x,y,z,dx,dy,dz,radius,color=stemColor) {
  const start=positions.length/3;
  // Horizontal ring sections suit upright stems and inclined leaf stalks.
  for(let end=0;end<2;end++)for(let side=0;side<3;side++){
   const a=side*2*Math.PI/3,r=radius*(1-end*.35);
   vertex(x+dx*end+r*Math.cos(a),y+dy*end,z+dz*end+r*Math.sin(a),color,.85+end*.15,.95,.5);
  }
  for(let i=0;i<3;i++){const j=(i+1)%3;indices.push(start+i,start+i+3,start+j,start+j,start+i+3,start+j+3);}
 }
 function leaf(x,y,z,a,length,width,lift,curl,color,coarse=false) {
  const sideX=Math.cos(a),sideZ=-Math.sin(a),alongX=-sideZ,alongZ=sideX;
  const start=positions.length/3;
  const broad=width/length>.31;
  const panel=broad?1:width/length>.26?0:2;
  const sweep=.12*Math.sin(2.7*a);
  function point(t,spread,height,u,shade){
   spread+=sweep*t*t;
   vertex(x+alongX*t*length+sideX*spread*width,y+t*lift+height,z+alongZ*t*length+sideZ*spread*width,color,shade,(4+panel*129+u*123)/512,t);
  }
  if(!coarse){
   // A curved blade with a raised midrib, asymmetric margins and fine serration.
   const rows=7;
   for(let row=0;row<rows;row++){
    const t=row/(rows-1),envelope=Math.pow(Math.sin(Math.PI*t),broad?.68:.95);
    for(let side=-1;side<=1;side++){
     const serration=1+.065*Math.sin(row*4.8+a*2.);
     const spread=side*envelope*(side<0?1:.91)*serration;
     const cup=(1-Math.abs(side))*width*.18*Math.sin(Math.PI*t)-Math.abs(side)*width*.14*envelope;
     const droop=-curl*t*t+Math.sin(t*Math.PI*2+a)*width*.025*Math.abs(side);
     point(t,spread,cup+droop,side*.5+.5,.88+.18*(1-Math.abs(side))+.045*Math.sin(a+row*1.7));
    }
   }
   for(let row=0;row<rows-1;row++)for(let side=0;side<2;side++){
    const i=start+row*3+side;indices.push(i,i+3,i+1,i+1,i+3,i+4);
   }
   return;
  }
  point(0,0,0,.5,.65);
  point(broad?.22:.39,-1,-width*.20,0,.93);
  point(.46,0,width*.24,.5,1.15);
  point(broad?.24:.42,.91,-width*.13,1,.89);
  if(coarse){
   point(1,0,-curl,.5,.95);
   indices.push(start,start+1,start+2,start,start+2,start+3,start+1,start+4,start+2,start+2,start+4,start+3);
  }else{
   // A cupped rosette has a broad ruffled edge; tomato leaflets taper and droop.

   point(.62,-(broad?.97:.68),-curl*.16,.08,.88);
   point(.65,broad?.86:.62,-curl*.09,.92,.98);
   point(.81,broad?-.62:-.38,-curl*.51,.20,.83);
   point(.84,broad?.58:.35,-curl*.40,.80,.91);
   point(.76,.01,-curl*.15,.50,1.07);
   point(1,-.09,-curl,.5,.94);
   for(const i of [0,1,2,0,2,3,1,4,2,2,5,3,4,8,2,2,8,5,4,6,8,8,7,5,6,9,8,8,9,7])indices.push(start+i);
  }
 }
 function plant(x,z,seed,tall,far,seedling=false) {
  const phase=seed*2.39996,base=.715,herb=seed%2===0;
  const height=tall?.70+seed%3*.06:herb?.36:.12;
  if(seedling){
   for(let i=0;i<3;i++){
    const a=phase+i*2.4,dx=Math.sin(a)*.085,dz=Math.cos(a)*.085;
    stem(x+dx,base,z+dz,0,.072,0,.004);
    for(const k of[-1,1])leaf(x+dx,base+.065,z+dz,a+k*1.55,.087,.031,.043,.014,palette[(seed+i)%5],true);
   }
   return .11;
  }
  stem(x,base,z,0,height,0,.012);
  if(tall){
   if(!far&&seed%2===0){
    stem(x+.037,base,z-.024,.012,height+.22,.009,.008,cane);
    // A short tendril curls from a leaf node back around the supporting cane.
    let px=x,py=base+height*.73,pz=z;
    for(let n=1;n<=6;n++){const a=n*1.13,nx=x+.038+.023*Math.cos(a),ny=py+.006,nz=z-.024+.023*Math.sin(a);
     stem(px,py,pz,nx-px,ny-py,nz-pz,.0025);px=nx;py=ny;pz=nz;}
   }
   const branches=far?2:4;
   for(let j=0;j<branches;j++){
    const a=phase+j*2.4,y=base+height*(j+.4)/branches,dx=Math.sin(a)*.18,dz=Math.cos(a)*.18;
    stem(x,y,z,dx,.07,dz,.008);
    const leaves=far?1:3;
    for(let k=0;k<leaves;k++){
     const t=k===2?1:.55;
     leaf(x+dx*t,y+.07*t,z+dz*t,a+(k===2?0:k?1.05:-1.05),.15,.045,.045,.065,palette[(seed+j+k)%5],far);
    }
   }
  }else{
   if(!far&&!herb){
    const angle=phase+.7,dx=.12*Math.cos(angle),dz=.12*Math.sin(angle);
    stem(x,base+.06,z,dx,.077,dz,.0035);
    for(let i=0;i<5;i++){const a=i*1.2566,c=Math.cos(a),s=Math.sin(a),j=positions.length/3;
     vertex(x+dx,base+.137,z+dz,blossom,.72,.95,.5);
     vertex(x+dx+.027*c,base+.148,z+dz+.027*s,blossom,1,.95,.5);
     vertex(x+dx+.014*c-.009*s,base+.14,z+dz+.014*s+.009*c,blossom,.93,.95,.5);
     indices.push(j,j+1,j+2);}
   }
   const leaves=far?4:10;
   for(let j=0;j<leaves;j++){
    const t=j/leaves,a=herb?phase+Math.floor(j/2)*1.63+(j%2)*Math.PI:phase+j*2.4;
    const vigor=far?1:.94+.12*Math.sin(seed*1.7+j*3.1);
    leaf(x,base+height*t,z,a+.13*(vigor-1),(herb?.22:.29)*(1-.38*t)*vigor,(herb?.067:.119)*vigor,.07+t*.13,(herb?.045:.095)*vigor,palette[(seed+Math.floor(j/3))%5],far);
   }
  }
  return height;
 }
 function pepper(x,y,z,seed){
  const a=seed*2.4,dx=.06*Math.cos(a),dz=.06*Math.sin(a);
  stem(x,y+.065,z,dx,-.015,dz,.004);
  const start=positions.length/3,c=new T.Color(seed%2?0xb35531:0x527535);
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
   const angle=i*Math.PI/4,r=[.009,.038,.034,.009][j]*(i%2?.9:1);
   vertex(x+dx+r*Math.cos(angle),y+.05-j*.031,z+dz+r*Math.sin(angle),c,1-j*.09,.95,.5);
  }
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   const k=start+j*8+i,next=start+j*8+(i+1)%8;
   indices.push(k,next,k+8,next,next+8,k+8);
  }
 }
 function tomatoTruss(x,y,z,angle,radius,reach){
  const dx=Math.sin(angle)*reach,dz=Math.cos(angle)*reach;
  stem(x,y,z,dx,.084,dz,.005);
  stem(x+dx,y+.084,z+dz,0,-(.084-radius),0,.004);
  if(angle%4<1){
   const petal=new T.Color('#d4b85a');
   for(let k=0;k<5;k++){
    const a=k*Math.PI*.4,ox=Math.sin(a),oz=Math.cos(a),i=positions.length/3;
    vertex(x+dx,y+.084,z+dz,petal,.8,.95,.5);
    vertex(x+dx+ox*.018-oz*.006,y+.092,z+dz+oz*.018+ox*.006,petal,1,.95,.5);
    vertex(x+dx+ox*.025,y+.086,z+dz+oz*.025,petal,1,.95,.5);indices.push(i,i+1,i+2);
   }
  }
  const fruitTop=y+radius;
  for(let i=0;i<5;i++){
   const a=angle+i*2*Math.PI/5;
   const ox=Math.sin(a),oz=Math.cos(a),base=positions.length/3;
   vertex(x+dx-oz*.004,fruitTop,z+dz+ox*.004,stemColor,.8,.95,.5);
   vertex(x+dx+oz*.004,fruitTop,z+dz-ox*.004,stemColor,.9,.95,.5);
   vertex(x+dx+ox*radius*.72,fruitTop-radius*.23,z+dz+oz*radius*.72,stemColor,1,.95,.5);
   indices.push(base,base+1,base+2);
  }
 }
 function vine(x,z,phase){
  const dx=.105*Math.sin(phase),dz=.105*Math.cos(phase);
  // Trail over the lip so the leaves do not disappear inside the pot.
  x+=.14*Math.sin(phase);z+=.14*Math.cos(phase);
  const drop=.33+.10*Math.sin(phase);
  stem(x,1.74,z,dx,-drop,dz,.009);
  for(let i=0;i<7;i++){const t=i/7;leaf(x+t*dx,1.74-t*drop,z+t*dz,phase+i*2.4,.17-.035*t,.072-.022*t,.025,.068,palette[i%4]);}
 }
 function espalier(x,z,height,phase,base=.71){
  const leafColor=new T.Color('#526c35');
  for(let i=0;i<8;i++){
   const t=i/8,dx=.045*Math.sin(phase+i),next=.045*Math.sin(phase+i+1);
   stem(x+dx,base+t*height,z,next-dx,height/8,0,.006);
   leaf(x+dx,base+.01+t*height,z,phase+2.4*i,.14+.035*(i%3),.055,.06,.035,leafColor,true);
  }
 }
 function geometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 return {plant,espalier,pepper,tomatoTruss,vine,geometry};
}
