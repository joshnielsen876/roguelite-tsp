import bpy
import sys
import os
import math
import random
import argparse
import warnings
from math import pi, sin, cos, sqrt, exp
from mathutils import Vector

warnings.filterwarnings("ignore", category=DeprecationWarning)

# ---------------------------------------------------------------------------
# NILDA VOSS
# A procedural, mid-century advertising figurine.
# ---------------------------------------------------------------------------

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument("--out", default="/tmp/voss")
parser.add_argument("--mode", choices=("preview", "final"), default="preview")
args, _ = parser.parse_known_args(argv)
os.makedirs(args.out, exist_ok=True)

preview = args.mode == "preview"
resolution = 540 if preview else 1080
samples = 16 if preview else 40
frames = (1, 36, 72) if preview else range(1, 73)

random.seed(1962)

# ---------------------------------------------------------------------------
# Scene
# ---------------------------------------------------------------------------

scene = bpy.context.scene
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)

def optional(owner, property_name, value):
    try:
        if hasattr(owner, property_name):
            setattr(owner, property_name, value)
    except (AttributeError, RuntimeError, ValueError, TypeError):
        pass

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
scene.cycles.max_bounces = 2
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 1
scene.cycles.transmission_bounces = 0
scene.cycles.transparent_max_bounces = 2
optional(scene.cycles, "use_denoising", True)
optional(scene.cycles, "denoiser", "OPENIMAGEDENOISE")
optional(scene.cycles, "use_adaptive_sampling", True)
optional(scene.cycles, "adaptive_threshold", 0.035 if preview else 0.021)
optional(scene.cycles, "adaptive_min_samples", 5 if preview else 9)
optional(scene.cycles, "sample_clamp_indirect", 2.0)
optional(scene.cycles, "use_light_tree", True)
optional(scene.render, "use_persistent_data", True)

try:
    optional(scene.view_layers[0].cycles, "use_denoising", True)
except Exception:
    pass

scene.render.threads_mode = "FIXED"
scene.render.threads = 4
scene.render.resolution_x = resolution
scene.render.resolution_y = resolution
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.compression = 15
scene.render.film_transparent = False
scene.render.fps = 24
scene.render.fps_base = 1.0
scene.frame_start = 1
scene.frame_end = 72

try:
    scene.view_settings.view_transform = "Standard"
except Exception:
    pass
scene.view_settings.exposure = 0.0
scene.view_settings.gamma = 1.0

world = bpy.data.worlds.new("Warm white illustration board")
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputWorld")
fill = nt.nodes.new("ShaderNodeBackground")
fill.inputs["Color"].default_value = (0.63, 0.72, 0.94, 1)
fill.inputs["Strength"].default_value = 0.32
paper = nt.nodes.new("ShaderNodeBackground")
paper.inputs["Color"].default_value = (1.0, 0.995, 0.981, 1)
paper.inputs["Strength"].default_value = 1.025
path = nt.nodes.new("ShaderNodeLightPath")
mix = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
nt.links.new(fill.outputs[0], mix.inputs[1])
nt.links.new(paper.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], out.inputs["Surface"])

# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------

def linear_component(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def color(s):
    s = s.lstrip("#")
    return tuple(linear_component(int(s[i:i+2], 16)) for i in (0, 2, 4)) + (1.0,)

def paint(name, hex_color, rough=0.5, metallic=0, emission=0.08, spec=0.25):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    c = color(hex_color)
    bs.inputs["Base Color"].default_value = c
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Emission Color"].default_value = c
    bs.inputs["Emission Strength"].default_value = emission
    if bs.inputs.get("Specular IOR Level") is not None:
        bs.inputs["Specular IOR Level"].default_value = spec
    m.diffuse_color = c
    return m

def ink(name, hex_color, strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    o = n.nodes.new("ShaderNodeOutputMaterial")
    e = n.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = color(hex_color)
    e.inputs["Strength"].default_value = strength
    n.links.new(e.outputs[0], o.inputs["Surface"])
    m.diffuse_color = color(hex_color)
    return m

def grain(mat, frequency, amount, distance):
    tree = mat.node_tree
    b = tree.nodes.get("Principled BSDF")
    tc = tree.nodes.new("ShaderNodeTexCoord")
    n = tree.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = frequency
    n.inputs["Detail"].default_value = 2.0
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = amount
    bump.inputs["Distance"].default_value = distance
    tree.links.new(tc.outputs["Generated"], n.inputs["Vector"])
    tree.links.new(n.outputs["Fac"], bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], b.inputs["Normal"])

skin = paint("Peach porcelain", "#F0A17A", 0.59, emission=0.155, spec=0.17)
facemat = paint("Hand painted complexion", "#F0A17A", 0.58, emission=0.155, spec=0.16)
skinlight = paint("Porcelain edge light", "#FFC39F", 0.54, emission=0.17, spec=0.16)
skinshadow = paint("Apricot contour", "#B95B47", 0.65, emission=0.12, spec=0.10)
crease = paint("Warm eyelid crease", "#9B463D", 0.68, emission=0.12, spec=0.08)
nostril = paint("Nostril shadow", "#5D2A2B", 0.69, emission=0.08, spec=0.06)
hair = paint("Midnight marcel", "#0D1122", 0.37, emission=0.07, spec=0.26)
hairdeep = paint("Deep ink curls", "#080B18", 0.41, emission=0.055, spec=0.22)
hairblue = paint("Blue black waves", "#161F38", 0.37, emission=0.075, spec=0.25)
hairridge = paint("Combed navy ridges", "#293957", 0.41, emission=0.13, spec=0.21)
hairshine = paint("Illustrated curl reflections", "#617395", 0.40, emission=0.18, spec=0.20)
hairfine = paint("Hairline reflections", "#9CA9BD", 0.42, emission=0.20, spec=0.20)
eyeliner = paint("India ink eyeliner", "#0C0C18", 0.59, emission=0.05, spec=0.06)
browmat = paint("Dark velvet brows", "#211526", 0.63, emission=0.08, spec=0.08)
eyeivory = paint("Ivory eyes", "#FFF1DA", 0.43, emission=0.21, spec=0.18)
irisouter = paint("Limbal rings", "#122133", 0.47, emission=0.13, spec=0.12)
irismat = paint("Deep petrol irises", "#265466", 0.43, emission=0.20, spec=0.13)
irisglint = paint("Iris reflected sky", "#598998", 0.43, emission=0.24, spec=0.10)
pupilmat = paint("Pupils", "#080B14", 0.43, emission=0.045, spec=0.11)
ivoryink = ink("White silkscreen glints", "#FFFCED", 1.12)
upperlip = paint("Carmine cupid bow", "#AD201E", 0.37, emission=0.16, spec=0.24)
lowerlip = paint("Vermilion satin lipstick", "#E4371D", 0.34, emission=0.17, spec=0.26)
lipshine = paint("Lipstick glint", "#FF9972", 0.37, emission=0.25, spec=0.18)
mouthmat = paint("Smile shadow", "#5C1621", 0.64, emission=0.10, spec=0.07)
teeth = paint("Cream pearl smile", "#FFF1DA", 0.46, emission=0.23, spec=0.13)
nails = paint("Coral lacquer", "#BE2B20", 0.32, emission=0.15, spec=0.25)

dress = paint("The Void — deep black crepe", "#090E1E", 0.63, emission=0.055, spec=0.105)
dressdark = paint("Midnight sleeve satin", "#0B1123", 0.58, emission=0.065, spec=0.13)
dressfold = paint("Indigo painted folds", "#1C2946", 0.62, emission=0.11, spec=0.10)
dressedge = paint("Silk blue edge", "#354668", 0.60, emission=0.12, spec=0.11)
beltmat = paint("Patent black waist belt", "#0B1226", 0.29, 0.15, 0.09, 0.26)
stardim = ink("Distant blue stars", "#4F6385", 0.83)
starmid = ink("Pale blue stars", "#ABBED6", 0.96)
starbright = ink("Distant suns", "#FFF0CA", 1.08)
grain(dress, 175, 0.048, 0.006)

silver = paint("Sterling", "#CFDCEC", 0.23, 0.67, 0.21, 0.34)
silveredge = paint("Chrome highlights", "#F4FAFF", 0.20, 0.63, 0.35, 0.32)
steel = paint("Steel blue", "#273E5B", 0.25, 0.62, 0.15, 0.28)
rubber = paint("Navy bakelite", "#0D1B30", 0.37, 0.09, 0.10, 0.24)
orange = paint("Tangerine enamel", "#F34805", 0.33, 0.08, 0.22, 0.24)
orangehi = paint("Orange edge highlights", "#FF9E37", 0.41, 0.04, 0.22, 0.18)
orangeink = paint("Vermilion piping", "#A62909", 0.60, emission=0.18, spec=0.09)
cloth = paint("Tangerine linen", "#F95808", 0.76, emission=0.22, spec=0.085)
clothshadow = paint("Orange linen darts", "#C5370A", 0.72, emission=0.17, spec=0.07)
grain(cloth, 110, 0.20, 0.015)
gold = paint("Warm silver jewelry", "#FFE3A2", 0.22, 0.62, 0.31, 0.33)
orbitink = ink("Process blue", "#258AC2")
burstink = ink("Tangerine silkscreen", "#FC610B")

# A stripe ramp on the chrome gives a designed, continuous reflected studio.
chrome = paint("Airbrushed chrome", "#BFD2E6", 0.19, 0.73, 0.52, 0.30)
tree = chrome.node_tree
bs = tree.nodes.get("Principled BSDF")
geom = tree.nodes.new("ShaderNodeNewGeometry")
split = tree.nodes.new("ShaderNodeSeparateXYZ")
remap = tree.nodes.new("ShaderNodeMapRange")
remap.inputs["From Min"].default_value = -1
remap.inputs["From Max"].default_value = 1
remap.inputs["To Min"].default_value = 0
remap.inputs["To Max"].default_value = 1
ramp = tree.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.interpolation = "EASE"
stripes = [
    (0.00,"#263955"),(0.09,"#617F9F"),(0.17,"#E5F2FF"),
    (0.24,"#FFFFFF"),(0.29,"#809CB8"),(0.335,"#15283F"),
    (0.392,"#354F70"),(0.49,"#B1C8E2"),(0.61,"#F6FBFF"),
    (0.68,"#FFFFFF"),(0.75,"#ADC5DA"),(0.82,"#456582"),
    (0.89,"#13283E"),(0.96,"#506D8D"),(1.0,"#D1E3F3")
]
ramp.color_ramp.elements[0].color = color(stripes[0][1])
ramp.color_ramp.elements[1].color = color(stripes[-1][1])
for pos, col in stripes[1:-1]:
    e = ramp.color_ramp.elements.new(pos)
    e.color = color(col)
tree.links.new(geom.outputs["Normal"], split.inputs[0])
tree.links.new(split.outputs["X"], remap.inputs["Value"])
tree.links.new(remap.outputs[0], ramp.inputs["Fac"])
tree.links.new(ramp.outputs["Color"], bs.inputs["Base Color"])
tree.links.new(ramp.outputs["Color"], bs.inputs["Emission Color"])

# ---------------------------------------------------------------------------
# Geometry helpers
# ---------------------------------------------------------------------------

def empty(name, loc=(0,0,0), parent=None):
    o = bpy.data.objects.new(name, None)
    scene.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    return o

def mesh(name, verts, faces, mat=None, parent=None, smooth=True):
    me = bpy.data.meshes.new(name + " geometry")
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    o.parent = parent
    if mat is not None:
        me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o

def smoothstep(x):
    x = min(1.0, max(0.0, x))
    return x*x*(3.0-2.0*x)

def interp(points, steps=4):
    if len(points) < 2:
        return list(points)
    result = []
    for i in range(len(points)-1):
        a = points[max(0,i-1)]
        b = points[i]
        c = points[i+1]
        d = points[min(len(points)-1,i+2)]
        for j in range(steps):
            t = j/steps
            t2, t3 = t*t, t*t*t
            result.append(tuple(
                0.5*(2*b[k]+(-a[k]+c[k])*t+
                     (2*a[k]-5*b[k]+4*c[k]-d[k])*t2+
                     (-a[k]+3*b[k]-3*c[k]+d[k])*t3)
                for k in range(len(b))))
    result.append(tuple(points[-1]))
    return result

def ell(name, loc, scale, mat, parent=None, rot=None, seg=32, rings=20):
    verts = [(0,0,-1)]
    faces = []
    for j in range(1,rings):
        a = -pi/2+pi*j/rings
        for i in range(seg):
            b = 2*pi*i/seg
            verts.append((cos(a)*cos(b),cos(a)*sin(b),sin(a)))
    top = len(verts)
    verts.append((0,0,1))
    for i in range(seg):
        k = (i+1)%seg
        faces.append((0,1+k,1+i))
    for j in range(rings-2):
        a = 1+j*seg
        b = a+seg
        for i in range(seg):
            k = (i+1)%seg
            faces.append((a+i,a+k,b+k,b+i))
    a = 1+(rings-2)*seg
    for i in range(seg):
        faces.append((a+i,a+(i+1)%seg,top))
    o = mesh(name,verts,faces,mat,parent)
    o.location = loc
    o.scale = scale
    if rot is not None:
        o.rotation_euler = rot
    return o

def tube(name, points, radii, mat, parent=None, steps=4, sides=10):
    if isinstance(radii,(int,float)):
        radii = [radii]*len(points)
    samples = [tuple(p)+(float(r),) for p,r in zip(points,radii)]
    if steps>1:
        samples = interp(samples,steps)
    pts = [Vector(p[:3]) for p in samples]
    verts,faces = [],[]
    prev = None
    for j,p in enumerate(pts):
        tangent = pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]
        if tangent.length<1e-8:
            tangent = Vector((0,0,1))
        tangent.normalize()
        if prev is None:
            guide = Vector((0,1,0))
            if abs(guide.dot(tangent))>0.93:
                guide = Vector((1,0,0))
            u = tangent.cross(guide).normalized()
        else:
            u = prev-tangent*prev.dot(tangent)
            if u.length<1e-8:
                u = tangent.orthogonal()
            u.normalize()
        v = tangent.cross(u).normalized()
        prev = u.copy()
        r = max(0.00025,samples[j][3])
        for i in range(sides):
            a = 2*pi*i/sides
            verts.append(tuple(p+r*(u*cos(a)+v*sin(a))))
    for j in range(len(pts)-1):
        a = j*sides
        b = a+sides
        for i in range(sides):
            k = (i+1)%sides
            faces.append((a+i,a+k,b+k,b+i))
    faces.append(tuple(reversed(range(sides))))
    last = (len(pts)-1)*sides
    faces.append(tuple(last+i for i in range(sides)))
    return mesh(name,verts,faces,mat,parent)

def spow(x,e):
    return math.copysign(abs(x)**e,x)

def loft(name, sections, mat, parent=None, count=56, steps=4,
         exponent=1.0, deform=None):
    sec = interp(sections,steps) if steps>1 else sections
    verts,faces = [],[]
    for j,s in enumerate(sec):
        z,cx,cy,rx,ry = s[:5]
        for i in range(count):
            a = 2*pi*i/count
            x = cx+max(0.001,rx)*spow(sin(a),exponent)
            y = cy-max(0.001,ry)*spow(cos(a),exponent)
            p = (x,y,z)
            if deform is not None:
                p = deform(p,a,z)
            verts.append(tuple(p))
    for j in range(len(sec)-1):
        a = j*count
        b = a+count
        for i in range(count):
            k = (i+1)%count
            faces.append((a+i,a+k,b+k,b+i))
    faces.append(tuple(reversed(range(count))))
    last = (len(sec)-1)*count
    faces.append(tuple(last+i for i in range(count)))
    return mesh(name,verts,faces,mat,parent)

def sample_section(sections,z):
    if z<=sections[0][0]:
        return sections[0]
    if z>=sections[-1][0]:
        return sections[-1]
    lo,hi = 0,len(sections)-1
    while hi-lo>1:
        m = (lo+hi)//2
        if sections[m][0]<=z:
            lo = m
        else:
            hi = m
    a,b = sections[lo],sections[hi]
    t = (z-a[0])/max(1e-8,b[0]-a[0])
    return tuple(x+(y-x)*t for x,y in zip(a,b))

def torus(name, center, rx, ry, minor, mat, parent=None, plane="XY",
          seg=64,sides=10):
    verts,faces = [],[]
    for i in range(seg):
        a = 2*pi*i/seg
        for j in range(sides):
            b = 2*pi*j/sides
            x = (rx+minor*cos(b))*cos(a)
            y = (ry+minor*cos(b))*sin(a)
            z = minor*sin(b)
            p = (x,-z,y) if plane=="XZ" else (x,y,z)
            if plane=="YZ":
                p = (z,x,y)
            verts.append(tuple(Vector(center)+Vector(p)))
    for i in range(seg):
        for j in range(sides):
            a = i*sides+j
            b = ((i+1)%seg)*sides+j
            c = ((i+1)%seg)*sides+(j+1)%sides
            d = i*sides+(j+1)%sides
            faces.append((a,b,c,d))
    return mesh(name,verts,faces,mat,parent)

def star(name,loc,rx,rz,mat,parent=None,points=4,inner=0.18,
         rotation=0,depth=0):
    verts = [(0,-depth,0)]
    for i in range(2*points):
        a = pi/2+rotation+pi*i/points
        f = 1 if i%2==0 else inner
        verts.append((rx*cos(a)*f,0,rz*sin(a)*f))
    faces = [(0,i+1,(i+1)%(2*points)+1) for i in range(2*points)]
    o = mesh(name,verts,faces,mat,parent,False)
    o.location = loc
    return o

def point_z(obj,a,b):
    a,b = Vector(a),Vector(b)
    d = b-a
    obj.location = a
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0,0,1)).rotation_difference(d.normalized())
    return d.length

def stretched(name,a,b,w,d,mat,parent=None):
    va,vb = Vector(a),Vector(b)
    o = ell(name,tuple((va+vb)*0.5),(w,d,(vb-va).length*0.5),mat,parent)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0,0,1)).rotation_difference((vb-va).normalized())
    return o

def graphic_only(o):
    optional(o,"visible_shadow",False)
    optional(o,"visible_diffuse",False)
    optional(o,"visible_glossy",False)
    optional(o,"visible_transmission",False)

# ---------------------------------------------------------------------------
# Printed orbital motif
# ---------------------------------------------------------------------------

background = empty("Printed atomic graphics")

verts,faces = [],[]
n = 256
tilt = -0.242
for i in range(n):
    a = 2*pi*i/n
    width = 0.080+0.180*(0.5+0.5*cos(a+0.45))
    for side in (-1,1):
        x = (3.755+side*width)*cos(a)
        z = (0.957+side*width*0.89)*sin(a)
        xx = 0.005+x*cos(tilt)-z*sin(tilt)
        zz = 5.997+x*sin(tilt)+z*cos(tilt)
        verts.append((xx,3.5,zz))
for i in range(n):
    j = (i+1)%n
    faces.append((2*i,2*i+1,2*j+1,2*j))
graphic_only(mesh("Sweeping blue orbit",verts,faces,orbitink,background,False))

for idx,(x,z,rx,rz) in enumerate([
    (2.33,7.495,1.095,0.890),
    (-3.215,5.047,0.665,0.532)
]):
    graphic_only(star("Orange four point burst "+str(idx),(x,3.18,z),
                      rx,rz,burstink,background,4,0.132))
    graphic_only(star("Orange secondary rays "+str(idx),(x,3.175,z),
                      rx*0.61,rz*0.64,burstink,background,4,0.122,pi/4))

# ---------------------------------------------------------------------------
# Dress and body
# ---------------------------------------------------------------------------

body = empty("Nilda Voss")

dress_sections = [
    (-0.95,-0.53,0.16,2.52,1.11),
    (-0.32,-0.49,0.14,2.33,1.045),
    (0.33,-0.425,0.13,2.10,0.97),
    (0.90,-0.355,0.11,1.89,0.90),
    (1.46,-0.281,0.09,1.655,0.812),
    (1.93,-0.205,0.055,1.363,0.707),
    (2.26,-0.135,0.030,1.055,0.591),
    (2.46,-0.093,0.012,0.827,0.511),
    (2.60,-0.095,0.00,0.758,0.476),
    (2.77,-0.129,-0.012,0.777,0.499),
    (3.015,-0.207,-0.017,0.899,0.560),
    (3.30,-0.311,-0.025,1.080,0.642),
    (3.64,-0.406,-0.046,1.242,0.724),
    (3.98,-0.464,-0.069,1.359,0.801),
    (4.29,-0.492,-0.084,1.416,0.848),
    (4.52,-0.529,-0.063,1.415,0.786),
    (4.75,-0.584,-0.033,1.423,0.691),
    (4.95,-0.628,-0.010,1.459,0.606),
    (5.10,-0.652,0.007,1.485,0.545),
    (5.21,-0.665,0.020,1.378,0.483),
    (5.255,-0.669,0.028,1.212,0.429)
]
dense_dress = interp(dress_sections,5)

def dress_deform(p,a,z):
    x,y,z = p
    f = max(0,min(1,(2.46-z)/2.66))
    ripple = f*(0.045*cos(9*a+0.32*z)+0.019*cos(13*a))
    x += ripple*sin(a)
    y -= ripple*cos(a)
    front = max(0,cos(a))
    if z>4.90:
        z -= 0.122*smoothstep((z-4.90)/0.355)*front**1.6
    if z>2.27:
        slope = 0.070*exp(-((z-2.60)/0.57)**2)
        z += slope*sin(a)
    return x,y,z

loft("Black sweeping hourglass dress",dress_sections,dress,body,
     104,5,deform=dress_deform)

def cloth_position(z,a,offset=0):
    _,cx,cy,rx,ry = sample_section(dense_dress,z)
    p = dress_deform((cx+rx*sin(a),cy-ry*cos(a),z),a,z)
    return (p[0]+offset*sin(a),p[1]-offset*cos(a),p[2])

neck_sections = [
    (4.95,-0.680,0.085,1.19,0.385),
    (5.10,-0.687,0.055,1.285,0.429),
    (5.235,-0.703,0.030,1.168,0.448),
    (5.337,-0.732,0.013,0.855,0.416),
    (5.435,-0.762,0.005,0.601,0.386),
    (5.57,-0.789,0.006,0.454,0.375),
    (5.80,-0.816,0.012,0.406,0.367),
    (6.00,-0.830,0.022,0.411,0.379),
    (6.255,-0.817,0.036,0.477,0.424),
    (6.48,-0.790,0.057,0.537,0.485)
]
loft("Slender neck and shoulders",neck_sections,skin,body,72,5)

neckline = [cloth_position(5.235,-1.43+2.86*i/32,0.010) for i in range(33)]
tube("Soft bateau neckline",neckline,
     [0.014+0.020*sin(pi*i/32)**0.55 for i in range(33)],
     dressdark,body,1,10)
tube("Left collarbone",[
    (-1.492,-0.334,5.296),(-1.265,-0.379,5.339),
    (-1.057,-0.395,5.390),(-0.896,-0.390,5.400)
],[0.001,0.009,0.011,0.001],skinlight,body)
tube("Right collarbone",[
    (-0.689,-0.392,5.394),(-0.522,-0.391,5.348),
    (-0.319,-0.358,5.309),(-0.122,-0.309,5.295)
],[0.001,0.009,0.007,0.001],skinshadow,body)

for i,a0 in enumerate([-1.25,-0.98,-0.72,-0.36,0.08,0.45,0.82,1.16]):
    pts = []
    for j in range(10):
        t = j/9
        z = 2.43-3.10*t
        pts.append(cloth_position(z,a0+0.061*sin(t*pi+i*1.17),0.009))
    tube("Long inked skirt pleat",pts,
         [0.001,0.005,0.010,0.014,0.017,0.016,0.013,0.009,0.004,0.001],
         dressfold if i in (1,3,6) else dressdark,body,3,8)

for i,controls in enumerate([
    [(4.976,-1.02),(4.91,-0.73),(4.845,-0.30),
     (4.77,0.14),(4.70,0.52),(4.60,0.84)],
    [(4.83,-0.86),(4.76,-0.52),(4.69,-0.19),
     (4.60,0.19),(4.49,0.58),(4.36,0.83)],
    [(3.39,-1.16),(3.24,-0.89),(3.11,-0.54),
     (3.00,-0.18),(2.91,0.08),(2.86,0.34)]
]):
    tube("Hand painted bodice fold",
         [cloth_position(z,a,0.009) for z,a in controls],
         [0.001,0.007,0.013,0.014,0.008,0.001],
         dressfold if i==0 else dressdark,body,5,8)

def belt_deform(p,a,z):
    return (p[0],p[1],z+0.071*sin(a))

belt_sections = [
    (2.446,-0.095,0.005,0.858,0.535),
    (2.473,-0.095,0.005,0.864,0.549),
    (2.574,-0.095,0.000,0.809,0.533),
    (2.692,-0.111,-0.004,0.813,0.539),
    (2.744,-0.126,-0.008,0.824,0.534)
]
loft("Angled patent belt",belt_sections,beltmat,body,80,4,deform=belt_deform)

for z,rx,ry in [(2.478,0.856,0.547),(2.725,0.819,0.538)]:
    pts = [(-0.105+rx*sin(2*pi*i/80),-ry*cos(2*pi*i/80),
            z+0.071*sin(2*pi*i/80)) for i in range(81)]
    tube("Fine belt piping",pts,0.011,dressfold,body,1,8)

ell("Buckle inset",(0.228,-0.538,2.619),(0.195,0.037,0.191),beltmat,body)
torus("Silver oval buckle",(0.228,-0.577,2.619),
      0.191,0.196,0.024,chrome,body,"XZ")
tube("Buckle white reflection",[
    (0.062,-0.601,2.714),(0.111,-0.605,2.777),(0.193,-0.605,2.810)
],[0.002,0.009,0.001],silveredge,body)

# Animated star field, fitted to the actual dress surface.
rng = random.Random(1910)
star_specs = []
for i in range(365):
    z = rng.uniform(-0.52,5.113)
    if 2.385<z<2.80:
        continue
    a = rng.uniform(-1.46,1.46)
    kind = rng.choices((0,1,2),weights=(68,27,5))[0]
    radius = rng.uniform(0.0046,0.0108)*(1.74 if kind==2 else 1.0)
    star_specs.append((z,a,radius,kind,rng.random()*2*pi))

def stars_at(t):
    verts = []
    for z,a,r,kind,phase in star_specs:
        zz = z+t*(0.062+0.021*sin(phase))
        aa = a+t*(0.044+0.014*cos(phase))
        p = Vector(cloth_position(zz,aa,0.014))
        tangent = Vector((cos(aa),sin(aa),0)).normalized()
        up = Vector((0,0,1))
        rr = r*(1+0.13*sin(phase+3.3*t))
        verts.append(tuple(p))
        for i in range(8):
            angle = pi/2+i*pi/4
            f = 1 if i%2==0 else (0.235 if kind==2 else 0.66)
            q = p+tangent*(rr*f*cos(angle))+up*(
                rr*f*sin(angle)*(1.72 if kind==2 else 1.0))
            verts.append(tuple(q))
    return verts

faces = []
for i in range(len(star_specs)):
    b = i*9
    for j in range(8):
        faces.append((b,b+1+j,b+1+(j+1)%8))
stars = mesh("A moving window into deep space",stars_at(0),faces,stardim,body,False)
stars.data.materials.append(starmid)
stars.data.materials.append(starbright)
for i,spec in enumerate(star_specs):
    for j in range(8):
        stars.data.polygons[8*i+j].material_index = spec[3]
optional(stars,"visible_shadow",False)
stars.shape_key_add(name="Resting constellations")
drift = stars.shape_key_add(name="Drifting constellations")
for v,co in zip(drift.data,stars_at(1)):
    v.co = co

# ---------------------------------------------------------------------------
# Portrait head. The nose, cheeks, eyelids and chin share a continuous surface.
# ---------------------------------------------------------------------------

headpivot = empty("Head and neck pivot",(-0.832,0.0,5.823),body)
head = empty("Portrait local space",(0,0,1.004),headpivot)

face_sections = [
    (-1.045,0,-0.121,0.089,0.120),
    (-1.013,0,-0.123,0.236,0.271),
    (-0.934,0,-0.111,0.396,0.443),
    (-0.813,0,-0.079,0.518,0.568),
    (-0.650,0,-0.035,0.636,0.673),
    (-0.459,0,-0.009,0.724,0.739),
    (-0.251,0,0.009,0.792,0.790),
    (-0.037,0,0.022,0.829,0.817),
    (0.194,0,0.033,0.849,0.821),
    (0.421,0,0.051,0.850,0.804),
    (0.640,0,0.071,0.808,0.771),
    (0.846,0,0.086,0.716,0.690),
    (1.010,0,0.098,0.545,0.545),
    (1.144,0,0.101,0.316,0.349),
    (1.192,0,0.102,0.065,0.088)
]
fdense = interp(face_sections,7)

def gauss(x,c,w):
    return exp(-((x-c)/w)**2)

def relief(x,z):
    ax = abs(x)
    cheeks = 0.061*gauss(ax,0.448,0.237)*gauss(z,-0.214,0.232)
    muzzle = 0.051*gauss(x,0,0.35)*gauss(z,-0.515,0.181)
    chin = 0.045*gauss(x,0,0.32)*gauss(z,-0.825,0.155)
    brow = 0.021*gauss(ax,0.36,0.276)*gauss(z,0.338,0.105)
    eye_socket = -0.019*gauss(ax,0.369,0.212)*gauss(z,0.095,0.127)
    bridge = 0.100*gauss(x,0,0.102)*gauss(z,0.020,0.303)
    tip = 0.199*gauss(x,0,0.128)*gauss(z,-0.175,0.112)
    wings = 0.086*gauss(ax,0.117,0.069)*gauss(z,-0.224,0.068)
    philtrum = 0.016*gauss(ax,0.050,0.032)*gauss(z,-0.345,0.083)
    return cheeks+muzzle+chin+brow+eye_socket+bridge+tip+wings+philtrum

def face_deform(p,a,z):
    x,y,z = p
    return (x,y-relief(x,z)*max(0,cos(a))**1.3,z)

def fy(x,z):
    _,cx,cy,rx,ry = sample_section(fdense,z)
    c = sqrt(max(0.0004,1-((x-cx)/max(0.001,rx))**2))
    return cy-ry*c-relief(x,z)*c**1.3

face = loft("Continuous sculpted face",face_sections,facemat,head,
            192,7,deform=face_deform)

# Vertex-painted rouge fades into the modeled cheekbones.
try:
    attr = face.data.color_attributes.new(name="PorcelainTint",
                                          type="FLOAT_COLOR",domain="POINT")
    basecol = color("#F0A17A")
    blushcol = color("#E87560")
    undercol = color("#D5785B")
    for i,v in enumerate(face.data.vertices):
        x,y,z = v.co
        front = smoothstep((-y-0.10)/0.41)
        rouge = 0.43*gauss(abs(x),0.511,0.165)*gauss(z,-0.232,0.122)*front
        warmth = 0.18*gauss(abs(x),0.40,0.272)*gauss(z,0.202,0.149)*front
        t = min(1.0,rouge+warmth)
        attr.data[i].color = tuple(
            basecol[k]*(1-t)+blushcol[k]*rouge+undercol[k]*warmth
            for k in range(3))+(1.0,)
    tree = facemat.node_tree
    vertex = tree.nodes.new("ShaderNodeVertexColor")
    vertex.layer_name = attr.name
    b = tree.nodes.get("Principled BSDF")
    tree.links.new(vertex.outputs["Color"],b.inputs["Base Color"])
    tree.links.new(vertex.outputs["Color"],b.inputs["Emission Color"])
except Exception:
    pass

def face_line(name, xzs, radius, mat, offset=0.018, steps=4, sides=8):
    return tube(name,[(x,fy(x,z)-offset,z) for x,z in xzs],
                radius,mat,head,steps,sides)

def surface_patch(name,low,high,mat,depth=0.018,bulge=0.0,
                  nu=40,nv=5,surface=fy):
    verts,faces = [],[]
    for i in range(nu+1):
        t = i/nu
        x0,z0 = low(t)
        x1,z1 = high(t)
        for j in range(nv+1):
            v = j/nv
            x = x0+(x1-x0)*v
            z = z0+(z1-z0)*v
            y = surface(x,z)-depth-bulge*sin(pi*t)*sin(pi*v)
            verts.append((x,y,z))
    stride = nv+1
    for i in range(nu):
        for j in range(nv):
            a = i*stride+j
            faces.append((a,a+stride,a+stride+1,a+1))
    return mesh(name,verts,faces,mat,head)

def face_disc(name,cx,cz,rx,rz,mat,depth,bulge=0.002,
              surface=fy,seg=32,rings=4):
    verts = [(cx,surface(cx,cz)-depth-bulge,cz)]
    faces = []
    for j in range(1,rings+1):
        r = j/rings
        for i in range(seg):
            a = 2*pi*i/seg
            x,z = cx+rx*r*cos(a),cz+rz*r*sin(a)
            verts.append((x,surface(x,z)-depth-bulge*(1-r*r),z))
    for i in range(seg):
        faces.append((0,i+1,(i+1)%seg+1))
    for j in range(rings-1):
        a = 1+j*seg
        b = a+seg
        for i in range(seg):
            k = (i+1)%seg
            faces.append((a+i,b+i,b+k,a+k))
    return mesh(name,verts,faces,mat,head)

# The irises are clipped to the almond aperture. This gives a relaxed,
# half-lidded gaze rather than round, exposed eyeballs.
for s in (-1,1):
    def ex(t,s=s):
        return s*(0.116+0.501*t)

    def baseline(t,s=s):
        return 0.038+0.069*t+(0.010 if s==-1 else 0.0)

    def top_z(t,s=s):
        return baseline(t,s)+0.118*max(0,sin(pi*t))**0.86

    def bottom_z(t,s=s):
        return baseline(t,s)-0.059*max(0,sin(pi*t))**0.91

    def top(t,s=s):
        return ex(t,s),top_z(t,s)

    def bottom(t,s=s):
        return ex(t,s),bottom_z(t,s)

    def lid(t,s=s):
        x,z = top(t,s)
        return x,z+0.073*max(0,sin(pi*t))**0.80

    surface_patch("Painted upper eyelid",top,lid,skinshadow,
                  0.007,0.002,40,4)
    surface_patch("Almond ivory eye",bottom,top,eyeivory,
                  0.015,0.023,52,8)

    def eye_surface(x,z,s=s):
        t = min(1,max(0,(s*x-0.116)/0.501))
        lo,hi = bottom_z(t,s),top_z(t,s)
        v = max(0,min(1,(z-lo)/max(0.0001,hi-lo)))
        return fy(x,z)-0.015-0.023*sin(pi*t)*sin(pi*v)

    ix = s*0.355-0.021
    iz = 0.097+(0.010 if s==-1 else 0.0)

    def clipped_iris(name,cx,cz,rx,rz,mat,offset):
        verts,faces = [],[]
        nu,nv = 36,8
        for i in range(nu+1):
            q = -1+2*i/nu
            x = cx+rx*q
            t = max(0,min(1,(s*x-0.116)/0.501))
            radius = rz*sqrt(max(0,1-q*q))
            low = max(cz-radius,bottom_z(t,s)+0.002)
            high = min(cz+radius,top_z(t,s)-0.002)
            if high<low:
                high = low
            for j in range(nv+1):
                z = low+(high-low)*j/nv
                verts.append((x,eye_surface(x,z,s)-offset,z))
        for i in range(nu):
            for j in range(nv):
                a = i*(nv+1)+j
                faces.append((a,a+nv+1,a+nv+2,a+1))
        mesh(name,verts,faces,mat,head)

    clipped_iris("Dark iris outline",ix,iz,0.093,0.106,irisouter,0.005)
    clipped_iris("Petrol blue iris",ix,iz-0.002,0.075,0.093,irismat,0.008)
    clipped_iris("Dark pupil",ix-0.001,iz+0.007,0.051,0.072,pupilmat,0.011)

    face_disc("Iris glint",ix+0.041,iz-0.036,0.015,0.010,
              irisglint,0.014,0.001,eye_surface,20,3)
    face_disc("Enamel eye catchlight",ix-0.024,iz+0.024,0.020,0.021,
              ivoryink,0.018,0.001,eye_surface,24,3)
    face_disc("Eye pin light",ix+0.024,iz-0.016,0.008,0.008,
              ivoryink,0.019,0.001,eye_surface,16,2)

    lidpts = [top(i/12,s) for i in range(13)]
    face_line("Tapered upper liner",lidpts,
              [0.003,0.010,0.016,0.021,0.025,0.027,0.028,
               0.029,0.029,0.028,0.025,0.020,0.012],
              eyeliner,0.039,3,10)

    lowpts = [bottom(i/10,s) for i in range(11)]
    face_line("Fine lower lid",lowpts,
              [0.001,0.002,0.003,0.004,0.005,0.006,
               0.007,0.008,0.010,0.012,0.007],
              browmat,0.022,3,7)

    face_line("Long liquid liner flick",[
        (s*0.515,0.164+(0.01 if s==-1 else 0)),
        (s*0.580,0.143+(0.01 if s==-1 else 0)),
        (s*0.642,0.151+(0.01 if s==-1 else 0)),
        (s*0.708,0.211+(0.01 if s==-1 else 0))
    ],[0.014,0.024,0.013,0.001],eyeliner,0.036,5,9)

    for k in range(5):
        t = 0.59+0.086*k
        x,z = top(t,s)
        face_line("Swept individual lash",[
            (x,z),(x+s*(0.019+0.004*k),z+0.026),
            (x+s*(0.042+0.011*k),z+0.060+0.007*k)
        ],[0.010,0.009,0.0005],eyeliner,0.042,3,7)

    face_line("Sculpted eyelid crease",[
        (s*0.158,0.189),(s*0.248,0.252),
        (s*0.375,0.277),(s*0.501,0.255),
        (s*0.593,0.211)
    ],[0.001,0.006,0.008,0.005,0.001],crease,0.011,4,7)

    browpoints = [
        (s*0.127,0.363),(s*0.197,0.409),
        (s*0.315,0.468),(s*0.437,0.487),
        (s*0.558,0.444),(s*0.663,0.373)
    ]
    if s==-1:
        browpoints = [(x,z+0.020*sin(pi*i/5)) for i,(x,z) in enumerate(browpoints)]
    face_line("High arched 1950s brow",browpoints,
              [0.009,0.034,0.047,0.038,0.023,0.001],
              browmat,0.021,6,12)

# Small nostril crescents follow the integrated nose surface.
for s in (-1,1):
    face_line("Nostril crescent",[
        (s*0.052,-0.256),(s*0.084,-0.243),
        (s*0.116,-0.241),(s*0.145,-0.252)
    ],[0.002,0.011,0.012,0.001],nostril,0.009,5,8)
    face_line("Nose wing contour",[
        (s*0.145,-0.260),(s*0.167,-0.239),(s*0.162,-0.211)
    ],[0.001,0.005,0.001],skinshadow,0.006,4,7)

face_disc("Nose painted highlight",-0.028,-0.162,0.032,0.015,
          skinlight,0.005,0.001,fy,24,3)
face_line("Philtrum shadow",[
    (-0.035,-0.312),(-0.040,-0.345),(-0.047,-0.378)
],[0.001,0.005,0.001],skinshadow,0.005)

# Carefully fitted lipstick surfaces, with a narrow warm smile.
def lipx(t):
    return (2*t-1)*0.346

def smile(t):
    u = 2*t-1
    return -0.493+0.063*u*u+0.012*u

def cupid(t):
    u = 2*t-1
    arch = (1-u*u)*(0.085+0.036*gauss(abs(u),0.31,0.202)
                     -0.008*gauss(u,0,0.12))
    return lipx(t),smile(t)+arch

def upperedge(t):
    u = 2*t-1
    return lipx(t),smile(t)+0.013*(1-u*u)

def loweredge(t):
    u = 2*t-1
    return lipx(t),smile(t)-0.031*(1-u*u)

def lowercurve(t):
    u = 2*t-1
    return lipx(t),smile(t)-0.122*max(0,1-u*u)**0.91

surface_patch("Warm smile aperture",loweredge,upperedge,mouthmat,
              0.027,0.005,56,4)
surface_patch("Carmine upper lip",upperedge,cupid,upperlip,
              0.032,0.036,56,7)
surface_patch("Vermilion lower lip",lowercurve,loweredge,lowerlip,
              0.036,0.042,56,7)

def tooth_top(t):
    u = (t-0.5)*1.36
    return u*0.346,-0.493+0.063*u*u+0.012*u+0.011*(1-u*u)

def tooth_low(t):
    x,z = tooth_top(t)
    return x,z-0.027*max(0,sin(pi*t))**0.67

surface_patch("Pearl teeth",tooth_low,tooth_top,teeth,0.042,0.002,40,3)
face_line("Lipstick reflection",[
    (-0.145,-0.554),(-0.094,-0.566),
    (-0.034,-0.572),(0.026,-0.568)
],[0.001,0.006,0.007,0.001],lipshine,0.079,5,7)
for s in (-1,1):
    face_line("Knowing smile dimple",[
        (s*0.322,-0.436+s*0.011),
        (s*0.350,-0.417+s*0.011),
        (s*0.373,-0.387+s*0.011)
    ],[0.004,0.009,0.001],skinshadow,0.012,4,7)

# ---------------------------------------------------------------------------
# Lacquered, sculpted marcel waves and rolling pin curls
# ---------------------------------------------------------------------------

ell("Back of coiffure",(0.0,0.429,0.056),
    (1.123,0.723,1.315),hairdeep,head,seg=52,rings=34)
ell("Broad crown mass",(-0.044,0.145,0.940),
    (1.008,0.734,0.530),hair,head,seg=48,rings=30)

for s in (-1,1):
    ell("Side wave mass",(s*0.904,0.315,-0.359),
        (0.520,0.548,1.133),hairdeep,head,
        rot=(0,s*0.112,0),seg=42,rings=28)
    ell("Inward nape roll",(s*0.753,0.349,-1.011),
        (0.495,0.496,0.488),hair,head,
        rot=(0,s*0.24,0),seg=36,rings=24)

def marcel_curl(name,loc,rx,ry,rz,phase,direction,tilt,mat):
    root = empty(name,loc,head)
    root.rotation_euler[1] = tilt
    # Elliptical sculpted base, recessed on the center of its spiral.
    def curlshape(p,a,z):
        x,y,z = p
        if y<0:
            r2 = (x/max(0.001,rx))**2+(z/max(0.001,rz))**2
            y += 0.040*exp(-r2/0.075)
        return x,y,z

    rings = []
    for j in range(25):
        a = -pi/2+pi*j/24
        rings.append((rz*sin(a),0,0,
                      max(0.003,rx*cos(a)),max(0.003,ry*cos(a))))
    loft("Sculpted wave volume",rings,mat,root,48,1,deform=curlshape)

    def point(t,radial=0,depth=0):
        a = phase+direction*(1.78*pi*t)
        r = 0.973-0.807*t+radial
        r = max(0.035,min(0.991,r))
        x,z = rx*r*cos(a),rz*r*sin(a)
        y = -ry*sqrt(max(0.001,1-r*r))+0.040*exp(-(r*r)/0.075)-depth
        return x,y,z

    pts = [point(i/44,0,0.005) for i in range(45)]
    rr = [min(rx,rz)*(0.027+0.112*sin(pi*i/44)**0.62) for i in range(45)]
    tube("Ribbon of rolled hair",pts,rr,
         hairblue if mat==hairdeep else hair,root,1,12)

    for j in range(3):
        pts = []
        rr = []
        for k in range(27):
            t = k/26
            u = 0.035+0.79*t
            pts.append(point(u,-0.020-0.077*j,0.020 if j else 0.042))
            rr.append((0.001+0.008*sin(pi*t)**0.7)*(1-0.18*j))
        tube("Engraved curling strand",pts,rr,
             hairridge if j!=2 else hairdeep,root,1,7)

    for j in range(4):
        pts = []
        rr = []
        for k in range(13):
            t = k/12
            u = 0.116+0.158*t+0.018*j
            pts.append(point(u,-0.010-0.049*j,0.043-0.003*j))
            rr.append((0.001+0.007*sin(pi*t))*(1-0.10*j))
        tube("Tapered comb glint",pts,rr,
             hairshine if j!=1 else hairfine,root,1,7)
    return root

curl_specs = [
    ((-0.577,-0.091,0.989),0.473,0.427,0.412,0.91,1,-0.33),
    ((-0.936,-0.019,0.666),0.343,0.397,0.485,1.52,1,-0.27),
    ((-1.146,0.008,0.230),0.394,0.417,0.472,2.07,1,0.17),
    ((-1.241,0.019,-0.284),0.414,0.422,0.414,2.46,-1,-0.34),
    ((-1.133,0.027,-0.716),0.490,0.447,0.438,2.91,1,0.31),
    ((-0.952,0.032,-1.100),0.419,0.423,0.375,3.31,-1,0.41),
    ((-0.735,0.115,-1.257),0.362,0.382,0.286,3.87,1,0.24),
    ((0.442,-0.045,1.102),0.438,0.426,0.347,0.27,-1,0.19),
    ((0.842,0.006,0.805),0.350,0.391,0.399,0.81,-1,0.24),
    ((1.002,0.014,0.417),0.355,0.382,0.455,0.57,-1,-0.17),
    ((1.081,0.042,-0.035),0.387,0.405,0.426,0.05,1,0.31),
    ((1.164,0.063,-0.508),0.429,0.410,0.419,-0.68,-1,-0.29),
    ((1.020,0.087,-0.939),0.451,0.424,0.401,-0.91,1,-0.34),
    ((0.757,0.126,-1.194),0.392,0.379,0.316,-1.27,-1,-0.37)
]
for i,(p,rx,ry,rz,phase,direction,tilt) in enumerate(curl_specs):
    marcel_curl("Sculpted pin curl %02d"%i,p,rx,ry,rz,phase,direction,
                tilt,hairdeep if i%3==1 else hair)

# Continuous S-shaped front sweep, with the painted highlights following
# the actual front of each swept tube.
sweep = [
    (-0.898,-0.220,0.443),(-0.841,-0.367,0.659),
    (-0.664,-0.481,0.793),(-0.463,-0.547,0.857),
    (-0.284,-0.566,0.956),(-0.138,-0.522,1.119),
    (0.086,-0.440,1.214),(0.327,-0.356,1.165),
    (0.559,-0.255,1.038),(0.745,-0.149,0.823)
]
sweep_r = [0.082,0.143,0.166,0.178,0.197,0.219,0.225,0.190,0.141,0.048]
tube("Swept victory roll",sweep,sweep_r,hair,head,6,22)

for j in range(6):
    pts = []
    rr = []
    for i,(p,r) in enumerate(zip(sweep,sweep_r)):
        x,y,z = p
        f = sin(pi*i/(len(sweep)-1))
        dz = (j-2.5)*0.026*f
        pts.append((x-0.009*j*f,
                    y-sqrt(max(0.0001,r*r-dz*dz))-0.003,z+dz))
        rr.append(0.001+(0.007 if j in (1,3) else 0.005)*f)
    tube("Combed crown sweep",pts,rr,
         hairshine if j==2 else hairridge,head,5,7)

forelock = [
    (-0.619,-0.430,1.061),(-0.566,-0.544,1.174),
    (-0.461,-0.600,1.245),(-0.352,-0.629,1.214),
    (-0.307,-0.649,1.108),(-0.362,-0.651,1.015),
    (-0.471,-0.633,0.999),(-0.539,-0.587,1.044)
]
tube("Small rolled forelock",forelock,
     [0.033,0.082,0.107,0.112,0.107,0.084,0.056,0.012],
     hairdeep,head,6,14)
for j in range(3):
    pts = [(x,y-0.062-0.009*j,z+0.018*j) for x,y,z in forelock]
    tube("Forelock engraved shine",pts,
         [0.001,0.005,0.008,0.009,0.008,0.005,0.003,0.001],
         hairshine if j==0 else hairridge,head,5,7)

for s in (-1,1):
    tube("Sculpted temple curl",[
        (s*0.824,-0.301,0.552),(s*0.841,-0.322,0.363),
        (s*0.808,-0.338,0.170),(s*0.788,-0.297,0.013)
    ],[0.090,0.081,0.057,0.009],hair,head,5,12)

# Ears and earrings are placed forward of the dark curls.
earrings = []
for s in (-1,1):
    ell("Ear",(s*0.798,-0.108,-0.180),
        (0.151,0.113,0.242),skin,head,rot=(0,s*0.12,0),seg=28,rings=18)
    ell("Ear recess",(s*0.826,-0.202,-0.181),
        (0.075,0.026,0.138),skinshadow,head,seg=24,rings=14)
    tube("Ear relief",[
        (s*0.802,-0.232,-0.245),(s*0.844,-0.237,-0.182),
        (s*0.843,-0.226,-0.111),(s*0.813,-0.220,-0.073)
    ],[0.010,0.018,0.017,0.003],skinlight,head)
    ep = empty("Dangling celestial jewel",(s*0.841,-0.422,-0.313),head)
    earrings.append(ep)
    ell("Diamond stud",(0,0,0),(0.041,0.035,0.041),silveredge,ep,
        seg=22,rings=14)
    tube("Silver chain",[(0,0,-0.009),(0,-0.012,-0.109)],
         0.011,gold,ep,1,8)
    star("Cut silver star",(0,-0.017,-0.218),0.187,0.236,silver,ep,8,
         0.239,depth=0.048)
    star("White faceted star",(0,-0.068,-0.218),0.171,0.214,
         ivoryink,ep,4,0.160,depth=0.017)
    star("Secondary jewelry rays",(0,-0.069,-0.218),0.104,0.132,
         silveredge,ep,4,0.177,pi/4,0.012)
    ell("Earring central stone",(0,-0.086,-0.218),
        (0.039,0.025,0.039),gold,ep,seg=18,rings=12)

# ---------------------------------------------------------------------------
# Sculpted sleeves and arms
# ---------------------------------------------------------------------------

left_elbow = Vector((-1.894,-0.370,2.437))
right_elbow = Vector((1.584,-0.190,3.004))

def make_sleeve(name,start,end,shoulderr,cuffr):
    root = empty(name,parent=body)
    length = point_z(root,start,end)
    sections = [
        (-0.112*length,0,0,shoulderr*0.32,shoulderr*0.34),
        (-0.068*length,0,0,shoulderr*0.76,shoulderr*0.78),
        (0.010*length,0,0,shoulderr*0.965,shoulderr*0.952),
        (0.115*length,0,0,shoulderr,shoulderr*0.969),
        (0.305*length,0,0,shoulderr*0.94,shoulderr*0.901),
        (0.525*length,0,0,shoulderr*0.833,shoulderr*0.817),
        (0.730*length,0,0,cuffr*1.097,cuffr*1.123),
        (0.872*length,0,0,cuffr*1.083,cuffr*1.079),
        (0.965*length,0,0,cuffr,cuffr),
        (1.018*length,0,0,cuffr*0.917,cuffr*0.909),
        (1.074*length,0,0,cuffr*0.58,cuffr*0.59),
        (1.096*length,0,0,cuffr*0.19,cuffr*0.19)
    ]
    loft("Fitted three quarter sleeve",sections,dressdark,root,56,4)
    for j in range(3):
        pts = []
        for i in range(11):
            t = i/10
            a = -1.24+2.48*t
            z = length*(0.692+0.080*j+0.044*sin(t*pi))
            r = cuffr*(1.124-0.011*j)
            pts.append((r*sin(a),-r*cos(a),z))
        tube("Fold at the elbow",pts,
             [0.001,0.005,0.009,0.014,0.016,0.017,
              0.016,0.013,0.009,0.004,0.001],
             dressfold if j==1 else dressdark,root,3,8)
    return root

make_sleeve("Presenting sleeve",(-1.988,0.026,4.929),
            left_elbow,0.446,0.363)
make_sleeve("Sleeve beside vacuum",(0.616,0.073,4.952),
            right_elbow,0.403,0.320)

# The forearm meshes begin inside their cuffs. A fitted rounded wrist runs
# into each palm instead of touching it at a single point.
def make_forearm(name,root):
    sec = [
        (-0.066,0,0,0.104,0.103),
        (-0.015,0,0,0.190,0.188),
        (0.063,0,0,0.228,0.224),
        (0.164,0,0,0.249,0.241),
        (0.284,0,0,0.244,0.234),
        (0.462,0,0,0.217,0.205),
        (0.675,0,0,0.175,0.165),
        (0.850,0,0,0.143,0.135),
        (0.961,0,0,0.128,0.123),
        (1.020,0,0,0.132,0.123),
        (1.065,0,0,0.104,0.095)
    ]
    loft(name,sec,skin,root,44,4)

present_arm = empty("Moving forearm",parent=body)
make_forearm("Porcelain presenting arm",present_arm)
fixed_arm = empty("Holding forearm",parent=body)
fixed_wrist = Vector((2.595,-0.446,4.757))
fixed_start = right_elbow+Vector((0.039,-0.175,0.051))
fixed_arm.scale.z = point_z(fixed_arm,fixed_start,fixed_wrist)
make_forearm("Porcelain vacuum arm",fixed_arm)

# ---------------------------------------------------------------------------
# Presenting hand: curved palm, individually articulated fingers, manicure
# ---------------------------------------------------------------------------

hand = empty("Open saleswoman palm",parent=body)

# Local X follows the hand, local Z points out of its upturned palm.
hand_sections = [
    (-0.104,0,0.003,0.076,0.079),
    (-0.051,0,0.002,0.129,0.107),
    (0.030,0,0.003,0.150,0.115),
    (0.129,0,0.020,0.182,0.125),
    (0.236,0,0.032,0.209,0.128),
    (0.344,0,0.049,0.223,0.117),
    (0.426,0,0.065,0.206,0.097),
    (0.483,0,0.070,0.167,0.073),
    (0.513,0,0.072,0.105,0.045)
]
def palm_mesh():
    sections = interp(hand_sections,4)
    verts,faces = [],[]
    n = 40
    for x,cy,cz,ry,rz in sections:
        for j in range(n):
            a = 2*pi*j/n
            y = cy+ry*cos(a)
            z = cz+rz*sin(a)
            if sin(a)>0:
                z -= 0.016*gauss(x,0.30,0.126)*gauss(y,0,0.096)
            verts.append((x,y,z))
    for i in range(len(sections)-1):
        for j in range(n):
            k = (j+1)%n
            a = i*n
            b = a+n
            faces.append((a+j,a+k,b+k,b+j))
    faces.append(tuple(reversed(range(n))))
    a = (len(sections)-1)*n
    faces.append(tuple(a+i for i in range(n)))
    mesh("Gently cupped open palm",verts,faces,skin,hand)
palm_mesh()

ell("Thumb mound",(0.225,-0.119,0.061),
    (0.196,0.116,0.109),skin,hand,rot=(0,-0.09,-0.10),
    seg=28,rings=18)

finger_data = [
    (-0.148,0.501,0.126,-0.072,0.060),
    (-0.047,0.579,0.166,-0.018,0.062),
    (0.055,0.548,0.183,0.038,0.058),
    (0.151,0.439,0.160,0.088,0.051)
]
for i,(y0,length,lift,spread,r) in enumerate(finger_data):
    x0 = 0.400-0.015*abs(i-1.5)
    z0 = 0.069+0.012*i
    pts = [
        (x0,y0,z0),
        (x0+0.21*length,y0+spread*0.16,z0+lift*0.079),
        (x0+0.49*length,y0+spread*0.44,z0+lift*0.284),
        (x0+0.73*length,y0+spread*0.73,z0+lift*0.639),
        (x0+0.91*length,y0+spread*0.92,z0+lift*0.923),
        (x0+length,y0+spread,z0+lift)
    ]
    tube("Tapered presenting finger %d"%i,pts,
         [r,r*0.965,r*0.903,r*0.823,r*0.687,r*0.401],
         skin,hand,5,12)
    tip = Vector(pts[-1])
    ell("Rounded fingertip",tuple(tip),(0.035,0.032,0.032),
        skin,hand,seg=20,rings=12)
    ell("Red polished fingertip",
        tuple(tip+Vector((-0.028,0.001,0.023))),
        (0.052,0.025,0.012),nails,hand,
        rot=(0,-0.355,0.075*i-0.10),seg=20,rings=12)
    tube("Small finger joint crease",[
        (x0+0.440*length,y0+spread*0.45-0.022,z0+lift*0.26+0.043),
        (x0+0.470*length,y0+spread*0.47,z0+lift*0.29+0.045),
        (x0+0.468*length,y0+spread*0.47+0.017,z0+lift*0.29+0.043)
    ],[0.001,0.003,0.001],skinshadow,hand,3,6)

thumb = [
    (0.133,-0.119,0.045),(0.188,-0.207,0.083),
    (0.232,-0.265,0.161),(0.299,-0.293,0.237),
    (0.368,-0.296,0.285),(0.417,-0.282,0.307)
]
tube("Open thumb",thumb,[0.094,0.088,0.074,0.064,0.050,0.030],
     skin,hand,5,12)
ell("Thumb tip",thumb[-1],(0.036,0.036,0.036),skin,hand,seg=20,rings=12)
ell("Thumb lacquer",(0.393,-0.308,0.323),(0.048,0.016,0.021),
    nails,hand,rot=(0,-0.45,0),seg=20,rings=12)
tube("Curved palm crease",[
    (0.155,-0.151,0.106),(0.206,-0.170,0.132),
    (0.268,-0.163,0.141),(0.326,-0.131,0.146)
],[0.001,0.004,0.004,0.001],skinshadow,hand,4,7)

# ---------------------------------------------------------------------------
# The upright vacuum
# ---------------------------------------------------------------------------

vac = empty("VOSS tangerine upright vacuum")

def shaft_x(z):
    return 2.080+0.177*(z-1.10)

def shaft_y(z):
    return -0.367-0.016*(z-1.10)

def shaft_pt(z):
    return shaft_x(z),shaft_y(z),z

base_sec = [
    (-0.249,1.884,-0.515,1.409,0.785),
    (-0.168,1.884,-0.518,1.467,0.811),
    (-0.080,1.884,-0.518,1.481,0.815),
    (0.016,1.891,-0.513,1.462,0.801),
    (0.122,1.907,-0.499,1.413,0.781),
    (0.234,1.927,-0.476,1.325,0.738),
    (0.379,1.954,-0.435,1.170,0.667),
    (0.511,1.988,-0.389,0.990,0.599),
    (0.624,2.012,-0.342,0.827,0.526),
    (0.688,2.027,-0.319,0.693,0.481)
]
loft("Wide streamlined chrome floor head",base_sec,chrome,vac,88,4,0.649)
base_dense = interp(base_sec,5)

def base_ring(z,mat,r):
    _,cx,cy,rx,ry = sample_section(base_dense,z)
    pts = []
    for i in range(97):
        a = 2*pi*i/96
        pts.append((cx+rx*spow(sin(a),0.649),cy-ry*spow(cos(a),0.649),z))
    tube("Wraparound enamel bumper",pts,r,mat,vac,1,10)

base_ring(-0.070,rubber,0.067)
base_ring(0.001,silveredge,0.036)
base_ring(0.077,orange,0.060)
base_ring(0.137,steel,0.023)

# Bent enamel panel fitted to the actual floor-head cross-sections.
verts,faces = [],[]
for j in range(21):
    t = j/20
    z = 0.166+0.442*t
    _,cx,cy,rx,ry = sample_section(base_dense,z)
    half = 0.876-0.079*t
    for i in range(41):
        u = i/40*2-1
        a = u*half
        x = cx+rx*spow(sin(a),0.649)
        y = cy-ry*spow(cos(a),0.649)-0.018
        zz = z+0.019*(1-u*u)*sin(pi*t)
        verts.append((x,y,zz))
for j in range(20):
    for i in range(40):
        a = j*41+i
        faces.append((a,a+1,a+42,a+41))
mesh("Bright tangerine vacuum bonnet",verts,faces,orange,vac)
for side in (0,40):
    tube("Chrome bonnet reveal",[verts[j*41+side] for j in range(21)],
         0.018,silveredge,vac,1,8)
for j in (0,20):
    tube("Enamel panel border",[verts[j*41+i] for i in range(41)],
         0.017,silveredge,vac,1,8)
tube("Painted bonnet light",[
    (0.938,-1.165,0.236),(1.220,-1.211,0.247),
    (1.622,-1.233,0.249),(1.938,-1.229,0.242)
],[0.001,0.011,0.012,0.001],orangehi,vac,5,8)

for s in (-1,1):
    x = 1.90+s*1.293
    ell("Rubber roller",(x,-0.203,0.156),
        (0.224,0.371,0.347),rubber,vac,seg=32,rings=20)
    ell("Wheel hub",(x+s*0.046,-0.466,0.158),
        (0.178,0.122,0.243),steel,vac,seg=28,rings=18)
    torus("Wheel bright ring",(x+s*0.051,-0.567,0.159),
          0.148,0.194,0.023,chrome,vac,"XZ",48,8)

motor_sec = [
    (0.492,2.034,-0.238,0.610,0.505),
    (0.621,2.041,-0.249,0.623,0.519),
    (0.763,2.049,-0.264,0.596,0.487),
    (0.974,2.067,-0.278,0.526,0.432),
    (1.174,2.084,-0.286,0.436,0.360),
    (1.330,2.101,-0.291,0.338,0.288),
    (1.420,2.113,-0.294,0.280,0.251)
]
loft("Chrome motor housing",motor_sec,chrome,vac,72,5)
motor_dense = interp(motor_sec,5)

for j in range(7):
    z = 0.704+0.071*j
    _,cx,cy,rx,ry = sample_section(motor_dense,z)
    pts = []
    for i in range(21):
        a = -0.818+1.636*i/20
        pts.append((cx+rx*sin(a),cy-ry*cos(a)-0.010,z+0.016*cos(a)))
    tube("Dark ventilation slot",pts,[0.004]+[0.018]*19+[0.004],
         rubber,vac,1,8)
    tube("Vent reflection",[(x,y-0.003,zz+0.020) for x,y,zz in pts],
         0.0055,silveredge,vac,1,6)

torus("Dark motor collar",(2.095,-0.289,1.296),
      0.359,0.307,0.039,steel,vac)
torus("Motor reveal",(2.102,-0.291,1.337),
      0.342,0.293,0.027,silveredge,vac)

def shaft_piece(name,z0,z1,r0,r1,mat):
    root = empty(name,parent=vac)
    length = point_z(root,shaft_pt(z0),shaft_pt(z1))
    sections = [
        (0,0,0,r0*0.935,r0*0.935),
        (length*0.026,0,0,r0,r0),
        (length*0.215,0,0,r0*0.923+r1*0.077,r0*0.923+r1*0.077),
        (length*0.940,0,0,r1,r1),
        (length,0,0,r1*0.965,r1*0.965)
    ]
    loft(name+" lathe",sections,mat,root,48,3)
    return root

shaft_piece("Lower telescoping wand",1.259,4.058,0.301,0.176,chrome)
shaft_piece("Long polished upper wand",3.991,6.488,0.134,0.105,chrome)

for j,(z,h,r,m) in enumerate([
    (1.326,0.078,0.311,steel),
    (1.410,0.057,0.304,silveredge),
    (1.511,0.043,0.286,steel),
    (3.933,0.070,0.190,steel),
    (4.007,0.094,0.189,orange),
    (4.102,0.038,0.168,silveredge),
    (6.145,0.041,0.129,steel),
    (6.204,0.054,0.126,silveredge)
]):
    shaft_piece("Polished ferrule %02d"%j,z,z+h,r,r,m)

for dx,mat,r in [(-0.071,silveredge,0.010),(0.070,steel,0.008)]:
    pts = []
    for i in range(10):
        t = i/9
        z = 1.58+2.304*t
        radius = 0.275*(1-t)+0.180*t
        pts.append((shaft_x(z)+dx,shaft_y(z)-sqrt(radius*radius-dx*dx)-0.005,z))
    tube("Long wand reflection",pts,[0.001]+[r]*8+[0.001],mat,vac,2,7)

handlepath = [
    shaft_pt(6.256),shaft_pt(6.443),
    (3.069,-0.460,6.594),(3.141,-0.464,6.747),
    (3.275,-0.468,6.861),(3.486,-0.473,6.970),
    (3.735,-0.478,7.085)
]
tube("Crooked bakelite handgrip",handlepath,
     [0.112,0.114,0.117,0.124,0.136,0.148,0.145],
     rubber,vac,6,18)
ell("Bakelite rounded end",handlepath[-1],(0.146,0.146,0.146),
    rubber,vac,seg=28,rings=18)
tube("Handle painted rim",[
    (3.016,-0.555,6.418),(3.057,-0.571,6.601),
    (3.149,-0.578,6.751),(3.297,-0.587,6.867),
    (3.497,-0.603,6.975),(3.716,-0.602,7.068)
],[0.001,0.012,0.017,0.018,0.014,0.001],hairshine,vac,5,8)

# ---------------------------------------------------------------------------
# Cloth bag with an anchored deformation shape key
# ---------------------------------------------------------------------------

bagroot = empty("Tangerine bag mounting",(2.996,0.078,2.531),vac)
bag_sec = [
    (-1.721,-0.389,0,0.092,0.106),
    (-1.624,-0.321,0,0.190,0.172),
    (-1.402,-0.237,0.011,0.325,0.258),
    (-1.073,-0.161,0.020,0.442,0.346),
    (-0.633,-0.072,0.025,0.536,0.414),
    (-0.143,0.010,0.023,0.600,0.461),
    (0.347,0.073,0.019,0.627,0.474),
    (0.802,0.092,0.014,0.600,0.438),
    (1.202,0.071,0.008,0.513,0.379),
    (1.493,0.022,0.002,0.412,0.305),
    (1.624,-0.015,0,0.357,0.242),
    (1.679,-0.026,0,0.328,0.207)
]
bag_dense = interp(bag_sec,5)

def bag_deform(p,a,z):
    x,y,z = p
    end = min(1,abs(z)/1.69)
    ripple = (0.013+0.029*end**3)*sin(7*a+0.69*z)+0.007*sin(13*a-1.4*z)
    return x+ripple*sin(a),y-ripple*cos(a),z

bag = loft("Full woven tangerine dust bag",bag_sec,cloth,bagroot,
           80,5,deform=bag_deform)

def bag_position(z,a,offset=0.0):
    _,cx,cy,rx,ry = sample_section(bag_dense,z)
    p = bag_deform((cx+rx*sin(a),cy-ry*cos(a),z),a,z)
    return p[0]+offset*sin(a),p[1]-offset*cos(a),p[2]

bag_parts = [bag]
for j,(a,mat,r) in enumerate([
    (-1.28,orangeink,0.017),(-0.69,clothshadow,0.009),
    (0.679,clothshadow,0.012),(1.268,orangeink,0.021)
]):
    pts = []
    for i in range(22):
        t = i/21
        z = -1.610+3.270*t
        aa = a+0.068*sin(t*pi*1.42+j*0.83)
        pts.append(bag_position(z,aa,0.008))
    bag_parts.append(tube("Long linen seam",pts,[r*0.42]+[r]*20+[r*0.42],
                          mat,bagroot,2,8))

for j,a0 in enumerate([-0.95,-0.59,-0.22,0.12,0.47,0.79,1.08]):
    pts = []
    for i in range(8):
        t = i/7
        z = -1.598+0.762*t
        pts.append(bag_position(z,a0+0.112*sin(pi*t+j),0.010))
    bag_parts.append(tube("Bag gathering at lower neck",pts,
                          [0.005,0.012,0.016,0.014,0.011,0.008,0.004,0.001],
                          clothshadow if j%3 else orangehi,bagroot,3,7))

for j,a0 in enumerate([-0.93,-0.49,-0.09,0.31,0.74,1.07]):
    pts = []
    for i in range(7):
        t = i/6
        z = 1.644-0.545*t
        pts.append(bag_position(z,a0+0.082*sin(t*pi+j),0.010))
    bag_parts.append(tube("Upper bag gathering",pts,
                          [0.005,0.012,0.014,0.011,0.007,0.003,0.001],
                          clothshadow,bagroot,3,7))

bag_keys = []
for part in bag_parts:
    part.shape_key_add(name="Resting linen")
    key = part.shape_key_add(name="Air pressure")
    for vert in key.data:
        x,y,z = vert.co
        _,cx,cy,rx,ry = sample_section(bag_dense,z)
        f = max(0.0,1.0-(abs(z)/1.695)**2)**1.32
        vert.co = (cx+(x-cx)*(1+0.102*f)+0.018*f,
                   cy+(y-cy)*(1+0.158*f),z)
    bag_keys.append(key)

# The bracket visibly bridges the wand and the bag clamp.
torus("Upper dust bag clamp",(2.971,0.078,4.212),
      0.402,0.261,0.056,chrome,vac)
torus("Upper orange seal",(2.971,0.078,4.255),
      0.397,0.258,0.027,orange,vac)
tube("Steel hanging bracket",[
    (shaft_x(4.183),shaft_y(4.183)+0.006,4.183),
    (2.679,-0.300,4.230),(2.732,-0.173,4.264),
    (2.864,-0.150,4.281),(3.117,-0.143,4.279),
    (3.329,-0.105,4.252)
],[0.063,0.063,0.062,0.057,0.054,0.034],chrome,vac,5,12)
tube("Orange clamp inset",[
    (2.726,-0.209,4.278),(2.850,-0.203,4.299),
    (3.107,-0.196,4.297),(3.303,-0.157,4.268)
],[0.007,0.021,0.020,0.003],orange,vac,4,8)
tube("Lower bag inlet",[
    (2.275,-0.120,0.856),(2.404,-0.072,0.846),
    (2.531,0.001,0.868),(2.613,0.065,0.925)
],[0.192,0.174,0.155,0.126],steel,vac,5,16)
ell("Orange inlet cuff",(2.617,0.066,0.926),
    (0.165,0.155,0.149),orange,vac,seg=28,rings=18)

# ---------------------------------------------------------------------------
# Hand gripping the wand. All digits wrap from behind to the front.
# ---------------------------------------------------------------------------

grip = empty("Firm, delicate grip",parent=body)
ell("Gripping palm",(2.722,-0.374,4.993),
    (0.226,0.161,0.342),skin,grip,rot=(0,0.224,0),seg=36,rings=24)
stretched("Transition into gripping palm",
          (2.493,-0.435,4.600),(2.714,-0.429,4.998),
          0.150,0.141,skin,grip)

for j in range(4):
    z = 4.823+0.121*j
    x = shaft_x(z)
    y = shaft_y(z)
    pts = [
        (x-0.037,y+0.084,z-0.036),
        (x+0.104,y+0.078,z-0.003),
        (x+0.173,y+0.010,z+0.033),
        (x+0.175,y-0.088,z+0.064),
        (x+0.111,y-0.163,z+0.077),
        (x+0.018,y-0.183,z+0.063),
        (x-0.078,y-0.170,z+0.030),
        (x-0.126,y-0.133,z-0.004)
    ]
    if j==3:
        pts = [(a+0.004,b,c+0.019) for a,b,c in pts]
    tube("Finger curled around handle %d"%j,pts,
         [0.074,0.069,0.065,0.062,0.059,0.056,0.048,0.029],
         skin,grip,4,12)
    tip = Vector(pts[-1])
    ell("Gripping fingertip",tuple(tip),(0.035,0.035,0.039),
        skin,grip,seg=18,rings=12)
    ell("Red nail on gripping hand",
        tuple(tip+Vector((0.017,-0.032,0.018))),
        (0.041,0.012,0.024),nails,grip,
        rot=(0,-0.43,0),seg=18,rings=12)

gripthumb = [
    (2.599,-0.438,4.865),(2.551,-0.504,4.974),
    (2.565,-0.558,5.084),(2.608,-0.603,5.180),
    (2.672,-0.629,5.254),(2.753,-0.635,5.311),
    (2.830,-0.609,5.334)
]
tube("Thumb crossing handle",gripthumb,
     [0.099,0.091,0.079,0.070,0.062,0.048,0.027],
     skin,grip,5,12)
ell("Gripping thumb tip",gripthumb[-1],(0.033,0.032,0.035),
    skin,grip,seg=18,rings=12)
ell("Gripping thumb lipstick-red nail",(2.796,-0.648,5.330),
    (0.054,0.014,0.025),nails,grip,rot=(0,-0.28,0),seg=20,rings=12)

# ---------------------------------------------------------------------------
# Studio
# ---------------------------------------------------------------------------

def area(name,loc,target,power,size,tint):
    data = bpy.data.lights.new(name,"AREA")
    data.energy = power
    data.shape = "DISK"
    data.size = size
    data.color = tint
    o = bpy.data.objects.new(name,data)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
    return o

area("Large warm illustrated key",(-4.75,-6.85,10.35),
     (-0.65,0,4.83),690,5.4,(1.0,0.82,0.70))
area("Soft blue fill",(4.65,-6.1,6.15),
     (-0.10,0,4.55),390,4.9,(0.76,0.87,1.0))
area("Silk hair rim",(-2.4,2.4,9.75),
     (-0.55,0,5.49),560,4.1,(0.70,0.82,1.0))
area("Warm chrome edge",(5.35,1.45,6.83),
     (1.42,0.05,3.93),385,3.9,(1.0,0.69,0.43))
area("Gentle portrait bounce",(-0.7,-5.4,3.1),
     (-0.70,0.0,6.45),100,4.8,(1.0,0.83,0.73))

camera_data = bpy.data.cameras.new("Orthographic portrait camera")
camera = bpy.data.objects.new("Orthographic portrait camera",camera_data)
scene.collection.objects.link(camera)
scene.camera = camera
camera_data.type = "ORTHO"
camera_data.ortho_scale = 8.68
camera_data.lens = 65
camera_data.clip_start = 0.1
camera_data.clip_end = 100.0
camera.location = (0,-18.5,4.18)
camera.rotation_euler = (pi/2,0,0)

# ---------------------------------------------------------------------------
# Animation: anticipation, open sweep, head tilt, two breaths, held finish
# ---------------------------------------------------------------------------

def key_transform(o,f,loc=False,rot=False,scale=False):
    if loc:
        o.keyframe_insert(data_path="location",frame=f)
    if rot:
        path = "rotation_quaternion" if o.rotation_mode=="QUATERNION" else "rotation_euler"
        o.keyframe_insert(data_path=path,frame=f)
    if scale:
        o.keyframe_insert(data_path="scale",frame=f)

for frame in range(1,73):
    u = smoothstep((frame-7)/42.0)
    settle = smoothstep((frame-44)/14.0)
    anticipation = sin(pi*max(0,min(1,(frame-1)/13.0)))**2
    arc = sin(pi*u)

    # The wrist sweeps forward around the torso, not through it.
    # Wide, readable palm silhouettes are retained at both ends of the shot.
    wrist = Vector((
        -2.654+1.785*u+0.075*settle-0.055*anticipation,
        -0.904-0.598*arc-0.248*u,
        3.799-0.419*arc+0.016*u+0.097*settle+0.037*anticipation
    ))
    start = left_elbow+Vector((
        -0.028+0.082*u,-0.227,0.041+0.025*u
    ))
    arm_length = point_z(present_arm,start,wrist)
    present_arm.scale = (1.0-0.008*u,1.0-0.008*u,arm_length)
    key_transform(present_arm,frame,True,True,True)

    hand.location = wrist
    hand.rotation_mode = "XYZ"
    hand.rotation_euler = (
        -0.397+0.823*u+0.115*arc,
        -0.090-0.104*arc-0.066*u+0.040*settle,
        -pi+0.117+(pi-0.192)*u
    )
    key_transform(hand,frame,True,True)

    # She begins with a lifted chin and leans toward the cleaner.
    h = smoothstep((frame-12)/36.0)
    hs = smoothstep((frame-44)/14.0)
    headpivot.rotation_mode = "XYZ"
    headpivot.rotation_euler = (
        math.radians(-5.8-2.45*h+0.78*hs),
        math.radians(1.8+12.2*h-2.2*hs),
        math.radians(6.3+5.25*h-0.85*hs)
    )
    key_transform(headpivot,frame,rot=True)

    active = min(frame,59)
    for i,ep in enumerate(earrings):
        pendulum = 0.0
        if 12<active<59:
            q = (active-12)/47
            pendulum = sin(pi*q)*sin(3.3*pi*q)*0.087
        ep.rotation_euler = (
            0.0,
            -headpivot.rotation_euler.y*0.80+pendulum*(1 if i==0 else 0.85),
            0.0
        )
        key_transform(ep,frame,rot=True)

    bagtime = min(frame,58)
    puff1 = sin(pi*max(0,min(1,(bagtime-3)/28.0)))**2
    puff2 = sin(pi*max(0,min(1,(bagtime-27)/31.0)))**2
    pressure = 0.67*puff1+0.98*puff2
    for k in bag_keys:
        k.value = pressure
        k.keyframe_insert(data_path="value",frame=frame)

    drift.value = smoothstep((frame-1)/59.0)
    drift.keyframe_insert(data_path="value",frame=frame)

    push = smoothstep((frame-1)/58.0)
    camera_data.ortho_scale = 8.68-0.156*push
    camera_data.keyframe_insert(data_path="ortho_scale",frame=frame)
    camera.location = (0.002-0.018*push,-18.5,4.180+0.030*push)
    key_transform(camera,frame,loc=True)

# ---------------------------------------------------------------------------
# Render
# ---------------------------------------------------------------------------

scene.frame_set(1)
for frame in frames:
    scene.frame_set(frame)
    scene.render.filepath = os.path.join(args.out,"frame_%04d.png"%frame)
    bpy.ops.render.render(write_still=True)
    print("Nilda Voss: rendered frame %04d to %s" %
          (frame,scene.render.filepath),flush=True)