import * as T from './vendor/three.module.js';
export function createParachute(parent){
 const root=new T.Group(),wing=new T.Group();root.name='player-parachute';root.visible=false;root.add(wing);parent.add(root);
 const width=6.4,depth=2.6,nx=32,nz=12,positions=[],uv=[],indices=[];
 const shape=(x,z,lower=false)=>{const v=(z+depth/2)/depth;return .20+Math.sqrt(Math.max(0,1-(x/3.3)**2))*.85+Math.sin(v*Math.PI)*.12+(lower?-(.035+.3*(1-v)*Math.sin(v*Math.PI*.8+.2)):.025*Math.cos(x/width*Math.PI*18));};
 for(let side=0;side<2;side++)for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=(i/nx-.5)*width,z=(j/nz-.5)*depth;positions.push(x,shape(x,z,!!side),z);uv.push(i/nx,j/nz);}const layer=(nx+1)*(nz+1);
 for(let side=0;side<2;side++)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=side*layer+j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;indices.push(...(side?[a,b,c,b,d,c]:[a,c,b,b,c,d]));}
 for(let i=0;i<nx;i++)for(const j of[0,nz]){const a=j*(nx+1)+i;indices.push(a,a+1,a+layer,a+1,a+layer+1,a+layer);}for(let j=0;j<nz;j++)for(const i of[0,nx]){const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,a+layer,b,b,a+layer,b+layer);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const fabric=new T.MeshStandardMaterial({color:0xb4a78b,roughness:.88,side:T.DoubleSide});const uniforms={flutterTime:{value:0},canopyBrake:{value:0},canopyTurn:{value:0},canopyOpen:{value:0}};fabric.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);s.vertexShader='uniform float flutterTime,canopyBrake,canopyTurn,canopyOpen;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float trailing=pow(clamp((position.z+1.3)/2.6,0.,1.),3.);
 transformed.y-=trailing*(canopyBrake*.22+max(0.,-position.x*canopyTurn)*.055);
 transformed.y+=sin(position.x*8.+flutterTime*7.)*.012*trailing*canopyOpen;`);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float stripe=step(.35,vUv.x)*step(vUv.x,.65);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.24,.39,.38),stripe*.8);
 float cell=abs(fract(vUv.x*9.+.5)-.5);
 diffuseColor.rgb*=mix(.70,1.,smoothstep(.008,.022,cell));`);};fabric.defines={USE_UV:''};fabric.customProgramCacheKey=()=> 'ram-air-canopy-v2';const canopy=new T.Mesh(geometry,fabric);canopy.castShadow=true;wing.add(canopy);
 const attachments=[];for(const x of[-2.85,-1.9,-.95,.95,1.9,2.85])for(const z of[-1.05,1.05])attachments.push(new T.Vector3(x,shape(x,z,true),z));const lineArray=new Float32Array(attachments.length*6),lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.BufferAttribute(lineArray,3).setUsage(T.DynamicDrawUsage));const lines=new T.LineSegments(lineGeo,new T.LineBasicMaterial({color:0xc5c4b5}));lines.frustumCulled=false;root.add(lines);let shown=0;const endpoint=new T.Vector3();
 return {root,update(amount,time,grounded,dt,flight={}){shown=T.MathUtils.damp(shown,amount,9,dt);root.visible=shown>.008;if(!root.visible)return;uniforms.flutterTime.value=time;uniforms.canopyBrake.value=flight.brake||0;uniforms.canopyTurn.value=flight.bank||0;uniforms.canopyOpen.value=shown;
  wing.scale.set(.08+.92*shown,.25+.75*shown,.12+.88*shown);wing.position.set(-(flight.bank||0)*.55,grounded?3.8*shown-.2:1.9+shown*1.9,grounded?.65*(1-shown):-(flight.pitch||0)*1.2);wing.rotation.set((flight.pitch||0)*shown,0,(flight.bank||0)*shown);wing.updateMatrix();
  attachments.forEach((point,i)=>{endpoint.copy(point);const trailing=Math.pow((point.z+1.3)/2.6,3);endpoint.y-=trailing*((flight.brake||0)*.22+Math.max(0,-point.x*(flight.bank||0))*.055);endpoint.applyMatrix4(wing.matrix);const sign=Math.sign(point.x),anchorX=sign*.23+(flight.bodyRoll||0)*.13,anchorY=1.48,anchorZ=.02+(flight.bodyPitch||0)*.2;lineArray.set([anchorX,anchorY,anchorZ,endpoint.x,endpoint.y,endpoint.z],i*6);});lineGeo.attributes.position.needsUpdate=true;
 }};
}
