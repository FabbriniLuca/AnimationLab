"""Ohana neutral 3D, reproducible Blender 5.0 source. No downloads or AI services.
Run: blender --background --python tools/generate_model.py -- [--render]
Coordinate convention: X right, Z up, front at -Y; glTF export converts to Y-up/+Z front.
"""
import bpy, bmesh, math, json, sys
from pathlib import Path
from mathutils import Vector
from mathutils.geometry import tessellate_polygon, delaunay_2d_cdt

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'models';OUT.mkdir(exist_ok=True)
R=1.70;CENTER=2.12
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if c.name!='Collection' and c.users==0:bpy.data.collections.remove(c)
model=bpy.data.collections.new('OHANA_Model');bpy.context.scene.collection.children.link(model)
studio=bpy.data.collections.new('Studio_Rig');bpy.context.scene.collection.children.link(studio)
reference=bpy.data.collections.new('Approved_Reference');bpy.context.scene.collection.children.link(reference)

def collection(obj,col=model):
 for c in list(obj.users_collection):c.objects.unlink(obj)
 col.objects.link(obj);return obj
def mat(name,hexcolor,rough=.52,metal=0,emission=0):
 rgb=tuple(int(hexcolor[i:i+2],16)/255 for i in (1,3,5))
 # Blender node colors are linear; authored palette is sRGB.
 linear=tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb)
 m=bpy.data.materials.new(name);m.diffuse_color=(*linear,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*linear,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if 'Coat Weight' in p.inputs:p.inputs['Coat Weight'].default_value=.10 if rough<.35 else 0
 if 'Specular IOR Level' in p.inputs:p.inputs['Specular IOR Level'].default_value=.45 if rough<.35 else .3
 if emission:
  p.inputs['Emission Color'].default_value=(*linear,1);p.inputs['Emission Strength'].default_value=emission
 return m
M={
 'coral':mat('MAT_Shell_Coral','#FF817A',.43),
 'teal':mat('MAT_Shell_Turquoise','#2CBCA9',.44),
 'lavender':mat('MAT_Shell_Lavender','#BA70DC',.45),
 'blue':mat('MAT_Shell_Blue','#3D6FBE',.43),
 'prune':mat('MAT_Limbs_Prune','#652F57',.49),
 'frame':mat('MAT_Bezel_Prune','#5F2D45',.37),
 'well':mat('MAT_Screen_Well','#291327',.4),
 'screen':mat('MAT_Screen_Glass','#4C2444',.34,emission=.10),
 'mint':mat('MAT_Mint_Integrated','#A2EBB2',.37,emission=.32),
 'groove':mat('MAT_Circuit_Recess','#4C8573',.6),
 'seam':mat('MAT_Panel_Seam_Shadow','#785565',.66),
 'sole':mat('MAT_Foot_Sole','#33568F',.64),
}
def mesh(name,verts,faces,material,parent=None,smooth=True):
 me=bpy.data.meshes.new(name+'_Geometry');me.from_pydata(verts,[],faces);me.update();bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();me.update()
 o=bpy.data.objects.new(name,me);model.objects.link(o)
 if material:o.data.materials.append(material)
 for p in me.polygons:p.use_smooth=smooth
 if parent:o.parent=parent
 return o
def empty(name,position=(0,0,0),parent=None,size=.12):
 o=bpy.data.objects.new(name,None);model.objects.link(o);o.empty_display_type='PLAIN_AXES';o.empty_display_size=size;o.location=position
 if parent:o.parent=parent
 return o
root=empty('OHANA_Neutral_Root');root['model_id']='ohana-neutral';root['version']='0.5.0';root['supported_pose']='neutral';root['source_reference']='approved-3d-board.png'
bodyctrl=empty('CTRL_Body',(0,0,0),root)
def group(name,parent=bodyctrl):return empty(name,parent=parent)
groups={k:group(n) for k,n in [('core','Body_Core'),('coral','Shell_Coral'),('teal','Shell_Turquoise'),('lavender','Shell_Lavender'),('blue','Shell_Blue'),('screen','Face_Screen'),('eyes','Face_Eyes'),('mouth','Face_Mouth'),('brows','Face_Brows'),('circuits','Circuits_Mint'),('connections','Limb_Connections')]}
def crown_exponent(y):
 t=max(0,min(1,(y-.60)/1.10));t=t*t*(3-2*t)
 return .5

def depth_back(x,y):
 return 1.10*max(0,1-(math.hypot(x,y)/R)**2)**crown_exponent(y)

def depth(x,y):
 # User revision: nearly spherical oblate body, with a shallow flattened facial socket.
 r=math.hypot(x,y);base=1.10*max(0,1-(r/R)**2)**crown_exponent(y)
 qx=abs(x)-(.99-.36);qy=abs(y)-(.69-.36)
 sdf=math.hypot(max(0,qx),max(0,qy))+min(max(qx,qy),0)-.36
 weight=max(0,min(1,1-max(0,sdf)/.50));weight=weight*weight*(3-2*weight)
 return base*(1-weight)+1.10*weight

def xyz(x,y,d=None):return (x,-(depth(x,y) if d is None else d),y+CENTER)
def bezier(a,b,c,d,steps=14):
 return [tuple((1-t)**3*a[j]+3*(1-t)**2*t*b[j]+3*(1-t)*t*t*c[j]+t**3*d[j] for j in (0,1)) for t in [i/steps for i in range(steps+1)]]
def chain(*segments):
 pts=[]
 for a,b,c,d in segments:pts.extend(bezier(a,b,c,d)[1:] if pts else bezier(a,b,c,d))
 return pts
def arc(a,b):return [(R*math.cos(math.radians(t)),R*math.sin(math.radians(t))) for t in [a+(b-a)*i/48 for i in range(49)]]
A=arc(155,155)[0];B=arc(42,42)[0];C=arc(-45,-45)[0];D=arc(-136,-136)[0];O=(0,0)
seams={
 'A':chain((A,(-.86,1.20),(-.55,1.04),(-.86,.64)),((-.86,.64),(-1.07,.27),(-.5,.13),O)),
 'B':chain((B,(1.0,1.26),(.74,.92),(.78,.65)),((.78,.65),(.82,.39),(.44,.22),O)),
 'C':chain((C,(1.25,-.85),(.48,-.94),(.48,-.60)),((.48,-.60),(.36,-.26),(.18,-.12),O)),
 'D':chain((D,(-1.01,-.69),(-.40,-1.0),(-.24,-.70)),((-.24,-.70),(-.16,-.44),(-.30,-.19),O))
}
boundaries={
 'coral':arc(155,42)+seams['B'][1:]+list(reversed(seams['A']))[1:-1],
 'teal':arc(224,155)+seams['A'][1:]+list(reversed(seams['D']))[1:-1],
 'blue':arc(315,224)+seams['D'][1:]+list(reversed(seams['C']))[1:-1],
 'lavender':arc(42,-45)+seams['C'][1:]+list(reversed(seams['B']))[1:-1]
}
def inset(poly,amount):
 # Rounded seams: shift boundary points slightly toward the patch interior.
 area=sum(poly[i][0]*poly[(i+1)%len(poly)][1]-poly[(i+1)%len(poly)][0]*poly[i][1] for i in range(len(poly)))
 result=[]
 for i,p in enumerate(poly):
  prev=Vector(poly[i-1]);nxt=Vector(poly[(i+1)%len(poly)]);v=nxt-prev
  normal=Vector((-v.y,v.x));normal.normalize()
  if area<0:normal=-normal
  result.append((p[0]+normal.x*amount,p[1]+normal.y*amount))
 return result
def front_patch(name,poly,material,parent):
 poly=inset(poly,.009)
 area=sum(poly[i][0]*poly[(i+1)%len(poly)][1]-poly[(i+1)%len(poly)][0]*poly[i][1] for i in range(len(poly)))
 if area<0:poly.reverse()
 coords=list(poly)
 def inside(x,y):
  hit=False
  for i in range(len(poly)):
   ax,ay=poly[i-1];bx,by=poly[i]
   if ((ay>y)!=(by>y)) and x<(bx-ax)*(y-ay)/(by-ay)+ax:hit=not hit
  return hit
 for ix in range(-22,23):
  for iy in range(-22,23):
   x=ix*.075;y=iy*.075
   if inside(x,y):coords.append((x,y))
 cv,ce,cf,*_=delaunay_2d_cdt([Vector(p) for p in coords],[],[list(range(len(poly)))],1,1e-7,False)
 coords=[(v.x,v.y) for v in cv];tris=[tuple(face) for face in cf]
 # Correct winding: front points toward -Y.
 faces=[]
 for a,b,c in tris:
  pa,pb,pc=coords[a],coords[b],coords[c]
  area=(pb[0]-pa[0])*(pc[1]-pa[1])-(pb[1]-pa[1])*(pc[0]-pa[0])
  faces.append((a,b,c) if area>0 else (c,b,a))
 vv=[xyz(x,y) for x,y in coords];n=len(vv);vv.extend(xyz(x,y,depth(x,y)-.095) for x,y in coords)
 allfaces=faces+[(c+n,b+n,a+n) for a,b,c in faces]
 edge_counts={}
 for face in faces:
  for i in range(3):
   a,b=face[i],face[(i+1)%3];key=tuple(sorted((a,b)));edge_counts.setdefault(key,[]).append((a,b))
 for edge,entries in edge_counts.items():
  if len(entries)==1:
   a,b=entries[0];allfaces.append((b,a,a+n,b+n))
 obj=mesh(name,vv,allfaces,material,parent)
 bevel=obj.modifiers.new('Soft_Panel_Edge','BEVEL');bevel.width=.016;bevel.segments=3;bevel.limit_method='ANGLE';bevel.angle_limit=.6
 return obj
# One continuous front/back mesh. Color boundaries are constrained edges, not two shell halves.
outer=arc(155,42)[:-1]+arc(42,-45)[:-1]+arc(315,224)[:-1]+arc(224,155)[:-1]
outer.reverse()
coords=[];lookup={}
def point_index(pt):
 key=(round(pt[0],7),round(pt[1],7))
 if key not in lookup:lookup[key]=len(coords);coords.append(pt)
 return lookup[key]
outer_ids=[point_index(pt) for pt in outer]
edges=[(outer_ids[i],outer_ids[(i+1)%len(outer_ids)]) for i in range(len(outer_ids))]
for pts in seams.values():
 ids=[point_index(pt) for pt in pts];edges.extend(zip(ids[:-1],ids[1:]))
for ix in range(-22,23):
 for iy in range(-22,23):
  x=ix*.075;y=iy*.075
  if math.hypot(x,y)<R-.025:point_index((x,y))
for r in [1.68,1.65,1.60]:
 for i in range(192):point_index((r*math.cos(i*math.tau/192),r*math.sin(i*math.tau/192)))
cv,ce,cf,*_=delaunay_2d_cdt([Vector(v) for v in coords],edges,[outer_ids],1,1e-7,False)
coords=[(v.x,v.y) for v in cv];n=len(coords)
def in_poly(point,poly):
 x,y=point;inside=False
 for i in range(len(poly)):
  ax,ay=poly[i-1];bx,by=poly[i]
  if (ay>y)!=(by>y) and x<(bx-ax)*(y-ay)/(by-ay)+ax:inside=not inside
 return inside
keys=['coral','teal','lavender','blue']
vv=[]
for back in [False,True]:
 for x,y in coords:
  r=math.hypot(x,y)
  d=0 if r>R-1e-5 else (-depth_back(x,y) if back else depth(x,y))
  vv.append(xyz(x,y,d))
faces=[];materials=[]
for tri in cf:
 a,b,c=tri;pa,pb,pc=coords[a],coords[b],coords[c]
 area=(pb[0]-pa[0])*(pc[1]-pa[1])-(pb[1]-pa[1])*(pc[0]-pa[0])
 face=(a,b,c) if area>0 else (c,b,a)
 center=tuple(sum(coords[i][axis] for i in tri)/3 for axis in [0,1])
 color=next((i for i,key in enumerate(keys) if in_poly(center,boundaries[key])),3)
 faces.extend([face,tuple(i+n for i in reversed(face))]);materials.extend([color,color])
shell=mesh('GEO_Shell_Continuous',vv,faces,None,groups['core'])
for key in keys:shell.data.materials.append(M[key])
# mesh() welds the equator, so recover material membership geometrically after welding.
for polygon in shell.data.polygons:
 center=polygon.center;point=(center.x,center.z-CENTER)
 polygon.material_index=next((i for i,key in enumerate(keys) if in_poly(point,boundaries[key])),3)
shell['construction']='Single closed mesh, continuous around front, sides and back; four material regions.'
cutters=bpy.data.collections.new('Construction_Cutters');bpy.context.scene.collection.children.link(cutters)
def subtract(cutter):
 bpy.ops.object.select_all(action='DESELECT');shell.select_set(True);bpy.context.view_layer.objects.active=shell
 mod=shell.modifiers.new('Incised_'+cutter.name,'BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cutter
 if hasattr(mod,'material_mode'):mod.material_mode='TRANSFER'
 if hasattr(mod,'use_self'):mod.use_self=True
 bpy.ops.object.modifier_apply(modifier=mod.name)
 collection(cutter,cutters);cutter.parent=None;cutter.hide_render=True;cutter.hide_set(True)

def rr_points(w,h,r,steps=16):
 pts=[]
 for cx,cy,start in [(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]:
  for i in range(steps+1):
   a=math.radians(start+90*i/steps);pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
 return pts
def rounded_solid(name,w,h,r,front,back,material,parent,center=(0,0),bevel=.012):
 pts=rr_points(w,h,r);n=len(pts);x0,y0=center
 verts=[(x+x0,-d,y+y0+CENTER) for d in [front,back] for x,y in pts]
 faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 obj=mesh(name,verts,faces,material,parent)
 if bevel:
  b=obj.modifiers.new('Rounded_Lip','BEVEL');b.width=bevel;b.segments=3
 return obj
def ring(name,outer,inner,depthf,depthb,material,parent):
 op=rr_points(*outer);ip=rr_points(*inner);n=len(op)
 verts=[(x,-d,y+CENTER) for d in [depthf,depthb] for pts in [op,ip] for x,y in pts];faces=[]
 for i in range(n):
  j=(i+1)%n
  faces.extend([(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j),(j,i,2*n+i,2*n+j),(n+i,n+j,3*n+j,3*n+i)])
 obj=mesh(name,verts,faces,material,parent);b=obj.modifiers.new('Soft_Frame_Bevel','BEVEL');b.width=.018;b.segments=3;return obj
socket=rounded_solid('_CUT_Facial_Recess',1.83,1.30,.34,1.24,1.02,M['well'],None,bevel=.01)
subtract(socket)
ring('GEO_Screen_Bezel',(1.94,1.43,.39),(1.80,1.27,.32),1.117,1.03,M['frame'],groups['screen'])
rounded_solid('GEO_Screen_Recess',1.84,1.33,.35,1.088,1.02,M['well'],groups['screen'])
rounded_solid('GEO_Screen_Glass',1.77,1.24,.31,1.095,1.05,M['screen'],groups['screen'],bevel=.018)
for side,x in [('L',-.43),('R',.43)]:rounded_solid('GEO_Eye_'+side,.15,.51,.074,1.120,1.097,M['mint'],groups['eyes'],(x,.04),.012)
def tube(name,coords,radius,material,parent=bodyctrl,cyclic=False):
 cu=bpy.data.curves.new(name+'_Curve','CURVE');cu.dimensions='3D';cu.resolution_u=10;cu.bevel_depth=radius;cu.bevel_resolution=2;cu.use_fill_caps=True
 sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(coords)-1)
 for p,co in zip(sp.bezier_points,coords):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
 sp.use_cyclic_u=cyclic
 ob=bpy.data.objects.new(name,cu);model.objects.link(ob);ob.data.materials.append(material);ob.parent=parent;return ob
tube('GEO_Mouth_Smile',[xyz(x,y,1.122) for x,y in [(-.17,-.24),(-.11,-.29),(0,-.31),(.11,-.29),(.17,-.24)]],.024,M['mint'],groups['mouth'])
for side,pts in [('L',[(-.55,.36),(-.50,.42),(-.43,.44),(-.37,.44)]),('R',[(.37,.44),(.43,.44),(.50,.42),(.55,.36)])]:tube('GEO_Brow_'+side,[xyz(x,y,1.114) for x,y in pts],.018,M['mint'],groups['brows'])

# Recessed paths follow the approved board. Each cutter carves the actual shell;
# the mint inlay is placed below the surrounding skin, never as a raised tube.
paths={
 'Coral_Stem':[(-.27,1.65),(-.05,1.54),(.10,1.28),(.11,1.125)],
 'Coral_Tail':[(.11,.935),(.12,.73)],
 'Coral_Left':[(-.99,.69),(-.82,.87),(-.44,.96),(.015,1.025)],
 'Coral_Right':[(.205,1.025),(.57,.99),(.87,1.22),(1.16,1.22)],
 'Turquoise':[(-1.53,-.61),(-1.48,-.28),(-1.27,-.07),(-1.195,.00)],
 'Turquoise_Link':[(-1.005,0),(-.96,.01)],
 'Lavender':[(.99,.15),(1.235,.20)],
 'Lavender_Edge':[(1.425,.20),(1.57,.18),(1.66,.08)],
 'Lavender_Lower':[(1.33,.105),(1.31,-.34),(1.11,-.75),(.66,-1.10)],
 'Blue':[(.25,-.69),(.28,-.965)],
 'Blue_Tail':[(.28,-1.155),(.11,-1.44),(-.18,-1.65)]
}
def sample_path(pts,cyclic=False):
 if cyclic:return pts
 result=[]
 for i in range(len(pts)-1):
  p0=Vector(pts[max(0,i-1)]);p1=Vector(pts[i]);p2=Vector(pts[i+1]);p3=Vector(pts[min(len(pts)-1,i+2)])
  for step in range(16):
   t=step/16;v=.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);result.append((v.x,v.y))
 result.append(pts[-1]);return result
def projected_tube(name,pts,radius,offset,material,cyclic=False):
 cu=bpy.data.curves.new(name+'_Curve','CURVE');cu.dimensions='3D';cu.bevel_depth=radius;cu.bevel_resolution=2;cu.use_fill_caps=True
 sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
 for point,(x,y) in zip(sp.points,pts):point.co=(*xyz(x,y,depth(x,y)+offset),1)
 sp.use_cyclic_u=cyclic
 ob=bpy.data.objects.new(name,cu);model.objects.link(ob);ob.data.materials.append(material);ob.parent=groups['circuits'];return ob
def engrave(name,points,cyclic=False,node=False):
 pts=sample_path(points,cyclic)
 cutter=projected_tube('_CUT_'+name,pts,.028 if node else .026,-.005,M['groove'],cyclic)
 bpy.ops.object.select_all(action='DESELECT');cutter.select_set(True);bpy.context.view_layer.objects.active=cutter;bpy.ops.object.convert(target='MESH');cutter=bpy.context.object
 subtract(cutter)
 projected_tube('GEO_'+name,pts,.017 if node else .014,-.030 if node else -.026,M['mint'],cyclic)
for seam_name,points in seams.items():
 cutter=projected_tube('_CUT_Panel_Seam_'+seam_name,sample_path(points),.016,.007,M['seam'])
 bpy.ops.object.select_all(action='DESELECT');cutter.select_set(True);bpy.context.view_layer.objects.active=cutter;bpy.ops.object.convert(target='MESH');subtract(bpy.context.object)
for name,points in paths.items():engrave('Circuit_'+name,points)
for name,x,y in [('Coral',.11,1.03),('Turquoise',-1.10,.00),('Lavender',1.33,.20),('Blue',.28,-1.06)]:
 pts=[(x+.095*math.cos(i*math.tau/64),y+.095*math.sin(i*math.tau/64)) for i in range(64)]
 engrave('Node_'+name,pts,True,True)

def ellipsoid(name,loc,scale,material,parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc);o=bpy.context.object;o.name=name;collection(o);o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
 for p in o.data.polygons:p.use_smooth=True
 if parent:o.parent=parent
 return o
for side,sign in [('L',-1),('R',1)]:
 ctrl=empty('CTRL_Hand_'+side,(sign*1.49,-.02,1.46),root)
 # Connected smooth mitten volumes, voxel merged and relaxed into one editable hand mesh.
 parts=[ellipsoid('Palm_'+side,(sign*1.73,-.15,1.17),(.22,.22,.34),M['prune']),ellipsoid('Fingers_'+side,(sign*1.75,-.17,.94),(.20,.20,.20),M['prune']),ellipsoid('Thumb_'+side,(sign*1.85,-.29,1.26),(.16,.16,.17),M['prune'])]
 bpy.ops.object.select_all(action='DESELECT')
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();hand=parts[0];hand.name='GEO_Hand_'+side
 rem=hand.modifiers.new('Sculpted_Mitten_Union','REMESH');rem.mode='VOXEL';rem.voxel_size=.038;rem.use_smooth_shade=True;bpy.ops.object.modifier_apply(modifier=rem.name)
 sm=hand.modifiers.new('Relax_Mitten_Surface','SMOOTH');sm.factor=.9;sm.iterations=5;bpy.ops.object.modifier_apply(modifier=sm.name)
 su=hand.modifiers.new('Final_Mitten_Smooth','SUBSURF');su.levels=1;su.render_levels=1
 matrix=hand.matrix_world.copy();hand.parent=ctrl;hand.matrix_world=matrix
 ellipsoid('GEO_Wrist_'+side,(sign*1.52,-.01,1.43),(.16,.16,.25),M['prune'],groups['connections'])
 empty('ANCHOR_Prop_Hand_'+side,(0,-.19,-.18),ctrl,.08)
 footctrl=empty('CTRL_Foot_'+side,(sign*.65,-.02,.38),root)
 vv=[];rings=[(.045,.28,.29),(.07,.34,.34),(.13,.365,.37),(.29,.34,.35),(.49,.27,.29),(.56,.13,.16)]
 for z,w,l in rings:
  for i in range(48):
   t=i*math.tau/48;cs=math.cos(t);sn=math.sin(t);x=w*math.copysign(abs(cs)**.82,cs);y=l*math.copysign(abs(sn)**.82,sn)-.055
   vv.append((sign*.65+x,y,z))
 ff=[tuple(reversed(range(48)))]
 for j in range(len(rings)-1):
  for i in range(48):ff.append((j*48+i,j*48+(i+1)%48,(j+1)*48+(i+1)%48,(j+1)*48+i))
 ff.append(tuple((len(rings)-1)*48+i for i in range(48)))
 foot=mesh('GEO_Foot_'+side,vv,ff,M['blue']);bpy.context.view_layer.update();su=foot.modifiers.new('Soft_Boot_Loft','SUBSURF');su.levels=1;su.render_levels=1
 matrix=foot.matrix_world.copy();foot.parent=footctrl;foot.matrix_world=matrix
 ellipsoid('GEO_Ankle_'+side,(sign*.65,.0,.43),(.17,.18,.17),M['blue'],groups['connections'])
empty('ANCHOR_Clothing_Front',(0,-.62,1.48),bodyctrl,.08)
empty('ANCHOR_Clothing_Back',(0,.43,1.48),bodyctrl,.08)
empty('ANCHOR_Computer',(0,-.88,.9),root,.08)

for polygon in shell.data.polygons:polygon.use_smooth=True

sys.path.insert(0,str(ROOT/'tools'))
from surface_normals import apply_skin_normals
apply_skin_normals(shell,depth,R,CENTER,depth_back)

# Center the body pivot without changing the neutral world-space geometry.
bpy.context.view_layer.update()
keep=[(obj,obj.matrix_world.copy()) for obj in bodyctrl.children]
bodyctrl.location=(0,0,CENTER)
bpy.context.view_layer.update()
for obj,matrix in keep:obj.matrix_world=matrix

# Source reference is packed for artists; it is not used as a mesh texture or GLB billboard.
img=bpy.data.images.load(str(ROOT/'assets/approved-3d-board.png'));img.pack()
board=bpy.data.objects.new('REF_Approved_Board',None);reference.objects.link(board);board.empty_display_type='IMAGE';board.data=img;board.empty_display_size=5;board.location=(5,1,2);board.hide_render=True;board.hide_set(True)

# Local studio for optional source renders; excluded from GLB.
floor_mat=mat('MAT_Studio_Cream','#FFF5E8',.8)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0));floor=bpy.context.object;floor.name='Studio_Floor';collection(floor,studio);floor.data.materials.append(floor_mat)
world=bpy.data.worlds.new('Studio_World');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.95,.86,.74,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45;bpy.context.scene.world=world
for name,loc,power,size in [('Studio_Key',(-4,-5,7),650,4),('Studio_Fill',(4,-3,4),350,3),('Studio_Rim',(0,3,6),500,3)]:
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;o=bpy.data.objects.new(name,data);studio.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,2))-o.location).to_track_quat('-Z','Y').to_euler()
cam_data=bpy.data.cameras.new('Studio_Camera');cam=bpy.data.objects.new('Studio_Camera',cam_data);studio.objects.link(cam);cam.location=(0,-9,2.13);cam.rotation_euler=(Vector((0,0,2.0))-cam.location).to_track_quat('-Z','Y').to_euler();cam_data.type='ORTHO';cam_data.ortho_scale=4.8;bpy.context.scene.camera=cam
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.render.resolution_x=800;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'

# Final orientation/topology audit evaluated after modifiers, before actual GLB export.
bpy.ops.object.select_all(action='DESELECT')
for o in model.objects:o.select_set(True)
bpy.context.view_layer.objects.active=root
deps=bpy.context.evaluated_depsgraph_get();triangles=0;vertices=0;parts=[]
for obj in model.objects:
 if obj.type in {'MESH','CURVE'}:
  ev=obj.evaluated_get(deps);me=ev.to_mesh();me.calc_loop_triangles();triangles+=len(me.loop_triangles);vertices+=len(me.vertices);parts.append({'name':obj.name,'type':obj.type,'triangles':len(me.loop_triangles),'vertices':len(me.vertices)});ev.to_mesh_clear()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'ohana-neutral.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'ohana-neutral.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_extras=True)
manifest={'id':'ohana-neutral','version':'0.5.0','source':'approved-3d-board.png','pose':'neutral','supportedClips':json.loads((ROOT/'animation-capabilities.json').read_text())['supportedClips'],'animationImplementation':'procedural in animations3d.js; GLB has no embedded clips','triangles':triangles,'evaluatedVertices':vertices,'meshParts':parts,'coordinates':'glTF Y-up, front +Z','bodyDiameter':3.4,'bodyThicknessApprox':2.2,'overallHeightApprox':3.775,'semantics':{'body':'CTRL_Body','leftHand':'CTRL_Hand_L','rightHand':'CTRL_Hand_R','leftFoot':'CTRL_Foot_L','rightFoot':'CTRL_Foot_R','eyes':'Face_Eyes','mouth':'Face_Mouth','brows':'Face_Brows','circuits':'Circuits_Mint','phone':'ANCHOR_Prop_Hand_R','computer':'ANCHOR_Computer','clothingFront':'ANCHOR_Clothing_Front','clothingBack':'ANCHOR_Clothing_Back'},'visibilityGroups':[{'id':key,'node':'GEO_Shell_Continuous' if key in ['coral','teal','lavender','blue'] else ob.name,**({'material':M[key].name} if key in ['coral','teal','lavender','blue'] else {})} for key,ob in groups.items()]+[{'id':'hands','node':'GEO_Hand_'},{'id':'feet','node':'GEO_Foot_'}],'notes':['Final user revision: photo-like rounded body; one continuous front/back shell, four material regions; screen recessed nearly flush; physically engraved circuits.','Reference proportions and circuit layout approximated by authored geometry; no perfect-match claim.','Hands and feet use independent pivots, no skeletal animation or garment system.']}
(OUT/'model-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
if '--render' in sys.argv:
 scene.render.filepath=str(ROOT/'captures-3d/blender-front.png');bpy.ops.render.render(write_still=True)
print('OHANA_MODEL_READY '+json.dumps({'triangles':triangles,'vertices':vertices,'glbBytes':(OUT/'ohana-neutral.glb').stat().st_size}))
