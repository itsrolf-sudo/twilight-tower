import * as T from './vendor/three.module.js';
// One shared eight-triangle shard replaces the old 12-triangle transparent pane box.
export function shardGeometry(){
 const vertices=[[-.5,-.5,-.5],[.5,-.5,-.5],[-.32,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[-.32,.5,.5]],faces=[[0,2,1],[3,4,5],[0,1,4],[0,4,3],[1,2,5],[1,5,4],[2,0,3],[2,3,5]],p=[],uv=[];
 for(const face of faces)for(const i of face){p.push(...vertices[i]);uv.push(vertices[i][0]+.5,vertices[i][1]+.5);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function barricade(put,m,{x,y,z,nx,nz,tx,tz,rotation,width,height,value}){
 const metal=value>.42,material=metal?m.metal:(m.wood??m.brown),plywood=value>.25&&value<.34;
 const at=(u,v,w,h,roll,out=.18,mat=material,d=.065)=>put(mat,x+tx*u+nx*out,y+v,z+tz*u+nz*out,w,h,d,rotation,roll);
 if(plywood)at(0,0,width*.92,height*.72,(value-.29)*.8);
 else{
  const roll=value<.1?.22:value<.2?-.18:.05;
  for(const side of[-1,1]){at(0,side*height*.24,width+.18,height*.20,roll*side);for(const end of[-1,1])at(end*width*.43,side*height*.24+end*width*.43*Math.sin(roll*side),.035,.035,0,.224,m.metal,.018);}
 }
}
// Stable, antialiased radial fractures and a ragged missing-pane boundary.
export const glassDamageGLSL=`
 vec2 impact=vec2(.28+fract(decay*7.13)*.4,.25+fract(decay*13.71)*.5);
 vec2 crackP=panel-impact;float crackAngle=atan(crackP.y,crackP.x),crackRadius=length(crackP);
 float tooth=.08*sin(crackAngle*7.+decay*30.)+.035*sin(crackAngle*13.-decay*11.);
 float holeRadius=.19+fract(decay*9.7)*.18+tooth;
 float missing=(1.-smoothstep(holeRadius,holeRadius+max(panelAA.x,panelAA.y),crackRadius))*broken*(1.-boarded);
 float edgeGlint=(1.-smoothstep(0.,max(panelAA.x,panelAA.y)+.012,abs(crackRadius-holeRadius)))*broken*(1.-boarded);
 float radial=abs(sin(crackAngle*(4.+floor(decay*5.))+.22*sin(crackRadius*18.)))*crackRadius;
 float branch=abs(sin(crackAngle*3.+crackRadius*15.+decay*31.))*.12;
 float fracture=(1.-smoothstep(.002,.006+max(panelAA.x,panelAA.y),min(radial,branch)))*broken*(1.-boarded)*(1.-missing);
 diffuseColor.rgb=mix(diffuseColor.rgb,pane*.48,missing*win);
 diffuseColor.rgb+=vec3(.13,.16,.15)*(fracture*.35+edgeGlint*.6)*win;
`;
export function distantFacade(){
 const m=new T.MeshStandardMaterial({color:0xc0bdb5,vertexColors:true,roughness:.85});
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 facadeStyle;attribute vec4 facadeGrid;attribute vec2 facadeOpening;varying vec4 grid;varying vec4 glazing;varying float ruin;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   grid=facadeGrid;glazing=vec4(facadeOpening,facadeStyle.x,position.y);
   ruin=facadeStyle.y;`);
  s.fragmentShader='varying vec4 grid;varying vec4 glazing;varying float ruin;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // Integrate the periodic window rectangles over a pixel. When a bay is
   // smaller than a pixel its average glazing area survives without flashing.
   vec2 width=max(fwidth(grid.xy),vec2(.002));
   vec2 left=grid.xy-width*.5-(1.-glazing.xy)*.5,right=left+width;
   vec2 area=((floor(right)-floor(left))*glazing.xy
        +min(fract(right),glazing.xy)-min(fract(left),glazing.xy))/width;
   float panes=clamp(area.x*area.y,0.,1.)*step(.5,grid.z);
   float damp=1.-smoothstep(0.,max(ruin,1.),glazing.w);
   vec3 glass=mix(vec3(.035,.049,.064),vec3(.081,.097,.105),fract(grid.w));
   diffuseColor.rgb=mix(diffuseColor.rgb,glass,panes*(glazing.z<.5?.87:.76));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.63,.68,.63),damp);`);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.34,panes);');
 };m.customProgramCacheKey=()=> 'distant-nyc-facade-v3';return m;
}
const paneCache=new WeakMap();
export function landmarkPaneDamage(mesh,midpoint){
 const material=mesh.material;
 // Glass-only material classification; never stamp a window grid on landmark stonework.
 if(!material?.isMeshStandardMaterial||material.roughness>.4||material.metalness>.4)return;
 const g=mesh.geometry.clone();g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3()),thin=Math.min(size.x,size.y,size.z),span=Math.max(size.x,size.y,size.z),individual=thin<.65&&span<9;
 const center=g.boundingBox.getCenter(new T.Vector3()).applyMatrix4(mesh.matrixWorld),seed=Math.abs(Math.sin(center.x*17.31+center.y*3.91+center.z*11.07)),data=new Float32Array(g.attributes.position.count*2);
 for(let i=0;i<g.attributes.position.count;i++)data.set([seed,individual?1:0],i*2);g.setAttribute('paneRuin',new T.BufferAttribute(data,2));mesh.geometry=g;
 let heights=paneCache.get(material);if(!heights){heights=new Map();paneCache.set(material,heights);}if(heights.has(midpoint)){mesh.material=heights.get(midpoint);return;}
 const m=material.clone(),compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 m.onBeforeCompile=(s,r)=>{compile.call(m,s,r);s.uniforms.paneMidpoint={value:midpoint};
 s.vertexShader='attribute vec2 paneRuin;varying vec2 vPaneRuin;varying vec2 ruinUV;varying float ruinY;\n'+s.vertexShader;
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPaneRuin=paneRuin;ruinUV=uv;');
 s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec4 ruinPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
ruinPosition=instanceMatrix*ruinPosition;
#endif
ruinY=(modelMatrix*ruinPosition).y;
#include <project_vertex>`);
 s.fragmentShader='varying vec2 vPaneRuin;varying vec2 ruinUV;varying float ruinY;uniform float paneMidpoint;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float landmarkRuinAperture=0.;
 {
 float lowerPane=1.-step(paneMidpoint,ruinY),dampPane=1.-smoothstep(0.,8.,ruinY);
 diffuseColor.rgb*=1.-lowerPane*.15-dampPane*.12;
 vec2 p=ruinUV-vec2(.25+vPaneRuin.x*.5,.4);float angle=atan(p.y,p.x),radius=length(p);
 float boundary=.24+.07*sin(angle*7.+vPaneRuin.x*31.);
 float damage=lowerPane*vPaneRuin.y*(1.-step(.82,vPaneRuin.x));
 float aperture=(1.-smoothstep(boundary,boundary+.015,radius))*damage;
 landmarkRuinAperture=aperture;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.031,.029),aperture);
 float edge=1.-smoothstep(.005,.015+fwidth(radius),abs(radius-boundary));
 float crack=1.-smoothstep(.002,.008+fwidth(radius),abs(sin(angle*5.+radius*2.+vPaneRuin.x*20.))*radius);
 diffuseColor.rgb+=vec3(.09,.11,.10)*(edge+crack*.4*(1.-aperture))*damage;
 }
 `);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.88,landmarkRuinAperture);');};m.customProgramCacheKey=()=>key+'-landmark-window-ruin-v1';heights.set(midpoint,m);mesh.material=m;
}
