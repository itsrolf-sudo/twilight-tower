import {windowRows} from './facade-layout.js';
// Shared box instances carry the architectural relief. No unique textures,
// transparent panes or lights are allocated per building.
export function addArchitecturalRelief(b,e,spec,put,m){
 const {nx,nz,rotation:rot}=e,ux=e.dx/e.length,uz=e.dz/e.length,roof=b.h-4;
 const at=(t,y,out,w,h,d,material=m.stone,roll=0)=>put(material,e.a[0]+e.dx*t+nx*out,y,e.a[1]+e.dz*t+nz*out,w,h,d,rot,roll);
 if(roof<2)return;
 const facadeTrim=spec.archetype==='cast-iron-loft'?(m.ironPaint??m.trim):spec.style==='tenement'?(m.terracotta??m.stone):m.stone;
 const bottom=b.bottom??-4,loft=spec.style==='loft',housing=spec.style==='housing',curtain=spec.style==='curtain';
 const historicOffice=spec.style==='masonry'&&['midtown','financial'].includes(spec.family);
 const darkCornice=loft||spec.style==='tenement';
 // Reference-led base/shaft/capital hierarchy, using the existing instance budget.
 if(!curtain&&!housing){
  const cornice=darkCornice?m.trim:facadeTrim;
  at(.5,roof-.72,.19,e.length,.42,.45,cornice);
  at(.5,roof-.30,.30,e.length,.12,.76,cornice);
  for(let j=0;j<Math.min(24,e.bays*2);j++){
   const t=(j+.5)/Math.min(24,e.bays*2);
   at(t,roof-.95,.24,.16,.36,.42,cornice);
  }
 }
 // Deep loading headers, narrow apartment entries and stepped metalwork give
 // the street a different silhouette even before individual windows resolve.
 if(spec.archetype==='warehouse-loft'&&bottom<1&&e.length>9){
  const t=.5/e.bays,w=Math.min(3.3,e.pitch*.90);
  at(t,3.68,.27,w+.30,.29,.56,m.metal);
  for(const side of [-1,1])at(t+side*w*.49/e.length,2.1,.20,.14,2.88,.37,m.metal);
 }
 if(spec.archetype==='deco-office'||spec.archetype==='gothic-office'){
  for(let j=1;j<e.bays;j+=3){
   const t=j/e.bays,h=Math.min(4.8,roof-bottom-.4);
   if(h>.8){at(t,roof-h/2-.16,.25,.49,h,.48,facadeTrim);at(t,roof-h*.34-.16,.45,.21,h*.68,.24,facadeTrim);}
  }
 }
 if(spec.archetype==='prewar-apartment'&&bottom<1&&e.length>6){
  const w=Math.min(e.pitch,2.4);
  at(.5,1.75,.09,w,3.3,.19,m.shop);
  at(.5,3.55,.69,w+1.2,.23,1.4,m.trim);
  for(const side of [-1,1])at(.5+side*(w/2+.12)/e.length,1.8,.21,.21,3.5,.43,m.stone);
 }
 if(historicOffice){
  // Rusticated lower stories and a tall framed central lobby, distinct from shops.
  if(bottom<1){
   for(let y=.6;y<6;y+=.72)for(const t of[.035,.965])at(t,y,.13,Math.min(.9,e.pitch*.4),.58,.28,m.stone);
   at(.5,3.0,.08,Math.min(2.7,e.pitch*.9),4.6,.16,m.shop);
   for(const side of[-1,1])at(.5+side*Math.min(1.55,e.pitch*.5)/e.length,3.0,.24,.28,4.9,.48,m.stone);
   at(.5,5.5,.26,Math.min(3.4,e.pitch+ .5),.35,.58,m.stone);
  }
  // Recessed-looking spandrel panels emphasize vertical Art Deco window bays.
  for(const y of windowRows(b,e).filter(y=>y<48))for(let j=0;j<e.bays;j++){
   at((j+.5)/e.bays,y-spec.floor*.43,.055,e.pitch*spec.opening[0]*.88,.32,.12,m.trim);
  }
 }
 // Projecting capitals, deep cast-iron/stone piers, and spandrel ledges.
 if(spec.piers){
  const width=loft?.24:.32;for(let j=0;j<=e.bays;j++){const t=j/e.bays;if(t===0||t===1)continue;at(t,(Math.max(bottom,0)+roof)/2,.12,width,roof-Math.max(bottom,0)-.3,.32,loft?facadeTrim:m.stone);at(t,roof-.8,.18,width+.22,.28,.44,loft?facadeTrim:m.stone);}
  const bands=loft?Array.from({length:Math.min(14,Math.ceil(b.h/spec.floor))},(_,i)=>-4+(i+1)*spec.floor):[6.5,roof-2*spec.floor];
  for(const y of bands)if(y>Math.max(bottom,.5)&&y<roof-.4){at(.5,y,.16,e.length,.17,.4,loft?facadeTrim:m.stone);at(.5,y-.2,.1,e.length,.12,.26);}
 }
 if(spec.cornice!=='simple'){
  at(.5,roof-.4,.19,e.length,.18,.55,spec.style==='tenement'||loft?facadeTrim:m.stone);
  at(.5,roof-.1,.23,e.length,.13,.66,spec.style==='tenement'||loft?facadeTrim:m.stone);
 }
 if(housing){
  // Plain coping and regular AC sleeves distinguish mid-century housing.
  at(.5,roof-.12,.03,e.length,.24,.22);at(.5,2.4,.06,e.length,.18,.24);
  if(bottom<1&&e.length>10){at(.5,1.7,.06,2.5,3.0,.12,m.shop);at(.5,3.3,.55,3.2,.16,1.1,m.metal);for(const side of[-1,1])at(.5+side*1.3/e.length,1.7,.12,.12,3.0,.2,m.trim);}
  // Simple paired sash, concrete sleeves and unornamented brick piers.
  for(const y of windowRows(b,e).filter(y=>y<36))for(let j=0;j<e.bays;j+=3){at((j+.5)/e.bays,y-.5,.21,.72,.36,.48,m.metal);at((j+.5)/e.bays,y-.72,.22,.85,.10,.52,m.stone);}
 }else if(spec.storefront&&bottom<1&&e.length>6){
  // Retail transoms / recessed doorway framing above the existing flood datum.
  at(.5,4.4,.15,e.length,.34,.42,m.trim);
  for(let j=0;j<e.bays;j++){const t=(j+.5)/e.bays,w=e.pitch*.78;
   at(t,1.55,.06,w,2.3,.12,m.shop);at(t,1.55,.16,.07,2.3,.16,m.trim);at(t,2.35,.16,w,.07,.18,m.trim);
   for(const side of[-1,1])at(t+side*.4/e.bays,1.6,.18,.15,2.5,.25,loft?facadeTrim:m.stone);
   at(t,3.45,.16,w,.5,.24,m.trim);
   if((loft||spec.style==='tenement')&&j%3===0){at(t,3.16,.55,w+.12,.12,1,m.awning);at(t,2.98,1.0,w+.12,.35,.08,m.awning);}
  }
 }
 if(spec.ornate&&e.bays<28){
  // Crown arches and keystones echo the reference's carved upper arcade.
  const lastRow=windowRows(b,e).at(-1);const y=(lastRow??roof-spec.floor)+spec.floor*spec.opening[1]*.5+.07,span=e.pitch*spec.opening[0]*.5,rise=Math.max(.08,Math.min(span*.55,roof-.15-y));
  if(y>bottom+1)for(let j=0;j<e.bays;j++){
   const t=(j+.5)/e.bays;
   for(let k=0;k<7;k++){const angle=(k+.5)*Math.PI/7,dx=Math.cos(angle)*span,dy=Math.sin(angle)*rise;put(m.stone,e.a[0]+e.dx*t+ux*dx+nx*.19,y+dy,e.a[1]+e.dz*t+uz*dx+nz*.19,.22,span*.5,.3,rot,angle-Math.PI/2);}
   at(t,y+rise,.25,.24,.34,.4);
  }
 }
 if(loft){
  // Capitals and sill supports break the continuous columns into constructed floors.
  for(const y of windowRows(b,e).filter(y=>y<44))for(let j=1;j<e.bays;j++){at(j/e.bays,y+spec.floor*.32,.21,.40,.14,.42,facadeTrim);at(j/e.bays,y-spec.floor*.34,.18,.34,.12,.34,facadeTrim);}
 }
 if(spec.style==='tenement'||spec.style==='brownstone'){
  for(const y of windowRows(b,e).filter(y=>y<36))for(let j=0;j<e.bays;j++){const t=(j+.5)/e.bays,w=e.pitch*spec.opening[0];at(t,y+spec.floor*spec.opening[1]/2+.17,.17,w+.28,.12,.36,facadeTrim);if(spec.ornate||spec.style==='tenement'){at(t,y+spec.floor*spec.opening[1]/2+.28,.21,.19,.26,.34,facadeTrim);for(const side of[-1,1])at(t+side*(w*.32)/e.length,y+spec.floor*spec.opening[1]/2+.22,.18,w*.38,.10,.32,facadeTrim,side*.12);}}
 }
 if(spec.style==='brownstone'&&bottom<1&&e.length>5){
  at(.5,1.5,.07,1.12,2.7,.1,m.shop);for(const side of[-1,1])at(.5+side*.7/e.length,1.6,.18,.22,2.9,.34,facadeTrim);at(.5,3.1,.2,1.7,.25,.45,facadeTrim);
 }
 if(curtain){
  // Dark, inset-looking mechanical bands and narrow raised mullions.
  at(.5,roof-1.2,.035,e.length,1.3,.12,m.trim);
  for(let j=1;j<e.bays;j+=2)at(j/e.bays,(Math.max(bottom,0)+roof-2)/2,.06,.06,Math.max(1,roof-Math.max(bottom,0)-2),.15,m.metal);
 }
}
