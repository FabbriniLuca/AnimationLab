"""Fast, deterministic normal refinement of the saved model; full rebuild does the same."""
import bpy,math,ast,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools'))
from surface_normals import apply_skin_normals
tree=ast.parse((ROOT/'tools/generate_model.py').read_text(encoding='utf-8'));nodes=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ['crown_exponent','depth_back','depth']]
ns={'math':math,'R':1.70};exec(compile(ast.Module(body=nodes,type_ignores=[]),'<canonical_depth>','exec'),ns)
# Match the canonical material recipe and soften the screen luminance.
for name,hexcolor,emit in [('MAT_Screen_Glass','#4C2444',.10),('MAT_Mint_Integrated','#A2EBB2',.32)]:
 rgb=[int(hexcolor[i:i+2],16)/255 for i in (1,3,5)];linear=[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb];m=bpy.data.materials[name];p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*linear,1);p.inputs['Emission Color'].default_value=(*linear,1);p.inputs['Emission Strength'].default_value=emit
 if name=='MAT_Screen_Glass':p.inputs['Roughness'].default_value=.34
# Taller soft boots meet the shell naturally, without visible ankle beads.
for name in ['GEO_Foot_L','GEO_Foot_R']:
 o=bpy.data.objects[name]
 if not o.get('boots_refined') and max(v.co.z for v in o.data.vertices)<.50:
  for v in o.data.vertices:
   if abs(v.co.z-.40)<.001:v.co.z=.49
   elif abs(v.co.z-.45)<.001:v.co.z=.56
  o['boots_refined']=True
obj=bpy.data.objects['GEO_Shell_Continuous'];apply_skin_normals(obj,ns['depth'],1.70,2.12,ns['depth_back'])
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.collections['OHANA_Model'].objects:o.select_set(True)
bpy.context.view_layer.objects.active=bpy.data.objects['OHANA_Neutral_Root']
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'models/ohana-neutral.blend'))
bpy.ops.export_scene.gltf(filepath=str(ROOT/'models/ohana-neutral.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_extras=True)
print('Analytical skin normals exported, grooves retained.')
