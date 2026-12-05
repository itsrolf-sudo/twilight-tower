import * as T from './vendor/three.module.js';
// Static triangle BVH for landmark collision only. Rendering geometry is untouched.
export function indexCollisionMesh(mesh){
 const positions=mesh.geometry.attributes.position,triangles=[],a=new T.Vector3(),box=new T.Box3();
 for(let i=0;i<positions.count;i+=3){box.makeEmpty();for(let j=0;j<3;j++)box.expandByPoint(a.fromBufferAttribute(positions,i+j));triangles.push({i,bounds:box.clone(),center:box.getCenter(new T.Vector3())});}
 function build(items){const bounds=new T.Box3();for(const t of items)bounds.union(t.bounds);if(items.length<=48){const p=new Float32Array(items.length*9);let n=0;for(const t of items)for(let j=0;j<3;j++)for(let k=0;k<3;k++)p[n++]=positions.array[(t.i+j)*3+k];const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(p,3));geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();const leaf=new T.Mesh(geometry,mesh.material);leaf.updateMatrixWorld();return{bounds,leaf};}
 const centers=new T.Box3();for(const t of items)centers.expandByPoint(t.center);const size=centers.getSize(new T.Vector3()),axis=size.y>=size.x&&size.y>=size.z?'y':size.x>=size.z?'x':'z';items.sort((a,b)=>a.center[axis]-b.center[axis]);const mid=items.length>>1;return{bounds,left:build(items.slice(0,mid)),right:build(items.slice(mid))};}
 const tree=build(triangles),hit=new T.Vector3();
 mesh.raycast=(caster,hits)=>{function visit(node){if(!node.bounds.containsPoint(caster.ray.origin)){if(!caster.ray.intersectBox(node.bounds,hit)||hit.distanceTo(caster.ray.origin)>caster.far+.001)return;}if(node.leaf)node.leaf.raycast(caster,hits);else{visit(node.left);visit(node.right);}}visit(tree);};
 const dispose=mesh.geometry.dispose.bind(mesh.geometry);mesh.geometry.dispose=()=>{function release(node){if(node.leaf)node.leaf.geometry.dispose();else{release(node.left);release(node.right);}}release(tree);dispose();};
 return mesh;
}
