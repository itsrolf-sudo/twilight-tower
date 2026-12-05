import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

export function windowACMaterial(){
 const atlas=new T.TextureLoader().load('./assets/window-ac/cabinet.webp');
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
 return new T.MeshStandardMaterial({map:atlas,roughness:.68,metalness:.31,vertexColors:true});
}

// Negative local Z points out of the facade. Keep the coil recessed behind
// the folded cabinet lips and seat the two angle brackets under the sill.
export function windowACGeometry(){
 const parts=[];
 function box(x,y,z,w,h,d,tiles,tint=0xffffff,tilt=0){
  const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,color=new T.Color(tint),colors=[];
  for(let i=0;i<uv.count;i++){
   const tile=tiles[Math.floor(i/4)]??1;
   uv.setXY(i,(tile+.012+uv.getX(i)*.976)/3,.012+uv.getY(i)*.976);
   colors.push(color.r,color.g,color.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.rotateX(tilt);g.translate(x,y,z);parts.push(g);
 }
 box(0,0,0,.76,.41,.52,[2,2,1,1,1,0]);
 for(const x of [-.39,.39])box(x,0,-.008,.035,.45,.56,[]);
 for(const y of [-.216,.216])box(0,y,-.012,.81,.031,.58,[]);
 box(0,-.032,-.274,.75,.014,.021,[],0xb1b1a5);
 for(const x of [-.245,.245]){
  box(x,-.246,.02,.038,.042,.53,[],0x73756c);
  box(x,-.35,.09,.032,.032,.42,[],0x77786d,.52);
 }
 const result=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());return result;
}
