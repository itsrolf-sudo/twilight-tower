import { MeshoptDecoder } from './vendor/meshopt_decoder.mjs';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
export async function loadGLB(base,onProgress=()=>{}){
  const manifestResponse = await fetch(base + '/manifest.json',{cache:'no-cache'});
  if (!manifestResponse.ok) throw new Error('Character manifest unavailable');
  const manifest = await manifestResponse.json();
  let loaded = 0;
  const parts = await Promise.all(manifest.chunks.map(async name => {
    const response = await fetch(base + '/' + name);
    if (!response.ok) throw new Error('Character download failed');
    const reader = response.body.getReader(), buffers = [];
    let size = 0;
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      buffers.push(value);size += value.length;loaded += value.length;
      onProgress(Math.min(95, Math.round(loaded / manifest.bytes * 95)));
    }
    const result = new Uint8Array(size);let offset = 0;
    for (const part of buffers) { result.set(part,offset);offset += part.length; }
    return result;
  }));
  const data = new Uint8Array(manifest.bytes);let offset = 0;
  for (const part of parts) { data.set(part,offset);offset += part.length; }
  if (offset !== manifest.bytes) throw new Error('Incomplete character download');
  const decoded=manifest.encoding==='gzip'?await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():data.buffer;
  if(decoded.byteLength!==(manifest.decodedBytes??manifest.bytes))throw new Error('Incomplete model decode');
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(decoded,'');

}
