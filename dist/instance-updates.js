// Keep stationary instances resident on the GPU. Coalesce changed spans per frame.
export function writeInstance(mesh,index,matrix,state){
 const a=mesh.instanceMatrix,o=index*16;let changed=false;
 for(let k=0;k<16;k++)if(a.array[o+k]!==Math.fround(matrix.elements[k])){changed=true;break;}
 if(changed){mesh.setMatrixAt(index,matrix);a.addUpdateRange(o,16);a.needsUpdate=true;}
 const attr=mesh.geometry.attributes.campState,p=index*3;
 if(attr&&(attr.array[p]!==Math.fround(state.seed)||attr.array[p+1]!==Math.fround(state.pulse)||attr.array[p+2]!==Math.fround(state.collapse))){attr.setXYZ(index,state.seed,state.pulse,state.collapse);attr.addUpdateRange(p,3);attr.needsUpdate=true;}
}
