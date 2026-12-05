import * as T from './vendor/three.module.js';
let paint;
// Shared, mipmapped finish. Generated once at load, never during camp updates.
export function barrelPaint(){
 if(paint)return paint;
 const size=256,data=new Uint8Array(size*size*4);
 const hash=(x,y)=>{let n=Math.imul(x+31,374761393)^Math.imul(y+73,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 const field=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return T.MathUtils.lerp(T.MathUtils.lerp(hash(ix%32,iy),hash((ix+1)%32,iy),u),T.MathUtils.lerp(hash(ix%32,iy+1),hash((ix+1)%32,iy+1),u),v);};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const h=y/(size-1),grain=hash(x,y),patch=field(x/8,y/12),fine=field(x/2,y/3);
  const soot=T.MathUtils.smoothstep(h,.76,.99)*(.48+.3*patch);
  const bottom=1-T.MathUtils.smoothstep(h,.015,.16);
  const chip=T.MathUtils.smoothstep(patch*.7+fine*.3+grain*.12,.66,.81);
  const rust=Math.max(chip,bottom*(.35+.4*patch));
  const shade=(.84+.16*grain)*(1-soot*.85);
  const red=[150,36,25],oxide=[46+24*grain,27+10*grain,16];
  const i=(y*size+x)*4;
  for(let c=0;c<3;c++)data[i+c]=Math.round(T.MathUtils.lerp(red[c],oxide[c],rust)*shade);
  data[i+3]=255;
 }
 paint=new T.DataTexture(data,size,size);paint.colorSpace=T.SRGBColorSpace;
 paint.wrapS=T.RepeatWrapping;paint.wrapT=T.ClampToEdgeWrapping;
 paint.generateMipmaps=true;paint.minFilter=T.LinearMipmapLinearFilter;paint.magFilter=T.LinearFilter;paint.needsUpdate=true;
 return paint;
}
