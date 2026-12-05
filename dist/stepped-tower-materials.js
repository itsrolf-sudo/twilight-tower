import * as T from './vendor/three.module.js';
let shared;
const fract=x=>x-Math.floor(x),hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453);
// Shared, deterministic PBR tiles. UVs are in metres, so mortar and metal wear
// keep the same physical size on a pier, cornice or crown panel.
function tile(kind){
 const n=512,color=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4),height=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,k=i*4,u=x/n,v=y/n,grain=hash(x,y),broad=hash(Math.floor(x/32),Math.floor(y/64));
  let rgb,r,h;
  if(kind==='brick'){
   const row=Math.floor(v*32),col=Math.floor(u*8+(row%2)*.5),a=fract(u*8+(row%2)*.5),b=fract(v*32);
   const mortar=a<.035||b<.10,variation=hash(col,row),stain=(1-v)*.06;
   const shade=.76+variation*.25+grain*.07-stain;
   rgb=mortar?[100,94,79]:[165*shade,148*shade,118*shade];r=mortar?.96:.83+grain*.1;h=mortar?.15:.72+grain*.13;
  }else if(kind==='stone'){
   const pores=grain>.97?.75:1,shade=(.89+.10*broad+.05*grain)*pores;
   rgb=[191*shade,177*shade,150*shade];r=.76+grain*.15;h=.58+grain*.2;
  }else{
   // Green oxidation with irregular brown runoff and exposed seam edges.
   const panel=hash(Math.floor(u*4),Math.floor(v*4)),rivulet=Math.pow(.5+.5*Math.sin(u*233+Math.sin(v*17)*.8),18);
   const patina=.55+.18*Math.sin(u*19+Math.sin(v*23))+.15*broad+.12*grain;
   const rust=rivulet*(.3+.7*panel),shade=.82+.18*panel;
   rgb=[(70+patina*39+rust*52)*shade,(106+patina*55-rust*28)*shade,(91+patina*46-rust*38)*shade];r=.64+patina*.2;h=.46+grain*.12+rust*.12;
  }
  for(let c=0;c<3;c++)color[k+c]=Math.max(0,Math.min(255,rgb[c]));color[k+3]=255;
  rough[k]=rough[k+1]=rough[k+2]=r*255;rough[k+3]=255;height[i]=h;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(y*n+x)*4,dx=(height[y*n+(x+1)%n]-height[y*n+(x+n-1)%n])*1.6,dy=(height[((y+1)%n)*n+x]-height[((y+n-1)%n)*n+x])*1.6,d=1/Math.hypot(dx,dy,1);
  normal[k]=(-dx*d*.5+.5)*255;normal[k+1]=(-dy*d*.5+.5)*255;normal[k+2]=(d*.5+.5)*255;normal[k+3]=255;
 }
 const make=(data,srgb=false)=>{const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
 return {map:make(color,true),normalMap:make(normal),roughnessMap:make(rough)};
}
export function steppedTowerMaterials(){
 if(shared)return shared;
 const brick=new T.MeshStandardMaterial({...tile('brick'),roughness:1,normalScale:new T.Vector2(.48,.48)});
 const stone=new T.MeshStandardMaterial({...tile('stone'),roughness:1,normalScale:new T.Vector2(.22,.22)});
 const copper=new T.MeshStandardMaterial({...tile('copper'),roughness:1,metalness:.35,normalScale:new T.Vector2(.32,.32)});
 const bronze=new T.MeshStandardMaterial({color:0x62584a,roughness:.57,metalness:.7});
 const dark=new T.MeshStandardMaterial({color:0x353b39,roughness:.77,metalness:.35});
 const roof=new T.MeshStandardMaterial({map:stone.map,normalMap:stone.normalMap,roughnessMap:stone.roughnessMap,color:0x62625b,roughness:1,normalScale:new T.Vector2(.4,.4)});
 const windows=new T.MeshStandardMaterial({color:0x75818a,roughness:.42,metalness:.28});
 windows.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 towerWindowUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n towerWindowUV=uv;');
  s.fragmentShader='varying vec2 towerWindowUV;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 cell=fract(towerWindowUV),aa=max(fwidth(towerWindowUV),vec2(.001));
   float seed=fract(sin(dot(floor(towerWindowUV),vec2(91.7,173.3)))*43758.5453);
   float pane=smoothstep(.06,.06+aa.x,cell.x)*(1.-smoothstep(.94-aa.x,.94,cell.x))*smoothstep(.16,.16+aa.y,cell.y)*(1.-smoothstep(.91-aa.y,.91,cell.y));
   float mullion=1.-smoothstep(.015,.015+aa.x,abs(cell.x-.5));
   float transom=1.-smoothstep(.012,.012+aa.y,abs(cell.y-.59));
   float blind=step(.64,seed)*smoothstep(.45+seed*.32,.45+seed*.32+aa.y,cell.y);
   float slats=.78+.22*smoothstep(.25,.45,fract(cell.y*25.));
   vec3 interior=mix(vec3(.055,.075,.085),vec3(.29,.23,.15),seed*seed);
   float desk=(1.-smoothstep(.30,.30+aa.y,cell.y))*step(.16,cell.x)*step(cell.x,.84);
   interior*=1.-desk*.52;
   interior=mix(interior,vec3(.31,.29,.24)*slats,blind*.8);
   float dirt=1.-smoothstep(.16,.34,cell.y);
   diffuseColor.rgb=mix(vec3(.105,.095,.078),mix(diffuseColor.rgb*.40,interior,.62)*(1.-dirt*.2),pane);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.12,.10),max(mullion,transom)*pane);
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.78,.29,pane*(1.-max(mullion,transom)))*(1.+dirt*.13);');
 };
 windows.customProgramCacheKey=()=> 'stepped-tower-recessed-rooms-v1';
 return shared={brick,stone,copper,bronze,dark,roof,windows};
}
