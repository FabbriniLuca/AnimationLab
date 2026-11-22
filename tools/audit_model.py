"""Local geometry audit. Run with Blender --background models/ohana-neutral.blend --python tools/audit_model.py."""
import bpy,bmesh,json,math
from pathlib import Path
root=Path(__file__).resolve().parents[1];deps=bpy.context.evaluated_depsgraph_get();report=[];allcoords=[]
for obj in bpy.data.collections['OHANA_Model'].objects:
 if obj.type not in {'MESH','CURVE'}:continue
 ev=obj.evaluated_get(deps);me=ev.to_mesh();bm=bmesh.new();bm.from_mesh(me);rawbound=sum(e.is_boundary for e in bm.edges);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
 bounds=sum(e.is_boundary for e in bm.edges);nonmanifold=sum(not e.is_manifold for e in bm.edges)
 area_zero=sum(f.calc_area()<1e-12 for f in bm.faces);vol=bm.calc_volume(signed=True)
 remaining=set(bm.verts);components=0
 while remaining:
  components+=1;stack=[remaining.pop()]
  while stack:
   v=stack.pop()
   for e in v.link_edges:
    other=e.other_vert(v)
    if other in remaining:remaining.remove(other);stack.append(other)
 coords=[ev.matrix_world@v.co for v in me.vertices];allcoords.extend(coords)
 report.append({'name':obj.name,'connectedComponents':components,'rawBoundaryEdges':rawbound,'boundaryEdges':bounds,'nonManifoldEdges':nonmanifold,'degenerateFaces':area_zero,'signedVolume':vol,'finite':all(math.isfinite(c) for v in coords for c in v)})
 bm.free();ev.to_mesh_clear()
bounds=[[min(v[i] for v in allcoords),max(v[i] for v in allcoords)] for i in range(3)]
result={'source':'Blender evaluated meshes, modifiers applied; coincident cap vertices welded at 1e-6 for topology audit','objects':report,'worldBoundsXYZ':bounds,'dimensionsXYZ':[b-a for a,b in bounds],'openObjects':[r['name'] for r in report if r['boundaryEdges']],'invertedVolumes':[r['name'] for r in report if r['signedVolume']< -1e-8],'nonFinite':[r['name'] for r in report if not r['finite']]}
(root/'models/geometry-audit.json').write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps({k:v for k,v in result.items() if k!='objects'},indent=2))
