"""mega-shot · cartoon 3D figure kit (Blender → one GLB reused by every video).

  blender -b --factory-startup -P figure_kit.py -- <out.glb> [<preview.png>]

Shape grammar (measured from 2D-in-3D history shorts, references/cartoon-3d-story.md "3D figures"):
- head: white sphere, a little wider than tall (D = 0.5 m); the face is a flat 2D decal (mesh `face`, UV 0..1 front
  projection) drawn at runtime in three.js — eyes, brows, mouth, moustache/beard. No nose, ears or neck.
- body A `body_robe`: flared column (pawn) 0.8 m with two black foot nubs (`feet_nubs`) — leads, officers, scholars.
- body B `body_tunic` + `legs`: short tunic column + thin black stick legs with tiny feet — crew, soldiers, crowds.
- arms: thin sleeve tubes + white ball hands (upper/fore/hand bones). Parts `hat_*`, `extra_*` are toggled per character.
Every mesh is rigidly skinned to one bone of the shared armature, so three.js can pose any variant with the same rig.
Materials are named by role (skin, face, body, body2, sleeve, legs, shoes, hat, hat2, trim, belt, collar) and recoloured
in three.js. Units: metres, figure faces -Y in Blender (= +Z in glTF / three.js).
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = args[0] if args else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'three', 'figure.glb')
PREVIEW = args[1] if len(args) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene

MATS = {}
def mat(name, col):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = .75; MATS[name] = m; return m
for n, c in {'skin': (1, .97, .93), 'face': (1, 1, 1), 'body': (.2, .5, .45), 'body2': (.55, .2, .5), 'sleeve': (.2, .5, .45), 'legs': (.06, .05, .07),
             'shoes': (.08, .07, .08), 'hat': (.08, .08, .1), 'hat2': (.75, .6, .2), 'trim': (.9, .75, .3), 'belt': (.85, .7, .25), 'collar': (.97, .96, .92), 'hair': (.16, .11, .09)}.items(): mat(n, c)

def obj(name, bm, material, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(MATS[material])
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); return o
def join(name, parts):
    """join several objects into one mesh object (keeps per-part materials)"""
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    for p in bpy.context.selected_objects: p.select_set(False)
    return o
def sphere(name, c, r, scale=(1, 1, 1), material='skin', seg=32, ring=16, cut=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    if cut is not None:   # keep only verts with z >= cut (hemispheres)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut - 1e-6], context='VERTS')
    bmesh.ops.translate(bm, vec=Vector(c), verts=bm.verts); return obj(name, bm, material)
def tube(name, a, b, r, material, seg=14, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r2 if r2 else r, depth=d.length)
    rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ rot, verts=bm.verts); return obj(name, bm, material)
def lathe(name, prof, material, seg=36, cap_bottom=True, cap_top=True, lobes=None):
    """revolve [(z, r), …] around Z; UV u = angle, v = height (stripes / patterns in three.js). lobes(theta) -> (dr, dz) bends rings (tricorn)."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); rings = []; n = len(prof)
    for j, (z, r) in enumerate(prof):
        ring = []
        for i in range(seg):
            th = 2 * math.pi * i / seg; dr, dz = lobes(th, j) if lobes else (0, 0)
            ring.append(bm.verts.new(((r + dr) * math.cos(th), (r + dr) * math.sin(th), z + dz)))
        rings.append(ring)
    for j in range(n - 1):
        for i in range(seg):
            q = (rings[j][i], rings[j][(i + 1) % seg], rings[j + 1][(i + 1) % seg], rings[j + 1][i]); f = bm.faces.new(q)
            for l, (u, v) in zip(f.loops, ((i / seg, j / (n - 1)), ((i + 1) / seg, j / (n - 1)), ((i + 1) / seg, (j + 1) / (n - 1)), (i / seg, (j + 1) / (n - 1)))): l[uv].uv = (u, v)
    if cap_bottom: bm.faces.new(list(reversed(rings[0])))
    if cap_top: bm.faces.new(rings[-1])
    bm.normal_update(); return obj(name, bm, material)

# ---------------- dimensions ----------------
R = .25; HC = Vector((0, 0, 1.08))                      # head radius + centre
SH = .78                                                 # shoulder height
parts = {}                                                # name -> (object, bone)
def part(o, bone): parts[o.name] = (o, bone); return o

# head + face decal (front cap of the same ellipsoid, 0.6 % larger, planar UV from the front)
HS = (1.04, .98, .93)
part(sphere('head', HC, R, HS, 'skin', 48, 24), 'head')
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=R * 1.006); bmesh.ops.scale(bm, vec=Vector(HS), verts=bm.verts)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > -R * .2], context='VERTS')
uv = bm.loops.layers.uv.new()
for f in bm.faces:
    for l in f.loops: l[uv].uv = (.5 + l.vert.co.x / (2 * R * HS[0] * 1.006), .5 + l.vert.co.z / (2 * R * HS[2] * 1.006))
bmesh.ops.translate(bm, vec=HC, verts=bm.verts); part(obj('face', bm, 'face'), 'head')

# body A: flared robe column + foot nubs ; body B: tunic + stick legs
part(lathe('body_robe', [(.03, .225), (.07, .222), (.16, .195), (.35, .172), (.55, .162), (.7, .168), (.8, .158), (.86, .11), (.885, .05)], 'body'), 'spine')   # slim pawn, flared hem
part(join('feet_nubs', [sphere('fnL', (.085, -.07, .035), .075, (1, 1.35, .6), 'shoes'), sphere('fnR', (-.085, -.07, .035), .075, (1, 1.35, .6), 'shoes')]), 'root')
part(lathe('body_tunic', [(.4, .2), (.46, .2), (.6, .182), (.72, .188), (.8, .172), (.86, .12), (.885, .05)], 'body'), 'spine')
for sd, s in ((1, 'L'), (-1, 'R')):
    part(tube(f'thigh_{s}', (sd * .075, 0, .43), (sd * .078, 0, .23), .03, 'legs', 10), f'thigh.{s}')
    part(join(f'shin_{s}', [tube(f'shn_{s}', (sd * .078, 0, .24), (sd * .08, 0, .05), .027, 'legs', 10), sphere(f'ft_{s}', (sd * .08, -.03, .03), .05, (1, 1.5, .6), 'shoes')]), f'shin.{s}')
# arms
for sd, s in ((1, 'L'), (-1, 'R')):
    sh, el, wr = Vector((sd * .17, 0, SH)), Vector((sd * .21, 0, .6)), Vector((sd * .23, 0, .45))
    part(join(f'upperarm_{s}', [tube(f'ua_{s}', sh, el, .042, 'sleeve'), sphere(f'shb_{s}', sh, .046, material='sleeve', seg=16, ring=8)]), f'upper_arm.{s}')
    part(join(f'forearm_{s}', [tube(f'fa_{s}', el, wr, .044, 'sleeve', r2=.052), sphere(f'elb_{s}', el, .043, material='sleeve', seg=16, ring=8)]), f'forearm.{s}')
    part(sphere(f'hand_{s}', wr + Vector((sd * .005, 0, -.05)), .055, (1, 1, 1.05), 'skin', 20, 10), f'hand.{s}')

# hats (head bone) — every hat sits on the sphere top
top = HC.z + R * HS[2]
part(join('hat_knit', [sphere('kn', HC, R * 1.035, (1.04, 1, .98), 'hat', 40, 20, cut=.09), lathe('knr', [(HC.z + .085, R * 1.0), (HC.z + .14, R * .96)], 'hat2', 40)]), 'head')
part(join('hat_tricorn', [lathe('trc', [(top - .1, .185), (top + .04, .17), (top + .06, .0)], 'hat', 32),
     lathe('trb', [(top - .075, .18), (top - .065, .33), (top - .03, .335)], 'hat', 48, lobes=lambda th, j: (-.07 * max(0, math.cos(3 * th + math.pi / 2)) * (j > 0), .13 * max(0, math.cos(3 * th + math.pi / 2)) ** .7 * (j > 0))),
     lathe('trt', [(top - .02, .3), (top + .0, .3)], 'hat2', 48, cap_bottom=False, cap_top=False, lobes=lambda th, j: (-.07 * max(0, math.cos(3 * th + math.pi / 2)), .1 * max(0, math.cos(3 * th + math.pi / 2)) ** .7))]), 'head')
part(join('hat_bicorne', [sphere('bic', (0, 0, top + .0), .3, (1.02, .3, .52), 'hat', 40, 20, cut=0.0), sphere('bco', (0, -.09, top + .08), .04, (1, .4, 1), 'trim', 16, 8)]), 'head')
part(join('hat_wig', [sphere('wgt', HC + Vector((0, .01, .02)), R * 1.05, (1.05, 1, 1), 'hat', 40, 20, cut=.1)] + [sphere(f'wc{i}', (sd * .25, .03, HC.z - .05 + k * .09), .075, material='hat', seg=16, ring=8) for i, (sd, k) in enumerate((a, b) for a in (-1, 1) for b in (0, 1, 2))]), 'head')
part(join('hat_official', [lathe('ofc', [(HC.z + .11, R * .985), (top - .01, R * .93), (top + .09, R * .82), (top + .14, R * .55), (top + .16, 0)], 'hat', 40), lathe('ofb', [(HC.z + .1, R * 1.0), (HC.z + .15, R * .985)], 'trim', 40),
     tube('ofw1', (.06, .2, top - .04), (.1, .27, HC.z - .22), .018, 'hat'), tube('ofw2', (-.06, .2, top - .04), (-.1, .27, HC.z - .22), .018, 'hat')]), 'head')
part(join('hat_helmet', [sphere('hlm', HC, R * 1.07, (1.05, 1, 1.02), 'hat', 40, 20, cut=.1), lathe('hlb', [(HC.z + .095, R * 1.03), (HC.z + .14, R * .98)], 'trim', 40), sphere('hlk', (0, 0, top + .06), .045, material='hat2', seg=16, ring=8)]), 'head')
part(lathe('hat_conical', [(top - .08, .36), (top - .06, .37), (top + .18, .02), (top + .2, 0)], 'hat2', 40), 'head')
part(sphere('hat_bun', (0, .04, top + .02), .1, (1, 1, .9), 'hat', 20, 10), 'head')

# hair (role 'hair'): short cap with a front hairline, a bun on top, side locks; worn alone or under a hat
def hair_cap(name):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=R * 1.03); bmesh.ops.scale(bm, vec=Vector((HS[0], HS[1] * 1.03, HS[2])), verts=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.02 or (v.co.y < -R * .35 and v.co.z < R * .5)], context='VERTS')
    bmesh.ops.translate(bm, vec=HC, verts=bm.verts); return obj(name, bm, 'hair')
part(hair_cap('hair_short'), 'head')
part(join('hair_bun', [hair_cap('hbc'), sphere('hbb', (0, .06, top + .04), .085, (1, 1, .85), 'hair', 20, 10), lathe('hbr', [(top - .005, .05), (top + .015, .05)], 'trim', 20)]), 'head')
part(join('hair_locks', [sphere(f'hl{i}', (s * .245, .02, HC.z - .02 - k * .05), .05, (1, 1, 1.3), 'hair', 12, 6) for i, (s, k) in enumerate((a, b) for a in (-1, 1) for b in (0, 1))]), 'head')
# extras
part(lathe('extra_belt', [(.43, .207), (.5, .2)], 'belt', 40, cap_bottom=False, cap_top=False), 'spine')
part(join('extra_collar', [tube('cl1', (-.1, -.15, .86), (.05, -.188, .64), .016, 'collar', 8), tube('cl2', (.1, -.15, .86), (-.02, -.188, .68), .016, 'collar', 8)]), 'spine')
part(join('extra_kerchief', [lathe('kc', [(.83, .15), (.88, .125)], 'trim', 32, cap_bottom=False, cap_top=False), sphere('kk', (0, -.165, .8), .04, (1.2, .8, 1), 'trim', 16, 8), tube('kt1', (0, -.17, .79), (-.04, -.19, .67), .022, 'trim', 8, .008), tube('kt2', (0, -.17, .79), (.035, -.19, .68), .022, 'trim', 8, .008)]), 'spine')
part(join('extra_epaulettes', [sphere('epL', (.16, 0, .84), .075, (1.2, 1, .45), 'trim', 20, 10), sphere('epR', (-.16, 0, .84), .075, (1.2, 1, .45), 'trim', 20, 10)]), 'spine')
part(join('extra_buttons', [sphere(f'bt{i}{s}', (s * .05, -.195 + i * .004, .74 - i * .09), .017, material='trim', seg=10, ring=6) for i in range(4) for s in (-1, 1)]), 'spine')
cg = bmesh.new(); prof = [(z, x) for z, x in ((.86, .17), (.6, .21), (.3, .25), (.05, .28))]; uvl = cg.loops.layers.uv.new(); rows = []
for j, (z, w) in enumerate(prof): rows.append([cg.verts.new((x * w, .2 + .03 * (1 - x * x) + (.86 - z) * .12, z)) for x in (-1, -.5, 0, .5, 1)])
for j in range(len(rows) - 1):
    for i in range(4): cg.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
part(obj('extra_cape', cg, 'body2'), 'spine')

# ---------------- armature ----------------
ad = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', ad); SC.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
def bone(n, h, t, parent=None):
    b = ad.edit_bones.new(n); b.head = h; b.tail = t
    if parent: b.parent = ad.edit_bones[parent]
    return b
bone('root', (0, 0, 0), (0, 0, .1)); bone('hips', (0, 0, .43), (0, 0, .6), 'root'); bone('spine', (0, 0, .6), (0, 0, .86), 'hips'); bone('head', (0, 0, .86), (0, 0, 1.3), 'spine')
for sd, s in ((1, 'L'), (-1, 'R')):
    bone(f'upper_arm.{s}', (sd * .17, 0, SH), (sd * .21, 0, .6), 'spine'); bone(f'forearm.{s}', (sd * .21, 0, .6), (sd * .23, 0, .45), f'upper_arm.{s}'); bone(f'hand.{s}', (sd * .23, 0, .45), (sd * .235, 0, .36), f'forearm.{s}')
    bone(f'thigh.{s}', (sd * .075, 0, .43), (sd * .078, 0, .23), 'hips'); bone(f'shin.{s}', (sd * .078, 0, .23), (sd * .08, 0, .04), f'thigh.{s}')
bpy.ops.object.mode_set(mode='OBJECT'); rig.select_set(False)
for n, (o, b) in parts.items():
    o.parent = rig; m = o.modifiers.new('rig', 'ARMATURE'); m.object = rig; vg = o.vertex_groups.new(name=b); vg.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=False, export_skins=True, export_animations=False, export_yup=True, export_apply=False)
print('FIGURE_KIT', OUT, len(parts), 'parts:', ' '.join(sorted(parts)))

if PREVIEW:   # quick look in Blender (Workbench): robe figure with official hat, tunic figure with conical hat
    for n, (o, b) in parts.items(): o.hide_render = not (n in ('head', 'face', 'body_robe', 'feet_nubs', 'extra_belt', 'extra_collar', 'hat_official') or n.startswith(('upperarm', 'forearm', 'hand')))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); SC.collection.objects.link(cam); cam.location = (1.4, -2.6, 1.1); cam.rotation_euler = (math.radians(84), 0, math.radians(28)); SC.camera = cam
    SC.render.engine = 'BLENDER_WORKBENCH'; SC.display.shading.light = 'STUDIO'; SC.display.shading.color_type = 'MATERIAL'; SC.render.resolution_x, SC.render.resolution_y = 600, 800
    SC.render.filepath = PREVIEW; bpy.ops.render.render(write_still=True); print('PREVIEW', PREVIEW)
