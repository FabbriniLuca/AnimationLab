"""Rig and prerender the accepted current Slowly model without touching older assets."""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector, Matrix, Euler

HERE=Path(__file__).resolve().parent
PREVIEW='--preview' in sys.argv
source=(HERE.parent/'lookdev'/'create_model.py').read_text(encoding='utf-8')
source=source[:source.index('# Export only the character;')]
source=source.replace('    skin.append(arm)','    bpy.data.objects.remove(arm,do_unlink=True)')
exec(compile(source,'accepted_surface','exec'),globals())

scene=bpy.context.scene
scene.render.engine='BLENDER_EEVEE'
scene.eevee.taa_render_samples=24
scene.render.resolution_x=256;scene.render.resolution_y=256;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.fps=12
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.camera.location=(0,-10,2.45)
scene.camera.rotation_euler=(Vector((0,0,2.37))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
root=bpy.data.objects['Slowly02_Static_Review']
meshes=[o for o in root.children if o.type=='MESH']

data=bpy.data.armatures.new('Slowly_Animation_Rig')
rig=bpy.data.objects.new('Slowly_Animation_Rig',data);scene.collection.objects.link(rig)
rig.parent=root
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,head,tail,parent=None):
    b=data.edit_bones.new(name);b.head=head;b.tail=tail
    if parent:b.parent=data.edit_bones[parent]
    return b
bone('Root',(0,0,0),(0,0,.3))
bone('Body',(0,0,1.25),(0,0,2.55),'Root')
bone('Head',(0,0,2.62),(0,0,4.4),'Body')
for side,label in [(-1,'Left'),(1,'Right')]:
    bone(label+'Arm',(side*.70,0,2.40),(side*1.0,-.04,1.68),'Body')
    bone(label+'Forearm',(side*1.0,-.04,1.68),(side*1.09,-.09,.95),label+'Arm')
    bone(label+'Hand',(side*1.09,-.09,.95),(side*1.09,-.09,.75),label+'Forearm')
    bone(label+'Leg',(side*.43,0,.89),(side*.43,-.08,.16),'Body')
    eye=next(o for o in meshes if o.name.startswith('Slowly02_Eye_'+str(side)) and not o.name.startswith('Slowly02_EyeMask'))
    bone(label+'Eye',eye.location,eye.location+Vector((0,0,.1)),'Head')
bone('Book',(0,0,0),(0,0,.2),'Root')
bone('Laptop',(0,0,0),(0,0,.2),'Root')
bone('Screen',(0,-1.08,1.44),(0,-1.08,1.74),'Laptop')
bone('Cup',(1.09,-.2,1.05),(1.09,-.2,1.25),'Root')
bpy.ops.object.mode_set(mode='OBJECT')

def clamp(x):return max(0,min(1,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def bind(obj,groups):
    for name in groups:obj.vertex_groups.new(name=name)
    modifier=obj.modifiers.new('Slowly_Animation_Rig','ARMATURE');modifier.object=rig

skin=bpy.data.objects['Slowly02_Continuous_Skin']
names=['Body','Head','LeftLeg','RightLeg']
bind(skin,names)
for v in skin.data.vertices:
    x,y,z=skin.matrix_world@v.co;side='Left' if x<0 else 'Right'
    head=smooth((z-2.46)/.35);leg=(1-smooth((z-.74)/.38))*smooth((abs(x)-.14)/.2)
    for name,w in {'Head':head,side+'Leg':(1-head)*leg,'Body':(1-head)*(1-leg)}.items():
        if w:skin.vertex_groups[name].add([v.index],w,'REPLACE')
# Each closed arm has exactly two deformers. No body/head/leg influences.
arms=[]
for sign,label in [(-1,'Left'),(1,'Right')]:
    verts=[];faces=[];rows=48;sides=32
    A=Vector((sign*.70,0,2.52));B=Vector((sign*1.02,-.05,1.69));C=Vector((sign*1.09,-.09,.83))
    for i in range(rows+1):
        t=i/rows;center=(1-t)**2*A+2*(1-t)*t*B+t*t*C
        tangent=(2*(1-t)*(B-A)+2*t*(C-B)).normalized()
        normal=tangent.cross(Vector((0,1,0))).normalized();binormal=tangent.cross(normal).normalized()
        radius=.275*max(.00001,math.sin(math.pi*t))**.32
        for j in range(sides):
            angle=j/sides*math.tau;verts.append(tuple(center+radius*(normal*math.cos(angle)+binormal*math.sin(angle))))
    for i in range(rows):
        for j in range(sides):
            k=(j+1)%sides;faces.append((i*sides+j,i*sides+k,(i+1)*sides+k,(i+1)*sides+j))
    faces.extend([tuple(reversed(range(sides))),tuple(rows*sides+j for j in range(sides))])
    mesh=bpy.data.meshes.new(label+'ContinuousArm');mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(label+'ContinuousArm',mesh);scene.collection.objects.link(obj);obj.parent=root;obj.data.materials.append(fur)
    for p in mesh.polygons:p.use_smooth=True
    bind(obj,[label+'Arm',label+'Forearm'])
    for v in mesh.vertices:
        fore=smooth((v.index//sides/rows-.36)/.28)
        if fore<1:obj.vertex_groups[label+'Arm'].add([v.index],1-fore,'REPLACE')
        if fore>0:obj.vertex_groups[label+'Forearm'].add([v.index],fore,'REPLACE')
    arms.append(obj)
for obj in meshes:
    if obj==skin or obj in arms:continue
    side='Left' if obj.location.x<0 else 'Right'
    if obj.name.startswith('Slowly02_Eye_'):group=side+'Eye'
    elif obj.name.startswith('Slowly02_Hand_Claw'):group=side+'Hand'
    elif obj.name.startswith('Slowly02_Toe'):group=side+'Leg'
    else:group='Head'
    bind(obj,[group]);obj.vertex_groups[group].add(list(range(len(obj.data.vertices))),1,'REPLACE')

meshes.extend(arms)

def mat(name,color):
    m=bpy.data.materials.new(name);m.use_nodes=True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*color,1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.42
    return m
sage=mat('Cup_Sage',(.28,.44,.30));coffee=mat('Coffee',(.035,.018,.008))
cup_parts=[]
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.18,depth=.29,location=(0,0,0))
cup=bpy.context.object;cup.name='Slowly_Cup';cup.data.materials.append(sage);cup_parts.append(cup)
bevel=cup.modifiers.new('Rounded_Cup','BEVEL');bevel.width=.035;bevel.segments=3
bpy.context.view_layer.objects.active=cup;bpy.ops.object.modifier_apply(modifier=bevel.name)
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.15,depth=.006,location=(0,0,.148))
c=bpy.context.object;c.data.materials.append(coffee);cup_parts.append(c)
bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=12,location=(.20,0,0),rotation=(math.pi/2,0,0),major_radius=.105,minor_radius=.027)
c=bpy.context.object;c.data.materials.append(sage);cup_parts.append(c)
for obj in cup_parts:
    obj.parent=root
    # Cup bone starts at a reference position; inverse rest offset is encoded in the mesh.
    obj.location+=Vector((1.09,-.20,1.05))
    for poly in obj.data.polygons:poly.use_smooth=True
    bind(obj,['Cup']);obj.vertex_groups['Cup'].add(list(range(len(obj.data.vertices))),1,'REPLACE')
    meshes.append(obj)


book_mat=mat('Book_Sage',(.18,.32,.25));paper=mat('Warm_Paper',(.82,.74,.57));metal=mat('Laptop_Slate',(.16,.22,.23));screenmat=mat('Screen_Soft',(.09,.18,.19))
def box(name,loc,scale,material,group):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);obj=bpy.context.object;obj.name=name;obj.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel=obj.modifiers.new('Soft_Edges','BEVEL');bevel.width=.025;bevel.segments=3;bpy.context.view_layer.objects.active=obj;bpy.ops.object.modifier_apply(modifier=bevel.name)
    obj.data.materials.append(material);obj.parent=root;bind(obj,[group]);obj.vertex_groups[group].add(list(range(len(obj.data.vertices))),1,'REPLACE');meshes.append(obj);return obj
# Local rest locations are centred on root-space prop origins.
box('Book_Cover',(0,-.83,1.55),(.94,.50,.055),book_mat,'Book')
for sign in [-1,1]:
    pages=box('Book_Pages',(sign*.23,-.83,1.59),(.44,.46,.065),paper,'Book');pages.rotation_euler.y=sign*.10
    for row in range(4):box('Printed_Line',(sign*.23,-.94+row*.065,1.628),(.28,.009,.004),metal,'Book')
box('Laptop_Base',(0,-.84,1.42),(1.03,.56,.06),metal,'Laptop')
for row in range(3):
    for col in range(7):box('Key',(-.35+col*.115,-.87+row*.09,1.457),(.08,.055,.015),paper,'Laptop')
box('Laptop_Display',(0,-1.08,1.75),(1.02,.045,.65),metal,'Screen')
box('Screen_Glass',(0,-1.052,1.75),(.91,.008,.54),screenmat,'Screen')
for row in range(3):box('Screen_Text',(-.12,-1.045,1.91-row*.12),(.50,.006,.018),paper,'Screen')

# Tilt the pages towards the chest while keeping their centre at the hands.
pivot=Vector((0,-.83,1.55))
for obj in meshes:
    if obj.vertex_groups.get('Book'):
        obj.matrix_world=Matrix.Translation(pivot)@Euler((.55,0,0)).to_matrix().to_4x4()@Matrix.Translation(-pivot)@obj.matrix_world
CLIPS=[('idle',6,True),('walk',4,True),('appear',2,False),('wave',2,False),('eye_rest',3,False),('stretch',4,False),('drink',4,False),('sleep',6,True),('celebrate',2,False),('disappear',2,False),('impatient',3,False),('read',8,True),('read_enter',2,False),('read_exit',2,False),('typing',8,True),('typing_enter',2,False),('typing_exit',2,False),('look_around',6,False)]
def window(t,a,b,c,d):return smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)))
def rotation(name,x=0,y=0,z=0):
    p=rig.pose.bones[name];q=data.bones[name].matrix_local.to_quaternion()
    p.rotation_mode='QUATERNION';p.rotation_quaternion=q.inverted()@Euler((x,y,z)).to_quaternion()@q
def solve_arm(side,target,bend):
    upper=rig.pose.bones[side+'Arm'];lower=rig.pose.bones[side+'Forearm']
    start=upper.matrix.translation.copy();direction=target-start
    a=data.bones[side+'Arm'].length;b=data.bones[side+'Forearm'].length
    distance=max(.03,min(direction.length,a+b-.001));axis=direction.normalized();target=start+axis*distance
    perpendicular=(Vector(bend)-axis*Vector(bend).dot(axis)).normalized()
    along=(a*a-b*b+distance*distance)/(2*distance);height=math.sqrt(max(0,a*a-along*along))
    elbow=start+axis*along+perpendicular*height
    upper.matrix=Matrix.Translation(start)@((data.bones[side+'Arm'].tail_local-data.bones[side+'Arm'].head_local).rotation_difference(elbow-start)@data.bones[side+'Arm'].matrix_local.to_quaternion()).to_matrix().to_4x4()
    bpy.context.view_layer.update()
    lower.matrix=Matrix.Translation(elbow)@((data.bones[side+'Forearm'].tail_local-data.bones[side+'Forearm'].head_local).rotation_difference(target-elbow)@data.bones[side+'Forearm'].matrix_local.to_quaternion()).to_matrix().to_4x4()
    bpy.context.view_layer.update()
def apply_pose(id,t,duration):
    for b in rig.pose.bones:b.location=(0,0,0);b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.scale=(1,1,1)
    u=min(1,t/duration);cycle=math.sin(u*math.tau);root_z=0;root_x=0;seated=1;breath=0;eyes=1;head_x=0;head_y=0;cup_show=False;sip=0
    if id=='idle':seated=1;breath=.013*cycle;head_y=.018*cycle;eyes=1-.96*window(t,1.35,1.43,1.5,1.6)
    if id=='walk':
        step=math.sin(u*math.tau*2);root_x=0;seated=1-window(t,0,.5,3.5,4);root_z=.035*(1-math.cos(u*math.tau*4))
        rotation('LeftLeg',x=.24*step);rotation('RightLeg',x=-.24*step);rotation('LeftArm',x=-.18*step);rotation('RightArm',x=.18*step)
        rotation('Root',z=-.65*window(t,0,.5,3.5,4))
    if id in ['appear','disappear']:
        q=u if id=='appear' else 1-u;root_z=-4.9*(1-smooth(q));hold=1-smooth((q-.52)/.48)
        rotation('LeftArm',x=-1.4*hold);rotation('RightArm',x=-1.4*hold);head_x=-.08*hold
    if id=='wave':
        w=window(t,0,.5,1.45,2);rotation('RightArm',x=-.10*w,y=(-1.55+.14*math.sin(t*16))*w);head_y=.06*w
    if id=='eye_rest':
        w=window(t,0,.7,2.25,3)
        rotation('LeftArm',x=-2.0*w,y=-.20*w);rotation('RightArm',x=-2.0*w,y=.20*w)
        rotation('LeftForearm',x=-1.0*w);rotation('RightForearm',x=-1.0*w);eyes=1-.96*w;head_x=.06*w
    if id=='stretch':
        w=window(t,0,.8,3.2,4);rotation('LeftArm',y=1.8*w);rotation('RightArm',y=-1.8*w);rotation('Body',y=.10*cycle*w);breath=.025*w;eyes=1-.25*w
    if id=='drink':
        w=window(t,0,1.15,2.6,4);rotation('RightArm',x=-1.25*w,y=.75*w);rotation('RightForearm',x=-1.65*w);head_x=.06*w;eyes=1-.45*window(t,1.1,1.5,2.5,2.9);cup_show=True;sip=-.35*w
    if id=='sleep':seated=1;head_y=.14;head_x=.10;eyes=.035;breath=.018*cycle
    if id=='celebrate':
        w=window(t,0,.35,1.25,2);rotation('LeftArm',y=1.8*w);rotation('RightArm',y=-1.8*w);root_z=.14*math.sin(math.pi*u)**2;eyes=1-.35*w
    if id=='impatient':
        w=window(t,0,.5,2.4,3);head_y=.12*w;rotation('LeftArm',y=.18*w);rotation('RightArm',y=-.18*w);rotation('RightLeg',x=.08*math.sin(t*7)**2*w)
    activity='read' if id.startswith('read') else 'typing' if id.startswith('typing') else None
    amount=1 if activity else 0
    if id.endswith('_enter'):amount=smooth(u)
    if id.endswith('_exit'):amount=1-smooth(u)
    if activity:
        head_x=.23*amount;head_y=.018*cycle*amount;breath=.007*cycle
        eyes=1-.96*window(t%4,2.1,2.18,2.25,2.35)
    if id=='look_around':head_y=.13*math.sin(u*math.tau)*math.sin(u*math.pi);head_x=.035*math.sin(u*math.pi)
    rig.pose.bones['Root'].location=(root_x,0,root_z-.15*seated)
    if seated:rotation('LeftLeg',x=-.40);rotation('RightLeg',x=-.40)
    rotation('Head',x=head_x,y=head_y)
    rig.pose.bones['Body'].scale=(1+breath*.4,1+breath,1+breath*.4)
    for side in ['Left','Right']:rig.pose.bones[side+'Eye'].scale=(1,max(.035,eyes),1)
    bpy.context.view_layer.update()
    if id=='drink' and w>.001:
        rest=data.bones['RightHand'].matrix_local.translation.copy()
        solve_arm('Right',rest.lerp(Vector((.25,-.82,2.80)),w),(1,-.1,0))
    if id=='eye_rest' and w>.001:
        for label,sign in [('Left',-1),('Right',1)]:
            rest=data.bones[label+'Hand'].matrix_local.translation.copy()
            solve_arm(label,rest.lerp(Vector((sign*.50,-.83,3.57)),w),(sign,-.1,0))
    for group in ['Book','Laptop','Screen']:rig.pose.bones[group].scale=(.00001,)*3
    if activity:
        for label,sign in [('Left',-1),('Right',1)]:
            rest=rig.pose.bones[label+'Hand'].matrix.translation.copy()
            destination=Vector((sign*(.43 if activity=='read' else .29),-.82,1.58 if activity=='read' else 1.50))
            if activity=='typing':destination.z+=.018*math.sin(t*10+sign*1.6)*amount
            solve_arm(label,rest.lerp(destination,amount),(sign,.15,0))
        group='Book' if activity=='read' else 'Laptop';rig.pose.bones[group].scale=(max(.00001,amount),)*3
        if activity=='typing':
            rig.pose.bones['Screen'].scale=(1,1,1)
            rotation('Screen',x=-1.45*(1-amount))
    wrist=rig.pose.bones['RightHand'].matrix.translation.copy()
    target=Matrix.Translation(wrist+Vector((0,-.14,.12)))@Euler((sip,0,0)).to_matrix().to_4x4()
    rig.pose.bones['Cup'].matrix=target
    rig.pose.bones['Cup'].scale=(1,1,1) if cup_show else (.00001,.00001,.00001)
    bpy.context.view_layer.update()

manifest={'schemaVersion':1,'character':'slowly-companion-v3','format':'png-sequence','fps':12,'frameWidth':256,'frameHeight':256,'clips':[]}
audit={'frames':0,'armGroups':{},'maxEdgeStretch':0,'minEdgeRatio':1,'finite':True}
rest_edges={}
for obj in arms:
    audit['armGroups'][obj.name]=[g.name for g in obj.vertex_groups]
    rest_edges[obj.name]=[(e.vertices[:],(obj.data.vertices[e.vertices[0]].co-obj.data.vertices[e.vertices[1]].co).length) for e in obj.data.edges]
def check_arms():
    deps=bpy.context.evaluated_depsgraph_get()
    for obj in arms:
        evaluated=obj.evaluated_get(deps);mesh=evaluated.to_mesh()
        for v in mesh.vertices:
            if not all(math.isfinite(c) for c in v.co):raise RuntimeError('Non finite arm')
        for (a,b),length in rest_edges[obj.name]:
            if length<.002:continue
            ratio=(mesh.vertices[a].co-mesh.vertices[b].co).length/length
            audit['maxEdgeStretch']=max(audit['maxEdgeStretch'],ratio);audit['minEdgeRatio']=min(audit['minEdgeRatio'],ratio)
            if ratio>4 or ratio<.10:raise RuntimeError(f'Arm collapse/tear: {obj.name} {ratio}')
        evaluated.to_mesh_clear()
    audit['frames']+=1
actions=[]
for id,duration,loop in CLIPS:
    action=bpy.data.actions.new(id);action.use_fake_user=True
    rig.animation_data_create();rig.animation_data.action=action
    count=duration*12+(0 if loop else 1)
    for i in range(duration*12+1):
        apply_pose(id,i/12,duration)
        check_arms()
        for b in rig.pose.bones:
            for key in ['location','rotation_quaternion','scale']:b.keyframe_insert(data_path=key,frame=i+1,group=b.name)
    actions.append(action)
    manifest['clips'].append({'id':id,'durationSeconds':duration,'loop':loop,'frames':count,'directory':id})
(HERE/'rig-audit.json').write_text(json.dumps(audit,indent=2)+'\n',encoding='utf-8')
rig.animation_data.action=actions[0];scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT');root.select_set(True);rig.select_set(True)
for obj in meshes:obj.select_set(True)
bpy.context.view_layer.objects.active=rig
if not PREVIEW:
    bpy.ops.export_scene.gltf(filepath=str(HERE/'slowly-companion-v3.glb'),export_format='GLB',use_selection=True,export_apply=False,export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False)
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'slowly-companion-v3.blend'),compress=True)
(HERE/'animation-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
for index,(id,duration,loop) in enumerate(CLIPS):
    rig.animation_data.action=actions[index]
    folder=HERE/id;folder.mkdir(exist_ok=True)
    frames=[0,duration*6] if PREVIEW else range(manifest['clips'][index]['frames'])
    for i in frames:
        scene.frame_set(i+1)
        scene.render.filepath=str(folder/f'{i:04d}.png')
        bpy.ops.render.render(write_still=True)
    print('SLOWLY_CLIP_EXPORTED',id,flush=True)
print('SLOWLY_ANIMATIONS_DONE',flush=True)
