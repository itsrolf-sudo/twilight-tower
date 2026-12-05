"""Extract HumanSwimming and its source rest rig, without the NPC mesh/textures."""
import json,gzip,struct,pathlib
root=pathlib.Path(__file__).resolve().parents[1];p=root/'dist/assets/dock-npc';m=json.loads((p/'manifest.json').read_text());data=b''.join((p/c).read_bytes() for c in m['chunks']);data=gzip.decompress(data) if m.get('encoding')=='gzip' else data
n=struct.unpack_from('<I',data,12)[0];g=json.loads(data[20:20+n]);binary=data[28+n:];clip=next(a for a in g['animations'] if a['name']=='HumanSwimming')
def accessor(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];assert a['componentType']==5126 and 'extensions' not in v
 size={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size*4)
 return [round(f,7) for j in range(a['count']) for f in struct.unpack_from('<'+'f'*size,binary,start+j*stride)]
tracks=[]
for c in clip['channels']:
 if c['target']['path']!='rotation':continue
 node=g['nodes'][c['target']['node']];sampler=clip['samplers'][c['sampler']];tracks.append({'name':node['name'],'rest':node.get('rotation',[0,0,0,1]),'times':accessor(sampler['input']),'values':accessor(sampler['output'])})
out={'name':'HumanSwimming','source':'dock-npc GLB','tracks':tracks};path=root/'dist/assets/animations/human-swimming.json.gz';path.write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),compresslevel=9,mtime=0));print(path.name,len(path.read_bytes()),'bytes;',len(tracks),'rotation tracks')
