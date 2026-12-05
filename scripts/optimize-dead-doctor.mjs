import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify,dedup,prune,meshopt} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import fs from 'node:fs';import zlib from 'node:zlib';import crypto from 'node:crypto';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':(await import('meshoptimizer')).MeshoptDecoder});
const input=process.argv[2],output=process.argv[3];const results=[];
for(const [name,ratio,error] of [['near',.12,.0002],['mid',.025,.002],['far',.006,.008]]){
 const doc=await io.read(input);const images=doc.getRoot().listTextures().map(t=>crypto.createHash('sha256').update(t.getImage()).digest('hex'));
 await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio,error}),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:16}));
 const after=doc.getRoot().listTextures().map(t=>crypto.createHash('sha256').update(t.getImage()).digest('hex'));if(JSON.stringify(images)!==JSON.stringify(after))throw Error('Texture bytes changed');
 if(name!=='near')for(const texture of doc.getRoot().listTextures())texture.dispose(); // Runtime shares near materials.
 const raw=await io.writeBinary(doc),packed=zlib.gzipSync(raw,{level:9}),dir=output+'/'+name;fs.mkdirSync(dir,{recursive:true});for(const file of fs.readdirSync(dir))if(/^model-.*\.bin$/.test(file))fs.unlinkSync(dir+'/'+file);const chunks=[];
 for(let i=0;i<packed.length;i+=2000000){const file='model-'+chunks.length+'.bin';chunks.push(file);fs.writeFileSync(dir+'/'+file,packed.subarray(i,i+2000000));}
 fs.writeFileSync(dir+'/manifest.json',JSON.stringify({bytes:packed.length,decodedBytes:raw.length,encoding:'gzip',chunks}));
 results.push({name,bytes:packed.length,triangles:doc.getRoot().listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((n,p)=>n+p.getIndices().getCount()/3,0),0),texturesUnchanged:true});console.log(results.at(-1));
}
fs.writeFileSync(output+'/optimization.json',JSON.stringify({sourceBytes:fs.statSync(input).size,levels:results},null,2));
