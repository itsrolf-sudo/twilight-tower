// Project from the warm core of each fire onto its own roof. Each pixel checks
// the ray to the flame against a small set of rounded, local-space caster parts.
import * as T from './vendor/three.module.js';
export function fireShadows(scene){
 const capacity=48,geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
 const attr=(name,size)=>{const a=new T.InstancedBufferAttribute(new Float32Array(capacity*size),size);geo.setAttribute(name,a);return a;};
 const flame=attr('source',3),shape=attr('caster',4),dims=attr('dims',3);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
 vertexShader:`attribute vec3 source,dims;attribute vec4 caster;varying vec3 rayEnd,ground,size;varying float kind;varying vec2 patchUV;
 void main(){patchUV=uv;vec4 w=instanceMatrix*vec4(position,1.);vec2 offset=w.xz-caster.xy,light=source.xz-caster.xy;
 mat2 r=mat2(cos(caster.z),sin(caster.z),-sin(caster.z),cos(caster.z));
 vec2 g=r*offset,l=r*light;ground=vec3(g.x,0.,g.y);rayEnd=vec3(l.x,source.y-w.y,l.y);size=dims;kind=caster.w;gl_Position=projectionMatrix*modelViewMatrix*w;}`,
 fragmentShader:`varying vec3 rayEnd,ground,size;varying float kind;varying vec2 patchUV;
 // Closest points on the finite light ray and a capsule axis.
 float part(vec3 a,vec3 b,float radius){
 vec3 u=rayEnd-ground,v=b-a,w=ground-a;
 float A=dot(u,u),B=dot(u,v),C=max(dot(v,v),.00001),D=dot(u,w),E=dot(v,w);
 float s=clamp((A*E-B*D)/max(A*C-B*B,.00001),0.,1.);
 float t=clamp((B*s-D)/max(A,.001),0.,1.);
 s=clamp((B*t+E)/C,0.,1.);
 float d=length(w+t*u-s*v);
 float blur=.018+.34*t;
 return 1.-smoothstep(max(0.,radius-blur),radius+blur,d);}
 void main(){float fall=1.-smoothstep(2.,8.,length(rayEnd-ground));if(fall<=0.)discard;
 float a=0.;if(kind<.5){
 for(int i=0;i<2;i++){float k=i==0?-1.:1.;a=max(a,part(vec3(k*.14,.08,k*.08),vec3(k*.11,.9,0.),.105));
 a=max(a,part(vec3(k*.21,1.34,0.),vec3(k*.32,.98,-.12),.09));}
 a=max(a,part(vec3(0.,.85,0.),vec3(0.,1.42,0.),.23));a=max(a,part(vec3(0.,1.54,0.),vec3(0.,1.67,0.),.15));
 }else if(kind<1.5){a=part(vec3(0.,size.y*.55,-size.z*.6),vec3(0.,size.y*.55,size.z*.6),size.x*.72);
 a=max(a,part(vec3(0.,size.y*.68,-size.z*.7),vec3(0.,size.y*.9,-size.z),size.x*.57));
 a=max(a,part(vec3(0.,size.y*.48,size.z*.7),vec3(.08,size.y*1.1,size.z*1.8),.038));
 }else if(kind<2.5){for(int i=0;i<2;i++){float k=i==0?-1.:1.;
 a=max(a,part(vec3(k*size.x,.025,-size.z),vec3(k*size.x,size.y*.9,size.z),.034));
 a=max(a,part(vec3(k*size.x,.025,size.z),vec3(k*size.x,size.y*.55,-size.z),.034));}
 a=max(a,part(vec3(-size.x*.7,size.y*.48,0.),vec3(size.x*.7,size.y*.48,0.),size.z*.7));
 a=max(a,part(vec3(-size.x*.75,size.y*.76,size.z*.75),vec3(size.x*.75,size.y*.76,size.z*.75),size.y*.14));
 }else if(kind<3.5){for(int i=0;i<4;i++){float f=float(i)/3.;
 a=max(a,part(vec3(0.,size.y*f*.85,-size.z*.73),vec3(0.,size.y*f*.85,size.z*.73),mix(size.x,.12,f)));}
 }else{a=1.-smoothstep(size.x*.73,size.x*1.75,length(ground.xz));}
 gl_FragColor=vec4(.024,.012,.009,a*fall*.58*smoothstep(0.,.095,min(min(patchUV.x,1.-patchUV.x),min(patchUV.y,1.-patchUV.y))));}`});
 const mesh=new T.InstancedMesh(geo,mat,capacity);mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
 const dummy=new T.Object3D(),up=new T.Vector3();let fires=[],count=0;
 return {mesh,begin(bodies){count=0;fires=bodies.filter(b=>b.kind==='can'&&b.rendered&&up.set(0,1,0).applyQuaternion(b.quaternion).y>.6);},
 add(p,yaw,kind,w,h,d,floor){
 if(!fires.length||count===capacity)return;
 let fire=null,min=64;for(const b of fires){const r=(p.x-b.position.x)**2+(p.z-b.position.z)**2;if(r<min&&Math.abs(p.y-(b.position.y-b.half.y))<.7){min=r;fire=b;}}
 if(!fire)return;
 const y=floor(p.x,p.z,p.y+.3);if(y==null||Math.abs(y-p.y)>.48)return;
 const x=fire.position.x,z=fire.position.z,r=Math.sqrt(min),angle=Math.atan2(p.x-x,p.z-z);
 let width=kind===4?w*3.6:Math.min(6,Math.max(w,d)*3.5+.9),front=kind===4?w*1.8:Math.min(8-r,Math.max(1.2,r*h*2+1.2)),back=kind===4?w*1.8:Math.max(w,d)+.3;
 const sx=Math.sin(angle),sz=Math.cos(angle);
 // Trim the projection to the supported rooftop before it crosses an edge.
 for(let i=0;i<5;i++){let ok=true;for(const side of [-.5,.5])for(const t of [-back,front]){
 const fy=floor(p.x+sx*t+sz*width*side,p.z+sz*t-sx*width*side,y+.15);
 if(fy==null||Math.abs(fy-y)>.12)ok=false;}
 if(ok)break;if(i===4)return;width*=.78;front*=.76;back*=.82;}
 dummy.position.set(p.x+sx*(front-back)/2,y+.016,p.z+sz*(front-back)/2);dummy.rotation.y=angle;dummy.scale.set(width,1,front+back);dummy.updateMatrix();mesh.setMatrixAt(count,dummy.matrix);
 flame.setXYZ(count,x,fire.position.y+.54,z);shape.setXYZW(count,p.x,p.z,yaw,kind);dims.setXYZ(count++,w,h,d);
 },end(){mesh.count=count;mesh.visible=count>0;if(count){mesh.instanceMatrix.needsUpdate=true;for(const a of [flame,shape,dims])a.needsUpdate=true;}}};
}
