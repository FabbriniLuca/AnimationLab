"""Slowly look development 02: actual Blender mesh, independent of the v1 model."""
import bpy
import math
import json
from pathlib import Path
from mathutils import Vector

HERE = Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene

def linear(x):
    return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4

def material(name, hex_value, roughness=.42):
    rgb = [linear(int(hex_value[i:i+2],16)/255) for i in (0,2,4)]
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb,1)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*rgb,1)
    p.inputs['Roughness'].default_value = roughness
    p.inputs['IOR'].default_value = 1.43
    return m

fur = material('Slowly_Warm_Chestnut','965023',.53)
cream = material('Slowly_Vanilla_Face','EFD2A2',.55)
patch = material('Slowly_Cocoa_Eye_Mask','78472E',.47)
ivory = material('Slowly_Soft_Ivory_Claws','F3E2BD',.38)
eye_mat = material('Slowly_Espresso_Eyes','18110F',.24)
nose_mat = material('Slowly_Cocoa_Nose','683D27',.30)
nostril_mat = material('Slowly_Nostrils','3C271E',.50)
mouth_mat = material('Slowly_Gentle_Smile','6C3D26',.47)
meshes = []
for mat,level in [(fur,.25),(cream,.18),(patch,.22)]:
    mat.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=level

def ellipsoid(name, location, scale, mat=fur, segments=64, rings=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    for poly in obj.data.polygons: poly.use_smooth = True
    meshes.append(obj)
    return obj

# A complete continuous silhouette. Broad overlaps are welded by voxel remeshing.
skin = []
torso=ellipsoid('Torso', (0,0,1.70),(.84,.58,1.06))
for v in torso.data.vertices:
    normalized=v.co.z/1.06
    ring=math.sqrt(max(0,1-normalized**2))
    if ring>.0001:
        widen=ring**(-.25)
        v.co.x*=widen;v.co.y*=widen
skin.append(torso)
head_center = Vector((0,-.025,3.54))
hx,hy,hz = 1.15,.70,1.09
skin.append(ellipsoid('Head',head_center,(hx,hy,hz),segments=96,rings=64))
for side in [-1,1]:
    # A single swept arm with a smooth radius profile and no elbow intersections.
    verts=[];faces=[];rows=64;sides=48
    for i in range(rows+1):
        t=i/rows
        x=side*(.68+.41*math.sin(math.pi*t/2));y=-.09*t;z=2.52-1.57*t
        tangent=Vector((side*.41*math.pi/2*math.cos(math.pi*t/2),-.09,-1.57)).normalized()
        normal=tangent.cross(Vector((0,1,0))).normalized();binormal=tangent.cross(normal).normalized()
        radius=.29*max(.00001,math.sin(math.pi*t))**.42
        for j in range(sides):
            angle=j/sides*math.tau
            point=Vector((x,y,z))+normal*math.cos(angle)*radius+binormal*math.sin(angle)*radius
            verts.append(tuple(point))
    for i in range(rows):
        for j in range(sides):
            k=(j+1)%sides;faces.append((i*sides+j,i*sides+k,(i+1)*sides+k,(i+1)*sides+j))
    data=bpy.data.meshes.new('Continuous_Arm');data.from_pydata(verts,[],faces);data.update()
    arm=bpy.data.objects.new('Continuous_Arm',data);scene.collection.objects.link(arm);arm.data.materials.append(fur)
    skin.append(arm)
    skin.append(ellipsoid('Leg_And_Foot',(side*.43,-.075,.48),(.34,.42,.49)))
tuft=ellipsoid('Soft_Tuft',(.045,-.005,4.58),(.09,.12,.18))
tuft.rotation_euler[1]=-.30
skin.append(tuft)
skin.append(ellipsoid('Tuft_Base',(-.09,.015,4.56),(.16,.12,.09)))

bpy.ops.object.select_all(action='DESELECT')
for obj in skin: obj.select_set(True)
bpy.context.view_layer.objects.active=skin[0]
bpy.ops.object.join()
body=bpy.context.object
body.name='Slowly02_Continuous_Skin'
remesh=body.modifiers.new('Weld_All_Forms','REMESH')
remesh.mode='VOXEL'
remesh.voxel_size=.023
remesh.use_smooth_shade=True
bpy.ops.object.modifier_apply(modifier=remesh.name)
smooth=body.modifiers.new('Sculpt_Soften','SMOOTH')
smooth.factor=.65
smooth.iterations=18
bpy.ops.object.modifier_apply(modifier=smooth.name)
decimate=body.modifiers.new('Practical_Web_Mesh','DECIMATE')
decimate.ratio=.62
bpy.ops.object.modifier_apply(modifier=decimate.name)
for poly in body.data.polygons: poly.use_smooth=True
meshes=[body]

def face_y(x,z,offset=.02):
    return head_center.y - hy*math.sqrt(max(.002,1-(x/hx)**2-(z/hz)**2))-offset

def bezier(a,b,c,d,count=32):
    points=[]
    for i in range(count):
        t=i/count
        points.append(tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*d[k] for k in range(2)))
    return points

outline=[]
for seg in [
 ((0,.63),(-.40,.87),(-.90,.76),(-.985,.30)),
 ((-.985,.30),(-1.08,-.25),(-.73,-.78),(0,-.80)),
 ((0,-.80),(.73,-.78),(1.08,-.25),(.985,.30)),
 ((.985,.30),(.90,.76),(.40,.87),(0,.63))]:
    outline.extend(bezier(*seg))

def surface(name, outline, mat, offset):
    # Concentric topology gives genuinely smooth surface-conforming colour regions.
    center=(sum(p[0] for p in outline)/len(outline),sum(p[1] for p in outline)/len(outline))
    n=len(outline)
    verts=[(center[0],face_y(*center,offset),head_center.z+center[1])]
    rings=40
    for ring in range(1,rings+1):
        r=ring/rings
        for x,z in outline:
            px=center[0]+r*(x-center[0]);pz=center[1]+r*(z-center[1])
            verts.append((px,face_y(px,pz,offset),head_center.z+pz))
    faces=[]
    for j in range(n): faces.append((0,1+j,1+(j+1)%n))
    for ring in range(rings-1):
        a=1+ring*n;b=a+n
        for j in range(n):
            k=(j+1)%n
            faces.append((a+j,b+j,b+k,a+k))
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces);data.update()
    obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    # Outward normals face the camera (negative Y).
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    # This is an open front patch; polygon winding is explicitly front-facing.
    for poly in obj.data.polygons:
        if poly.normal.y>0:
            # Reversing the whole patch is handled below as a single operation.
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.flip_normals();bpy.ops.object.mode_set(mode='OBJECT');break
    for poly in obj.data.polygons: poly.use_smooth=True
    meshes.append(obj)
    return obj

surface('Slowly02_Cream_Face',outline,cream,.027)
for side in [-1,1]:
    cx=side*.63;cz=-.005;angle=side*.53
    points=[]
    for i in range(128):
        a=i/128*math.tau;dx=.34*math.cos(a);dz=.465*math.sin(a)
        points.append((cx+dx*math.cos(angle)-dz*math.sin(angle),cz+dx*math.sin(angle)+dz*math.cos(angle)))
    surface('Slowly02_EyeMask_'+str(side),points,patch,.047)
    x=side*.49;z=.16
    ellipsoid('Slowly02_Eye_'+str(side),(x,face_y(x,z,.060),head_center.z+z),(.165,.052,.17),eye_mat)

# Soft nose, two small nostrils, and a quiet smile with rounded ends.
ellipsoid('Slowly02_Nose',(0,-.795,3.445),(.22,.145,.16),nose_mat)
for side in [-1,1]:
    ellipsoid('Slowly02_Nostril_'+str(side),(side*.106,-.908,3.407),(.026,.013,.021),nostril_mat,32,20)

def stroke(name, points, radius, mat):
    curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=24
    spline=curve.splines.new('BEZIER');spline.bezier_points.add(len(points)-1)
    for p,(x,z) in zip(spline.bezier_points,points):
        p.co=(x,face_y(x,z,.060),head_center.z+z);p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    curve.bevel_depth=radius;curve.bevel_resolution=5;curve.resolution_u=24;curve.use_fill_caps=True
    obj=bpy.data.objects.new(name,curve);scene.collection.objects.link(obj);curve.materials.append(mat)
    bpy.context.view_layer.objects.active=obj;bpy.ops.object.select_all(action='DESELECT');obj.select_set(True)
    bpy.ops.object.convert(target='MESH');meshes.append(bpy.context.object)
    for x,z in [points[0],points[-1]]:ellipsoid(name+'_RoundEnd',(x,face_y(x,z,.060),head_center.z+z),(radius,radius,radius),mat,24,16)

stroke('Slowly02_Gentle_Smile',[(-.38,-.365),(-.25,-.475),(0,-.515),(.25,-.475),(.38,-.365)],.026,mouth_mat)
for side in [-1,1]:
    stroke('Slowly02_Brow_'+str(side),[(side*.32,.58),(side*.46,.605),(side*.65,.55)],.031,patch)
    for index in [-1,1]:
        claw=ellipsoid('Slowly02_Hand_Claw',(side*1.075+index*.075,-.13,.815),(.067,.098,.17),ivory,40,28)
        claw.rotation_euler[1]=index*-.12
    for index in [-1,0,1]:
        ellipsoid('Slowly02_Toe',(side*.44+index*.165,-.485,.155),(.087,.145,.112),ivory,40,28)

# A named root helps future rigging without pretending the model is already animated.
root=bpy.data.objects.new('Slowly02_Static_Review',None);scene.collection.objects.link(root)
for obj in meshes: obj.parent=root

world=bpy.data.worlds.new('Warm_Studio')
world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.70,.68,.64,1);world.node_tree.nodes['Background'].inputs[1].default_value=.30
scene.world=world

def area(name, location, power, size, color):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
    obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=location
    obj.rotation_euler=(Vector((0,0,2.4))-obj.location).to_track_quat('-Z','Y').to_euler()

area('Large_Left_Softbox',(-3.5,-4.5,6.5),550,3.0,(1,.90,.77))
area('Gentle_Fill',(3.5,-2.0,4.2),210,4.0,(.94,.96,1))
area('Warm_Rim',(2.5,2.0,6),450,3.0,(1,.88,.72))
bpy.ops.object.camera_add(location=(0,-10,2.45))
camera=bpy.context.object;camera.name='Slowly_Review_Camera';scene.camera=camera
camera.data.type='ORTHO';camera.data.ortho_scale=5.55

def aim(location):
    camera.location=location;camera.rotation_euler=(Vector((0,0,2.37))-camera.location).to_track_quat('-Z','Y').to_euler()

aim((0,-10,2.45))
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48
scene.cycles.use_denoising=True
scene.render.resolution_x=1000;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'

# Export only the character; the studio camera and lights stay in the editable .blend.
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True)
for obj in meshes:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(HERE/'slowly-soft-v2.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'slowly-soft-v2.blend'),compress=True)
report={'blender':bpy.app.version_string,'status':'static appearance study; no rig or new animations','meshes':len(meshes),'vertices':sum(len(o.data.vertices) for o in meshes if o.type=='MESH'),'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes if o.type=='MESH'),'renderer':'Cycles CPU, 48 samples, denoised','reference':'../references/sloth-approved.png'}
(HERE/'model-report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
for name,position in [('front',(0,-10,2.45)),('quarter',(5,-9,2.65))]:
    aim(position);scene.render.filepath=str(HERE/(name+'.png'));bpy.ops.render.render(write_still=True)
print('SLOWLY_REVIEW_COMPLETE',json.dumps(report))
