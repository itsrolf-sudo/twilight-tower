import {configurePaintShops,buildPaintShops} from './les-paint-shops.js';
import {configureHistoricPair,buildHistoricPair} from './les-historic-pair.js';
import {referenceTenement,detailedLesTenement,buildReferenceTenement} from './les-reference-building.js';
import {lesTenementProfile} from './les-tenements.js';
import {isWaterfrontTower,buildWaterfrontTower} from './waterfront-towers.js';
import {copingGeometry,copingMaterial} from './roof-coping.js';
import {windowACMaterial,windowACGeometry} from './window-ac.js';
import {rooftopLedgeSections,walkwayRevision} from './rooftop-walkways.js';
import {rooftopFinish,finishLandmarkRoofs} from './rooftop-finish.js';
import {advanceFrameWork} from './frame-work.js';
import {registerRuinReflection} from './ruin-reflections.js';
import {indexCollisionMesh} from './collision-index.js';
import {facadeCavity,insideCavity,addCavityDetails} from './structural-decay.js';
import {ordinaryGlassDamageGLSL} from './ordinary-glass-damage.js';
import {preloadLibertyAsset} from './liberty-asset.js';
import {collapseHashGLSL,windowCondition,buildingMidpoint} from './city-collapse.js';
import {shardGeometry,barricade,distantFacade} from './window-damage.js';
import {LIBERTY_SITE} from './submerged-liberty.js';
import {addArchitecturalRelief} from './architecture-detail.js';
import {neighborhoodAt} from './neighborhoods.js';
import {neighborhoodArchitecture,buildingTiers,buildingSections} from './neighborhood-architecture.js';
import {shell} from './building-shell.js';
import {cleanBuildingOverlaps} from './building-cleanup.js';
import {overlapsLandmark} from './landmark-clearance.js';
import {updateMaterialClocks} from './material-clock.js';
import {planEnvironment} from './flooded-environment.js';
import {addCityNeon,updateCityNeon} from './city-neon.js';
import {furnishRoom,roomPalette} from './room-detail.js';
import {addSkybridges,bridgeConnections} from './skybridges.js';
import {buildStreetDetail} from './street-detail.js';
import {cleanRing,architecture,facadeEdges,windowRows} from './facade-layout.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {buildLandmarks} from './manhattan-landmarks.js';
export const geographicLandmarks=[
 {name:'Empire State Building',lon:-73.9857,lat:40.74844,h:443.2},
 {name:'Chrysler Building',lon:-73.97523,lat:40.75162,h:318.9},
 {name:'432 Park Avenue',lon:-73.9718,lat:40.7616,h:425.5},
 {name:'30 Hudson Yards',lon:-74.0022,lat:40.7539,h:387},
 {name:'MetLife Building',lon:-73.9897,lat:40.7411,h:246.3},
 {name:'Tower of Liberty',lon:-73.9752,lat:40.7611,h:265},
 {name:'Times Square',lon:-73.98649,lat:40.75642,h:111},
 {name:'Lower East Side',lon:-73.9901,lat:40.7188,h:24},
 {name:'West Village',lon:-74.0027,lat:40.7358,h:18},
 {name:'One World Trade Center',lon:-74.01338,lat:40.71274,h:541.3},
 {name:'Woolworth Building',lon:-74.0082,lat:40.7120,h:241},
 {name:'40 Wall Street',lon:-74.009,lat:40.7069,h:283},
 {name:'Statue of Liberty',...LIBERTY_SITE},
 {name:'Seagram Building',lon:-73.9728,lat:40.7586,h:157},
 {name:'590 Madison',lon:-73.9725,lat:40.7628,h:184},
 {name:'56 Leonard',lon:-74.0058,lat:40.7184,h:250}];
export function geo(lon,lat){const a=29*Math.PI/180,e=(lon+73.9728)*111320*Math.cos(40.7586*Math.PI/180),n=(lat-40.7586)*111320;return {x:e*Math.cos(a)-n*Math.sin(a)-90,z:-(e*Math.sin(a)+n*Math.cos(a))-195}}
export const landmarkPositions=geographicLandmarks.map(l=>({...l,...geo(l.lon,l.lat)}));
const cells=new Map(),chunks=[],animatedMaterials=new Set();let cityScene,cityMaterials,quality='high',tick=0;const cellSize=160;const buildingProxyMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
export function nearbyBuildings(x,z,r=80){const result=new Set();for(let a=Math.floor((x-r)/cellSize);a<=Math.floor((x+r)/cellSize);a++)for(let b=Math.floor((z-r)/cellSize);b<=Math.floor((z+r)/cellSize);b++)for(const item of cells.get(a+','+b)||[])result.add(item);return [...result]}
export function pointInBuilding(b,x,z,margin=0){if(Math.abs(x-b.x)>b.w/2+margin||Math.abs(z-b.z)>b.d/2+margin)return false;if(!b.p)return true;let inside=false;for(let i=0,j=b.p.length-1;i<b.p.length;j=i++){const a=b.p[i],c=b.p[j];if(((a[1]>z)!==(c[1]>z))&&(x<(c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0]))inside=!inside;const dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<margin)return true;}return inside;}
export function registerWorldBuilding(b){index(b);}
function index(b){for(let x=Math.floor((b.x-b.w/2)/cellSize);x<=Math.floor((b.x+b.w/2)/cellSize);x++)for(let z=Math.floor((b.z-b.d/2)/cellSize);z<=Math.floor((b.z+b.d/2)/cellSize);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b)}}
function texture(name,channel){const t=new T.TextureLoader().load(`./assets/materials/${name}-${channel}.webp`);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(channel==='Color')t.colorSpace=T.SRGBColorSpace;return t;}
function material(name,color){return new T.MeshStandardMaterial({map:texture(name,'Color'),normalMap:texture(name,'NormalGL'),roughnessMap:texture(name,'Roughness'),aoMap:texture(name,'AmbientOcclusion'),color,roughness:.9,metalness:.08,normalScale:new T.Vector2(.65,.65)});}
function facade(base,glass=false,limestone=false){const m=base.clone();m.vertexColors=true;m.onBeforeCompile=s=>{s.uniforms.roomsReady={value:0};s.uniforms.facadeTime={value:0};m.userData.shader=s;
 s.vertexShader='attribute float buildingDamage;varying float ruinBuilding;attribute vec3 facadeStyle; varying vec3 vFacadeStyle; attribute vec2 facadeOpening; varying vec2 vOpening; attribute float roomFloor; varying float physicalRoom; attribute vec4 facadeGrid; varying vec4 vFacadeGrid; varying vec3 facadeWorld; varying vec3 facadeNormal;\n'+s.vertexShader;
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ruinBuilding=buildingDamage;vFacadeStyle=facadeStyle;vOpening=facadeOpening;physicalRoom=roomFloor;vFacadeGrid=facadeGrid;facadeWorld=(modelMatrix*vec4(position,1.)).xyz;facadeNormal=normalize(mat3(modelMatrix)*normal);');
 s.fragmentShader=collapseHashGLSL+'\n'+'varying float ruinBuilding;varying vec3 vFacadeStyle; uniform float facadeTime; uniform float roomsReady; varying vec2 vOpening; varying float physicalRoom; varying vec4 vFacadeGrid; varying vec3 facadeWorld; varying vec3 facadeNormal;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec2 bay=fract(vFacadeGrid.xy);float wall=step(.5,vFacadeGrid.z);
 vec2 aa=max(fwidth(vFacadeGrid.xy),vec2(.001));
 vec2 lo=(1.-vOpening)*.5,hi=1.-lo;
 float win=smoothstep(lo.x-aa.x,lo.x+aa.x,bay.x)*(1.-smoothstep(hi.x-aa.x,hi.x+aa.x,bay.x))*smoothstep(lo.y-aa.y,lo.y+aa.y,bay.y)*(1.-smoothstep(hi.y-aa.y,hi.y+aa.y,bay.y))*wall;
 // Keep the opaque shell continuous: streamed furniture is not a watertight
 // room mesh. Parallax interiors supply depth without cutting holes in walls.
 float seed=fract(sin(dot(floor(vFacadeGrid.xy)+vFacadeGrid.ww,vec2(127.1,311.7)))*43758.5453);
 vec3 N=normalize(facadeNormal),T=normalize(cross(N,vec3(0.,1.,.0001))),U=normalize(cross(T,N));
 vec3 V=normalize(cameraPosition-facadeWorld);
 vec2 opening=(bay-lo)/vOpening;
 float depth=1.4+seed*2.1;
 vec3 roomOrigin=vec3(clamp(opening,0.,1.)*2.-1.,0.);
 vec3 roomRay=vec3(-dot(V,T),-dot(V,U),-max(abs(dot(V,N)),.08));
 roomRay=mix(vec3(-1.),vec3(1.),step(vec3(0.),roomRay))*max(abs(roomRay),vec3(.0001));
 vec3 bounds=mix(vec3(-1.,-1.,-depth),vec3(1.,1.,0.),step(vec3(0.),roomRay));
 vec3 distances=(bounds-roomOrigin)/roomRay;
 float travel=min(distances.x,min(distances.y,distances.z));
 vec3 room=roomOrigin+roomRay*max(0.,travel);
 vec3 paint=mix(vec3(.20,.23,.25),vec3(.36,.29,.21),seed);
 float floorMask=1.-smoothstep(-.995,-.97,room.y);
 float ceiling=step(.97,room.y);
 float sideWall=step(.97,abs(room.x));
 vec3 pane=paint*mix(.63,1.,1.-sideWall);
 pane=mix(pane,vec3(.13,.10,.075)*(.8+.2*sin(room.z*22.)),floorMask);
 pane=mix(pane,vec3(.36,.35,.31),ceiling);
 // Distinct deterministic room layouts: desk, shelving or low sofa silhouettes.
 float back=1.-smoothstep(.01,.05,abs(room.z+depth));
 float tiltedY=room.y+room.x*(seed-.5)*.65;
 float desk=step(-.65,room.x)*step(room.x,.65)*step(-.79,tiltedY)*step(tiltedY,-.62);
 float shelves=step(.35,seed)*step(seed,.7)*step(.2,room.x)*step(room.y,-.35)*step(.45,fract((tiltedY+1.)*4.));
 float sofa=step(.7,seed)*step(abs(room.x),.78)*step(-.8,room.y)*step(room.y,-.25);
 pane=mix(pane,vec3(.06,.055,.05),back*max(desk,max(shelves,sofa)));
 float decay=collapseHash(vFacadeGrid.xy,vFacadeGrid.w);float roomLight=step(vFacadeStyle.y,facadeWorld.y)*step(.975,decay)*(1.-smoothstep(180.,450.,length(cameraPosition-facadeWorld)));
 pane*=mix(.22,.85,roomLight);pane*=.70+.30*smoothstep(-.8,.5,room.y);
 float dampPatch=(1.-smoothstep(.15,.55,abs(sin(room.x*4.+seed*8.)*cos(room.y*3.-seed*5.))))*(1.-smoothstep(-.7,.5,room.y));
 pane*=1.-dampPatch*.38;

 // Per-room blinds, recessed frame shading and alternating interior warmth.
 float edge=min(min(bay.x,1.-bay.x),min(bay.y,1.-bay.y));
 float blind=step(seed*.65+.2+.10*sin(bay.x*19.+seed*8.),bay.y)*step(.55,seed);
 float slat=.9+.1*sin(bay.y*36.);
 pane=mix(pane,vec3(.26,.24,.20)*slat,blind*.65);
 pane*=mix(.65,1.1,seed)*smoothstep(.02,.20,edge);
 diffuseColor.rgb*=.82+.18*smoothstep(0.,2.,vMapUv.y);
 float streak=.5+.5*sin(vMapUv.x*5.7+sin(vMapUv.x*1.3)+vFacadeGrid.w);
 float erosion=(.5+.5*sin(vMapUv.y*1.2+sin(vMapUv.x*2.8)))*(.08+ruinBuilding*.022);
 float soot=smoothstep(.5,.85,streak)*(1.-smoothstep(.1,.85,bay.y))*.17;
 diffuseColor.rgb*=1.-erosion-soot;
 // Pale mortar and fine aggregate, filtered to avoid distant moire.
 float grain=sin(vMapUv.x*81.)*sin(vMapUv.y*67.);
 float exposed=1.-step(-.5,vFacadeGrid.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.17,.155)*(.85+.15*streak),exposed);
 diffuseColor.rgb*=1.+grain*.035*(1.-smoothstep(.01,.08,length(fwidth(vMapUv))));
 ${limestone?`// Painted cast-iron bay fronts with narrow flutes and shadowed sills.
 if(vFacadeStyle.x>1.5&&vFacadeStyle.x<2.5&&wall>.5){
  float fluting=1.-smoothstep(.012,.012+aa.x,abs(min(bay.x,1.-bay.x)-.048));
  float sill=1.-smoothstep(.025,.025+aa.y,abs(bay.y-lo.y));
  diffuseColor.rgb=mix(vec3(.52,.51,.455),vec3(.27,.23,.17),erosion+soot);
  diffuseColor.rgb*=.92+.10*fluting-.16*sill;
 }`:''}
 // Curtain-wall spandrels are coated metal behind glass. The same bay grid
 // carries narrow horizontal pressure caps and recessed vertical joints.
 if(vFacadeStyle.x<.5 && wall>.5){
  float spandrelEdge=min(bay.y,1.-bay.y);
  float belt=1.-smoothstep(.009,.009+aa.y,spandrelEdge);
  float gasket=1.-smoothstep(.011,.011+aa.x,min(bay.x,1.-bay.x));
  vec3 enamel=mix(vec3(.095,.122,.135),vec3(.17,.155,.132),fract(vFacadeGrid.w));
  diffuseColor.rgb=mix(enamel*(.84+.16*streak),vec3(.29,.30,.29),belt);
  diffuseColor.rgb*=1.-gasket*.42;
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,pane,win);
 // Double-hung residential sashes, industrial multi-light loft windows and
 // restrained office transoms, all anti-aliased at distance.
 vec2 panel=clamp((bay-lo)/vOpening,0.,1.),panelAA=aa/vOpening;
 float center=1.-smoothstep(.012,.012+panelAA.x,abs(panel.x-.5));
 float crossbar=1.-smoothstep(.018,.018+panelAA.y,abs(panel.y-.5));
 float industrial=max(1.-smoothstep(.012,.012+panelAA.x*3.,min(fract(panel.x*3.),1.-fract(panel.x*3.))),1.-smoothstep(.012,.012+panelAA.y*2.,min(fract(panel.y*2.),1.-fract(panel.y*2.))));
 float sash=vFacadeStyle.x<.5?center*.45:vFacadeStyle.x<1.5?crossbar:vFacadeStyle.x<2.5?industrial:max(center,crossbar*.65);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.09,.085),sash*win*.88);
 // Recess occlusion and irregular staining are tied to each opening.
 float reveal=(1.-smoothstep(0.,.08,min(min(panel.x,1.-panel.x),min(panel.y,1.-panel.y))))*win;
 diffuseColor.rgb*=1.-reveal*.28;
 // Raised stone sill: a worn upper lip, shaded underside and runoff
 // concentrated beneath its two ends. Fade fine relief as bays shrink.
 float bayDetail=1.-smoothstep(.045,.22,max(aa.x,aa.y));
 float belowSill=lo.y-bay.y;
 float sillSpan=1.-smoothstep(vOpening.x*.5+.015,vOpening.x*.5+.045+aa.x,abs(bay.x-.5));
 float stoneDetail=wall*step(.5,vFacadeStyle.x)*(1.-win)*bayDetail;
 float lip=(1.-smoothstep(.008,.021+aa.y,abs(belowSill-.017)))*sillSpan;
 float underside=(1.-smoothstep(.012,.037+aa.y,abs(belowSill-.057)))*sillSpan;
 float jambDistance=abs(abs(bay.x-.5)-vOpening.x*.48);
 float runoff=(1.-smoothstep(.015,.074+aa.x,jambDistance))*smoothstep(.03,.065,belowSill)
             *(.45+.55*streak)*(.55+.45*seed);
 // Fine slab joints stagger between courses. Use the sampled stone and
 // existing weathering variation to break up the pale exposed sill edge.
 vec2 course=vFacadeGrid.xy*vec2(1.32,2.);
 course.x+=.5*mod(floor(course.y),2.)+fract(vFacadeGrid.w);
 vec2 seamDistance=abs(fract(course+.5)-.5);
 vec2 joint=1.-smoothstep(vec2(.002),vec2(.005)+aa*vec2(1.32,2.),seamDistance);
 float mortar=max(joint.x,joint.y)*step(2.5,vFacadeStyle.x);
 float edgeWear=smoothstep(.39,.73,streak+grain*.17);
 diffuseColor.rgb*=1.+stoneDetail*(lip*(.09+.23*edgeWear)-.32*underside-.32*runoff-.19*mortar);
 float damageHeight=(floor(vFacadeGrid.y)+.5)*vFacadeStyle.z-4.;
 float lower=1.-step(vFacadeStyle.y,damageHeight);
 float severity=lower*(1.-clamp(damageHeight/max(vFacadeStyle.y,1.),0.,1.));
 float boarded=lower*(1.-step(.25+.32*severity,decay));
 float broken=1.-step(mix(.12,.58+.36*severity,lower),decay);
 float boardRow=fract(panel.y*3.+decay*.7),gap=1.-smoothstep(.04,.04+panelAA.y*3.,min(boardRow,1.-boardRow));
 vec3 boardColor=mix(vec3(.15,.12,.085),vec3(.24,.20,.14),decay*2.);boardColor*=.86+.14*sin(panel.x*80.+sin(panel.y*13.));
 diffuseColor.rgb=mix(diffuseColor.rgb,boardColor*(1.-gap*.7),boarded*win);
 ${ordinaryGlassDamageGLSL}
 // Keep the room visible head-on. Intact glazing picks up the sky at
 // oblique angles; missing glass and boarded apertures stay matte.
 float glassArea=win*(1.-boarded)*(1.-missing)*(1.-sash*.85);
 float incidence=1.-clamp(abs(dot(N,V)),0.,1.);
 float grazing=incidence*incidence;
 vec3 reflectedRay=reflect(-V,N);
 float skyBand=smoothstep(-.12,.48,reflectedRay.y);
 vec3 skyTint=mix(vec3(.027,.034,.044),vec3(.107,.133,.157),skyBand);
 float west=max(0.,dot(reflectedRay,vec3(-.371,.040,-.928)));
 skyTint+=vec3(.19,.087,.033)*west*west*(1.-skyBand);
 float glassFilm=(.10+.61*grazing*grazing)*glassArea;
 diffuseColor.rgb=mix(diffuseColor.rgb,skyTint,glassFilm);

 float salt=(1.-smoothstep(.2,2.,abs(facadeWorld.y-1.4)))*(.55+.45*seed);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.48,.60,.47),lower*(1.-smoothstep(0.,6.,facadeWorld.y))*.5);
 diffuseColor.rgb+=vec3(.05,.055,.045)*salt*(1.-win);



 `);
 s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance=vec3(0.);
 totalEmissiveRadiance+=pane*vec3(1.8,1.05,.46)*roomLight*win*(1.-boarded)*(1.-broken);`);
 s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.19+seed*.12+reveal*.16+boarded*.53+missing*.50,win);roughnessFactor=mix(roughnessFactor,.92,exposed);');
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,normalize(vNormal),max(win*.95,exposed*.82)));');
 };m.customProgramCacheKey=()=>glass?'nyc-neighborhood-glass-collapse-v18':limestone?'nyc-neighborhood-limestone-v18':'nyc-neighborhood-masonry-collapse-v18';return m;}
export async function loadManhattan(scene,buildings,onProgress=()=>{}){
 await preloadLibertyAsset();cityScene=scene;const raw=await(await fetch('./assets/manhattan/footprints.json')).json();
 const brick=material('weathered-brick',0xffffff),stone=material('aged-concrete',0xffffff),brown=material('brownstone',0xffffff),asphalt=material('wet-asphalt',0x65656b),metal=new T.MeshStandardMaterial({color:0x283237,roughness:.7,metalness:.7}),glass=new T.MeshStandardMaterial({color:0x6c8995,roughness:.3,metalness:.12,emissive:0,emissiveIntensity:0});
 cityMaterials={brick,stone,brown,asphalt,metal,glass};const walls=[facade(stone,true),facade(material('limestone',0xffffff),false,true),facade(brick),facade(brown)];walls.forEach(m=>{animatedMaterials.add(m);rooftopFinish(m);});const far=walls.map(()=>distantFacade());
 const landmarks=buildLandmarks(scene,cityMaterials,landmarkPositions,buildings,index);finishLandmarkRoofs(landmarks);landmarks.traverse(o=>{if(o.material?.userData.animated)animatedMaterials.add(o.material)});
 const clearances=buildings.filter(b=>b.landmark&&b.clearance).map(b=>b.clearance);
 const grouped=new Map();
 const cleanup=cleanBuildingOverlaps(raw.map(row=>({...row,p:cleanRing(row.p)})));
 scene.userData.buildingCleanup={removed:cleanup.rejected.length,retained:cleanup.accepted.length};
 for(const row of cleanup.accepted){row.p=cleanRing(row.p);if(row.p.length<3)continue;const xs=row.p.map(p=>p[0]),zs=row.p.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
 if(clearances.some(bounds=>overlapsLandmark(row.p,bounds)))continue;
 const b={...row,x,z,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};if(configurePaintShops(b)||configureHistoricPair(b)){}else if(referenceTenement(b)){b.referenceLes=true;b.h=17.4;}else if(detailedLesTenement(b)){b.referenceLes=true;}b.neighborhood=neighborhoodAt(x,z);b.architectureProfile=lesTenementProfile(b)??neighborhoodArchitecture(b,b.neighborhood);if(isWaterfrontTower(x,z)){buildWaterfrontTower(scene,b);buildings.push(b);index(b);continue;}buildings.push(b);index(b);const key=Math.floor(x/320)+','+Math.floor(z/320);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(b);}
 for(const b of buildings)if(!b.p&&!b.landmark)index(b);
 const connections=bridgeConnections(buildings);for(const c of connections){c.a.bridgeAnchor=true;c.b.bridgeAnchor=true;}
 for(const list of grouped.values())for(const b of list)b.tiers=buildingTiers(b,architecture(b));
 scene.userData.architectureCounts={};for(const list of grouped.values())for(const b of list){const key=architecture(b).archetype;scene.userData.architectureCounts[key]=(scene.userData.architectureCounts[key]||0)+1;}
 let completed=0;for(const[key,list]of grouped){const group=new T.Group();group.userData.cityChunk=true;const byMaterial=[[],[],[],[]];for(const b of list){if(b.lesReplacement){if(b.lesReplacement==='canal-paint-shops')buildPaintShops(group,b);else buildHistoricPair(group,b);continue;}if(b.referenceLes){const model=buildReferenceTenement(group,b,shell(b),walls[2]);model.userData.lesCenter={x:b.x,z:b.z};continue;}const sections=buildingSections(b),geos=sections.map(shell);registerRuinReflection(b,geos);if(b.tiers.length>1||geos.some(g=>g.userData.hasCavity)){const proxy=mergeGeometries(geos,false);const collision=new T.BufferGeometry();collision.setAttribute('position',proxy.attributes.position.clone());collision.setAttribute('normal',proxy.attributes.normal.clone());collision.computeBoundingSphere();b.traversalMesh=new T.Mesh(collision,buildingProxyMaterial);b.traversalMesh.updateMatrixWorld();indexCollisionMesh(b.traversalMesh);proxy.dispose();}byMaterial[architecture(b).material].push(...geos);}for(let k=0;k<4;k++)if(byMaterial[k].length){const g=mergeGeometries(byMaterial[k],false);byMaterial[k].forEach(g=>g.dispose());const m=new T.Mesh(g,walls[k]);m.receiveShadow=true;m.onBeforeRender=()=>{if(m.material.userData.shader)m.material.userData.shader.uniforms.roomsReady.value=group.userData.roomsReady?1:0;};m.userData.wall=walls[k];m.userData.far=far[k];group.add(m)}scene.add(group);const[cx,cz]=key.split(',').map(Number);const neon=addCityNeon(scene,list,landmarkPositions.find(p=>p.name==='Times Square'),nearbyBuildings,pointInBuilding);planEnvironment(scene,list,nearbyBuildings,pointInBuilding,landmarkPositions);chunks.push({group,list,x:cx*320+160,z:cz*320+160,detail:null,neon});onProgress(++completed/grouped.size);if(completed%4===0)await new Promise(r=>setTimeout(r,0));}

 addSkybridges(scene,buildings,connections);
 return {count:raw.length,chunks:chunks.length};
}
// All repeated near-field ornaments share one cube geometry and one draw per material per chunk.
function* detailChunk(chunk,position){const group=new T.Group();group.userData.cityChunk=true;const buckets=new Map(),tanks=[],dummy=new T.Object3D();
 const put=(m,x,y,z,w,h,d,rot=0,roll=0)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,rot,0);dummy.rotateZ(roll);dummy.scale.set(w,h,d);dummy.updateMatrix();if(!buckets.has(m))buckets.set(m,[]);buckets.get(m).push(dummy.matrix.clone())};
 let reliefBudget=quality==='low'?2000:6000;const reliefPut=(...args)=>{if(reliefBudget>0){reliefBudget--;put(...args);}};
 const {stone,metal,glass,brown}=cityMaterials;
 cityMaterials.interior??=new T.MeshStandardMaterial({color:0xa69580,roughness:.9,emissive:0,emissiveIntensity:0});
 cityMaterials.windowGlass??=new T.MeshStandardMaterial({color:0x78918c,roughness:.29,metalness:.28});
 cityMaterials.trim??=new T.MeshStandardMaterial({color:0x333d3c,roughness:.65,metalness:.55});
 cityMaterials.ironPaint??=new T.MeshStandardMaterial({color:0xc7c3b4,roughness:.62,metalness:.28});
 cityMaterials.terracotta??=new T.MeshStandardMaterial({color:0xa17c63,roughness:.85});
 cityMaterials.shop??=new T.MeshStandardMaterial({color:0x253137,roughness:.26,metalness:.18,emissive:0,emissiveIntensity:0});
 cityMaterials.awning??=new T.MeshStandardMaterial({color:0x455b53,roughness:.95});
 cityMaterials.coping??=copingMaterial();
 cityMaterials.windowAC??=windowACMaterial();
 let acBudget=quality==='low'?48:110;
 const interior=cityMaterials.interior;
 cityMaterials.wood=roomPalette().wood;

 for(const original of chunk.list.slice().sort((a,b)=>Math.hypot(a.x-position.x,a.z-position.z)-Math.hypot(b.x-position.x,b.z-position.z)))for(const b of buildingSections(original)){
  yield;
  if(original.referenceLes||original.lesReplacement)continue;
  const spec=architecture(b),residential=spec.residential,escape=spec.fireEscape,topSection=b.h===original.h;
  if(topSection&&!b.environmentRoof&&[-2,0,2].every(dx=>[-2,0,2].every(dz=>pointInBuilding(b,b.x+dx,b.z+dz)))){put(metal,b.x,b.h-2.5,b.z,Math.min(4,b.w*.2),2,Math.min(4,b.d*.2));
   if(residential&&b.w>10&&b.d>10){dummy.position.set(b.x,b.h+.4,b.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();tanks.push(dummy.matrix.clone());for(const dx of[-1,1])for(const dz of[-1,1])put(metal,b.x+dx,b.h-2,b.z+dz,.12,3.2,.12);}
  }
  for(const e of facadeEdges(b)){
   if(e.length<3||e.length>130)continue;
   const cavity=facadeCavity(b,e);
   const {nx,nz,rotation:rot}=e,mx=(e.a[0]+e.c[0])/2,mz=(e.a[1]+e.c[1])/2;
   // Skip party walls: trim must face open space, not intersect its neighbor.
   if(nearbyBuildings(mx,mz,3).some(other=>other!==original&&other.h>b.bottom+4&&pointInBuilding(other,mx+nx*.6,mz+nz*.6,.05)))continue;
   const allRows=windowRows(b,e),rows=allRows.filter((y,i)=>y<60||i>=allRows.length-2);
   const safeRelief=(mat,x,y,z,w,h,d,rot,roll)=>{const u=(x-e.a[0])*e.dx/e.length+(z-e.a[1])*e.dz/e.length;if(!insideCavity(cavity,u,y,Math.max(w,h)*.5))reliefPut(mat,x,y,z,w,h,d,rot,roll);};
   if(reliefBudget>0)addArchitecturalRelief(b,e,spec,safeRelief,cityMaterials);
   if(cavity)addCavityDetails(b,e,cavity,reliefPut,cityMaterials);
   for(const y of rows)for(let j=0;j<e.bays;j++){
    yield;
    if(insideCavity(cavity,(j+.5)*e.pitch,y,Math.max(e.pitch,e.floor)*.6))continue;
    const t=(j+.5)/e.bays,x=e.a[0]+e.dx*t+nx*.09,z=e.a[1]+e.dz*t+nz*.09,ww=e.pitch*spec.opening[0],hh=e.floor*spec.opening[1];
    const decay=windowCondition(j,Math.floor((y+4)/e.floor),Math.abs(Math.sin(b.x*12.1+b.z*7.3))*100,y,buildingMidpoint(original));
    if(decay.boarded&&reliefBudget>0)barricade(reliefPut,cityMaterials,{x,y,z,nx,nz,tx:e.dx/e.length,tz:e.dz/e.length,rotation:rot,width:ww,height:hh,value:decay.value});
    // Rooms occupy actual space behind the facade, with floors, walls and furnishings.
    if(y<16&&j%3===0){
     furnishRoom(put,{x,y,z,e,width:ww,height:hh,residential,seed:Math.abs(Math.floor(b.x*7+b.z*13+y*3+j))});
     if(decay.broken&&!decay.boarded){
      for(const side of[-1,1]){const amount=.17+((decay.value*(side>0?17:29))%1)*.25;reliefPut(cityMaterials.windowGlass,x+e.dx/e.length*side*ww*.32+nx*.04,y+side*hh*.32,z+e.dz/e.length*side*ww*.32+nz*.04,ww*.34,hh*amount,.025,rot,side*.18+decay.value*.35);}
      reliefPut(metal,x+nx*.08,y+hh*.18,z+nz*.08,ww*.55,.035,.035,rot,(decay.value-.5)*.32);
     }
    }

    put(stone,x,y-hh/2-.07,z,ww+.22,.14,.28,rot);
    if(spec.style!=='curtain'){put(stone,x,y+hh/2+.07,z,ww+.22,.14,.22,rot);}
    if(y<32){for(const side of[-1,1])put(residential?stone:metal,x+e.dx/e.length*side*(ww/2+.055),y,z+e.dz/e.length*side*(ww/2+.055),.11,hh,.24,rot);put(metal,x,y,z,.045,hh,.16,rot);}
    if((residential || spec.style==='loft') && acBudget>0 && ww>.84 && y>3 && y<48 && !decay.boarded && !decay.broken &&
       (!escape || e.length>=30 || Math.abs(t-.5)*e.length>2.1)){
     const chance=Math.abs(Math.sin(x*13.21+z*5.64+y*9.87)*831.17)%1;
     if(chance<.28 && !original.arrivalWindowUnits?.some(p=>Math.hypot(p.x-x,p.z-z)<.65 && Math.abs(p.y-(y-hh/2+.37))<.5)){
      const scale=.92+chance*.8;
      put(cityMaterials.windowAC,x+nx*.17,y-hh/2+.14+.216*scale,z+nz*.17,scale,scale,scale,rot);
      acBudget--;
     }
    }
   }
   const corniceMat=spec.style==='loft'||spec.style==='tenement'?cityMaterials.trim:stone;
   put(corniceMat,mx+nx*.1,b.h-4-.25,mz+nz*.1,e.length,.38,.55,rot);
   for(const [lo,hi]of rooftopLedgeSections(e,b.h-4)){
    const t=(lo+hi)/2,len=e.length*(hi-lo),x=e.a[0]+e.dx*t+nx*.08,z=e.a[1]+e.dz*t+nz*.08;
    put(cityMaterials.coping,x,b.h-4,z,len,1,1,rot);
   }
   if(spec.cornice==='bracketed'){put(metal,mx+nx*.28,b.h-4-.65,mz+nz*.28,e.length,.25,.7,rot);for(let t=.5;t<e.length;t+=1.2)put(corniceMat,e.a[0]+e.dx*t/e.length+nx*.2,b.h-4-.95,e.a[1]+e.dz*t/e.length+nz*.2,.22,.4,.5,rot);}

   if(!cavity&&escape&&e.length>7&&e.length<30){
    const width=Math.min(2.5,e.pitch*.8),x=mx+nx*.9,z=mz+nz*.9;
    for(const y of rows.filter(y=>y<25)){
     const level=y-e.floor*.30-.2;put(metal,x,level,z,width,.09,1.4,rot);
     put(metal,x+nx*.7,level+.9,z+nz*.7,width,.06,.06,rot);
     for(const t of[-.45,0,.45])put(metal,x+e.dx/e.length*width*t+nx*.7,level+.45,z+e.dz/e.length*width*t+nz*.7,.055,.9,.055,rot);
     // Ladder is set to one side, clear of the window opening.
     for(const t of[-.23,.23])put(metal,x+e.dx/e.length*(width*.45+t),level+e.floor/2,z+e.dz/e.length*(width*.45+t),.045,e.floor,.045,rot);
     for(let h=.3;h<e.floor;h+=.28)put(metal,x+e.dx/e.length*width*.45,level+h,z+e.dz/e.length*width*.45,.5,.035,.035,rot);
    }
   }
  }
 }
 for(const[m,matrices]of buckets){yield;const mesh=new T.InstancedMesh(m===cityMaterials.coping?copingGeometry():m===cityMaterials.windowAC?windowACGeometry():m===cityMaterials.windowGlass?shardGeometry():new T.BoxGeometry(1,1,1),m,matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.castShadow=m!==cityMaterials.windowGlass;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh)}if(tanks.length){const tank=new T.InstancedMesh(new T.CylinderGeometry(1.45,1.45,3,16),brown,tanks.length);tanks.forEach((m,i)=>tank.setMatrixAt(i,m));tank.castShadow=true;group.add(tank);const cap=new T.InstancedMesh(new T.ConeGeometry(1.6,.6,16),metal,tanks.length);tanks.forEach((m,i)=>{const t=m.clone();t.elements[13]+=1.8;cap.setMatrixAt(i,t);});group.add(cap);}yield* buildStreetDetail(group,chunk.list,nearbyBuildings,pointInBuilding);cityScene.add(group);return group;
}
let detailJob=null;
export function setCityQuality(q){quality=q}
export function updateCity(pos,camera,viewportHeight){
 if(detailJob){const result=advanceFrameWork(detailJob.iterator,1,64);if(result.done){detailJob.chunk.detail=result.value;detailJob.chunk.detailRevision=detailJob.revision;detailJob.chunk.group.userData.roomsReady=true;detailJob=null;}}
 updateCityNeon(performance.now()/1000);
 updateMaterialClocks(animatedMaterials,performance.now()/1000);
 if(++tick%12)return;const radius={low:160,medium:290,high:440,ultra:600}[quality]||440;let nearest=null,nearestSquared=Infinity;
 const projectedScale=320*viewportHeight/(2*Math.tan(camera.fov*Math.PI/360));
 for(const c of chunks){const dx=c.x-pos.x,dz=c.z-pos.z,distanceSquared=dx*dx+dz*dz;
  const dist=Math.sqrt(distanceSquared),projected=projectedScale/Math.max(dist,1);c.group.visible=dist<8500;c.neon.visible=dist<1800;
  for(const m of c.group.children){if(m.userData.updateLod){const p=m.userData.lesCenter;m.userData.updateLod(Math.hypot(pos.x-p.x,pos.z-p.z));continue;}if(!m.isMesh)continue;m.material=projected<65?m.userData.far:m.userData.wall;m.castShadow=dist<(quality==='low'?150:450);}
  if(!detailJob&&!c.detail&&dist<radius&&projected>180&&distanceSquared<nearestSquared){nearest=c;nearestSquared=distanceSquared;}
  if(c.detail){c.detail.visible=dist<radius+150;c.group.userData.roomsReady=c.detail.visible;if(dist>radius+600||c.detailRevision!==walkwayRevision){c.detail.traverse(o=>{if(o.geometry)o.geometry.dispose()});cityScene.remove(c.detail);c.detail=null;c.group.userData.roomsReady=false;}}
 }
 if(nearest)detailJob={chunk:nearest,revision:walkwayRevision,iterator:detailChunk(nearest,pos.clone())};
}

export function setCityReflectionMode(enabled){for(const c of chunks){if(enabled){c.reflectionRooms=c.group.userData.roomsReady;c.group.userData.roomsReady=false;if(c.detail){c.reflectionDetail=c.detail.visible;c.detail.visible=false;}}else{c.group.userData.roomsReady=c.reflectionRooms;if(c.detail)c.detail.visible=c.reflectionDetail;}}}
