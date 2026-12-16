"""Direction D: the Thread Table diorama, built and rendered entirely from code with Blender's Python module.
Usage: python thread_table.py <output.png> [scale_percent] [samples]"""
import sys, math
import bpy
from mathutils import Vector

out = sys.argv[1]
scale = int(sys.argv[2]) if len(sys.argv) > 2 else 100
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 96

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def mat(name, color, rough=0.5, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m

felt = mat("felt", (0.02, 0.09, 0.07), 1.0)
wood = mat("wood", (0.16, 0.07, 0.03), 0.45)
brass = mat("brass", (0.83, 0.58, 0.22), 0.28, 1.0)
paper = mat("paper", (0.9, 0.84, 0.7), 0.9)
paper_lit = mat("paper_lit", (0.9, 0.84, 0.7), 0.9, emit=(1.0, 0.72, 0.3), strength=2.0)
thread_lit = mat("thread_lit", (1.0, 0.6, 0.1), 0.6, emit=(1.0, 0.45, 0.06), strength=3.2)
thread_dim = mat("thread_dim", (0.32, 0.3, 0.26), 0.9)
red = mat("red", (0.75, 0.1, 0.05), 0.6)
floor_m = mat("floor", (0.03, 0.02, 0.02), 0.7)

def add(obj, material):
    obj.data.materials.append(material)
    return obj

def cyl(r, h, loc, material, verts=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=verts)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    return add(o, material)

# table, rim, floor
cyl(5.2, 0.3, (0, 0, -0.15), felt, 128)
bpy.ops.mesh.primitive_torus_add(major_radius=5.3, minor_radius=0.22, location=(0, 0, -0.05), major_segments=128, minor_segments=24)
add(bpy.context.object, wood); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_torus_add(major_radius=5.56, minor_radius=0.05, location=(0, 0, 0.02), major_segments=128, minor_segments=12)
add(bpy.context.object, brass); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.6))
add(bpy.context.object, floor_m)

# gentle felt hills, so that thread over a ridge is physically longer
for (x, y, r, h) in [(0.5, 0.2, 1.3, 0.55), (-2.6, 1.9, 1.0, 0.35), (2.9, -1.6, 1.1, 0.4)]:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, -0.02), segments=48, ring_count=24)
    o = bpy.context.object; o.scale = (r, r, h); bpy.ops.object.shade_smooth(); add(o, felt)

def to_table(x, y):
    return ((x - 500) / 1000 * 8.4, (380 - y) / 760 * 6.4)

depot = (500, 650)
stops = [(300, 570), (150, 430), (235, 250), (420, 140), (630, 110), (830, 215), (865, 430), (705, 555)]
key = (560, 350)

def peg(x, y, lit):
    tx, ty = to_table(x, y)
    cyl(0.07, 0.62, (tx, ty, 0.31), brass, 24)
    cyl(0.13, 0.05, (tx, ty, 0.025), brass, 24)
    bpy.ops.mesh.primitive_cube_add(size=0.3, location=(tx, ty, 0.77))
    add(bpy.context.object, paper_lit if lit else paper)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.27, depth=0.2, location=(tx, ty, 1.02), rotation=(0, 0, math.pi / 4))
    add(bpy.context.object, red if lit else paper)
    return Vector((tx, ty, 0.42))

pegs = [peg(x, y, i < 4) for i, (x, y) in enumerate(stops)]

# key account: a brass ball on a taller peg
kx, ky = to_table(*key)
cyl(0.07, 1.0, (kx, ky, 0.9), brass, 24)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, location=(kx, ky, 1.5)); add(bpy.context.object, brass); bpy.ops.object.shade_smooth()

# spool at the depot
dx, dy = to_table(*depot)
cyl(0.42, 0.06, (dx, dy, 0.05), brass); cyl(0.42, 0.06, (dx, dy, 0.6), brass)
cyl(0.28, 0.5, (dx, dy, 0.32), thread_lit); cyl(0.06, 0.8, (dx, dy, 0.4), brass, 24)
dpt = Vector((dx, dy, 0.42))

def thread(points, material, depth):
    cu = bpy.data.curves.new("thread", "CURVE"); cu.dimensions = "3D"
    sp = cu.splines.new("POLY"); sp.points.add(len(points) - 1)
    for p, v in zip(sp.points, points):
        p.co = (v.x, v.y, v.z, 1)
    cu.bevel_depth = depth; cu.bevel_resolution = 6
    o = bpy.data.objects.new("thread", cu); scene.collection.objects.link(o)
    o.data.materials.append(material)

thread([dpt] + pegs[:4], thread_lit, 0.03)
thread(pegs[3:] + [dpt], thread_dim, 0.014)

# lights: a warm desk lamp, a cool fill, and a dark room
def area(loc, energy, color, size, target=(0, 0, 0)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.object; l.data.energy = energy; l.data.color = color; l.data.size = size
    l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

area((-5, -4, 8), 1100, (1.0, 0.78, 0.5), 5)
area((7, 5, 4), 380, (0.45, 0.6, 1.0), 6)
world = bpy.data.worlds.new("w"); world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.01, 0.012, 0.03, 1)
scene.world = world

# camera with a shallow depth of field for a miniature look
bpy.ops.object.camera_add(location=(0.4, -12.6, 6.4))
cam = bpy.context.object
cam.rotation_euler = (Vector((0, -0.4, 0.2)) - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = 50
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector((-1.5, -0.6, 0.4)) - cam.location).length
cam.data.dof.aperture_fstop = 2.0
scene.camera = cam

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.render.resolution_x = 1600; scene.render.resolution_y = 1000
scene.render.resolution_percentage = scale
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
