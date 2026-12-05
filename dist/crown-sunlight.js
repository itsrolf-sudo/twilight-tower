import * as T from './vendor/three.module.js';

// Longitudinal feathered strips begin on the actual planar window glass.
// Each strip follows incoming sunlight into the room, never the vault normal.
export function crownSunlight(room,top,sun,heading){
 const toward=sun.position.clone().sub(sun.target.position).normalize()
  .applyAxisAngle(new T.Vector3(0,1,0),-heading);
 const positions=[],uv=[],strength=[],indices=[];
 const motes=[],phases=[],brightness=[];
 let seed=9271;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const panes=48,step=2*Math.PI/panes,slices=18;
 const aperture=(pane,u,v)=>{
  const a=pane*step,b=a+step,r=4.55-.49*v;
  return new T.Vector3(r*T.MathUtils.lerp(Math.sin(a),Math.sin(b),u),top+1+1.36*v,r*T.MathUtils.lerp(Math.cos(a),Math.cos(b),u));
 };
 const reach=p=>{
  const chord=2*(p.x*toward.x+p.z*toward.z)/Math.max(.001,1-toward.y*toward.y);
  const floor=toward.y>0?(p.y-top-.08)/toward.y:Infinity;
  return Math.max(0,Math.min(chord*.88,6.5,floor));
 };
 for(let pane=0;pane<panes;pane++){
  const a=(pane+.5)*step,incidence=Math.sin(a)*toward.x+Math.cos(a)*toward.z;
  if(incidence<=.16)continue;
  for(let i=0;i<10;i++){
   const p=aperture(pane,.16+.68*random(),.12+.76*random());
   const travel=(.08+.80*random())*reach(p);
   motes.push(p.x-toward.x*travel,p.y-toward.y*travel,p.z-toward.z*travel);
   phases.push(random()*6.283);brightness.push(incidence*(1-travel/8));
  }
  for(let slice=0;slice<slices;slice++){
   const start=positions.length/3;
   const height=(slice+.5)/slices;
   for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
    const p=aperture(pane,.09+.82*u,.06+.88*height);
    const length=reach(p)*t;
    positions.push(p.x-toward.x*length,p.y-toward.y*length,p.z-toward.z*length);
    uv.push(u,t);
    const feather=Math.sin(Math.PI*height);
    strength.push(incidence*feather*(.049*6/slices)*1.25);
   }
   indices.push(start,start+1,start+2,start,start+2,start+3);
  }
 }
 const g=new T.BufferGeometry();g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('irradiance',new T.Float32BufferAttribute(strength,1));
 const light={value:1},time={value:0};
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,forceSinglePass:true,
  depthWrite:false,depthTest:true,blending:T.AdditiveBlending,uniforms:{light,time},
  vertexShader:`attribute float irradiance;varying vec2 pane;varying float power;varying vec3 airPoint;varying float eyeDepth;
  void main(){pane=uv;power=irradiance;airPoint=position;vec4 eye=modelViewMatrix*vec4(position,1.);eyeDepth=-eye.z;gl_Position=projectionMatrix*eye;}`,
  fragmentShader:`uniform float light,time;varying vec2 pane;varying float power;varying vec3 airPoint;varying float eyeDepth;
  void main(){vec2 edge=min(pane,1.-pane);
   vec2 center=2.*pane-1.;
   float haze=exp(-1.15*dot(center,center))*smoothstep(0.,.46,edge.x)*smoothstep(0.,.025,pane.y)*(1.-smoothstep(.65,1.,pane.y))*exp(-1.5*pane.y);
   // Smooth room-space density stays coherent across adjacent slices.
   float drift=.86+.10*sin(dot(airPoint,vec3(.83,.31,.57))-time*.10)
                    +.04*sin(dot(airPoint,vec3(1.71,-.63,1.12))+time*.07);
   float nearFade=smoothstep(.06,.75,eyeDepth);
   gl_FragColor=vec4(.98,.72,.48,haze*power*light*drift*nearFade*1.5);}`});
 const mesh=new T.Mesh(g,mat);mesh.name='Sunlight through crown windows';mesh.renderOrder=2;room.add(mesh);
 const particles=new T.BufferGeometry();
 particles.setAttribute('position',new T.Float32BufferAttribute(motes,3));
 particles.setAttribute('phase',new T.Float32BufferAttribute(phases,1));
 particles.setAttribute('brightness',new T.Float32BufferAttribute(brightness,1));
 const dust=new T.Points(particles,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time,light},
  vertexShader:`uniform float time;attribute float phase,brightness;varying float intensity;
   void main(){float t=time*(.21+.025*phase)+phase;
    vec3 drift=vec3(.064*sin(t),.095*sin(.73*t+phase),.052*cos(1.1*t));
    vec4 eye=modelViewMatrix*vec4(position+drift,1.);
    intensity=brightness*(.68+.22*sin(t+phase));
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((3.5+.5*phase)/max(.5,-eye.z),1.,3.2);}`,
  fragmentShader:`uniform float light;varying float intensity;
   void main(){vec2 p=2.*gl_PointCoord-1.;float alpha=1.-smoothstep(.0,1.,dot(p,p));
    gl_FragColor=vec4(.99,.88,.72,alpha*intensity*light*.34);}`
 }));
 dust.name='Dust in crown window light';dust.renderOrder=3;room.add(dust);
 return {light,time};
}
