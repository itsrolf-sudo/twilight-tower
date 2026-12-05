import * as T from './vendor/three.module.js';
export function addSignMaterials(m){
 const signs={deli:['#244237','#eee4bc',['GROCERY','& DELI']],laundry:['#183e5b','#d7dfd8',['LAUNDROMAT','WASH • DRY']],route:['#285b46','#ecece1',['NYC','WATER ROUTE']]};
 for(const[name,[bg,fg,lines]]of Object.entries(signs)){const c=document.createElement('canvas');c.width=512;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,512);ctx.strokeStyle=fg;ctx.lineWidth=10;ctx.strokeRect(15,15,482,482);ctx.fillStyle=fg;ctx.textAlign='center';lines.forEach((line,i)=>{ctx.font=`bold ${line.length>10?44:58}px Arial`;ctx.fillText(line,256,160+i*115);});ctx.fillStyle='#92928a';for(const y of[34,478]){ctx.beginPath();ctx.arc(256,y,5,0,Math.PI*2);ctx.fill();}for(let i=0;i<70;i++){ctx.fillStyle='rgba(70,60,45,.09)';ctx.fillRect((i*73)%512,(i*127)%512,2+i%9,1+i%4);}const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;m[name]=new T.MeshStandardMaterial({map,roughness:.65,metalness:.12});}
 m.yellow=new T.MeshStandardMaterial({color:0xd9a321,metalness:.45,roughness:.55});m.signalDark=new T.MeshStandardMaterial({color:0x171b19,roughness:.6});m.signalRed=new T.MeshStandardMaterial({color:0x8f1910,emissive:0xff2410,emissiveIntensity:0,roughness:.3});
}
export function streetSigns(put,rod,local,rotation,e,index){
 const t=-e.length*.3;
 // Yellow three-aspect signal head, separate lenses and projecting rain visors.
 if(index%3===0){rod('yellow',local(t,-4,3),local(t,6.8,3),.10);rod('yellow',local(t,6.7,3),local(t,6.7,5.1),.08);
 put('box','yellow',local(t,5.8,5.1),[.43,1.3,.35],rotation);
 // Hinged rear enclosure, mounting straps, backplate and rounded lens bezels.
 put('box','signalDark',local(t,5.8,5.07),[.57,1.47,.12],rotation);
 put('box','yellow',local(t,5.8,4.88),[.32,1.12,.12],rotation);
 for(const y of[5.3,6.3]){put('box','steel',local(t,y,4.77),[.5,.07,.07],rotation);put('ball','steel',local(t+.23,y,4.85),[.055,.055,.055],rotation);}
 put('box','yellow',local(t,3.1,3.03),[.34,.65,.24],rotation);
 for(let k=0;k<3;k++){put('ball','signalDark',local(t,6.2-k*.4,5.29),[.34,.34,.12],rotation);
 for(const side of[-1,1])put('box','yellow',local(t+side*.165,6.26-k*.4,5.39),[.035,.22,.27],rotation);put('ball',k===0?'signalRed':'signalDark',local(t,6.2-k*.4,5.3),[.25,.25,.09],rotation);put('box','yellow',local(t,6.36-k*.4,5.37),[.35,.06,.35],rotation);}

 }
 const sign=index%2?'deli':'laundry';put('box','iron',local(0,3.5,.32),[Math.min(4.8,e.length*.6),.95,.3],rotation);put('panel',sign,local(0,3.5,.49),[Math.min(4.6,e.length*.58),.85,1],rotation);
 put('box','shed',local(0,2.8,1),[Math.min(5,e.length*.65),.15,1.8],rotation);put('box','shed',local(0,2.6,1.85),[Math.min(5,e.length*.65),.4,.1],rotation);

}
