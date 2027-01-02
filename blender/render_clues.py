"""Studio renders of the W17 clue models.

    blender --background model.blend --python blender/render_clues.py
"""

from __future__ import annotations

import math
import os

import bpy
from mathutils import Vector


ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir))
OUT = os.path.join(ROOT, "docs", "renders")
EXPORT_NAMES = ("Base", "Clue_A", "Clue_B", "Clue_C")
HERO_LAYOUT = {
    "Clue_A": (-4.85, 0.18, 0.0),
    "Base": (0.15, -2.55, 0.0),
    "Clue_B": (2.15, 0.72, 0.0),
    "Clue_C": (6.55, 0.05, 0.0),
}
CLOSE_VIEW = {
    "Clue_A": Vector((0.18, -1.0, 0.22)),
    "Clue_B": Vector((0.30, -0.72, 0.70)),
    "Clue_C": Vector((0.46, -1.0, 0.10)),
    "Base": Vector((0.26, -1.0, 0.42)),
}
CLOSE_MARGIN = {
    "Clue_A": 0.028,
    "Clue_B": 0.022,
    "Clue_C": 0.030,
    "Base": 0.034,
}
PREVIEW = os.environ.get("CLUE_RENDER_PREVIEW") == "1"
ONLY = os.environ.get("CLUE_RENDER_ONLY", "").strip()


def enable_cutout_materials():
    for mat in bpy.data.materials:
        if "Mark100" not in mat.name:
            continue
        mat.blend_method = "CLIP"
        if hasattr(mat, "shadow_method"):
            mat.shadow_method = "CLIP"
        mat.alpha_threshold = 0.35
        if mat.use_nodes:
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            tex = next((node for node in mat.node_tree.nodes if node.type == "TEX_IMAGE"), None)
            if bsdf and tex:
                mat.node_tree.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])


def hide_default_scene():
    for name in ("Cube", "Light", "Camera"):
        obj = bpy.data.objects.get(name)
        if obj:
            obj.hide_render = True
            obj.hide_viewport = True


def setup_world():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24 if PREVIEW else 64
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 10
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.use_fast_gi = False
    scene.render.resolution_x = 960 if PREVIEW else 1920
    scene.render.resolution_y = 540 if PREVIEW else 1080
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    scene.render.filepath = os.path.join(OUT, "hero.png")
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - High Contrast"
    except Exception:
        try:
            scene.view_settings.view_transform = "AgX"
            scene.view_settings.look = "AgX - Medium High Contrast"
        except Exception:
            scene.view_settings.view_transform = "Filmic"
    scene.view_settings.exposure = -0.12
    scene.view_settings.gamma = 1.0
    world = scene.world or bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    nodes.clear()
    bg = nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.72, 0.74, 0.76, 1)
    bg.inputs["Strength"].default_value = 0.62
    out = nodes.new("ShaderNodeOutputWorld")
    links.new(bg.outputs["Background"], out.inputs["Surface"])


def studio_material(name, color, roughness=0.7):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1)
        bsdf.inputs["Roughness"].default_value = roughness
    return mat


def add_studio():
    for name in ("StudioFloor", "StudioWall", "StudioCove"):
        leftover = bpy.data.objects.get(name)
        if leftover:
            bpy.data.objects.remove(leftover, do_unlink=True)
    # Seamless cyclorama: floor, quarter-round cove, then a tall back wall.
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=36, y_subdivisions=48, size=1.0, location=(0, 0, 0))
    cove = bpy.context.active_object
    cove.name = "StudioFloor"
    width = 64.0
    y_front = -18.0
    depth = 42.0
    curve_start = 6.4
    radius = 6.0
    wall_top = 16.0
    mesh = cove.data
    for vert in mesh.vertices:
        u = vert.co.x + 0.5
        v = vert.co.y + 0.5
        x = (u - 0.5) * width
        along = y_front + v * depth
        if along <= curve_start:
            y = along
            z = -0.004
        else:
            rise = along - curve_start
            if rise <= radius:
                ang = (rise / radius) * math.pi * 0.5
                y = curve_start + math.sin(ang) * radius
                z = (1.0 - math.cos(ang)) * radius
            else:
                y = curve_start + radius
                z = radius + (rise - radius) * ((wall_top - radius) / max(depth - (curve_start - y_front) - radius, 0.001))
        vert.co.x = x
        vert.co.y = y
        vert.co.z = z
    mesh.update()
    cove.data.materials.append(studio_material("StudioCoveMat", (0.82, 0.83, 0.84), 0.82))
    for poly in mesh.polygons:
        poly.use_smooth = True


def add_light(name, location, energy, size=2.4, color=(1, 1, 1)):
    existing = bpy.data.objects.get(name)
    if existing:
        bpy.data.objects.remove(existing, do_unlink=True)
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = location
    bpy.context.scene.collection.objects.link(obj)
    return obj


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def setup_camera():
    existing = bpy.data.objects.get("StudioCamera")
    if existing:
        bpy.data.objects.remove(existing, do_unlink=True)
    cam_data = bpy.data.cameras.new("StudioCamera")
    cam_data.lens = 70
    cam = bpy.data.objects.new("StudioCamera", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    return cam


def mesh_points(names):
    pts = []
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for name in names:
        obj = bpy.data.objects[name].evaluated_get(depsgraph)
        mesh = obj.to_mesh()
        matrix = obj.matrix_world
        step = 1 if len(mesh.vertices) < 2500 else 2
        for index, vert in enumerate(mesh.vertices):
            if index % step == 0:
                pts.append(matrix @ vert.co)
        obj.to_mesh_clear()
    return pts


def bounds_of(names):
    pts = mesh_points(names)
    xs = [p.x for p in pts]
    ys = [p.y for p in pts]
    zs = [p.z for p in pts]
    min_c = Vector((min(xs), min(ys), min(zs)))
    max_c = Vector((max(xs), max(ys), max(zs)))
    return min_c, max_c, (min_c + max_c) * 0.5


def set_visible(names):
    visible = set(names)
    for name in EXPORT_NAMES:
        obj = bpy.data.objects.get(name)
        if obj:
            obj.hide_render = name not in visible
            obj.hide_viewport = name not in visible


def place_hero():
    for name, location in HERO_LAYOUT.items():
        obj = bpy.data.objects.get(name)
        if obj:
            obj.location = location
    bpy.context.view_layer.update()


def place_origin(names):
    for name in names:
        obj = bpy.data.objects.get(name)
        if obj:
            obj.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()


def projected_bounds(cam, names):
    from bpy_extras.object_utils import world_to_camera_view

    scene = bpy.context.scene
    xs, ys = [], []
    for point in mesh_points(names):
        co = world_to_camera_view(scene, cam, point)
        xs.append(co.x)
        ys.append(co.y)
    return min(xs), max(xs), min(ys), max(ys)


def render_view(path, names, margin=0.08, view_dir=None):
    set_visible(names)
    _min_c, _max_c, center = bounds_of(names)
    cam = bpy.context.scene.camera
    scene = bpy.context.scene
    direction = (view_dir or Vector((0.32, -1.0, 0.30))).normalized()
    target = center.copy()
    dist = max((_max_c - _min_c).length, 1.0)
    usable = 1.0 - margin * 2.0
    for _ in range(8):
        cam.location = target + direction * dist
        look_at(cam, target)
        x0, x1, y0, y1 = projected_bounds(cam, names)
        span = max(x1 - x0, y1 - y0, 1e-4)
        dist *= span / usable
        # Recenter the projected silhouette so the subject sits in the frame.
        mid_x = (x0 + x1) * 0.5
        mid_y = (y0 + y1) * 0.5
        right = cam.matrix_world.to_quaternion() @ Vector((1.0, 0.0, 0.0))
        up = cam.matrix_world.to_quaternion() @ Vector((0.0, 1.0, 0.0))
        shift = dist * math.tan(cam.data.angle * 0.5)
        aspect = scene.render.resolution_x / scene.render.resolution_y
        target = target + right * ((mid_x - 0.5) * 2.0 * shift) + up * ((mid_y - 0.5) * 2.0 * shift / aspect)
    cam.location = target + direction * dist
    look_at(cam, target)
    x0, x1, y0, y1 = projected_bounds(cam, names)
    print(
        "Frame",
        os.path.basename(path),
        "x",
        round(x0, 3),
        round(x1, 3),
        "y",
        round(y0, 3),
        round(y1, 3),
    )
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("Wrote", path)


def main():
    os.makedirs(OUT, exist_ok=True)
    hide_default_scene()
    enable_cutout_materials()
    setup_world()
    add_studio()
    add_light("Key", (3.6, -5.0, 5.8), 920, 5.2, (1.0, 0.97, 0.92))
    add_light("Fill", (-4.8, -2.6, 3.0), 380, 8.2, (0.90, 0.94, 1.0))
    add_light("Rim", (-0.2, 4.2, 5.0), 460, 3.6, (1.0, 0.98, 0.94))
    add_light("Bounce", (0.2, -1.8, 0.28), 110, 7.6, (1.0, 0.96, 0.90))
    setup_camera()
    closeups = {
        "Clue_A": "clue-a.png",
        "Clue_B": "clue-b.png",
        "Clue_C": "clue-c.png",
        "Base": "base.png",
    }
    wanted = {item.strip() for item in ONLY.split(",") if item.strip()} if ONLY else set()
    if not wanted or "hero" in wanted:
        place_hero()
        render_view(
            os.path.join(OUT, "hero.png"),
            ("Clue_A", "Clue_B", "Clue_C"),
            margin=0.028,
            view_dir=Vector((0.18, -1.0, 0.26)),
        )
    for name, filename in closeups.items():
        key = filename.replace(".png", "")
        if wanted and name not in wanted and key not in wanted:
            continue
        place_origin(EXPORT_NAMES)
        render_view(os.path.join(OUT, filename), (name,), margin=CLOSE_MARGIN[name], view_dir=CLOSE_VIEW[name])
    place_origin(EXPORT_NAMES)
    set_visible(EXPORT_NAMES)


if __name__ == "__main__":
    main()
