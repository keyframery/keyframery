# The Labs guitar, photographed: a studio render of the instrument the overlay plays.
# Geometry comes from src/labs/guitar/geometry.ts (via scripts/guitar-geometry.ts), so the overlay's
# strings, fingers and capo land on these frets. Strings, buttons and the pick are drawn live on top.
#
#   node scripts/guitar-geometry.ts > /tmp/g.json
#   Blender -b -P scripts/guitar-render.py -- --geometry /tmp/g.json --finish spruce --scale 4 --out out.png
#   Blender -b -P scripts/guitar-render.py -- --geometry /tmp/g.json --part button --out button.png
import argparse
import json
import math
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--geometry", required=True)
ap.add_argument("--finish", default="spruce", choices=["spruce", "cedar", "burst", "black"])
ap.add_argument("--part", default="guitar", choices=["guitar", "button"])
ap.add_argument("--scale", type=float, default=2)
ap.add_argument("--samples", type=int, default=128)
ap.add_argument("--out", required=True)
ap.add_argument("--crop", default="")
ap.add_argument("--off", default="")  # lights to leave out, for tests  # "x0,y0,x1,y1" in mm for test crops
args = ap.parse_args(argv)
G = json.load(open(args.geometry))
BODY = {"spruce": "acoustic", "cedar": "classical", "burst": "electric", "black": "electric"}[args.finish]

M = 0.001  # mm to metres


def V(x, y, z=0.0):
    """Stage mm (x right, y down) to Blender metres (y up)."""
    return Vector((x * M, -y * M, z * M))


# ---------------------------------------------------------------- scene
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for block in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
    for item in list(block):
        block.remove(item)
scene = bpy.context.scene
col = scene.collection


def link(ob):
    col.objects.link(ob)
    return ob


# ---------------------------------------------------------------- shapes
def catmull(points, closed=True, step=0.8):
    """Smooth a polygon of control points (mm) into a dense outline."""
    pts = [Vector((x, y)) for x, y in points]
    n = len(pts)
    out = []
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        seg = max(2, int((p2 - p1).length / step))
        for k in range(seg):
            t = k / seg
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    return [(v.x, v.y) for v in out]


def circle(cx, cy, r, n=None):
    n = n or max(48, int(2 * math.pi * r / 0.6))
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def rrect(x0, y0, x1, y1, r):
    pts = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for k in range(10):
            a = math.radians(a0 + 90 * k / 9)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def mirror(half):
    """A symmetric outline from (x, half width) pairs, neck end first."""
    top = [(x, -h) for x, h in half]
    bottom = [(x, h) for x, h in reversed(half) if h > 0]
    return top + bottom


def shape(name, loops, z0, z1, mat, bevel=0.0):
    """Filled 2D outline(s) extruded from z0 to z1 (mm); inner loops are holes."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    # the bevel rounds the edge outward and adds to both caps: keep the top exactly at z1
    bevel = min(bevel, (z1 - z0) / 2)
    cu.extrude = max(0.0, (z1 - z0) / 2 - bevel) * M
    cu.bevel_depth = bevel * M
    cu.bevel_resolution = 4
    cu.offset = 0
    for loop in loops:
        sp = cu.splines.new("POLY")
        sp.points.add(len(loop) - 1)
        for i, (x, y) in enumerate(loop):
            sp.points[i].co = (x * M, -y * M, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    ob.location.z = (z0 + z1) / 2 * M
    ob.data.materials.append(mat)
    return link(ob)


def cylinder(name, a, b, r, mat, verts=32):
    """A rod from point a to point b (mm, 3D)."""
    va, vb = V(*a), V(*b)
    d = vb - va
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r * M, depth=d.length, location=(va + vb) / 2)
    ob = bpy.context.active_object
    ob.name = name
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


def disc(name, x, y, r, z0, z1, mat):
    return shape(name, [circle(x, y, r)], z0, z1, mat)


# ---------------------------------------------------------------- materials
def nodes_for(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    return mat, nt, bsdf


def solid(name, color, rough=0.4, metal=0.0, coat=0.0, coat_rough=0.04, spec=0.5):
    mat, nt, b = nodes_for(name)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = coat_rough
    return mat


def hexc(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


def wood(name, light, dark, lines=700.0, length=3.0, contrast=0.5, rough=0.35, coat=0.8, pores=0.0, streak=None, **_):
    """Lengthwise grain (along stage x): noise stretched along the board into irregular lines,
    over a broader streak of colour, under lacquer."""
    mat, nt, b = nodes_for(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")

    def stretched(sx, sy, detail, rough_):
        mp = N.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (sx, sy, sx)
        L.new(tc.outputs["Object"], mp.inputs["Vector"])
        nz = N.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 1.0
        nz.inputs["Detail"].default_value = detail
        nz.inputs["Roughness"].default_value = rough_
        L.new(mp.outputs["Vector"], nz.inputs["Vector"])
        return nz

    fine = stretched(length, lines, 6, 0.55)
    broad = stretched(length * 0.4, lines * 0.08, 3, 0.5)
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.5 - contrast * 0.25
    cr.elements[0].color = (*dark, 1)
    cr.elements[1].position = 0.5 + contrast * 0.25
    cr.elements[1].color = (*light, 1)
    L.new(fine.outputs["Fac"], ramp.inputs["Fac"])
    tint = N.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.blend_type = "MULTIPLY"
    tint.inputs["Factor"].default_value = 0.35
    L.new(ramp.outputs["Color"], tint.inputs["A"])
    sr = N.new("ShaderNodeValToRGB")
    sr.color_ramp.elements[0].color = (*(streak or dark), 1)
    sr.color_ramp.elements[1].color = (1, 1, 1, 1)
    L.new(broad.outputs["Fac"], sr.inputs["Fac"])
    L.new(sr.outputs["Color"], tint.inputs["B"])
    L.new(tint.outputs["Result"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.04
    b.inputs["Specular IOR Level"].default_value = 0.4
    if pores:
        bump = N.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = pores
        bump.inputs["Distance"].default_value = 0.0003
        L.new(fine.outputs["Fac"], bump.inputs["Height"])
        L.new(bump.outputs["Normal"], b.inputs["Normal"])
    return mat


def sunburst(name, center, inner, outer, edge):
    """A radial burst over the electric's top, darkest at the rim, under deep lacquer."""
    mat, nt, b = nodes_for(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (-0.6 * 4.4, 0, 0)
    mp.inputs["Scale"].default_value = (4.4, 5.6, 1)
    L.new(tc.outputs["Object"], mp.inputs["Vector"])
    grad = N.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    L.new(mp.outputs["Vector"], grad.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (*edge, 1)
    cr.elements[1].position = 0.22
    cr.elements[1].color = (*outer, 1)
    e = cr.elements.new(0.5)
    e.color = (*inner, 1)
    e = cr.elements.new(0.85)
    e.color = (*center, 1)
    L.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    # flame figure: stretched noise across the grain
    noise = N.new("ShaderNodeTexWave")
    noise.wave_type = "BANDS"
    noise.bands_direction = "X"
    noise.inputs["Scale"].default_value = 160
    noise.inputs["Distortion"].default_value = 9
    noise.inputs["Detail"].default_value = 3
    L.new(tc.outputs["Object"], noise.inputs["Vector"])
    mix = N.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 0.18
    L.new(ramp.outputs["Color"], mix.inputs["A"])
    L.new(noise.outputs["Color"], mix.inputs["B"])
    L.new(mix.outputs["Result"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.25
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    return mat


def tortoise(name):
    mat, nt, b = nodes_for(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    noise = N.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 160
    noise.inputs["Detail"].default_value = 10
    noise.inputs["Roughness"].default_value = 0.68
    noise.inputs["Distortion"].default_value = 0.6
    L.new(tc.outputs["Object"], noise.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.46
    cr.elements[0].color = (*hexc("#0b0503"), 1)
    cr.elements[1].position = 0.74
    cr.elements[1].color = (*hexc("#8a4a1c"), 1)
    e = cr.elements.new(0.6)
    e.color = (*hexc("#2e1206"), 1)
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.18
    b.inputs["Coat Weight"].default_value = 0.6
    return mat


def pearl(name, base="#eef0ec"):
    mat, nt, b = nodes_for(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    noise = N.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 900
    noise.inputs["Detail"].default_value = 4
    L.new(tc.outputs["Object"], noise.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].color = (*hexc(base), 1)
    cr.elements[1].color = (*hexc("#c9d7dc"), 1)
    e = cr.elements.new(0.5)
    e.color = (*hexc("#e6dbe6"), 1)
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.12
    b.inputs["Coat Weight"].default_value = 0.5
    b.inputs["Thin Film Thickness"].default_value = 420
    return mat


def abalone(name):
    mat, nt, b = nodes_for(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    noise = N.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 260
    noise.inputs["Detail"].default_value = 6
    noise.inputs["Distortion"].default_value = 2
    L.new(tc.outputs["Object"], noise.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].color = (*hexc("#0d2f33"), 1)
    cr.elements[1].color = (*hexc("#7fcfb4"), 1)
    for pos, c in ((0.3, "#1d5a66"), (0.5, "#2f7f8f"), (0.68, "#4a9a6a"), (0.85, "#b9c46e")):
        e = cr.elements.new(pos)
        e.color = (*hexc(c), 1)
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.15
    b.inputs["Coat Weight"].default_value = 0.7
    b.inputs["Thin Film Thickness"].default_value = 520
    return mat


def mosaic(name):
    """A classical rosette's tile band: a fine checker of woods."""
    mat, nt, b = nodes_for(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    ch = N.new("ShaderNodeTexChecker")
    ch.inputs["Scale"].default_value = 420
    ch.inputs["Color1"].default_value = (*hexc("#3b1d0c"), 1)
    ch.inputs["Color2"].default_value = (*hexc("#caa46a"), 1)
    L.new(tc.outputs["Object"], ch.inputs["Vector"])
    L.new(ch.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.8
    return mat


NICKEL = solid("nickel", hexc("#d9dad6"), rough=0.16, metal=1.0)
CHROME = solid("chrome", hexc("#e8e9ec"), rough=0.08, metal=1.0)
SATIN = solid("satin", hexc("#c9cbce"), rough=0.3, metal=1.0)
BONE = solid("bone", hexc("#efe6d2"), rough=0.32, spec=0.45, coat=0.2)
IVOROID = solid("ivoroid", hexc("#eadfc6"), rough=0.3, coat=0.5)
BLACK_PURF = solid("purfling", hexc("#141110"), rough=0.3, coat=0.5)
EBONY = wood("ebony", hexc("#2b2522"), hexc("#0c0a09"), lines=520, length=2.0, contrast=0.6, rough=0.34, coat=0.2, pores=0.08)
ROSEWOOD = wood("rosewood", hexc("#4e2e1c"), hexc("#1c0e07"), lines=380, length=1.8, contrast=0.6, rough=0.44, coat=0.1, pores=0.12, streak=hexc("#3e2012"))
HEAD_VENEER = wood("veneer", hexc("#43271a"), hexc("#140a06"), lines=320, length=1.6, contrast=0.65, rough=0.3, coat=0.9, streak=hexc("#34190d"))
INSIDE = wood("inside", hexc("#5a3c22"), hexc("#2e1d0e"), lines=200, length=2, contrast=0.35, rough=0.8, coat=0.0)
PEARL = pearl("pearl")
ABALONE = abalone("abalone")
TORTOISE = tortoise("tortoise")
PIN = solid("pin", hexc("#151210"), rough=0.25, coat=0.6)
POLE = solid("pole", hexc("#c9cacc"), rough=0.12, metal=1.0)
PICKUP = solid("pickup", hexc("#121212"), rough=0.35, coat=0.3)
KNOB = solid("knob", hexc("#c6a04e"), rough=0.2, metal=0.9)

TOPS = {
    "spruce": lambda: wood("spruce", hexc("#e9cb94"), hexc("#c99f66"), lines=1150, length=3.0, contrast=0.22, rough=0.3, coat=0.95, pores=0.01, streak=hexc("#d8ad72")),
    "cedar": lambda: wood("cedar", hexc("#c27e48"), hexc("#8a4d26"), lines=900, length=3.0, contrast=0.32, rough=0.3, coat=0.95, pores=0.01, streak=hexc("#a45e30")),
    "burst": lambda: sunburst("burst", hexc("#f2b347"), hexc("#d27a1f"), hexc("#7a2c0c"), hexc("#1a0904")),
    "black": lambda: solid("black", hexc("#0a0a0b"), rough=0.2, coat=1.0, coat_rough=0.015),
}


# ---------------------------------------------------------------- the button sprite (rendered alone)
def button_only():
    # A tuner's oval button, face on: a flattened chrome ellipsoid. The overlay turns it by squeezing it across.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1 * M, location=(0, 0, 0))
    ob = bpy.context.active_object
    ob.name = "button"
    ob.scale = (8.6, 12.6, 3.0)
    ob.data.materials.append(CHROME)
    bpy.ops.object.shade_smooth()
    cam_frame(-14, -14, 14, 14)


# ---------------------------------------------------------------- the guitar
def board_outline(end):
    a, s = G["boardHalf"]["at0"], G["boardHalf"]["slope"]
    h0, h1 = a, a + s * end
    return [(-1.5, -h0), (end, -h1), (end, h1), (-1.5, h0)]


def headstock_outline():
    half = [(0, 20.9), (-6, 21.3), (-15, 24.8), (-27, 31), (-46, 35.4), (-80, 37.6), (-120, 38.9), (-150, 39.8), (-161, 39.9), (-166, 36.5), (-168.5, 26), (-169, 10), (-169, 0)]
    return catmull(mirror(half), step=0.6)


def acoustic_outline():
    # Dreadnought proportions: upper bout widest about 30% down the body, waist at 45%, lower bout at 75%, a round tail.
    half = [(352, 0), (353, 24), (357, 46), (364, 66), (375, 86), (390, 104), (410, 120), (434, 132), (462, 141), (492, 146), (520, 147),
            (546, 144), (568, 139), (588, 136), (606, 137), (626, 142), (650, 152), (676, 166), (702, 180), (728, 191), (752, 197),
            (774, 199), (796, 197), (818, 189), (838, 175), (854, 154), (866, 126), (873, 92), (876, 50), (877, 0)]
    return catmull(mirror(half))


def electric_outline():
    # An offset double cutaway: the bass horn (bottom, low E side) reaches further toward the neck than the treble horn.
    pts = [(418, -28), (424, -50), (428, -70), (423, -89), (410, -104), (394, -115), (382, -126), (380, -137), (388, -146), (406, -152), (434, -155), (470, -153), (508, -145), (546, -135), (582, -132), (618, -138), (656, -148), (694, -155), (730, -157), (764, -152), (794, -140), (820, -120), (840, -94), (853, -64), (860, -32), (862, 0), (860, 32), (853, 64), (840, 94), (820, 120), (794, 140), (764, 152), (730, 157), (694, 155), (656, 148), (618, 138), (582, 132), (546, 134), (508, 143), (470, 151), (430, 155), (392, 153), (360, 146), (340, 135), (334, 122), (342, 109), (360, 98), (381, 86), (398, 70), (410, 51), (416, 28)]
    return catmull(pts)


def offset(loop, d):
    """Move an outline inward by d mm (positive d = inward for a clockwise-in-stage loop)."""
    n = len(loop)
    out = []
    for i in range(n):
        p0, p1, p2 = Vector(loop[i - 1]), Vector(loop[i]), Vector(loop[(i + 1) % n])
        t = (p2 - p0).normalized()
        nrm = Vector((-t.y, t.x))
        out.append(tuple(p1 + nrm * d))
    return out


def area(loop):
    return 0.5 * sum(loop[i][0] * loop[(i + 1) % len(loop)][1] - loop[(i + 1) % len(loop)][0] * loop[i][1] for i in range(len(loop)))


def inset(loop, d):
    """Inset regardless of winding."""
    s = 1 if area(loop) > 0 else -1
    return offset(loop, d * s)


def guitar():
    body_loop = acoustic_outline() if BODY != "electric" else electric_outline()
    top_mat = TOPS[args.finish]()
    hole = SOUNDHOLE = G["soundhole"]
    sx, sr = hole["x"], hole["r"]

    # Body: top with the soundhole cut, the inside of the back seen through it, binding round the edge.
    if BODY == "electric":
        shape("top", [body_loop], -45, 0, top_mat, bevel=2.2)
    else:
        shape("top", [body_loop, circle(sx, 0, sr)], -3, 0, top_mat, bevel=0.6)
        # a hollow box: sides as a ring, the back's inside face 100 mm down, lit only through the soundhole
        shape("sides", [body_loop, inset(body_loop, 3)], -100, -3, wood("sides", hexc("#5a3420"), hexc("#2a160b"), lines=300), bevel=0)
        shape("back", [body_loop], -103, -100, INSIDE)
        # binding: a cream edge with a black purfling line just inside it
        shape("binding", [body_loop, inset(body_loop, 2.2)], -2.9, 0.15, IVOROID)
        shape("purfling", [inset(body_loop, 2.2), inset(body_loop, 3.0)], -2.9, 0.12, BLACK_PURF)
        # rosette
        if BODY == "classical":
            rings = [(sr + 3, sr + 4.2, BLACK_PURF), (sr + 4.2, sr + 5.4, IVOROID), (sr + 5.4, sr + 13, mosaic("mosaic")),
                     (sr + 13, sr + 14.2, IVOROID), (sr + 14.2, sr + 15.4, BLACK_PURF)]
        else:
            rings = [(sr + 2.5, sr + 3.6, BLACK_PURF), (sr + 3.6, sr + 4.6, IVOROID), (sr + 6.2, sr + 10.6, ABALONE),
                     (sr + 10.6, sr + 11.6, BLACK_PURF), (sr + 13.2, sr + 14.2, IVOROID), (sr + 14.2, sr + 15.2, BLACK_PURF)]
        for i, (r0, r1, mat) in enumerate(rings):
            shape(f"ring{i}", [circle(sx, 0, r1), circle(sx, 0, r0)], -1, 0.08, mat)

    # Pickguard (steel-string acoustic only), on the high-E side by the soundhole.
    if BODY == "acoustic":
        g = [(473.3, -59.6), (479.7, -62.6), (486.4, -64.9), (493.3, -66.5), (500.3, -67.3), (507.4, -67.5), (514.4, -66.8), (521.3, -65.5), (528.1, -63.4), (534.6, -60.7), (540.8, -57.2), (546.6, -53.2), (551.9, -48.6), (556.7, -43.4), (561.0, -37.7), (564.6, -31.7), (567.6, -25.3), (569.9, -18.6), (584, -34), (602, -54), (614, -80), (614, -104), (601, -120), (577, -127), (547, -122), (518, -109), (496, -92), (482, -78), (475, -67)]
        shape("pickguard", [catmull(g)], 0, 0.6, TORTOISE, bevel=0.3)

    # Bridge and saddle, and what holds the strings behind it.
    sad = G["SCALE"]
    if BODY == "acoustic":
        b = [(630, -60), (633, -72), (642, -77), (660, -77), (669, -72), (672, -55), (673, -30), (679, 0), (673, 30), (672, 55), (669, 72),
             (660, 77), (642, 77), (633, 72), (630, 60), (628, 30), (627, 0), (628, -30)]
        shape("bridge", [catmull(b)], 0, 8, ROSEWOOD, bevel=1.2)
        shape("saddle", [rrect(sad - 1.6, -36, sad + 1.6, 36, 1.5)], 6, 12.5, BONE, bevel=0.5)
        for y in G["stringsAtSaddle"]:
            disc(f"pin{y:.0f}", G["pinX"], y, 2.7, 6, 11.5, PIN)
            disc(f"pindot{y:.0f}", G["pinX"], y, 1.0, 11.5, 11.7, ABALONE)
    elif BODY == "classical":
        shape("bridge", [rrect(628, -92, 676, 92, 4)], 0, 7, ROSEWOOD, bevel=1.0)
        shape("tieblock", [rrect(653, -40, 675, 40, 2)], 7, 10, ROSEWOOD, bevel=0.8)
        shape("tile", [rrect(656, -38, 672, 38, 1.5)], 10, 10.3, mosaic("tile"))
        shape("saddle", [rrect(sad - 1.5, -38, sad + 1.5, 38, 1.4)], 6, 12, BONE, bevel=0.5)
    else:
        # two humbuckers, a tune-o-matic bridge and a stop tailpiece
        for i, px_ in enumerate((540, 612)):
            shape(f"ring{i}", [rrect(px_ - 24, -46, px_ + 24, 46, 6)], 0, 3, PICKUP, bevel=0.8)
            shape(f"pickup{i}", [rrect(px_ - 18, -36, px_ + 18, 36, 3)], 3, 9, PICKUP, bevel=1.4)
            for y in G["stringsAtSaddle"]:
                for dx in (-9, 9):
                    disc(f"pole{i}{dx}{y:.0f}", px_ + dx, y * 0.98, 2.2, 9, 9.6, POLE)
        shape("tom", [rrect(sad - 5, -42, sad + 5, 42, 4.5)], 6, 14, SATIN, bevel=4.0)
        for y in G["stringsAtSaddle"]:
            shape(f"sad{y:.0f}", [rrect(sad - 3, y - 2.6, sad + 3, y + 2.6, 2.4)], 13, 15.5, SATIN, bevel=1.2)
        shape("tail", [rrect(684, -44, 696, 44, 5.5)], 4, 13, SATIN, bevel=4.5)
        for i, (kx, ky) in enumerate(((712, 92), (752, 104), (716, 134))):
            shape(f"knob{i}", [circle(kx, ky, 11)], 0, 16, PICKUP, bevel=3.0)

    # Neck: fretboard, nickel frets, pearl dots, bone nut.
    end = G["boardEnd"][BODY]
    board_mat = EBONY if args.finish == "black" else ROSEWOOD
    shape("board", [board_outline(end)], 4, 9, board_mat, bevel=0.3)
    if BODY == "electric":
        shape("binding_b", [board_outline(end), inset(board_outline(end), 1.4)], 4, 9.05, IVOROID)
    half = lambda x: G["boardHalf"]["at0"] + G["boardHalf"]["slope"] * x
    for i, x in enumerate(G["frets"][BODY]):
        h = half(x) - 0.4
        cylinder(f"fret{i}", (x, -h, 9.0), (x, h, 9.0), 1.25, NICKEL, verts=24)
    if BODY != "classical":
        for i, x in enumerate(G["inlays"]):
            if x < end:
                disc(f"dot{i}", x, 0, 3.1, 8.8, 9.12, PEARL)
        disc("dot12a", G["inlay12"], -11, 3.1, 8.8, 9.12, PEARL)
        disc("dot12b", G["inlay12"], 11, 3.1, 8.8, 9.12, PEARL)
    shape("nut", [rrect(-5.2, -half(0) - 0.3, 0, half(0) + 0.3, 0.8)], 4, 11, BONE, bevel=0.5)

    # Headstock with tuner posts; the buttons are drawn live so they can turn.
    head = headstock_outline()
    shape("head", [head], -2, 4, HEAD_VENEER, bevel=0.8)
    for s, p in enumerate(G["posts"], start=1):
        x, y = p["x"], p["y"]
        side = -1 if y < 0 else 1
        shape(f"bush{s}", [circle(x, y, 5.2)], 4, 5.8, NICKEL, bevel=0.8)
        shape(f"post{s}", [circle(x, y, 1.0)], 5.6, 17, NICKEL, bevel=2.0)
        edge = 38.0
        # the shaft out to the button
        cylinder(f"shaft{s}", (x, side * edge, -1), (x, side * (G["buttonY"] - 12), -1), 2.0, NICKEL, verts=20)

    # A surface to catch the shadow (transparent in the image).
    bpy.ops.mesh.primitive_plane_add(size=4, location=(0.3, 0, -0.101))
    ground = bpy.context.active_object
    ground.is_shadow_catcher = True
    f = G["frameMm"]
    cam_frame(f["x0"], f["y0"], f["x1"], f["y1"])


# ---------------------------------------------------------------- camera, light, render
def cam_frame(x0, y0, x1, y1):
    if args.crop:
        x0, y0, x1, y1 = (float(v) for v in args.crop.split(","))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    link(cam)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = (x1 - x0) * M
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.clip_end = 10
    cam.location = V((x0 + x1) / 2, (y0 + y1) / 2, 2000)
    scene.camera = cam
    w = (x1 - x0) * G["K"] * args.scale
    h = (y1 - y0) * G["K"] * args.scale
    scene.render.resolution_x = round(w)
    scene.render.resolution_y = round(h)
    scene.render.resolution_percentage = 100


def lights():
    # Key: a large softbox up and to the left of the headstock end, raking across the top.
    key = bpy.data.objects.new("key", bpy.data.lights.new("key", "AREA"))
    key.data.shape = "RECTANGLE"
    key.data.size = 1.6
    key.data.size_y = 0.7
    key.data.energy = 46
    key.location = V(-420, -760, 620)
    key.rotation_euler = (V(320, 0, 0) - key.location).to_track_quat("-Z", "Y").to_euler()
    link(key)
    # Rim: a thin card low on the right, to draw the edges of the frets, binding and bridge.
    rim = bpy.data.objects.new("rim", bpy.data.lights.new("rim", "AREA"))
    rim.data.shape = "RECTANGLE"
    rim.data.size = 1.8
    rim.data.size_y = 0.2
    rim.data.energy = 14
    rim.location = V(900, 700, 260)
    rim.rotation_euler = (V(300, 0, 0) - rim.location).to_track_quat("-Z", "Y").to_euler()
    link(rim)
    # A little light inside the box, so the soundhole shows the back's wood falling into shadow, not a flat black disc.
    inside = bpy.data.objects.new("inside", bpy.data.lights.new("inside", "POINT"))
    inside.data.energy = 0.05
    inside.data.shadow_soft_size = 0.04
    inside.location = V(G["soundhole"]["x"] + 60, 30, -60)
    if BODY != "electric" and args.part == "guitar":
        link(inside)
    metal = bpy.data.collections.new("metal")
    scene.collection.children.link(metal)
    for ob in scene.objects:
        if ob.type in ("MESH", "CURVE") and ob.name.startswith(("fret", "post", "bush", "pole", "shaft")):
            metal.objects.link(ob)
    top = bpy.data.objects.new("top-light", bpy.data.lights.new("top-light", "AREA"))
    top.data.shape = "RECTANGLE"
    top.data.size = 3.0
    top.data.size_y = 0.5
    top.data.energy = 40
    top.location = V(300, 0, 1500)
    link(top)
    top.light_linking.receiver_collection = metal
    # the key, fill and rim light everything else: on round frets a near softbox draws a wavy highlight
    rest = bpy.data.collections.new("rest")
    scene.collection.children.link(rest)
    for ob in scene.objects:
        if ob.type in ("MESH", "CURVE") and ob.name not in metal.objects:
            rest.objects.link(ob)
    for name in ("key", "rim"):
        scene.objects[name].light_linking.receiver_collection = rest
    world = bpy.data.worlds.new("w") if not scene.world else scene.world
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.034, 0.034, 0.036, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0


def render():
    for name in filter(None, args.off.split(",")):
        if name in scene.objects:
            bpy.data.objects.remove(scene.objects[name], do_unlink=True)
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        scene.cycles.device = "GPU"
    except Exception as e:  # noqa
        print("GPU unavailable, CPU render:", e)
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = args.out
    bpy.ops.render.render(write_still=True)


def button_studio():
    # Chrome mirrors its surroundings: under the black studio half the button vanishes. Give it a sky
    # that is bright overhead and falls to grey at the horizon, so the whole oval reads as polished metal.
    nt = bpy.context.scene.world.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.05, 0.05, 0.055, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (0.75, 0.75, 0.78, 1)
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    CHROME.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.16


if args.part == "button":
    button_only()
else:
    guitar()
lights()
if args.part == "button":
    button_studio()
render()
print("rendered", args.out, scene.render.resolution_x, scene.render.resolution_y)
