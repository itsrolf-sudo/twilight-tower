// Architectural families are assigned from the existing neighborhood polygons and
// surveyed envelope/year. Variation never changes the street footprint or height.
export function buildingSeed(b){let n=2166136261;for(const p of b.p||[[b.x||0,b.z||0]])for(const v of p){n=Math.imul(n^Math.round(v*10),16777619);}return (n>>>0)/4294967296;}
export function polygonArea(p){return Math.abs(p.reduce((s,a,i)=>{const c=p[(i+1)%p.length];return s+a[0]*c[1]-c[0]*a[1]},0))*.5;}
const palettes={brick:[0x9b6753,0x8b604e,0xae795d],loft:[0xb77c60,0x9e6652,0xb99172],iron:[0xc5c0ac,0xd1cbbb,0xaaa896],stone:[0xbeb6a0,0xafa994,0xc9c0a9],housing:[0x9a704d,0x8d624c,0xa27a57],glass:[0x7e949e,0x809a9f,0x84909b],brown:[0x987c69,0x9b735d,0x866d60]};
export function neighborhoodArchitecture(b,name=''){
 const seed=buildingSeed(b),variant=Math.min(2,Math.floor(seed*3)),old=b.year>0&&b.year<1945;
 const area=b.p?polygonArea(b.p):b.w*b.d,large=area>650&&Math.max(b.w||0,b.d||0)>38;
 const housing=/Lower East Side|Chinatown-Two Bridges/.test(name)&&b.year>=1940&&b.year<=1980&&b.h>=30&&b.h<=100&&large;
 let family='other',archetype,style;
 if(housing){family='les-housing';archetype=['housing-red-brick','housing-brown-brick','housing-tan-brick'][variant];style='housing';}
 else if(/Stuyvesant Town/.test(name)){family='stuyvesant-town';style=large&&b.h>26?'housing':old?'brick':'masonry';archetype=style==='housing'?'garden-apartment-slab':'estate-service-building';}
 else if(/Chinatown/.test(name)){family='chinatown';style=b.h<39?'tenement':old?'loft':b.h>72?'curtain':'masonry';archetype=style==='tenement'?(variant===0?'ornate-tenement':'shopfront-tenement'):style;}
 else if(/Navy Yard|Williamsburg|DUMBO|Brooklyn Heights/.test(name)){family='brooklyn';const industrial=/Navy Yard/.test(name)||(/Williamsburg|DUMBO/.test(name)&&old&&area>310);
 style=industrial?'loft':b.h<26&&old?'brownstone':b.h<42?'tenement':old?'masonry':'curtain';
 archetype=industrial?'warehouse-loft':style==='masonry'?'prewar-apartment':style;}
 else if(/United Nations/.test(name)){family='midtown';style=b.h>50?'curtain':'masonry';archetype=style==='curtain'?'glass-office':'stone-office';}
 else if(/Central Park|The Battery-/.test(name)){family='park';style=old?'masonry':'brick';archetype=old?'park-pavilion':'park-service-building';}
 else if(/Hell.s Kitchen|Murray Hill/.test(name)&&old&&b.h<34){family='midtown-residential';style=b.h<23&&area<310?'brownstone':'tenement';archetype=style==='tenement'?'brick-tenement':'sandstone-rowhouse';}
 else if(/Midtown South/.test(name)&&old&&b.h<51&&area>235){family='midtown-lofts';style='loft';archetype='commercial-loft';}
 else if(/Chelsea|SoHo/.test(name)){family='chelsea-soho';archetype=old&&b.h<48?(variant===1?'cast-iron-loft':'brick-loft'):b.h>60?'glass-office':'warehouse-loft';style=archetype==='glass-office'?'curtain':'loft';}
 else if(/Tribeca/.test(name)){family='tribeca';archetype=old&&b.h<70?(variant===0?'cast-iron-loft':'warehouse-loft'):b.h>75?'glass-office':'brick-loft';style=archetype==='glass-office'?'curtain':'loft';}
 else if(/West Village|Greenwich Village|Gramercy/.test(name)){family='village';style=b.h<27?'brownstone':b.h<45?'tenement':old?'masonry':'curtain';archetype=style==='brownstone'?['sandstone-rowhouse','brick-rowhouse','limestone-rowhouse'][variant]:style;}
 else if(/Upper West Side|Upper East Side|Harlem/.test(name)){family='uptown';style=b.h<28?'brownstone':old?'masonry':b.h>70?'curtain':'tenement';archetype=style==='masonry'?'prewar-apartment':style;}
 else if(/Lower East Side|East Village/.test(name)){family='lower-east-side';archetype=b.h<40?(variant===1?'ornate-tenement':'brick-tenement'):old?'masonry-apartment':'modern-apartment';style=b.h<40?'tenement':old?'masonry':'curtain';}
 else if(/Financial District/.test(name)){family='financial';archetype=old?(b.h>65?(variant===0?'gothic-office':'deco-office'):'classical-office'):b.h>60?'glass-office':'stone-office';style=archetype==='glass-office'?'curtain':'masonry';}
 else if(/Midtown|Murray Hill|Hell.s Kitchen/.test(name)){family='midtown';archetype=old?(b.h>50?'deco-office':'classical-office'):b.h>60?'glass-office':variant===0?'brick-office':'stone-office';style=archetype==='glass-office'?'curtain':archetype==='brick-office'?'brick':'masonry';}
 else {style=b.k===3&&b.h<27?'brownstone':b.k===2&&b.h<36?'tenement':old?'masonry':b.h>55?'curtain':'brick';archetype=style;}
 const loft=style==='loft',residential=['tenement','brownstone','housing'].includes(style),curtain=style==='curtain',iron=archetype==='cast-iron-loft',ornate=iron||/classical|gothic|ornate|prewar/.test(archetype);
 const prewar=archetype==='prewar-apartment';
 const floor=prewar?3.18:style==='housing'?2.95:style==='tenement'?3.1:style==='brownstone'?3.25:loft?3.8:curtain?3.85:3.5;
 const palette=curtain?'glass':style==='housing'?'housing':iron?'iron':loft?'loft':style==='brownstone'?'brown':style==='masonry'?'stone':'brick';
 return {family,archetype,style,seed,variant,floor,bay:curtain?2.15:loft?(archetype==='warehouse-loft'?3.95:iron?3.12:3.58):prewar?2.72:style==='housing'?3.2:style==='tenement'?2.55:3,material:archetype==='brick-rowhouse'?2:archetype==='limestone-rowhouse'?1:curtain?0:style==='masonry'||iron?1:style==='brownstone'?3:2,
 windowCode:curtain?0:loft?2:residential?1:3,occupancy:.025,neonShare:0,
 color:archetype==='brick-rowhouse'?0x996853:archetype==='limestone-rowhouse'?0xc9c0a9:palettes[palette][variant],opening:[curtain?.88:loft?.74:style==='housing'?.43:.56,curtain?.88:loft?.71:style==='housing'?.55:.60],
 fireEscape:style==='tenement'||style==='brownstone'||loft,storefront:style!=='housing'&&!prewar&&family!=='park'&&style!=='brownstone'&&b.h>10,ornate,piers:loft||style==='masonry',steps:/deco|gothic/.test(archetype),cornice:curtain||housing?'simple':ornate||loft||style==='tenement'?'bracketed':'layered',residential};
}
function convex(p){let sign=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=p[(i+2)%p.length],v=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(v)<.01)continue;if(sign&&Math.sign(v)!==sign)return false;sign=Math.sign(v);}return !!sign;}
export function buildingTiers(b,spec){
 // Only convex towers can safely be inset this way. Complex H/X outlines are
 // retained exactly. Bridge endpoints keep their existing roof attachment edge.
 if(!spec.steps||b.bridgeAnchor||b.h<55||Math.min(b.w,b.d)<12||!convex(b.p))return [{p:b.p,bottom:-4,top:b.h-4}];
 const floor=spec.floor,break1=Math.floor(b.h*.70/floor)*floor-4,break2=Math.floor(b.h*.87/floor)*floor-4;
 const center=b.p.reduce((s,p)=>[s[0]+p[0]/b.p.length,s[1]+p[1]/b.p.length],[0,0]);
 const inset=scale=>b.p.map(p=>[center[0]+(p[0]-center[0])*scale,center[1]+(p[1]-center[1])*scale]);
 return [{p:b.p,bottom:-4,top:break1},{p:inset(.83),bottom:break1,top:break2},{p:inset(spec.archetype==='gothic-office'?.58:.64),bottom:break2,top:b.h-4}];
}
export function buildingSections(b){return (b.tiers||[{p:b.p,bottom:-4,top:b.h-4}]).map(t=>({...b,fullHeight:b.fullHeight??b.h,p:t.p,h:t.top+4,bottom:t.bottom,architectureProfile:b.architectureProfile}));}
