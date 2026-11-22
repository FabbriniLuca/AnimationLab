"""Analytical smooth normals on the uncut skin; real geometry normals retained in grooves.
Avoids triangulation shading ripples without adding a surface texture or hiding incision geometry.
"""
from mathutils import Vector
import math,bmesh
def apply_skin_normals(obj,depth,radius,center_height,back_depth=None):
 me=obj.data;me.validate(verbose=True)
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-6)
 wire=[e for e in bm.edges if not e.link_faces]
 if wire:bmesh.ops.delete(bm,geom=wire,context='EDGES')
 isolated=[v for v in bm.verts if not v.link_edges]
 if isolated:bmesh.ops.delete(bm,geom=isolated,context='VERTS')
 boundary=[e for e in bm.edges if e.is_boundary]
 if boundary:bmesh.ops.holes_fill(bm,edges=boundary,sides=8)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();me.validate(verbose=True);me.update();normals=[tuple(n.vector) for n in me.corner_normals]
 if len(normals)!=len(me.loops):normals=[tuple(me.vertices[loop.vertex_index].normal) for loop in me.loops]
 for poly in me.polygons:
  if poly.material_index>=4:continue
  for idx in poly.loop_indices:
   v=me.vertices[me.loops[idx].vertex_index].co;x=v.x;y=v.z-center_height;rad=math.hypot(x,y)
   if rad>radius-.008:
    width=1.10;normal=Vector((x/(radius*radius),v.y/(width*width),y/(radius*radius)))
   elif v.y>=0 and back_depth:
    eps=.0002;dx=(back_depth(x+eps,y)-back_depth(x-eps,y))/(2*eps);dy=(back_depth(x,y+eps)-back_depth(x,y-eps))/(2*eps);normal=Vector((-dx,1,-dy))
   elif v.y>=0:
    normal=Vector((x/(radius*radius),v.y/(1.10*1.10),y/(radius*radius)))
   else:
    eps=.0002;dx=(depth(x+eps,y)-depth(x-eps,y))/(2*eps);dy=(depth(x,y+eps)-depth(x,y-eps))/(2*eps);normal=Vector((-dx,-1,-dy))
   normal.normalize();normals[idx]=tuple(normal)
 me.normals_split_custom_set(normals);me.update()
