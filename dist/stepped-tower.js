import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {steppedTowerMaterials} from './stepped-tower-materials.js';
export function steppedTowerProfile(name){return name==='40 Wall Street'?{height:283,tiers:[[58,48,-4,65],[42,38,65,130],[29,28,130,211],[23,22,211,242]]}:{height:241,tiers:[[58,45,-4,92],[38,34,92,145],[28,27,145,197],[21,21,197,216]]};}
export function buildSteppedTower(root,name,preserveCollision=null){
 const {height,tiers}=steppedTowerProfile(name),m=steppedTowerMaterials();
 root.userData.keepHierarchy=true;root.userData.steppedTower={name,height,tiers};
 // Keep movement tied to simple structural masses, not ornamental railings or
 // thousands of window frames. This also keeps traversal indexing inexpensive.
 const shell=new T.Group();root.add(shell);
 for(const[w,d,lo,hi]of tiers){const mesh=new T.Mesh(new T.BoxGeometry(w,hi+.23-lo,d),m.brick);mesh.position.y=(hi+.23+lo)/2;shell.add(mesh);}
 const crown=tiers.at(-1),base=crown[3],hw=crown[0]/2,hd=crown[1]/2;
 function pyramid(){const p=[],uv=[];for(let side=0;side<4;side++){
  const corners=[[-hw,base,hd],[hw,base,hd],[hw,base,-hd],[-hw,base,-hd]];
  p.push(...corners[side],...corners[(side+1)%4],0,height,0);uv.push(0,0,1,0,.5,1);
 }const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;}
 shell.add(new T.Mesh(pyramid(),m.copper));
 preserveCollision?.();root.remove(shell);shell.traverse(o=>o.geometry?.dispose());
 const lod=new T.LOD();lod.name='stepped-copper-tower-detail';root.add(lod);
 for(let level=0;level<3;level++){
  const group=new T.Group(),buckets=new Map();lod.addLevel(group,[0,850,2400][level],.15);
  function put(geo,mat,x=0,y=0,z=0,angle=0,physical=true){
   if(physical){const uv=geo.attributes.uv,p=geo.attributes.position,n=geo.attributes.normal;for(let i=0;i<p.count;i++){
    const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));uv.setXY(i,(nx>.5?p.getZ(i):p.getX(i))/2,(ny>.5?p.getZ(i):p.getY(i))/2);
   }}
   geo.rotateY(angle);geo.translate(x,y,z);const flat=geo.index?geo.toNonIndexed():geo;if(flat!==geo)geo.dispose();if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(flat);
  }
  const box=(w,h,d,x,y,z,mat=m.stone,a=0)=>put(new T.BoxGeometry(w,h,d),mat,x,y,z,a);
  function rod(a,b,r,mat=m.bronze){const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start),geo=new T.CylinderGeometry(r,r,delta.length(),level===0?6:4);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));const mid=start.add(end).multiplyScalar(.5);put(geo,mat,...mid.toArray());}
  for(let ti=0;ti<tiers.length;ti++){
   const[w,d,lo,hi]=tiers[ti],h=hi-lo,mid=(lo+hi)/2;
   box(w-.65,h,d-.65,0,mid,0,m.brick);
   // Layered projecting cornices and a real flat setback surface.
   box(w+.7,.42,d+.7,0,hi-.24,0);
   box(w+.32,.30,d+.32,0,hi-.64,0);
   box(w+.92,.18,d+.92,0,hi+.04,0);
   if(ti<3)box(w-.2,.12,d-.2,0,hi+.17,0,m.roof);
   for(let side=0;side<4;side++){
    const span=side%2?d:w,face=(side%2?w:d)/2,angle=side*Math.PI/2,bays=Math.max(4,Math.round(span/3.2)),pitch=span/bays,rows=Math.round(h/3.65),floor=h/rows;
    const at=(u,out)=>side===0?[u,face+out]:side===1?[face+out,-u]:side===2?[-u,-face-out]:[-face-out,u];
    const faceBox=(u,y,bw,bh,bd,out,mat=m.stone)=>{const[x,z]=at(u,out);box(bw,bh,bd,x,y,z,mat,angle);};
    for(let j=0;j<bays;j++){
     const u=-span/2+(j+.5)*pitch,paneWidth=pitch*.65;
     const geo=new T.PlaneGeometry(paneWidth,h-.65),uv=geo.attributes.uv;
     for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)+j+side*23+ti*101,uv.getY(k)*rows);
     const[x,z]=at(u,-.22);put(geo,m.windows,x,mid,z,angle,false);
     // Deep masonry separates the glazing into narrow vertical slots.
     faceBox(u-pitch*.5,mid,pitch*.29,h,.48,.02,m.brick);
     if(level<2){
      for(const sign of[-1,1])faceBox(u+sign*paneWidth*.5,mid,.10,h-.5,.23,-.07,m.bronze);
      faceBox(u-pitch*.5,mid,.12,h-.6,.10,.30,m.stone);
      faceBox(u-pitch*.5,hi-.9,pitch*.38,.6,.72,.04);
     }
     if(level===0){
      faceBox(u,mid,.065,h-.65,.09,-.15,m.bronze);
      for(let row=1;row<rows;row++){
       const y=lo+row*floor;
       faceBox(u,y,paneWidth+.16,.16,.40,-.04);
       faceBox(u,y+.42,paneWidth,.53,.13,-.16,m.dark);
       faceBox(u,y+.42,paneWidth*.56,.30,.08,-.065,m.bronze);
       faceBox(u,y+floor*.61,paneWidth,.055,.09,-.14,m.bronze);
      }
      // Fine flutes and alternating carved capitals cast real relief shadows.
      for(const off of[-.16,.16])faceBox(u-pitch*.5+off,mid,.055,h-.8,.065,.34,m.stone);
     }
    }
    faceBox(span/2-pitch*.035,mid,pitch*.25,h,.54,.02,m.brick);
    if(ti<3&&level<2){
     const railingY=hi+1.28;
     faceBox(0,railingY,span-.5,.07,.07,-.25,m.bronze);
     faceBox(0,hi+.75,span-.5,.045,.045,-.25,m.bronze);
     for(let u=-span/2+.35;u<span/2;u+=level===0?1.45:2.9)faceBox(u,hi+.72,.065,1.12,.065,-.25,m.bronze);
    }
   }
   if(ti<3&&level===0){
    const next=tiers[ti+1],z=(d/2+next[1]/2)/2;
    for(const sign of[-1,1]){
     // Raised service boxes, louvres, vent cowls and conduit on each terrace.
     for(let k=0;k<3;k++){
      const x=-w*.29+k*2.9;box(1.65,1.05,1.4,x,hi+.8,sign*z,m.dark);box(1.82,.12,1.56,x,hi+1.37,sign*z,m.bronze);
      for(let slat=0;slat<5;slat++)box(1.4,.045,.055,x,hi+.42+slat*.16,sign*z+sign*.72,m.bronze);
      rod([x,hi+1.45,sign*z],[x,hi+2.4,sign*z],.17,m.dark);box(.55,.10,.55,x,hi+2.45,sign*z,m.bronze);
     }
     rod([-w*.38,hi+.4,sign*z],[w*.36,hi+.4,sign*z],.07,m.bronze);
    }
   }
  }
  put(pyramid(),m.copper,0,0,0,0,false);
  // Raised standing seams and cross-battens follow the tapered copper roof.
  for(let side=0;side<4;side++){
   const angle=side*Math.PI/2,half=side%2?hd:hw,depth=side%2?hw:hd;
   const point=(u,t,out=.055)=>new T.Vector3(u*(1-t),base+(height-base)*t,depth*(1-t)+out).applyAxisAngle(new T.Vector3(0,1,0),angle).toArray();
   if(level<2){
    const columns=level===0?12:6;
    for(let i=0;i<=columns;i++){const u=-half+2*half*i/columns;rod(point(u,0),point(u,.987),level===0?.055:.07,m.bronze);}
    for(let y=2.3;y<height-base-1;y+=level===0?2.3:4.6){const t=y/(height-base);rod(point(-half,t),point(half,t),.055,m.bronze);}
   }
  }
  // Slender open-frame corner spires, copper caps and ball finials.
  for(const sx of[-1,1])for(const sz of[-1,1]){
   const x=sx*(hw+.9),z=sz*(hd+.9),bottom=base-21,top=height-6;
   box(1.6,.5,1.6,x,bottom,z,m.stone);
   if(level<2){
    for(const dx of[-.42,.42])for(const dz of[-.42,.42])rod([x+dx,bottom,z+dz],[x+dx*.65,top,z+dz*.65],.075);
    for(let y=bottom;y<top-1;y+=3.2){
     for(const side of[-1,1]){
      rod([x-.4,y,z+side*.4],[x+.4,y+3.2,z+side*.4],.045);
      rod([x+.4,y,z+side*.4],[x-.4,y+3.2,z+side*.4],.045);
      rod([x+side*.4,y,z-.4],[x+side*.4,y+3.2,z+.4],.045);
     }
    }
   }else rod([x,bottom,z],[x,top,z],.19);
   const cap=new T.CylinderGeometry(.035,1.02,6,4);cap.rotateY(Math.PI/4);put(cap,m.copper,x,top+3,z);
   rod([x,top+6,z],[x,top+7.3,z],.055);
   put(new T.SphereGeometry(.16,8,6),m.bronze,x,top+7.4,z);
  }
  for(const[material,geometries]of buckets){const geometry=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());geometry.computeBoundingBox();geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,material);mesh.name='stepped-tower-'+Object.keys(m).find(k=>m[k]===material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
 }
 return lod;
}
