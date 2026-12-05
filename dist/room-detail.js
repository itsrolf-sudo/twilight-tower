import * as T from './vendor/three.module.js';
let palette;
export function roomPalette(){if(palette)return palette;
 const material=(color,roughness=.85,glow=0)=>new T.MeshStandardMaterial({color,roughness,emissive:color,emissiveIntensity:glow});
 palette={plaster:material(0x73766a),cool:material(0x596467),wood:material(0x514b3d,.92),trim:material(0x77786c),fabric:material(0x484e47,1),dark:material(0x1c2426),paper:material(0x8d886e),art:material(0x5a4b40),lamp:material(0x858070),screen:material(0x182426,.48)};
 // Fine grain remains stable in world space rather than stretching over each board.
 palette.wood.onBeforeCompile=s=>{s.vertexShader='varying vec3 roomLocal;varying vec3 roomPosition;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n vec4 rp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n rp=instanceMatrix*rp;\n#endif\n roomPosition=(modelMatrix*rp).xyz;roomLocal=position;');s.fragmentShader='varying vec3 roomLocal;varying vec3 roomPosition;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float grain=sin(roomLocal.y*180.+sin(roomLocal.x*8.)*4.);float split=pow(max(0.,sin(roomLocal.y*47.+sin(roomLocal.x*11.)*.3)),24.);float damp=1.-smoothstep(0.,5.,roomPosition.y);diffuseColor.rgb*=.86+.12*grain;diffuseColor.rgb*=1.-split*.3;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.48,.55,.43),damp*.6);');};
 return palette;
}
export function furnishRoom(put,{x,y,z,e,width,height,residential,seed}){
 const m=roomPalette(),tx=e.dx/e.length,tz=e.dz/e.length,depth=3.3+(seed%3)*.3,w=Math.max(width,e.pitch*.92),floor=y-height/2-.45,h=e.floor*.88;
 const p=(mat,u,v,d,sx,sy,sz,roll=0)=>put(mat,x+tx*u-e.nx*d,floor+v,z+tz*u-e.nz*d,sx,sy,sz,e.rotation,roll);
 const wall=seed%3?m.plaster:m.cool;
 p(wall,0,h/2,depth,w,h,.10);p(m.wood,0,0,depth/2,w,.10,depth);p(m.trim,0,h,depth/2,w,.08,depth);
 for(const side of[-1,1]){p(wall,side*w/2,h/2,depth/2,.08,h,depth);p(m.trim,side*(w/2-.06),.13,depth/2,.07,.20,depth);}
 p(m.trim,0,.13,depth-.08,w,.20,.08);
 // Recessed rear doorway, frame and handle.
 p(m.wood,w*.25,.32,depth-.55,w*.30,1.5,.08,.8);for(const side of[-1,1])p(m.trim,w*.25+side*w*.16,1.04,depth-.14,.055,2.1,.06);p(m.trim,w*.25,2.1,depth-.14,w*.36,.07,.06);p(m.lamp,w*.35,1,depth-.13,.035,.04,.035);
 // Ceiling luminaire, artwork and a bookcase add recognizable scale behind the glazing.
 p(m.trim,.25,.18,depth*.55,.48,.16,.48,.3);p(m.dark,0,h-.12,depth*.55,.20,.12,.20);
 p(m.dark,-w*.24,1.55,depth-.11,w*.32,.58,.06);p(m.art,-w*.24,1.48,depth-.15,w*.28,.50,.02,.22);
 if(residential&&seed%2===0){
  p(m.fabric,0,.43,2.05,w*.73,.34,.72);p(m.fabric,-.12,.61,2.38,w*.73,.48,.15,.22);
  for(const side of[-1,1]){p(m.fabric,side*w*.34,.65,2.05,.14,.35,.73);p(m.paper,side*w*.17,.65,2.18,w*.20,.18,.30);}
  p(m.wood,.18,.22,1.1,w*.55,.075,.48,.25);for(const side of[-1,1])p(m.dark,side*w*.21,.19,1.1,.05,.38,.35);
 }else{
  p(m.wood,0,.46,1.65,w*.72,.08,.65,-.28);for(const side of[-1,1])p(m.dark,side*w*.29,.37,1.65,.055,.74,.5);
  p(m.dark,.22,.22,1.5,.54,.34,.055,.8);p(m.screen,.22,.22,1.465,.48,.28,.012,.8);p(m.dark,0,.88,1.86,.06,.20,.06);p(m.dark,0,.815,1.5,.43,.025,.16);
  p(m.fabric,0,.48,1.05,.45,.12,.43);p(m.fabric,0,.83,.87,.45,.55,.09);p(m.dark,0,.22,1.05,.08,.44,.08);
 }
 // Fallen shelves, scattered books and flood marks reuse the old furniture budget.
 for(let shelf=0;shelf<2;shelf++)p(m.wood,-w*.25,.18+shelf*.12,2.6,w*.5,.07,.30,(seed%3-.8)*.24);
 for(let book=0;book<6;book++)p(book%2?m.art:m.paper,Math.sin(seed+book*2)*w*.34,.08,1.0+(book%3)*.53,.21,.045,.27,book*.31);
 p(m.dark,0,.48,depth-.07,w*.85,.55,.015);p(m.cool,-w*.22,1.45,depth-.075,w*.2,.72,.018);

 // Pleated curtains stay to the sides, retaining a clear view into the room.
 if(residential)for(const side of[-1,1])for(let fold=0;fold<3;fold++)p(m.fabric,side*(width/2-.04-fold*.045),h*(.53+fold*.045),.15+fold%2*.04,.045,h*(.52+((seed+fold)%3)*.10),.055);
}
