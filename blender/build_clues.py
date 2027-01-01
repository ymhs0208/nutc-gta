"""Build campus clue props for NUTC DRIVE W17/W18.

Creates a new collection with named objects Base, Clue_A, Clue_B and Clue_C.
Does not delete the existing scene. Saves model.blend and exports assets/model.glb.

Run from the repository root:
    blender --background --python blender/build_clues.py
"""

from __future__ import annotations

import math
import os
import sys

import bpy
from mathutils import Vector


ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir))
BLEND_PATH = os.path.join(ROOT, "model.blend")
GLB_PATH = os.path.join(ROOT, "assets", "model.glb")
COLLECTION_NAME = "NUTC_Sanmin_Clues"
EXPORT_NAMES = ("Base", "Clue_A", "Clue_B", "Clue_C")


def argv_after_dash():
    if "--" in sys.argv:
        return sys.argv[sys.argv.index("--") + 1 :]
    return []


def principled(mat):
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
        output = nodes.get("Material Output") or nodes.new("ShaderNodeOutputMaterial")
        mat.node_tree.links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
    return bsdf


def set_input(bsdf, names, value):
    for name in names:
        socket = bsdf.inputs.get(name)
        if socket is not None:
            socket.default_value = value
            return


def make_material(name, color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    bsdf = principled(mat)
    rgba = (*color, 1.0) if len(color) == 3 else color
    set_input(bsdf, ("Base Color",), rgba)
    set_input(bsdf, ("Roughness",), roughness)
    set_input(bsdf, ("Metallic",), metallic)
    if emission is not None:
        emit = (*emission, 1.0) if len(emission) == 3 else emission
        set_input(bsdf, ("Emission Color", "Emission"), emit)
        set_input(bsdf, ("Emission Strength",), emission_strength)
    mat.diffuse_color = rgba
    return mat


def link_object(obj, collection):
    for coll in list(obj.users_collection):
        coll.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


def shade_smooth(obj):
    mesh = obj.data
    if hasattr(mesh, "shade_smooth"):
        mesh.shade_smooth()
    else:
        for poly in mesh.polygons:
            poly.use_smooth = True


def apply_mesh(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    obj.select_set(False)


def add_cube(name, location, scale, collection, material):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    apply_mesh(obj)
    obj.data.materials.append(material)
    return link_object(obj, collection)


def add_cylinder(name, location, radius, depth, collection, material, vertices=16, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    apply_mesh(obj)
    obj.data.materials.append(material)
    shade_smooth(obj)
    return link_object(obj, collection)


def add_uv_sphere(name, location, radius, collection, material, segments=16, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, radius=radius, location=location
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    shade_smooth(obj)
    return link_object(obj, collection)


def add_cone(name, location, radius1, depth, collection, material, vertices=12, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices, radius1=radius1, radius2=0.0, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    shade_smooth(obj)
    return link_object(obj, collection)


def add_torus(name, location, major, minor, collection, material, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major,
        minor_radius=minor,
        major_segments=18,
        minor_segments=8,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    shade_smooth(obj)
    return link_object(obj, collection)


def join_named(target_name, objects, collection):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = target_name
    if joined.data:
        joined.data.name = target_name
    link_object(joined, collection)
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    # Keep the origin on the ground plane so Three.js can plant the prop easily.
    min_z = min((joined.matrix_world @ Vector(corner)).z for corner in joined.bound_box)
    joined.location.z -= min_z
    bpy.context.view_layer.update()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    joined.location = (0.0, 0.0, 0.0)
    return joined


def ensure_collection():
    scene = bpy.context.scene
    collection = bpy.data.collections.get(COLLECTION_NAME)
    if collection is None:
        collection = bpy.data.collections.new(COLLECTION_NAME)
    if collection.name not in scene.collection.children:
        scene.collection.children.link(collection)
    # Replace only our previous export objects so reruns stay idempotent.
    for name in EXPORT_NAMES:
        old = bpy.data.objects.get(name)
        if old is not None:
            bpy.data.objects.remove(old, do_unlink=True)
    return collection


def build_base(collection, mats):
    parts = [
        add_cylinder("Base_plinth", (0, 0, 0.08), 1.15, 0.16, collection, mats["navy"], vertices=8),
        add_cylinder("Base_ring", (0, 0, 0.18), 0.92, 0.08, collection, mats["gold"], vertices=8),
        add_cube("Base_plaque", (0, 0.78, 0.42), (0.72, 0.06, 0.28), collection, mats["cream"]),
        add_cube("Base_stripe", (0, 0.82, 0.42), (0.58, 0.02, 0.06), collection, mats["teal"]),
    ]
    base = join_named("Base", parts, collection)
    base.location = (0.0, 0.0, 0.0)
    return base


def build_clue_a(collection, mats):
    # 正門石柱：雙柱門框與金色校徽，對應三民路正門。
    parts = [
        add_cube("A_left", (-0.42, 0, 0.95), (0.22, 0.22, 1.9), collection, mats["stone"]),
        add_cube("A_right", (0.42, 0, 0.95), (0.22, 0.22, 1.9), collection, mats["stone"]),
        add_cube("A_lintel", (0, 0, 1.95), (1.18, 0.26, 0.18), collection, mats["navy"]),
        add_cube("A_cap", (0, 0, 2.12), (1.28, 0.3, 0.1), collection, mats["gold"]),
        add_cylinder("A_emblem", (0, 0.16, 1.28), 0.22, 0.06, collection, mats["gold"], vertices=12, rotation=(math.pi / 2, 0, 0)),
        add_cylinder("A_core", (0, 0.2, 1.28), 0.1, 0.05, collection, mats["teal"], vertices=10, rotation=(math.pi / 2, 0, 0)),
        add_cube("A_step", (0, 0, 0.06), (1.2, 0.7, 0.12), collection, mats["navy"]),
    ]
    clue = join_named("Clue_A", parts, collection)
    clue.location = (-2.4, 0.0, 0.0)
    return clue


def build_clue_b(collection, mats):
    # 圖書館書冊：展開的書與木質閱覽架，對應中商大樓圖書館。
    parts = [
        add_cube("B_stand", (0, 0, 0.45), (0.18, 0.18, 0.9), collection, mats["wood"]),
        add_cube("B_foot", (0, 0, 0.06), (0.7, 0.5, 0.12), collection, mats["wood"]),
        add_cube("B_left", (-0.28, 0, 1.02), (0.52, 0.7, 0.06), collection, mats["book"]),
        add_cube("B_right", (0.28, 0, 1.02), (0.52, 0.7, 0.06), collection, mats["book"]),
        add_cube("B_page_l", (-0.26, 0, 1.07), (0.46, 0.62, 0.03), collection, mats["page"]),
        add_cube("B_page_r", (0.26, 0, 1.07), (0.46, 0.62, 0.03), collection, mats["page"]),
        add_cube("B_spine", (0, 0, 1.04), (0.08, 0.72, 0.1), collection, mats["gold"]),
        add_cube("B_ribbon", (0.12, 0.28, 0.92), (0.05, 0.08, 0.28), collection, mats["teal"]),
    ]
    left = bpy.data.objects["B_left"]
    right = bpy.data.objects["B_right"]
    left.rotation_euler[1] = math.radians(-18)
    right.rotation_euler[1] = math.radians(18)
    apply_mesh(left)
    apply_mesh(right)
    clue = join_named("Clue_B", parts, collection)
    clue.location = (0.0, 2.4, 0.0)
    return clue


def build_clue_c(collection, mats):
    # 體育館籃球：橘色籃球、簡化籃框與立柱，對應體育館。
    parts = [
        add_cylinder("C_pole", (0, -0.35, 0.85), 0.07, 1.7, collection, mats["steel"], vertices=10),
        add_cube("C_board", (0, -0.18, 1.62), (0.7, 0.06, 0.46), collection, mats["cream"]),
        add_cube("C_board_rim", (0, -0.14, 1.62), (0.28, 0.02, 0.2), collection, mats["navy"]),
        add_torus("C_hoop", (0, 0.08, 1.42), 0.22, 0.025, collection, mats["orange"], rotation=(math.pi / 2, 0, 0)),
        add_uv_sphere("C_ball", (0.38, 0.28, 0.28), 0.26, collection, mats["ball"], segments=14, rings=8),
        add_torus("C_seam", (0.38, 0.28, 0.28), 0.255, 0.012, collection, mats["navy"], rotation=(0, math.pi / 2, 0)),
        add_cube("C_base", (0, -0.2, 0.06), (0.7, 0.7, 0.12), collection, mats["navy"]),
    ]
    clue = join_named("Clue_C", parts, collection)
    clue.location = (2.4, 0.0, 0.0)
    return clue


def select_export_objects():
    bpy.ops.object.select_all(action="DESELECT")
    selected = []
    for name in EXPORT_NAMES:
        obj = bpy.data.objects.get(name)
        if obj is None:
            raise RuntimeError("Missing required object: " + name)
        obj.select_set(True)
        selected.append(obj)
        for child in obj.children:
            child.select_set(True)
    bpy.context.view_layer.objects.active = selected[0]
    return selected


def export_glb():
    os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)
    kwargs = dict(
        filepath=GLB_PATH,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
    )
    try:
        bpy.ops.export_scene.gltf(**kwargs)
    except TypeError:
        kwargs.pop("export_apply", None)
        bpy.ops.export_scene.gltf(**kwargs)


def main():
    extra = argv_after_dash()
    blend_path = extra[0] if extra else BLEND_PATH
    collection = ensure_collection()
    mats = {
        "navy": make_material("NUTC_Navy", (0.07, 0.13, 0.24), roughness=0.38, metallic=0.15),
        "gold": make_material("NUTC_Gold", (0.86, 0.68, 0.22), roughness=0.28, metallic=0.72),
        "teal": make_material("NUTC_Teal", (0.12, 0.55, 0.52), roughness=0.35, metallic=0.08),
        "cream": make_material("NUTC_Cream", (0.93, 0.9, 0.8), roughness=0.5),
        "stone": make_material("NUTC_Stone", (0.62, 0.64, 0.66), roughness=0.7),
        "wood": make_material("NUTC_Wood", (0.38, 0.22, 0.12), roughness=0.62),
        "book": make_material("NUTC_Book", (0.18, 0.32, 0.58), roughness=0.48),
        "page": make_material("NUTC_Page", (0.95, 0.93, 0.86), roughness=0.55),
        "steel": make_material("NUTC_Steel", (0.55, 0.58, 0.62), roughness=0.3, metallic=0.8),
        "orange": make_material("NUTC_Orange", (0.9, 0.38, 0.08), roughness=0.4, metallic=0.2),
        "ball": make_material(
            "NUTC_Ball",
            (0.86, 0.32, 0.08),
            roughness=0.55,
            emission=(0.86, 0.32, 0.08),
            emission_strength=0.15,
        ),
    }
    build_base(collection, mats)
    build_clue_a(collection, mats)
    build_clue_b(collection, mats)
    build_clue_c(collection, mats)
    select_export_objects()
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    export_glb()
    missing = [name for name in EXPORT_NAMES if bpy.data.objects.get(name) is None]
    if missing:
        raise RuntimeError("Export objects missing after build: " + ", ".join(missing))
    if not os.path.isfile(GLB_PATH) or os.path.getsize(GLB_PATH) < 1000:
        raise RuntimeError("GLB export failed: " + GLB_PATH)
    print("Saved", blend_path)
    print("Exported", GLB_PATH, os.path.getsize(GLB_PATH), "bytes")
    print("Objects:", ", ".join(EXPORT_NAMES))


if __name__ == "__main__":
    main()
