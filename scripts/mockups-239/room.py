# A cosy studio in the evening, drawn with Blender (bpy) for the app's background: the synth stands at y = 0, the camera 0.95 m from it.
# usage: python room.py OUT.png WIDTH SAMPLES [LAYER]   LAYER: all | tree (the tree outside alone, clear round it) | wood (the table from above)
import bpy, sys, math, random
from mathutils import Vector
OUT, W, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); LAYER = sys.argv[4] if len(sys.argv) > 4 else 'all'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_denoising = True; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03
cy.max_bounces = 6; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.transmission_bounces = 4; cy.sample_clamp_indirect = 4; cy.caustics_reflective = False; cy.caustics_refractive = False
sc.render.resolution_x = W; sc.render.resolution_y = round(W * 9 / 16); sc.render.threads_mode = 'AUTO'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35

def rgb(h): h = h.lstrip('#'); return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
def mat(name, col, rough=.6, metal=0, emit=None, power=0, trans=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = rgb(emit); b.inputs['Emission Strength'].default_value = power
    if trans: b.inputs['Subsurface Weight'].default_value = trans; b.inputs['Subsurface Radius'].default_value = (.01, .02, .005)
    return m
def obj(name, verts, faces, m, smooth=False, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m); o.location = loc; o.rotation_euler = rot
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o
def box(name, x0, x1, y0, y1, z0, z1, m, bevel=0, rot=0):
    cx, cy_, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2; a, b, c = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
    v = [(sx * a, sy * b, sz * c) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    o = obj(name, v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], m, loc=(cx, cy_, cz), rot=(0, 0, rot))
    if bevel: d = o.modifiers.new('b', 'BEVEL'); d.width = bevel; d.segments = 3
    return o
def lathe(name, pts, m, loc, seg=64, rot=(0, 0, 0)):
    v = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z) for r, z in pts for k in range(seg)]
    f = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(pts) - 1) for k in range(seg)]
    o = obj(name, v, f, m, True, loc, rot); d = o.modifiers.new('e', 'EDGE_SPLIT'); d.split_angle = math.radians(40); return o
def ball(name, r, loc, m, seg=20): return lathe(name, [(r * math.sin(math.pi * i / 12), -r * math.cos(math.pi * i / 12)) for i in range(13)], m, loc, seg)
def tube(name, pts, r, m):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_endpoint_u = True; s.order_u = 3; o = bpy.data.objects.new(name, c); sc.collection.objects.link(o); c.materials.append(m); return o

# ── The old table: planks along it, each with its own grain, knots, worn edges, scratches ──
def wood():
    m = bpy.data.materials.new('wood'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']
    def n(t, **k):
        x = N.new(t)
        for a, v in k.items():
            if a.startswith('i_'): x.inputs[a[2:].replace('_', ' ')].default_value = v
            else: setattr(x, a, v)
        return x
    co = n('ShaderNodeTexCoord'); inf = n('ShaderNodeObjectInfo')
    off = n('ShaderNodeVectorMath', operation='MULTIPLY'); L.new(inf.outputs['Random'], off.inputs[0]); off.inputs[1].default_value = (37, 19, 11)
    add = n('ShaderNodeVectorMath', operation='ADD'); L.new(co.outputs['Object'], add.inputs[0]); L.new(off.outputs[0], add.inputs[1])
    # the grain bends round knots
    warp = n('ShaderNodeTexNoise', i_Scale=2.2, i_Detail=2); L.new(add.outputs[0], warp.inputs['Vector'])
    wm = n('ShaderNodeVectorMath', operation='MULTIPLY'); L.new(warp.outputs['Color'], wm.inputs[0]); wm.inputs[1].default_value = (0, .09, .05)
    w2 = n('ShaderNodeVectorMath', operation='ADD'); L.new(add.outputs[0], w2.inputs[0]); L.new(wm.outputs[0], w2.inputs[1])
    def stretch(v): s = n('ShaderNodeVectorMath', operation='MULTIPLY'); L.new(w2.outputs[0], s.inputs[0]); s.inputs[1].default_value = v; return s.outputs[0]
    rings = n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y', i_Scale=9, i_Distortion=8, i_Detail=3, i_Detail_Scale=1.1); L.new(stretch((.5, 1, 1)), rings.inputs['Vector'])
    fine = n('ShaderNodeTexNoise', i_Scale=6, i_Detail=9, i_Roughness=.68); L.new(stretch((1.1, 46, 20)), fine.inputs['Vector'])
    pores = n('ShaderNodeTexNoise', i_Scale=10, i_Detail=4, i_Roughness=.6); L.new(stretch((2.4, 110, 40)), pores.inputs['Vector'])
    blot = n('ShaderNodeTexNoise', i_Scale=3.1, i_Detail=5, i_Roughness=.6); L.new(add.outputs[0], blot.inputs['Vector'])
    mixg = n('ShaderNodeMath', operation='MULTIPLY_ADD'); L.new(rings.outputs['Fac'], mixg.inputs[0]); mixg.inputs[1].default_value = .26; L.new(fine.outputs['Fac'], mixg.inputs[2])
    ramp = n('ShaderNodeValToRGB'); L.new(mixg.outputs[0], ramp.inputs[0]); e = ramp.color_ramp.elements
    e[0].position = .36; e[0].color = rgb('#1f120b'); e[1].position = .98; e[1].color = rgb('#b89468')
    for p, c in ((.5, '#4a2f1d'), (.66, '#755033'), (.82, '#947048')): x = e.new(p); x.color = rgb(c)
    def mul(a, fac, c1, c2, lo, hi):
        r = n('ShaderNodeValToRGB'); L.new(fac, r.inputs[0]); r.color_ramp.elements[0].position = lo; r.color_ramp.elements[1].position = hi; r.color_ramp.elements[0].color = c1; r.color_ramp.elements[1].color = c2
        x = n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); x.inputs[0].default_value = 1; L.new(a, x.inputs[6]); L.new(r.outputs[0], x.inputs[7]); return x.outputs[2]
    c = mul(ramp.outputs[0], pores.outputs['Fac'], (.16, .12, .1, 1), (1, 1, 1, 1), .38, .47)
    c = mul(c, blot.outputs['Fac'], (.5, .44, .4, 1), (1.05, 1.03, 1, 1), .3, .62)
    c = mul(c, inf.outputs['Random'], (.68, .64, .62, 1), (1.1, 1.06, 1, 1), 0, 1)
    # knots
    kn = n('ShaderNodeTexVoronoi', i_Scale=2.6, i_Randomness=1); L.new(stretch((.8, 2.1, 1)), kn.inputs['Vector']); c = mul(c, kn.outputs['Distance'], (.13, .08, .05, 1), (1, 1, 1, 1), .03, .13)
    # scratches and old rings of cups
    sc1 = n('ShaderNodeTexNoise', i_Scale=4, i_Detail=2); s2 = n('ShaderNodeVectorMath', operation='MULTIPLY'); rot = n('ShaderNodeVectorRotate', i_Angle=.5); L.new(add.outputs[0], rot.inputs['Vector']); L.new(rot.outputs[0], s2.inputs[0]); s2.inputs[1].default_value = (1, 60, 1); L.new(s2.outputs[0], sc1.inputs['Vector'])
    c = mul(c, sc1.outputs['Fac'], (1, 1, 1, 1), (1.9, 1.8, 1.65, 1), .66, .70)
    L.new(c, b.inputs['Base Color'])
    rr = n('ShaderNodeMapRange'); L.new(blot.outputs['Fac'], rr.inputs[0]); rr.inputs[3].default_value = .27; rr.inputs[4].default_value = .58; L.new(rr.outputs[0], b.inputs['Roughness'])
    h = n('ShaderNodeMath', operation='ADD'); L.new(fine.outputs['Fac'], h.inputs[0]); L.new(pores.outputs['Fac'], h.inputs[1])
    bu = n('ShaderNodeBump', i_Strength=.5, i_Distance=.0024); L.new(h.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    return m
WOOD = wood()
def table(y0, y1, n):
    d = (y1 - y0) / n
    for i in range(n):
        o = box(f'plank{i}', -1.5, 1.5, y0 + i * d + .0012, y0 + (i + 1) * d - .0012, -.04 + random.uniform(-.0012, .0012), random.uniform(-.0008, .0008), WOOD, .0032)
        o.location.x += random.uniform(-.3, .3)
    box('under', -1.5, 1.5, y0, y1, -.06, -.03, mat('dark', '#120a06', .9))

# ── Leaves ──
def leaf_mat(a, b_):
    m = mat('leaf' + a, a, .38, trans=.25, coat=.15); nt = m.node_tree; b = nt.nodes['Principled BSDF']; inf = nt.nodes.new('ShaderNodeObjectInfo'); r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = rgb(a); r.color_ramp.elements[1].color = rgb(b_); nt.links.new(inf.outputs['Random'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); return m
def leaf(L_, W_, m, base, yaw, pitch, curl=.5, twist=0, heart=0):
    v, f, k = [], [], 12
    for i in range(k + 1):
        t = i / k; w = W_ * (math.sin(math.pi * min(1, t * .94 + .06)) ** .75) * (1 - .35 * t) * (1 + heart * max(0, .35 - t) * 2.4) * (0.02 if t == 1 else 1)
        a = pitch - curl * t * t; x = L_ * (t - curl * .12 * t * t); z = x * math.sin(pitch) - curl * L_ * .5 * t * t; x *= math.cos(pitch)
        for s in (-1, -.5, 0, .5, 1): v.append((x, s * w / 2, z + abs(s) * w * .16))
    for i in range(k):
        for j in range(4): a = i * 5 + j; f.append((a, a + 1, a + 6, a + 5))
    return obj('leaf', v, f, m, True, base, (twist, 0, yaw))
def rubber(x, y, z, h, n, m, size=.16, lean=(0, 0), stem=None):
    stem = stem or mat('stem', '#3a2a1a', .8); pts = [(x + lean[0] * (i / 6) ** 1.5, y + lean[1] * (i / 6) ** 1.5, z + h * i / 6) for i in range(7)]; tube('stem', pts, .005, stem)
    for i in range(n):
        t = .12 + .88 * (i / (n - 1)) ** .9; p = (x + lean[0] * t ** 1.5, y + lean[1] * t ** 1.5, z + h * t); s = size * (1.15 - .45 * t) * random.uniform(.8, 1.15)
        leaf(s, s * .46, m, p, i * 2.4 + random.uniform(-.3, .3), .25 + .75 * t * random.uniform(.8, 1.1), .5 * random.uniform(.6, 1.5), random.uniform(-.3, .3))
def palm(x, y, z, n, size, m):
    for i in range(n):
        yaw = i * 2.4 + random.uniform(-.2, .2); L_ = size * random.uniform(.75, 1.1); up = random.uniform(.9, 1.35); pts = []
        for k in range(15):
            t = k / 14; a = up - 1.25 * t * t; px = L_ * (t * math.cos(up) + .32 * t * t); pz = L_ * (t * math.sin(up) - .52 * t * t); pts.append((x + px * math.cos(yaw), y + px * math.sin(yaw), z + pz))
        tube('rib', pts, .0022, m)
        for k in range(3, 15):
            t = k / 14; l = .15 * size / .5 * math.sin(math.pi * (.15 + .8 * t))
            for s in (-1, 1): leaf(l, l * .16, m, pts[k], yaw + s * 1.0, .25 - .6 * t, .6)
def snake(x, y, z, n, h, m):
    for i in range(n):
        a = i * 2.4; r = .012 + .018 * (i % 3); hh = h * random.uniform(.6, 1.05); w = .034; v, f = [], []; lean = random.uniform(.02, .12); k = 12
        for j in range(k + 1):
            t = j / k; ww = w * (1 if t < .7 else max(.03, 1 - ((t - .7) / .3) ** 1.6)) * (.7 + .5 * t if t < .6 else 1); tw = .5 * t
            for s in (-1, 0, 1): v.append((lean * t * t + s * ww / 2 * math.sin(tw) + (.005 if s == 0 else 0), s * ww / 2 * math.cos(tw), hh * t))
        for j in range(k):
            for q in range(2): c = j * 3 + q; f.append((c, c + 1, c + 4, c + 3))
        obj('blade', v, f, m, True, (x + r * math.cos(a), y + r * math.sin(a), z), (0, 0, a))
def trail(x, y, z, ln, m, n=14, dx=0):
    pts = [(x + dx * t + .02 * math.sin(t * 9), y - .03 * t, z + .05 * math.sin(math.pi * min(1, t * 3)) * (t < .33) - ln * t) for t in [i / 9 for i in range(10)]]; tube('vine', pts, .0018, m)
    for i in range(n):
        t = i / n; j = min(8, int(t * 9)); q = t * 9 - j; p = [pts[j][c] * (1 - q) + pts[j + 1][c] * q for c in range(3)]; leaf(random.uniform(.05, .085), random.uniform(.045, .065), m, p, random.uniform(-2.9, -.2), random.uniform(-.6, .3), .5, random.uniform(-.5, .5), .8)
def pot(x, y, r, h, m): lathe('pot', [(0, 0), (r * .74, 0), (r * .78, .004), (r, h - .008), (r * 1.03, h), (r * .95, h), (r * .93, h - .015), (0, h - .018)], m, (x, y, 0.0)); return h - .02
G1, G2, G3, G4 = leaf_mat('#1d3d1f', '#3f6b32'), leaf_mat('#2c5230', '#5d8a3f'), leaf_mat('#27452f', '#4c7a55'), leaf_mat('#3d6b2c', '#7fa046')

# ── The room ──
def room():
    table(-.55, .62, 9)
    wall = mat('wall', '#33453f', .92); nt = wall.node_tree; b = nt.nodes['Principled BSDF']; no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 5; no.inputs['Detail'].default_value = 6; rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = rgb('#26362f'); rp.color_ramp.elements[1].color = rgb('#4a5f55'); rp.color_ramp.elements[0].position = .3; rp.color_ramp.elements[1].position = .75; nt.links.new(no.outputs['Fac'], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color'])
    Y = 2.15; wx0, wx1, wz0, wz1 = .80, 1.98, -.16, 1.7
    box('wallL', -3, wx0, Y, Y + .12, -1, 2.4, wall); box('wallR', wx1, 3.4, Y, Y + .12, -1, 2.4, wall); box('wallB', wx0, wx1, Y, Y + .12, -1, wz0, wall); box('wallT', wx0, wx1, Y, Y + .12, wz1, 2.4, wall)
    fr = mat('frame', '#d8cbb4', .5); t = .035
    for a in ((wx0, wx0 + t, wz0, wz1), (wx1 - t, wx1, wz0, wz1), (wx0, wx1, wz1 - t, wz1), (wx0, wx1, wz0, wz0 + t), ((wx0 + wx1) / 2 - .014, (wx0 + wx1) / 2 + .014, wz0, wz1), (wx0, wx1, .36, .386)): box('fr', a[0], a[1], Y + .02, Y + .08, a[2], a[3], fr, .004)
    box('sill', wx0 - .05, wx1 + .05, Y - .16, Y + .03, wz0 - .03, wz0, fr, .006)
    # shelves, with books, records and small things
    sh = mat('shelf', '#5b3820', .5); hues = ['#8c3b2a', '#c98a3a', '#2f5d62', '#e0cfa9', '#47304a', '#6d7f4a', '#a8552f', '#26354a', '#d9b36a', '#7a2f3a']; bm = [mat('b' + h, h, .7) for h in hues]
    for z, x0, x1 in ((.14, -2.0, .72), (.56, -2.0, .72), (-.3, -2.0, .72)):
        box('sh', x0, x1, Y - .24, Y, z - .025, z, sh, .003); x = x0 + .05
        while x < x1 - .1:
            if random.random() < .16: x += random.uniform(.08, .22); continue
            w = random.uniform(.016, .046); h = random.uniform(.17, .29); box('book', x, x + w, Y - .22, Y - .04, z, z + h, random.choice(bm), .002, 0); x += w + .002
    # string lights along the top and down the wall
    bulb = mat('bulb', '#ffd9a0', emit='#ffb45a', power=42); wire = mat('wire', '#1a1410', .8)
    P = [(-1.75 + 2.75 * i / 15, Y - .27, .80 - .055 * math.sin(math.pi * ((i * 1.0 / 15 * 4) % 1)) - .0 * i) for i in range(16)]
    tube('wire', P, .0025, wire)
    for p in P: ball('bulb', .011, (p[0], p[1], p[2] - .02), bulb, 12)
    # the lamp: a brass stem, a linen shade
    brass = mat('brass', '#a9783a', .28, 1); lx, ly = -.56, .36
    lathe('lbase', [(0, 0), (.062, 0), (.064, .006), (.056, .014), (.012, .02), (.008, .03), (.007, .27), (0, .27)], brass, (lx, ly, 0))
    shade = bpy.data.materials.new('shade'); shade.use_nodes = True; nt = shade.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = rgb('#f0d6a8'); b.inputs['Roughness'].default_value = .9; b.inputs['Emission Color'].default_value = rgb('#ff9a3c')
    gr = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); nt.links.new(gr.outputs['Object'], sp.inputs[0]); nt.links.new(sp.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = .15; mr.inputs[3].default_value = 3.4; mr.inputs[4].default_value = 1.1; nt.links.new(mr.outputs[0], b.inputs['Emission Strength'])
    lathe('shade', [(.112, 0), (.082, .15)], shade, (lx, ly, .235)); lathe('rim', [(.113, -.002), (.113, .004)], brass, (lx, ly, .235)); lathe('rim2', [(.083, -.002), (.083, .004)], brass, (lx, ly, .385))
    def light(kind, loc, power, col, size=.05, rot=None):
        l = bpy.data.lights.new(kind, kind); l.energy = power; l.color = rgb(col)[:3]
        if kind == 'AREA': l.size = size
        else: l.shadow_soft_size = size
        o = bpy.data.objects.new(kind, l); sc.collection.objects.link(o); o.location = loc
        if rot: o.rotation_euler = rot
        o.visible_camera = False; return o
    light('POINT', (lx, ly, .29), 5.2, '#ff9a4a', .035)
    light('POINT', (-1.3, 1.5, .9), 16, '#ffa05a', .25); light('POINT', (.3, 1.55, 1.15), 15, '#ffa560', .3)
    # the evening comes in at the window, and a soft one from the front for the table
    light('AREA', ((wx0 + wx1) / 2, Y - .03, .75), 26, '#7fa8dc', .9, (math.radians(-78), 0, 0))
    light('AREA', (.9, -1.0, 1.6), 5, '#ffc796', 1.2, (math.radians(28), math.radians(18), 0)); light('AREA', (-.2, .0, 1.5), 2.4, '#ffb070', 1)
    # plants: a rubber plant behind the lamp, a palm on the floor by the shelves, a snake plant and a trailing one on the sill
    terra, white, dark = mat('terra', '#a9542f', .8), mat('white', '#d9d2c4', .35), mat('ink', '#22343a', .3)
    z = pot(-.80, .50, .07, .12, terra); pass
    palm(-1.25, 1.35, -.25, 17, .95, G2); palm(.62, 1.8, -.55, 15, .8, G3)
    z = pot(-.655, .55, .06, .10, dark); snake(-.655, .55, z, 13, .30, G3)
    lathe('spot', [(0, 0), (.05, 0), (.07, .1), (.064, .1), (0, .09)], white, (1.12, Y - .08, wz0)); [trail(1.12 + random.uniform(-.04, .04), Y - .12, wz0 + .1, random.uniform(.25, .5), G4, 16, random.uniform(-.14, .14)) for _ in range(5)]
    for k in range(12): leaf(.1, .075, G4, (1.12, Y - .08, wz0 + .1), k * 2.4, random.uniform(.3, 1.2), .6, 0, .8)
    lathe('spot2', [(0, 0), (.045, 0), (.06, .09), (.055, .09), (0, .08)], terra, (1.72, Y - .08, wz0)); rubber(1.72, Y - .08, wz0 + .08, .3, 13, G2, .13)
    z = pot(.69, .50, .055, .095, white); rubber(.69, .50, z, .20, 15, G2, .15, (-.02, .0)); rubber(.70, .52, z, .13, 9, G1, .13, (.04, .0))
    lathe('hang', [(0, 0), (.05, .01), (.075, .07), (.07, .07), (0, .06)], terra, (-1.02, 1.55, .62)); [trail(-1.02 + random.uniform(-.06, .06), 1.5, .69, random.uniform(.25, .55), G4, 18, random.uniform(-.16, .16)) for _ in range(7)]
    for k in range(14): leaf(.11, .08, G4, (-1.02, 1.55, .68), k * 2.4, random.uniform(.2, 1.2), .6, 0, .8)
    light('AREA', (.16, -.25, .42), .8, '#ffc08a', .12, (math.radians(38), math.radians(-38), 0))
    # on the table, near enough to be sharp: a mug, two books with a pencil, a candle
    glaze = mat('glaze', '#5f979f', .2, coat=.6); mx, my = .435, .10
    lathe('mug', [(0, .004), (.033, 0), (.037, .004), (.0405, .03), (.041, .088), (.0395, .091), (.0375, .088), (.0365, .02), (0, .014)], glaze, (mx, my, 0), 96); lathe('tea', [(0, .074), (.0372, .074)], mat('tea', '#3b1a08', .08), (mx, my, 0))
    tube('handle', [(mx + .038, my, .074), (mx + .062, my, .078), (mx + .073, my, .05), (mx + .060, my, .022), (mx + .038, my, .024)], .0055, glaze)
    box('bk1', -.60, -.40, -.02, .13, .0005, .024, mat('bk1', '#7c2f25', .55), .002, .10); box('bk1p', -.597, -.405, -.018, .126, .004, .020, mat('pages', '#e2d3b0', .9), 0, .10)
    box('bk2', -.585, -.42, -.01, .12, .0245, .043, mat('bk2', '#27474d', .55), .002, -.06)
    wax = mat('wax', '#f2dfb8', .5, trans=.5); lathe('jar', [(0, 0), (.026, 0), (.027, .003), (.027, .05), (.0255, .05), (.0255, .006), (0, .006)], mat('jar', '#8a5a2c', .1, coat=.5), (-.50, .05, .0435)); lathe('wax', [(0, .03), (.0253, .03)], mat('waxl', '#ffdca0', .5, emit='#ff8a30', power=1.4), (-.50, .05, .0435))
    lathe('flame', [(0, 0), (.0035, .004), (.0042, .009), (.0025, .017), (0, .024)], mat('flame', '#fff0c0', emit='#ffb050', power=60), (-.50, .05, .0765), 16); light('POINT', (-.50, .05, .10), .22, '#ff9a40', .008)

def outside(tree):
    Y = 7
    if not tree:
        sky = bpy.data.materials.new('sky'); sky.use_nodes = True; nt = sky.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); r = nt.nodes.new('ShaderNodeValToRGB'); c = nt.nodes.new('ShaderNodeTexCoord'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange')
        nt.links.new(c.outputs['Object'], s.inputs[0]); nt.links.new(s.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = -3; mr.inputs[2].default_value = 4.5; nt.links.new(mr.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = 1.25
        q = r.color_ramp.elements; q[0].color = rgb('#3a3a52'); q[0].position = .2; q[1].color = rgb('#27406a'); q[1].position = .9
        for p, h in ((.38, '#b0705a'), (.47, '#8d7186'), (.6, '#54719c')): x = q.new(p); x.color = rgb(h)
        obj('sky', [(-6, 0, -6), (16, 0, -6), (16, 0, 8), (-6, 0, 8)], [(0, 1, 2, 3)], sky, loc=(0, 22, 0))
        far = mat('far', '#1d2436', 1, emit='#1f2a44', power=.35); x = -2
        while x < 15: w = random.uniform(.7, 1.9); box('bld', x, x + w, 18, 19, -6, random.uniform(-1.0, .9), far); x += w * random.uniform(.9, 1.2)
        cols = ['#ffb45a', '#ffd08a', '#ff8a4a', '#ffe7c0', '#8fc7ff', '#ff6a5a']; lm = [mat('li' + c, c, emit=c, power=26) for c in cols]
        for _ in range(150): ball('li', random.uniform(.012, .034), (random.uniform(1, 14), random.uniform(15, 17.5), random.uniform(-3.2, .7)), random.choice(lm), 8)
    else:
        bark = mat('bark', '#1c1613', 1); g = leaf_mat('#22331f', '#4b5a2c')
        def branch(p, d, l, r, k):
            q = p + d * l; mid = p + d * l * .5 + Vector((random.uniform(-.06, .06), 0, random.uniform(-.06, .06))) * l; tube('br', [tuple(p), tuple(mid), tuple(q)], r, bark)
            if k == 0:
                for _ in range(7): a = p.lerp(q, random.random()); leaf(random.uniform(.1, .17), .07, g, tuple(a), random.uniform(0, 6.28), random.uniform(-.9, .6), .4)
                return
            for _ in range(3 if k > 1 else 4): nd = (d + Vector((random.uniform(-.8, .8), random.uniform(-.3, .3), random.uniform(-.35, .6)))).normalized(); branch(p.lerp(q, random.uniform(.5, 1)), nd, l * random.uniform(.55, .78), r * .6, k - 1)
        branch(Vector((4.35, 7.5, -2.3)), Vector((-.16, 0, 1)).normalized(), 2.2, .07, 4)


def lamp(kind, loc, power, col, size=.05, rot=None):
    l = bpy.data.lights.new(kind, kind); l.energy = power; l.color = rgb(col)[:3]
    if kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new(kind, l); sc.collection.objects.link(o); o.location = loc; o.visible_camera = False
    if rot: o.rotation_euler = rot
def grad(name, stops, z0, z1, power, loc, w=30, h=12):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); r_ = nt.nodes.new('ShaderNodeValToRGB'); c = nt.nodes.new('ShaderNodeTexCoord'); q = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange')
    nt.links.new(c.outputs['Object'], q.inputs[0]); nt.links.new(q.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = z0; mr.inputs[2].default_value = z1; nt.links.new(mr.outputs[0], r_.inputs[0]); nt.links.new(r_.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = power
    el = r_.color_ramp.elements; el[0].position, el[1].position = stops[0][0], stops[-1][0]; el[0].color, el[1].color = rgb(stops[0][1]), rgb(stops[-1][1])
    for p, h_ in stops[1:-1]: el.new(p).color = rgb(h_)
    obj(name, [(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)], [(0, 1, 2, 3)], m, loc=loc)
def flame(x, y, z, k, m=None):
    lathe('fl', [(0, 0), (.0035 * k, .004 * k), (.0042 * k, .009 * k), (.0025 * k, .017 * k), (0, .026 * k)], m or mat('fl', '#fff0c0', emit='#ffb050', power=50), (x, y, z), 20)
def candle(x, y, z0, h, r_, wax):
    lathe('cn', [(0, 0), (r_ * 1.12, 0), (r_ * 1.04, .004), (r_, h * .5), (r_ * 1.02, h), (r_ * .8, h - .003), (0, h - .006)], wax, (x, y, z0)); flame(x, y, z0 + h, 1); lamp('POINT', (x, y, z0 + h + .03), .25, '#ff9a40', .008)
def stone(a, b_):
    m = mat('stone', a, .85); nt = m.node_tree; b = nt.nodes['Principled BSDF']; no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 9; no.inputs['Detail'].default_value = 10; no.inputs['Roughness'].default_value = .65; co_ = nt.nodes.new('ShaderNodeTexCoord'); inf = nt.nodes.new('ShaderNodeObjectInfo'); ad = nt.nodes.new('ShaderNodeVectorMath'); nt.links.new(co_.outputs['Object'], ad.inputs[0]); nt.links.new(inf.outputs['Location'], ad.inputs[1]); nt.links.new(ad.outputs[0], no.inputs['Vector'])
    rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = rgb(a); rp.color_ramp.elements[1].color = rgb(b_); rp.color_ramp.elements[0].position = .32; rp.color_ramp.elements[1].position = .7; nt.links.new(no.outputs['Fac'], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color']); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = .02; nt.links.new(no.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); return m

def dungeon():
    table(-.55, .62, 7); st = stone('#3a3633', '#857a6c'); Y = 2.0; z = -.8; iron = mat('iron', '#2a2826', .45, .9); wx0, wx1, wz0, wz1 = .98, 1.46, .06, .95
    while z < 1.5:
        h = .17; x = -2.6 + random.uniform(0, .2)
        while x < 2.6:
            w = random.uniform(.2, .42)
            if not (x + w > wx0 and x < wx1 and z + h > wz0 and z < wz1): box('st', x + .006, x + w - .006, Y + random.uniform(-.03, .02), Y + .3, z + .006, z + h - .006, st, .018)
            x += w
        z += h
    box('mortar', -3, wx0, Y + .06, Y + .2, -1, 2, mat('mo', '#1c1917', 1)); box('mortar', wx1, 3, Y + .06, Y + .2, -1, 2, mat('mo', '#1c1917', 1))
    for k in range(5): tube('bar', [(wx0 + .05 + k * .095, Y + .05, wz0 - .05), (wx0 + .05 + k * .095, Y + .05, (wz0 + wz1) / 2), (wx0 + .05 + k * .095, Y + .05, wz1 + .05)], .011, iron)
    grad('night', [(.2, '#1d2c4a'), (.5, '#35548a'), (.9, '#1a2a50')], -1, 2, 1.3, (0, 9, 0)); ball('moon', .24, (4.12, 8.6, 1.5), mat('moon', '#f5efd8', emit='#f2ecd2', power=5), 32)
    fm = mat('torch', '#ffd070', emit='#ff9a30', power=34); fi = mat('torchi', '#fff2c8', emit='#ffdf90', power=70)
    for x in (-1.28, .42):
        tube('tb', [(x, Y - .02, .18), (x, Y - .1, .22), (x, Y - .15, .34)], .018, iron); lathe('cup', [(0, 0), (.035, .01), (.055, .08), (.048, .08), (0, .05)], iron, (x, Y - .15, .33)); flame(x, Y - .15, .39, 11, fm); flame(x + .012, Y - .2, .39, 7, fi); flame(x - .03, Y - .14, .39, 8, fm); flame(x + .035, Y - .13, .39, 7, fm); lamp('POINT', (x, Y - .32, .56), 17, '#ff8a35', .08)
    for cx in (-.82, -.72):
        for k in range(9): bpy.ops.mesh.primitive_torus_add(major_radius=.032, minor_radius=.007, location=(cx, Y - .07, 1.0 - k * .052), rotation=(math.pi / 2, 0, math.pi / 2 * (k % 2))); o = bpy.context.object; o.scale = (.7, 1, 1); o.scale = (.72, 1.0, 1); o.data.materials.append(iron)
    wax = mat('wax', '#e9d9b0', .5, trans=.4); [candle(x, y, 0, h, r_, wax) for x, y, h, r_ in ((-.60, .22, .17, .019), (-.55, .17, .11, .021), (-.645, .15, .07, .022))]
    box('bk1', -.57, -.37, -.06, .10, .0005, .034, mat('bk1', '#4a2b1a', .6), .003, .12); box('bkp', -.566, -.375, -.057, .096, .005, .029, mat('pg', '#cdbb92', .9), 0, .12); box('bk2', -.55, -.40, -.04, .08, .0345, .06, mat('bk2', '#2c3a2c', .6), .003, -.1)
    gold = mat('gold', '#b98a3a', .22, 1); lathe('goblet', [(0, 0), (.032, 0), (.033, .003), (.012, .012), (.007, .03), (.009, .045), (.007, .055), (.02, .066), (.033, .085), (.036, .11), (.034, .135), (.032, .135), (.034, .11), (.03, .088), (0, .072)], gold, (.435, .08, 0), 96); lathe('wine', [(0, .122), (.0325, .122)], mat('wine', '#3a0a10', .05), (.435, .08, 0))
    for x, y, c, k in ((.60, .34, '#58d06a', 1), (.68, .28, '#9a62e0', .8)):
        lathe('btl', [(0, 0), (.036 * k, 0), (.042 * k, .02 * k), (.036 * k, .055 * k), (.013 * k, .075 * k), (.012 * k, .105 * k), (.016 * k, .11 * k), (0, .11 * k)], mat('b' + c, c, .08, emit=c, power=.9, coat=1), (x, y, 0)); lamp('POINT', (x, y - .05, .05), .12, c, .02)
    lamp('AREA', (1.2, 1.9, .6), 9, '#6f97e0', .5, (math.radians(-80), 0, 0)); lamp('AREA', (-.2, -.1, 1.4), 2.2, '#ff9a50', 1); lamp('AREA', (.16, -.25, .42), .5, '#ffb070', .12, (math.radians(38), math.radians(-38), 0))

def beach():
    table(-.55, .62, 9); Y = 2.0
    grad('sky', [(0, '#ffb15e'), (.12, '#ff8f5c'), (.3, '#f0739a'), (.55, '#8d6cc0'), (1, '#3f5fae')], -.3, 7.5, 1.5, (0, 30, 0), 60, 14)
    ball('sun', 1.25, (11.9, 29, 1.7), mat('sun', '#fff0c0', emit='#ffe2a0', power=16), 40)
    sea = mat('sea', '#1f6f86', .12); nt = sea.node_tree; no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 4; cc = nt.nodes.new('ShaderNodeTexCoord'); vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY'; vm.inputs[1].default_value = (.5, 2.5, 1); nt.links.new(cc.outputs['Object'], vm.inputs[0]); nt.links.new(vm.outputs[0], no.inputs['Vector']); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .8; bu.inputs['Distance'].default_value = .25; nt.links.new(no.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs[0], nt.nodes['Principled BSDF'].inputs['Normal'])
    obj('sea', [(-60, 8, -1.1), (60, 8, -1.1), (60, 30, -1.1), (-60, 30, -1.1)], [(0, 1, 2, 3)], sea); obj('sand', [(-30, 1, -.9), (30, 1, -.9), (30, 9, -1.12), (-30, 9, -1.12)], [(0, 1, 2, 3)], mat('sand', '#e0b887', .95)); box('foam', -30, 30, 7.9, 8.5, -1.12, -1.07, mat('foam', '#fff1e0', .8))
    post = mat('post', '#6b4a30', .7)
    for x in (-1.5, 1.62): tube('post', [(x, Y, -1), (x + .02, Y, .2), (x, Y, 1.6)], .055, post)
    straw = mat('straw', '#a98349', .9)
    for k in range(230): x = random.uniform(-2.2, 2.2); z = .80 + random.uniform(-.05, .03); tube('st', [(x, 1.6, z + .5), (x + random.uniform(-.03, .03), 1.57, z + .2), (x + random.uniform(-.06, .06), 1.55, z)], .006, straw)
    bulb = mat('bulb', '#ffd9a0', emit='#ffc47a', power=30); P = [(-1.6 + 3.3 * i / 15, 1.5, .70 - .07 * math.sin(math.pi * ((i / 15 * 3) % 1))) for i in range(16)]; tube('wire', P, .0025, mat('wire', '#1a1410', .8)); [ball('bulb', .012, (p[0], p[1], p[2] - .02), bulb, 12) for p in P]
    for x, y, h, ln in ((-3.3, 6, 3.0, .35), (-4.3, 7.5, 3.6, .2), (4.9, 9.5, 2.9, -.3)):
        tube('tr', [(x, y, -1), (x + ln * .3, y, -1 + h * .5), (x + ln, y, -1 + h)], .07, post); palm(x + ln, y, -1 + h - .05, 15, 1.7, G2)
    surf = mat('surf', '#f3e3c6', .25, coat=.8); v, f = [], []
    for i in range(25):
        t = i / 24; w = .17 * math.sin(math.pi * (t * .93 + .05)) ** .6
        for q in (-1, 0, 1): v.append((q * w, -.02 * (q == 0), t * 1.7))
    f = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(24) for j in range(2)]; obj('surf', v, f, surf, True, (-1.12, 1.55, -.9), (-.1, .08, 0)); box('stripe', -1.1, -1.075, 1.49, 1.5, -.5, .75, mat('str', '#d9583b', .4), 0, 0)
    drink = mat('drink', '#ff8a2a', .08, emit='#ff7a20', power=.35, coat=1); lathe('gls', [(0, 0), (.027, 0), (.029, .004), (.033, .11), (.0325, .118), (0, .118)], drink, (.435, .09, 0), 96); lathe('glt', [(.0335, .10), (.035, .145), (.0343, .145), (.033, .10)], mat('glt', '#ffe9d0', .05, coat=1), (.435, .09, 0), 96); tube('straw2', [(.43, .09, .03), (.45, .09, .14), (.475, .09, .21)], .0035, mat('sw', '#e84a5f', .4))
    lathe('slice', [(0, -.0025), (.027, -.0025), (.027, .0025), (0, .0025)], mat('sl', '#ffb52e', .4), (.402, .075, .145), 32, (math.pi / 2, 0, .3))
    coco = mat('coco', '#5b3a22', .95); ball('coco', .062, (-.55, .22, .06), coco, 32); ball('coco2', .05, (-.655, .17, .05), coco, 32); 
    box('bk1', -.60, -.42, -.05, .08, .0005, .022, mat('bk1', '#e9dcc0', .6), .002, .16); box('bk2', -.58, -.44, -.03, .07, .0225, .038, mat('bk2', '#3f8f96', .55), .002, -.05)
    z = pot(.69, .50, .055, .095, mat('tc', '#c9683a', .8)); palm(.69, .50, z, 13, .26, G2)
    lamp('AREA', (2.2, 2.4, 1.2), 60, '#ffb070', 1.2, (math.radians(-65), math.radians(25), 0)); lamp('AREA', (-1.4, 1.4, 1.4), 14, '#ff9fb0', 1.2, (math.radians(-45), math.radians(-35), 0)); lamp('AREA', (.1, -.5, .9), 2.2, '#ffd0a0', .6, (math.radians(30), 0, 0))

cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
if LAYER == 'wood':
    table(-.75, .75, 8); co.location = (0, 0, 1.35); cam.lens = 35; cam.sensor_width = 36
    sun = bpy.data.lights.new('s', 'AREA'); sun.energy = 24; sun.size = .25; sun.color = rgb('#ffb877')[:3]; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so); so.location = (-.85, .55, .75); so.rotation_euler = (math.radians(-28), math.radians(-42), 0)
    k = bpy.data.lights.new('k', 'AREA'); k.energy = 9; k.size = 1.2; k.color = rgb('#86aee0')[:3]; ko = bpy.data.objects.new('k', k); sc.collection.objects.link(ko); ko.location = (1.3, .6, 1.3); ko.rotation_euler = (math.radians(-20), math.radians(45), 0)
else:
    co.location = (0, -.95, .315); co.rotation_euler = (math.radians(90), 0, 0); cam.lens = 35; cam.sensor_width = 36; cam.shift_y = -.1226
    cam.dof.use_dof = True; cam.dof.focus_distance = .97; cam.dof.aperture_fstop = 1.5; cam.dof.aperture_blades = 0
    if LAYER in ('all', 'mask'): room(); outside(False)
    elif LAYER in ('dungeon', 'beach'): globals()[LAYER]()
    else:
        outside(True); sc.render.film_transparent = True; l = bpy.data.lights.new('m', 'SUN'); l.energy = .5; l.color = rgb('#8fb2e0')[:3]; lo = bpy.data.objects.new('m', l); sc.collection.objects.link(lo); lo.rotation_euler = (.6, .4, 0)
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = rgb('#3a2c24'); wd.node_tree.nodes['Background'].inputs[1].default_value = .12
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA' if LAYER == 'tree' else 'RGB'; sc.render.filepath = OUT
if LAYER == 'mask':
    # where the evening shows through the window, soft as the picture is there: white sky, all else black
    for m in bpy.data.materials:
        nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = 1; v = 1 if m.name == 'sky' or m.name.startswith(('far', 'li')) else 0; e.inputs[0].default_value = (v, v, v, 1)
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0
if LAYER == 'beach': wd.node_tree.nodes['Background'].inputs[0].default_value = rgb('#ffb58a'); wd.node_tree.nodes['Background'].inputs[1].default_value = .35; sc.view_settings.exposure = 0
bpy.ops.render.render(write_still=True)
