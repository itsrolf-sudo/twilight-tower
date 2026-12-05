import json,struct,pathlib,hashlib
root=pathlib.Path('dist/assets/liberty')
for name in ['near','mid','far']:
 raw=(root/(name+'.glb')).read_bytes();n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n]);data=raw[28+n:];views=d['bufferViews'];images={i['bufferView'] for i in d['images']}
 for img in d['images']:
  v=views[img.pop('bufferView')];b=data[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];path=hashlib.sha256(b).hexdigest()[:16]+'.webp';(root/path).write_bytes(b);img['uri']=path
 # Preserve compressed and fallback buffer addressing; only strip image bytes at the tail.
 last=max([0]+[v.get('byteOffset',0)+v['byteLength'] for i,v in enumerate(views) if i not in images and v.get('buffer',0)==0])
 for v in views:
  ext=v.get('extensions',{}).get('EXT_meshopt_compression');
  if ext:last=max(last,ext.get('byteOffset',0)+ext['byteLength'])
 # Unreferenced image buffer views must also be removed and accessor indices remapped.
 mapping={old:new for new,old in enumerate(i for i in range(len(views)) if i not in images)}
 for a in d['accessors']:
  if 'bufferView' in a:a['bufferView']=mapping[a['bufferView']]
 d['bufferViews']=[v for i,v in enumerate(views) if i not in images];d['buffers'][0]['uri']=name+'.bin';d['buffers'][0]['byteLength']=last;(root/(name+'.bin')).write_bytes(data[:last]);(root/(name+'.gltf')).write_text(json.dumps(d,separators=(',',':')));(root/(name+'.glb')).unlink()
 print(name,last)

for name in ['near','mid','far']:
 f=root/(name+'.gltf');d=json.loads(f.read_text());start=min(v['extensions']['EXT_meshopt_compression'].get('byteOffset',0) for v in d['bufferViews'] if 'EXT_meshopt_compression' in v.get('extensions',{}));b=(root/(name+'.bin')).read_bytes()[start:];(root/(name+'.bin')).write_bytes(b);d['buffers'][0]['byteLength']=len(b)
 for v in d['bufferViews']:
  ext=v.get('extensions',{}).get('EXT_meshopt_compression')
  if ext:ext['byteOffset']=ext.get('byteOffset',0)-start
 f.write_text(json.dumps(d,separators=(',',':')))
