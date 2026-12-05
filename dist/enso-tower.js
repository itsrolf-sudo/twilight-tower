import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export function buildEnsoTower(root,city){
 root.userData.keepHierarchy=true;
 const steel=new T.MeshStandardMaterial({color:0x42454e,metalness:.72,roughness:.57,normalMap:city.stone.normalMap,normalScale:new T.Vector2(.13,.13)}),trim=new T.MeshStandardMaterial({color:0x77747e,metalness:.8,roughness:.4}),dark=new T.MeshStandardMaterial({color:0x202430,metalness:.35,roughness:.8}),concrete=city.stone.clone();concrete.color.set(0x6a6570);
 const violet=new T.MeshStandardMaterial({color:0x9c70ef,emissive:0x8238ff,emissiveIntensity:2}),cyan=new T.MeshStandardMaterial({color:0x82d2ff,emissive:0x459dff,emissiveIntensity:1.4}),amber=new T.MeshStandardMaterial({color:0xf5c78f,emissive:0xff9b41,emissiveIntensity:1}),red=new T.MeshBasicMaterial({color:0xff4422});
 const lod=new T.LOD();root.add(lod);const detail=new T.Group(),far=new T.Group();lod.addLevel(detail,0);lod.addLevel(far,1500,.12);
 const box=(w,h,d,x,y,z,mat=steel,parent=detail)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);parent.add(o);return o;};
 const rod=(a,b,r=.15,mat=trim,parent=detail)=>{const delta=new T.Vector3(...b).sub(new T.Vector3(...a)),mesh=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),8),mat);mesh.position.copy(new T.Vector3(...a).addScaledVector(delta,.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());parent.add(mesh);return mesh;};
 const ring=(radius,tube,x,y,z,mat,parent=detail)=>{const mesh=new T.Mesh(new T.TorusGeometry(radius,tube,6,96),mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
 // One connected structure, with deliberately unequal side shafts and roof heights.
 for(const parent of[detail,far]){box(45,15,52,0,3.5,0,concrete,parent);box(29,120,32,-2,70,0,steel,parent);box(9,162,16,16,85,-4,steel,parent);box(9,107,24,-19,57,-3,steel,parent);box(23,36,28,0,143,-5,steel,parent);box(7,20,12,14,174,-4,steel,parent);ring(26,1,0,163,-15,trim,parent);ring(28,.3,0,163,-16,violet,parent);ring(22,.35,0,163,-14,cyan,parent);}
 for(const side of[-1,1]){for(const x of[-13,-8,8,13])box(.65,123,.9,x,73,side*16.7,trim);for(let y=14;y<139;y+=8){box(29,.55,.8,-2,y,side*16.6,trim);for(const x of[-12,10]){box(2.5,4,.2,x,y+2.5,side*16.8,dark);box(.6,.6,.25,x,y+3,side*17,amber);}}}
 // Exposed side trusses, riser pipes, coupling collars and recessed cooling equipment.
 for(const side of[-1,1]){const x=side*22;for(const z of[-19,-9,2,14]){rod([x,6,z],[x,151-(side<0?30:0),z],.28);for(let y=15;y<140-(side<0?30:0);y+=10){box(.8,.45,.9,x,y,z,trim);}}
  for(let y=18;y<125;y+=14){rod([x,y,-18],[x,y+14,14],.18);rod([x,y,14],[x,y+14,-18],.18);box(.8,.7,34,x,y,-2,trim);box(1.5,7,7,x-side*.8,y+5,-2,dark);for(let j=0;j<7;j++)box(.25,.3,6.3,x+side*.4,y+2+j*.75,-2,trim);}
  for(const z of[-13,9])box(.12,93,.18,x+side*.65,65,z,cyan);
 }
 for(const[side,y,z,length]of[[1,52,4,13],[1,93,-3,12],[-1,44,0,9],[-1,115,-6,8]]){const a=side*20,b=side*(20+length),mid=(a+b)/2;box(length,.8,6,mid,y,z,steel);for(const dz of[-2.8,2.8]){rod([a,y-7,z+dz],[b,y-.4,z+dz],.24);rod([a,y+1.3,z+dz],[b,y+1.3,z+dz],.08);for(let j=0;j<=length;j+=1.7)rod([a+side*j,y,z+dz],[a+side*j,y+1.3,z+dz],.055);box(length-.5,.13,.16,mid,y-.1,z+dz,violet);}}
 // Service ladders and the independently articulated purple module wall.
 for(let y=15;y<120;y+=.65)rod([23.5,y,-8],[23.5,y,-6.6],.045);for(const z of[-8,-6.6])rod([23.5,14,z],[23.5,121,z],.08);
 box(.9,49,5.4,24,98,5,dark);for(let y=76;y<121;y+=1.8)for(let z=3;z<7.1;z+=1.05)box(.12,1,.65,24.55,y,z,violet);
 for(const x of[-20,20])for(const z of[-22,22]){box(2.1,22,2.1,x,6,z,trim);rod([x,12,z],[x*.75,22,z*.75],.4);box(2.3,1.2,.4,x,13,z+1.2,amber);}
 for(const x of[-14,-7,7,14]){box(4,5,.5,x,.5,26.3,dark);box(3.7,.16,.3,x,3.2,26.6,cyan);}
 box(42,.8,4,0,14,27,steel);box(40,.16,.2,0,14.5,29,violet);
 for(const x of[-19,19]){rod([x,-3,28],[x,14,28],.075);rod([x+1,-3,28],[x+1,14,28],.075);for(let y=-2;y<14;y+=.55)rod([x,y,28],[x+1,y,28],.05);}
 for(const[x,z,h]of[[-19,-5,178],[20,-8,184],[9,1,181],[-15,13,153]]){rod([x,h-33,z],[x,h,z],.18);for(let y=h-30;y<h;y+=4)box(.65,.35,.65,x,y,z,trim);box(.3,.5,.3,x,h,z,red);}
 // Recessed screen bezel and separate luminous content, with scanline modulation.
 box(25,99,1.2,-2,77,17.1,dark);for(const x of[-15,11]){box(.7,101,2,x,77,18,trim);box(.12,97,.15,x+.5,77,19.05,cyan);}box(26,.7,2,-2,127,18,trim);box(26,.7,2,-2,27,18,trim);
 const animate=mat=>{mat.userData.animated=true;mat.onBeforeCompile=s=>{mat.userData.shader=s;s.uniforms.billboardTime={value:0};s.fragmentShader='uniform float billboardTime;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=.94+.04*sin(vMapUv.y*900.-billboardTime*3.)+.02*sin(billboardTime*.7);');};return mat;};
 const texture=new T.TextureLoader().load('./assets/enso-reference.png');texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;const portraitMat=animate(new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:0x9dcaff,emissiveIntensity:1.2,roughness:.28,metalness:.12}));
 const geo=new T.PlaneGeometry(23,53);geo.attributes.uv.setXY(0,282/1536,1-535/1024);geo.attributes.uv.setXY(1,460/1536,1-511/1024);geo.attributes.uv.setXY(2,282/1536,1-784/1024);geo.attributes.uv.setXY(3,461/1536,1-782/1024);const portrait=new T.Mesh(geo,portraitMat);portrait.position.set(-2,54,17.78);detail.add(portrait);far.add(portrait.clone());
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=768;const ctx=canvas.getContext('2d');ctx.fillStyle='#080e22';ctx.fillRect(0,0,512,768);ctx.strokeStyle='#a791ff';ctx.lineWidth=9;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(256,235,145+i*7,.13+i*.2,Math.PI*2-.07-i*.2);ctx.stroke();}ctx.fillStyle='#a1d8ff';ctx.textAlign='center';ctx.font='48px sans-serif';ctx.fillText('THE',256,510);ctx.font='bold 92px sans-serif';ctx.fillText('ENSO',256,620);const signMap=new T.CanvasTexture(canvas);signMap.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(23,43),animate(new T.MeshStandardMaterial({map:signMap,emissiveMap:signMap,emissive:0xffffff,emissiveIntensity:1.4,roughness:.25})));sign.position.set(-2,102,17.78);detail.add(sign);far.add(sign.clone());
 // Deep concentric mechanical tracks and radial braces behind the roof core.
 for(const z of[-18,-14,-10])ring(25,.35,0,163,z,steel);for(let i=0;i<32;i++){const a=i*Math.PI/16,x=Math.cos(a),y=Math.sin(a);rod([x*21,163+y*21,-18],[x*28,163+y*28,-10],.16);box(.7,1.6,1,x*26,163+y*26,-12,i%3?violet:cyan).rotation.z=a;}
 const energy=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{billboardTime:{value:0}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform float billboardTime;void main(){float r=length(p),a=atan(p.y,p.x);float arc=pow(max(0.,sin(a*11.+r*26.-billboardTime*.7)),18.);float tracks=pow(max(0.,sin(r*95.+a*2.-billboardTime*.25)),14.);float mask=smoothstep(.2,.7,r)*(1.-smoothstep(.91,1.,r));vec3 c=mix(vec3(.15,.35,1.5),vec3(1.,.12,2.),sin(a*2.+billboardTime*.2)*.5+.5);gl_FragColor=vec4(c*(.3+arc+tracks),mask*(.12+arc*.5+tracks*.35));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});energy.userData.animated=true;energy.userData.shader={uniforms:energy.uniforms};const field=new T.Mesh(new T.CircleGeometry(24,96),energy);field.position.set(0,163,-13);detail.add(field);far.add(field.clone());
 // A segmented mechanical track rotates independently of the fixed supports.
 const rotorMaterial=trim.clone();rotorMaterial.userData.animated=true;
 const segments=[];for(let i=0;i<24;i++){const a=i*Math.PI/12,geometry=new T.BoxGeometry(.6,2.2,.7);geometry.rotateZ(a);geometry.translate(Math.cos(a)*23,Math.sin(a)*23,0);segments.push(geometry);}
 const rotor=new T.Mesh(mergeGeometries(segments,false),rotorMaterial);segments.forEach(g=>g.dispose());rotor.position.set(0,163,-9.5);rotor.onBeforeRender=()=>{rotor.rotation.z=performance.now()*.000025;};detail.add(rotor);
 // Merge static hardware per material within each LOD, preserving animated screens.
 for(const parent of[detail,far]){const buckets=new Map();parent.updateMatrixWorld(true);for(const mesh of [...parent.children]){if(!mesh.isMesh||mesh.material.userData.animated)continue;const geometry=mesh.geometry.toNonIndexed();geometry.applyMatrix4(mesh.matrix);if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);buckets.get(mesh.material).push(geometry);parent.remove(mesh);mesh.geometry.dispose();}for(const[material,geometries]of buckets){const merged=mergeGeometries(geometries,false),mesh=new T.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);geometries.forEach(g=>g.dispose());}}
}
