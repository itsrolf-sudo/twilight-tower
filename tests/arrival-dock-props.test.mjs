import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createArrivalDockProps} from '../dist/arrival-dock-props.js';
for(const fps of [30,60,144]){
 const scene=new T.Scene(),plan={x:0,z:0,w:18,d:12,height:1.35},props=createArrivalDockProps(scene,plan,new T.MeshStandardMaterial());
 assert.equal(props.bodies.length,3);let meshes=0;props.root.traverse(o=>{if(o.isMesh){meshes++;assert([...o.geometry.attributes.position.array].every(Number.isFinite));}});assert(meshes<=9);
 for(const b of props.bodies){assert(Math.abs(b.position.x)>6);assert(Math.abs(b.position.z)>3);assert.equal(b.position.y-b.half.y,plan.height);}
 const b=props.bodies[0],origin=b.position.clone(),player=new T.Vector3(b.position.x,plan.height,b.position.z+1.4);
 assert(props.kick(player,0));assert(b.awake);assert(b.velocity.z<0);assert(b.omega.length()>0);
 for(let i=0;i<fps*8;i++)props.update(1/fps,i/fps,player);
 assert(b.position.distanceTo(origin)>.2);assert(Number.isFinite(b.position.y));assert(b.position.y>-1);const settled=b.position.clone();
 for(let i=0;i<fps;i++)props.update(1/fps,9+i/fps,player);
 assert(b.position.distanceTo(settled)<.15,'props settle and retain their displaced position');
 const other=props.bodies[1],from=other.position.clone().add(new T.Vector3(0,-.53,1.4)),to=from.clone().add(new T.Vector3(0,0,-.5));
 assert(props.blocked(from,to));assert(other.awake);assert(other.velocity.z<0);
 assert(!props.blocked(new T.Vector3(0,1.35,5),new T.Vector3(0,1.35,-5)),'landing/ramp corridor remains clear');
 console.log('PASS dock crate geometry, clearance, kick torque, bump, settling and persistence',fps);
}
{
 const scene=new T.Scene(),props=createArrivalDockProps(scene,{x:0,z:0,w:18,d:12,height:1.35},new T.MeshStandardMaterial()),pos=new T.Vector3();
 const lights=()=>{let n=0;scene.traverseVisible(o=>{if(o.isLight)n++;});return n;};
 const initial=props.cratePools.map(p=>p.instanceMatrix.version);assert.equal(props.cratePools.length,3);
 for(let i=0;i<600;i++){pos.set(0,2,i%2?20:900);props.update(1/60,i/60,pos);assert.equal(lights(),1,'approach must not change shader light count');}
 assert.deepEqual(props.cratePools.map(p=>p.instanceMatrix.version),initial,'sleeping crates do not upload instance transforms');
 let prepared=false;await props.prepare({initTexture(){},async compileAsync(root,camera,target){assert.equal(root,props.root);assert.equal(target,scene);assert(root.visible);props.update(0,10,new T.Vector3(900,0,0));assert(root.visible,'render loop cannot hide props during prewarm');prepared=true;}},new T.PerspectiveCamera());assert(prepared);
 props.kick(new T.Vector3(6.8,1.35,-2.4),0);props.update(1/60,11,new T.Vector3());assert(props.cratePools.some((p,i)=>p.instanceMatrix.version>initial[i]));
 console.log('PASS three crate batches including shared labels, stable light count across arrival, zero sleeping uploads, explicit prewarm and responsive physics');
}
{
 const {crateLabelTexture,CRATE_LABEL}=await import('../dist/crate-label.js');let text=null;
 const context={fillRect(){},strokeRect(){},fillText(value){text=value;}};
 const texture=crateLabelTexture(()=>({getContext:()=>context}));assert.equal(text,'RATS INSIDE');assert.equal(CRATE_LABEL,text);assert.equal(texture.image.width,512);assert.equal(texture.image.height,192);
 const scene=new T.Scene(),props=createArrivalDockProps(scene,{x:0,z:0,w:18,d:12,height:1.35},new T.MeshStandardMaterial());
 const labels=props.cratePools.find(m=>m.material.name===CRATE_LABEL+' cargo placard');assert(labels);assert.equal(labels.count,3);assert.equal(labels.geometry.attributes.position.count,16,'four outward-facing panels shared by all crates');
 assert.equal(labels.geometry.index.count,24);assert.equal(props.light.color.getHex(),0xc4efff);assert.equal(props.light.castShadow,false);
 console.log('PASS exact warning text, shared 512px label, four crate sides and cool futuristic lamp');
}
