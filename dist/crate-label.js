import * as T from './vendor/three.module.js';
export const CRATE_LABEL='RATS INSIDE';
// One small shared, mipmapped label for every side of all three instanced crates.
export function crateLabelTexture(makeCanvas=()=>typeof document==='undefined'?null:document.createElement('canvas')){
 const canvas=makeCanvas();if(!canvas)return null;canvas.width=512;canvas.height=192;const c=canvas.getContext('2d');
 c.fillStyle='#162b35';c.fillRect(0,0,512,192);c.fillStyle='#57ced8';c.fillRect(0,0,512,14);c.fillRect(0,178,512,14);
 c.strokeStyle='#779da9';c.lineWidth=3;c.strokeRect(10,22,492,148);
 c.fillStyle='#e2f4ed';c.font='900 58px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(CRATE_LABEL,256,98,470);
 // Sparse abrasion, leaving the warning legible.
 c.fillStyle='rgba(67,55,36,.14)';for(let i=0;i<80;i++){const x=(i*137)%512,y=(i*71)%192;c.fillRect(x,y,2+i%9,1);}
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}
