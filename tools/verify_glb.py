"""Validate local GLB buffers/accessors and report the actual shipped geometry."""
import json,struct,math
from pathlib import Path
root=Path(__file__).resolve().parents[1];raw=(root/'models/ohana-neutral.glb').read_bytes()
magic,version,length=struct.unpack_from('<III',raw);assert magic==0x46546c67 and version==2 and length==len(raw)
n,kind=struct.unpack_from('<II',raw,12);assert kind==0x4e4f534a;g=json.loads(raw[20:20+n]);offset=20+n
n,kind=struct.unpack_from('<II',raw,offset);assert kind==0x004e4942;binary=raw[offset+8:offset+8+n]
assert not g.get('animations') and not g.get('images') and not g.get('skins')
assert all('uri' not in b for b in g['buffers']);assert all(not x.get('name','').startswith('_CUT') for x in g['nodes'])
formats={5126:('f',4),5125:('I',4),5123:('H',2),5121:('B',1)};sizes={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def values(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];fmt,size=formats[a['componentType']];components=sizes[a['type']];stride=v.get('byteStride',size*components);start=v.get('byteOffset',0)+a.get('byteOffset',0)
 assert start+(a['count']-1)*stride+size*components<=v.get('byteOffset',0)+v['byteLength']<=len(binary)
 return [struct.unpack_from('<'+fmt*components,binary,start+j*stride) for j in range(a['count'])]
triangles=0;vertices=0
for m in g['meshes']:
 for p in m['primitives']:
  points=values(p['attributes']['POSITION']);vertices+=len(points);assert all(math.isfinite(v) for point in points for v in point)
  normals=values(p['attributes']['NORMAL']);assert len(normals)==len(points);assert all(.99<sum(v*v for v in x)<1.01 for x in normals)
  ids=values(p['indices']);assert all(0<=x[0]<len(points) for x in ids);assert len(ids)%3==0;triangles+=len(ids)//3
names={x.get('name') for x in g['nodes']};assert 'GEO_Shell_Continuous' in names and 'CTRL_Body' in names
report={'format':'GLB 2.0','bytes':len(raw),'triangles':triangles,'exportedVerticesWithNormalAndMaterialSplits':vertices,'meshParts':sum(len(m['primitives']) for m in g['meshes']),'externalResources':0,'animations':0,'finitePositions':True,'unitNormals':True,'validIndices':True}
(root/'models/glb-audit.json').write_text(json.dumps(report,indent=2))
manifest=json.loads((root/'models/model-manifest.json').read_text());manifest.update({'supportedClips':json.loads((root/'animation-capabilities.json').read_text())['supportedClips'],'animationImplementation':'procedural in animations3d.js; GLB has no embedded clips','triangles':triangles,'glbBytes':len(raw),'bodyDiameter':3.4,'bodyThicknessApprox':2.2,'overallHeightApprox':3.775})
for part in manifest['visibilityGroups']:
 if part['id'] in ['coral','teal','lavender','blue']:
  part['node']='GEO_Shell_Continuous';part['material']={'coral':'MAT_Shell_Coral','teal':'MAT_Shell_Turquoise','lavender':'MAT_Shell_Lavender','blue':'MAT_Shell_Blue'}[part['id']]
(root/'models/model-manifest.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps(report,indent=2))
