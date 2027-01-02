"""Build polished campus clue props for NUTC DRIVE W17/W18.

Creates Base, Clue_A, Clue_B and Clue_C in collection NUTC_Sanmin_Clues.
Does not delete the existing scene. Saves model.blend and exports assets/model.glb.

    blender --background --python blender/build_clues.py
"""

from __future__ import annotations

import math
import os
import subprocess

import bmesh
import bpy
from mathutils import Euler, Vector


ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir))
BLEND_PATH = os.path.join(ROOT, "model.blend")
GLB_PATH = os.path.join(ROOT, "assets", "model.glb")
COLLECTION_NAME = "NUTC_Sanmin_Clues"
EXPORT_NAMES = ("Base", "Clue_A", "Clue_B", "Clue_C")
TEXTURE_DIR = os.path.join(ROOT, "blender", "textures")
BAKER = os.path.join(ROOT, "blender", "bake_labels.py")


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


def make_material(name, color, roughness=0.45, metallic=0.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    bsdf = principled(mat)
    rgba = (*color, 1.0) if len(color) == 3 else color
    set_input(bsdf, ("Base Color",), rgba)
    set_input(bsdf, ("Roughness",), roughness)
    set_input(bsdf, ("Metallic",), metallic)
    mat.diffuse_color = rgba
    return mat


def image_material(name, path, roughness=0.42, metallic=0.0, interpolation="Cubic", bump=0.0, extend=False):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    tex = nodes.new("ShaderNodeTexImage")
    image = bpy.data.images.load(path)
    image.colorspace_settings.name = "sRGB"
    tex.image = image
    tex.interpolation = interpolation
    tex.extension = "EXTEND" if extend else "REPEAT"
    bsdf.inputs["Roughness"].default_value = roughness
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if bump:
        bump_node = nodes.new("ShaderNodeBump")
        bump_node.inputs["Strength"].default_value = bump
        bump_node.inputs["Distance"].default_value = 0.012
        links.new(tex.outputs["Color"], bump_node.inputs["Height"])
        links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
    return mat


def ball_material(name, color_path, normal_path):
    mat = image_material(name, color_path, roughness=0.48)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    tex = nodes.new("ShaderNodeTexImage")
    image = bpy.data.images.load(normal_path)
    image.colorspace_settings.name = "Non-Color"
    tex.image = image
    tex.interpolation = "Cubic"
    normal = nodes.new("ShaderNodeNormalMap")
    normal.inputs["Strength"].default_value = 1.15
    links.new(tex.outputs["Color"], normal.inputs["Color"])
    links.new(normal.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def bake(args):
    os.makedirs(TEXTURE_DIR, exist_ok=True)
    subprocess.check_call(["python3", BAKER, *args])


def link_object(obj, collection):
    for coll in list(obj.users_collection):
        coll.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def apply_transforms(obj):
    activate(obj)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)


def shade_smooth(obj, angle=math.radians(35)):
    activate(obj)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=angle)
    except Exception:
        mesh = obj.data
        if hasattr(mesh, "shade_smooth"):
            mesh.shade_smooth()
        else:
            bpy.ops.object.shade_smooth()


def add_bevel(obj, width=0.012, segments=3):
    activate(obj)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = 2 if segments >= 2 else segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(30)
    bpy.ops.object.modifier_apply(modifier=mod.name)


def orient_readable_uv(obj):
    """Keep printed page text upright and unmirrored when viewed from the front."""
    mesh = obj.data
    uv = mesh.uv_layers.active.data
    world = obj.matrix_world
    samples = []
    for poly in mesh.polygons:
        for loop_index in poly.loop_indices:
            co = world @ mesh.vertices[mesh.loops[loop_index].vertex_index].co
            samples.append((loop_index, co))
    # Camera looks from -Y, so screen-right follows +X and page-up follows +Y.
    rights = [co.x for _, co in samples]
    ups = [co.y for _, co in samples]
    min_r, max_r = min(rights), max(rights)
    min_u, max_u = min(ups), max(ups)
    span_r = max(max_r - min_r, 1e-8)
    span_u = max(max_u - min_u, 1e-8)
    for loop_index, co in samples:
        uv[loop_index].uv = ((co.x - min_r) / span_r, (co.y - min_u) / span_u)


def assign_tiled_uvs(obj, scale):
    """Tile a material at a constant world scale so stone grain and wood rings stay readable."""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    wood = bool(mesh.materials) and "Wood" in mesh.materials[0].name
    span_x = max(v.co.x for v in mesh.vertices) - min(v.co.x for v in mesh.vertices)
    span_y = max(v.co.y for v in mesh.vertices) - min(v.co.y for v in mesh.vertices)
    grain_along_x = span_x >= span_y
    for poly in mesh.polygons:
        normal = poly.normal
        ax, ay, az = abs(normal.x), abs(normal.y), abs(normal.z)
        for loop_index in poly.loop_indices:
            co = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            if az >= ax and az >= ay:
                if wood and grain_along_x:
                    # Grain variation follows texture V, so swap axes on wide boards.
                    uv_layer[loop_index].uv = (co.y * scale, co.x * scale)
                else:
                    uv_layer[loop_index].uv = (co.x * scale, co.y * scale)
            elif ay >= ax:
                uv_layer[loop_index].uv = (co.x * scale, co.z * scale)
            else:
                uv_layer[loop_index].uv = (co.y * scale, co.z * scale)


def assign_box_uvs(obj):
    """Map every face to the full 0-1 UV square so titles and page text stay readable."""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    for poly in mesh.polygons:
        normal = poly.normal
        ax, ay, az = abs(normal.x), abs(normal.y), abs(normal.z)
        mapped = []
        for loop_index in poly.loop_indices:
            co = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            if az >= ax and az >= ay:
                mapped.append((co.x, co.y, loop_index))
            elif ay >= ax:
                mapped.append((co.x, co.z, loop_index))
            else:
                mapped.append((co.y, co.z, loop_index))
        xs = [item[0] for item in mapped]
        ys = [item[1] for item in mapped]
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        span_x = max(max_x - min_x, 1e-8)
        span_y = max(max_y - min_y, 1e-8)
        for x, y, loop_index in mapped:
            uv_layer[loop_index].uv = ((x - min_x) / span_x, (y - min_y) / span_y)


def finish(obj, collection, material, bevel=0.01, smooth=True, project=False, box_uv=True, tile=0.0):
    apply_transforms(obj)
    if material is not None:
        obj.data.materials.clear()
        obj.data.materials.append(material)
    if bevel:
        add_bevel(obj, bevel)
    if tile or project:
        assign_tiled_uvs(obj, tile or 2.6)
    elif box_uv:
        assign_box_uvs(obj)
    if smooth:
        shade_smooth(obj)
    return link_object(obj, collection)


def add_cube(name, location, size, collection, material, rotation=(0, 0, 0), bevel=0.012, project=False, tile=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    grain = tile
    if not grain and project:
        grain = 1.85 if material and "Wood" in material.name else 1.05
    return finish(obj, collection, material, bevel=bevel, smooth=True, project=project, tile=grain)


def add_cylinder(name, location, radius, depth, collection, material, vertices=24, rotation=(0, 0, 0), bevel=0.008, project=False, tile=0.0):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    grain = tile or (0.85 if project else 0.0)
    return finish(obj, collection, material, bevel=bevel, smooth=True, project=project, tile=grain)


def add_uv_sphere(name, location, radius, collection, material, segments=32, rings=18):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, radius=radius, location=location
    )
    obj = bpy.context.active_object
    obj.name = name
    return finish(obj, collection, material, bevel=0, smooth=True, box_uv=False)


def add_torus(name, location, major, minor, collection, material, rotation=(0, 0, 0), major_seg=28, minor_seg=10):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major,
        minor_radius=minor,
        major_segments=major_seg,
        minor_segments=minor_seg,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.active_object
    obj.name = name
    return finish(obj, collection, material, bevel=0, smooth=True, box_uv=False)


def add_label_plane(name, location, size, collection, material, rotation=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], 1)
    # Keep Blender's default plane UVs so rotated page decals are not mirrored.
    return finish(obj, collection, material, bevel=0, smooth=False, box_uv=False)


def add_strut(name, start, end, radius, collection, material, vertices=6):
    start_v = Vector(start)
    end_v = Vector(end)
    direction = end_v - start_v
    length = max(direction.length, 0.001)
    mid = (start_v + end_v) * 0.5
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=length, location=mid)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    return finish(obj, collection, material, bevel=0, smooth=True, box_uv=False)


def scale_meshes_around(objects, origin, factor):
    """Shrink already-built book parts to real reading size without rebuilding UVs."""
    bpy.context.view_layer.update()
    pivot = Vector(origin)
    for obj in objects:
        matrix = obj.matrix_world.copy()
        inverse = matrix.inverted()
        mesh = obj.data
        for vert in mesh.vertices:
            world = matrix @ vert.co
            vert.co = inverse @ (pivot + (world - pivot) * factor)
        mesh.update()


def settle_meshes_on(objects, z):
    """Drop a group of meshes so the lowest point rests on the table top."""
    bpy.context.view_layer.update()
    min_z = min((obj.matrix_world @ vert.co).z for obj in objects for vert in obj.data.vertices)
    delta = z - min_z
    if abs(delta) < 1e-5:
        return
    for obj in objects:
        inverse = obj.matrix_world.inverted()
        mesh = obj.data
        for vert in mesh.vertices:
            world = obj.matrix_world @ vert.co
            world.z += delta
            vert.co = inverse @ world
        mesh.update()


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
    min_z = min((joined.matrix_world @ Vector(corner)).z for corner in joined.bound_box)
    joined.location.z -= min_z
    bpy.context.view_layer.update()
    activate(joined)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    joined.location = (0.0, 0.0, 0.0)
    # Keep each part's own shading. A second smooth pass melts leaf cards into shards.
    return joined


def ensure_collection():
    scene = bpy.context.scene
    collection = bpy.data.collections.get(COLLECTION_NAME)
    if collection is None:
        collection = bpy.data.collections.new(COLLECTION_NAME)
    if collection.name not in scene.collection.children:
        scene.collection.children.link(collection)
    for name in EXPORT_NAMES:
        old = bpy.data.objects.get(name)
        if old is not None:
            bpy.data.objects.remove(old, do_unlink=True)
    return collection


def build_base(collection, mats):
    """Plain granite pad kept in the GLB. The campus scene does not place it."""
    parts = [
        add_cube("Base_pad", (0, 0, 0.035), (0.92, 0.58, 0.07), collection, mats["stone_dark"], bevel=0.012, project=True),
        add_cube("Base_slab", (0, 0, 0.078), (0.84, 0.50, 0.028), collection, mats["stone"], bevel=0.008, project=True),
    ]
    return join_named("Base", parts, collection)


def build_clue_a(collection, mats):
    """Low garden memorial stone with a bronze campus-name plate, real-world scale."""
    parts = [
        add_cube("A_foot", (0, 0.02, 0.06), (1.02, 0.58, 0.12), collection, mats["stone_dark"], bevel=0.016, project=True),
        add_cube("A_foot_lip", (0, 0.02, 0.128), (0.92, 0.50, 0.028), collection, mats["stone"], bevel=0.006, project=True),
        add_cube("A_body", (0, 0.01, 0.58), (0.88, 0.32, 0.88), collection, mats["stone"], bevel=0.018, project=True),
        add_cube("A_cap", (0, 0.01, 1.06), (0.98, 0.38, 0.08), collection, mats["stone_dark"], bevel=0.012, project=True),
        add_cube("A_plate_back", (0, -0.162, 0.64), (0.62, 0.016, 0.26), collection, mats["bronze_dark"], bevel=0.003),
        add_cube("A_plate", (0, -0.174, 0.64), (0.58, 0.012, 0.22), collection, mats["bronze"], bevel=0.002),
        add_label_plane("A_title", (0, -0.182, 0.64), (0.56, 0.18), collection, mats["label_gate"]),
        add_cube("A_screw_l", (-0.26, -0.182, 0.64), (0.016, 0.008, 0.016), collection, mats["bronze_dark"], bevel=0.001),
        add_cube("A_screw_r", (0.26, -0.182, 0.64), (0.016, 0.008, 0.016), collection, mats["bronze_dark"], bevel=0.001),
    ]
    return join_named("Clue_A", parts, collection)


def hardcover(prefix, location, size, collection, cover, title, mats, yaw=0.0):
    x, y, z = location
    w, d, h = size
    rot = (0, 0, yaw)
    cover_t = h * 0.18
    page_h = h - cover_t * 2.0
    parts = [
        add_cube(prefix + "_bottom", (x, y, z - h * 0.5 + cover_t * 0.5), (w, d, cover_t), collection, cover, rotation=rot, bevel=0.003),
        add_cube(prefix + "_pages", (x, y, z), (w * 0.92, d * 0.92, page_h), collection, mats["page_edge"], rotation=rot, bevel=0.002),
        add_cube(prefix + "_top", (x, y, z + h * 0.5 - cover_t * 0.5), (w, d, cover_t), collection, cover, rotation=rot, bevel=0.003),
        add_cube(
            prefix + "_fore",
            (x + math.cos(yaw) * w * 0.455, y + math.sin(yaw) * w * 0.455, z),
            (0.022, d * 0.88, page_h * 0.90),
            collection,
            mats["page_edge"],
            rotation=rot,
            bevel=0.001,
        ),
        add_cube(
            prefix + "_spine",
            (x - math.cos(yaw) * w * 0.49, y - math.sin(yaw) * w * 0.49, z),
            (0.028, d * 0.98, h * 0.96),
            collection,
            cover,
            rotation=rot,
            bevel=0.003,
        ),
        add_cube(
            prefix + "_band",
            (x - math.cos(yaw) * w * 0.505, y - math.sin(yaw) * w * 0.505, z),
            (0.012, d * 0.22, h * 0.38),
            collection,
            mats["gold"],
            rotation=rot,
            bevel=0.001,
        ),
        add_label_plane(
            prefix + "_title",
            (x, y, z + h * 0.5 + 0.004),
            (w * 0.94, d * 0.94),
            collection,
            title,
            rotation=(0, 0, yaw),
        ),
    ]
    orient_cover_uv(parts[-1])
    return parts


def tilted_point(origin, local, tilt):
    rotated = Euler((tilt, 0, 0)).to_matrix() @ Vector(local)
    return (origin[0] + rotated.x, origin[1] + rotated.y, origin[2] + rotated.z)


def open_half(prefix, side, width, depth, thick, open_deg, spine, tilt, collection, material, project=False):
    angle = math.radians(open_deg)
    local = (
        side * (width * 0.5) * math.cos(angle),
        0.0,
        (width * 0.5) * math.sin(angle) + thick * 0.5,
    )
    location = tilted_point(spine, local, tilt)
    return add_cube(
        prefix,
        location,
        (width, depth, thick),
        collection,
        material,
        rotation=(tilt, -side * angle, 0),
        bevel=0.002,
        project=project,
    )


PAGE_OPEN = math.radians(16)
PAGE_WIDTH = 0.448
PAGE_DEPTH = 0.536
# Cover top sits this far above the spine plane; pages follow the same 6 degree rise.
PAGE_SEAT = 0.0168


def page_point(side, spine, tilt, u, v, lift, base=PAGE_SEAT, arch=0.007):
    dist = u * PAGE_WIDTH
    local_x = side * dist * math.cos(PAGE_OPEN)
    local_y = (v - 0.5) * PAGE_DEPTH
    curve = math.sin(u * math.pi) * arch
    gutter = (1.0 - u) ** 1.35 * 0.004
    local_z = base + dist * math.sin(PAGE_OPEN) + curve - gutter + lift
    return tilted_point(spine, (local_x, local_y, local_z), tilt)


def add_curved_page(name, side, spine, tilt, collection, top_mat, side_mat, base=PAGE_SEAT, thick=0.009, arch=0.007):
    nx, ny = 16, 10
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    top = [
        [bm.verts.new(page_point(side, spine, tilt, ix / nx, iy / ny, thick, base, arch)) for iy in range(ny + 1)]
        for ix in range(nx + 1)
    ]
    bot = [
        [bm.verts.new(page_point(side, spine, tilt, ix / nx, iy / ny, 0.0, base, arch)) for iy in range(ny + 1)]
        for ix in range(nx + 1)
    ]

    def tex_uv(ix, iy):
        u = ix / nx
        v = iy / ny
        return (u, v)

    def add_face(verts, material_index, coords=None):
        face = bm.faces.new(verts)
        face.material_index = material_index
        face.smooth = True
        for index, loop in enumerate(face.loops):
            loop[uv_layer].uv = (0.0, 0.0) if coords is None else coords[index]

    for ix in range(nx):
        for iy in range(ny):
            corners = (
                (ix, iy),
                (ix + 1, iy),
                (ix + 1, iy + 1),
                (ix, iy + 1),
            )
            add_face(
                (top[ix][iy], top[ix + 1][iy], top[ix + 1][iy + 1], top[ix][iy + 1]),
                0,
                tuple(tex_uv(cx, cy) for cx, cy in corners),
            )
            add_face(
                (bot[ix][iy], bot[ix][iy + 1], bot[ix + 1][iy + 1], bot[ix + 1][iy]),
                1,
                ((0.0, iy / ny), (0.0, (iy + 1) / ny), (1.0, (iy + 1) / ny), (1.0, iy / ny)),
            )
    for iy in range(ny):
        add_face(
            (top[0][iy], bot[0][iy], bot[0][iy + 1], top[0][iy + 1]),
            1,
            ((iy / ny, 1.0), (iy / ny, 0.0), ((iy + 1) / ny, 0.0), ((iy + 1) / ny, 1.0)),
        )
        add_face(
            (top[nx][iy], top[nx][iy + 1], bot[nx][iy + 1], bot[nx][iy]),
            1,
            ((iy / ny, 1.0), ((iy + 1) / ny, 1.0), ((iy + 1) / ny, 0.0), (iy / ny, 0.0)),
        )
    for ix in range(nx):
        add_face(
            (top[ix][0], top[ix + 1][0], bot[ix + 1][0], bot[ix][0]),
            1,
            ((ix / nx, 1.0), ((ix + 1) / nx, 1.0), ((ix + 1) / nx, 0.0), (ix / nx, 0.0)),
        )
        add_face(
            (top[ix][ny], bot[ix][ny], bot[ix + 1][ny], top[ix + 1][ny]),
            1,
            ((ix / nx, 1.0), (ix / nx, 0.0), ((ix + 1) / nx, 0.0), ((ix + 1) / nx, 1.0)),
        )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(top_mat)
    mesh.materials.append(side_mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    link_object(obj, collection)
    shade_smooth(obj)
    return obj


def book_half(prefix, side, spine, tilt, collection, mats, page_mat):
    parts = [
        open_half(prefix + "_cover", side, 0.508, 0.592, 0.016, 16, spine, tilt, collection, mats["cover_navy_body"]),
        add_curved_page(
            prefix + "_under",
            side,
            spine,
            tilt,
            collection,
            mats["page_edge"],
            mats["page_edge"],
            base=PAGE_SEAT,
            thick=0.050,
            arch=0.004,
        ),
        add_curved_page(
            prefix + "_pages",
            side,
            spine,
            tilt,
            collection,
            page_mat,
            mats["page_edge"],
            base=PAGE_SEAT + 0.048,
            thick=0.018,
            arch=0.012,
        ),
    ]
    bpy.context.view_layer.update()
    orient_readable_uv(parts[-1])
    # Fine sheet lines sit on the page block, flush with the cover rather than hanging past it.
    for index in range(10):
        lift = 0.006 + index * 0.0062
        outer = page_point(side, spine, tilt, 0.992, 0.5, lift, PAGE_SEAT, arch=0.003)
        parts.append(
            add_cube(
                prefix + f"_fore{index}",
                (outer[0] + side * 0.003, outer[1], outer[2]),
                (0.012, 0.50, 0.0030),
                collection,
                mats["page_edge"] if index % 2 == 0 else mats["page_line"],
                rotation=(tilt, -side * PAGE_OPEN, 0),
                bevel=0.0002,
            )
        )
    for index in range(10):
        lift = 0.006 + index * 0.0062
        front = page_point(side, spine, tilt, 0.50, 0.012, lift, PAGE_SEAT, arch=0.003)
        parts.append(
            add_cube(
                prefix + f"_edgefront{index}",
                (front[0], front[1] - 0.004, front[2]),
                (0.40, 0.012, 0.0030),
                collection,
                mats["page_plain"] if index % 2 == 0 else mats["page_line"],
                rotation=(tilt, -side * math.radians(3), 0),
                bevel=0.0002,
            )
        )
    # Gold rules sit on the navy cover margin, outside the page block.
    outer = page_point(side, spine, tilt, 1.0, 0.50, 0.001, PAGE_SEAT, arch=0.0)
    front_rule = page_point(side, spine, tilt, 0.52, 0.0, 0.001, PAGE_SEAT, arch=0.0)
    back_rule = page_point(side, spine, tilt, 0.52, 1.0, 0.001, PAGE_SEAT, arch=0.0)
    for edge_name, rule, size in (
        ("gold_outer", (outer[0] + side * 0.026, outer[1], outer[2] - 0.010), (0.008, 0.54, 0.004)),
        ("gold_front", (front_rule[0], front_rule[1] - 0.024, front_rule[2] - 0.010), (0.42, 0.008, 0.004)),
        ("gold_back", (back_rule[0], back_rule[1] + 0.024, back_rule[2] - 0.010), (0.42, 0.008, 0.004)),
    ):
        parts.append(
            add_cube(
                prefix + "_" + edge_name,
                rule,
                size,
                collection,
                mats["gold"],
                rotation=(tilt, -side * PAGE_OPEN, 0),
                bevel=0.0004,
            )
        )
    return parts


def orient_cover_uv(obj):
    """Keep hardcover titles upright when the studio camera looks from -Y."""
    mesh = obj.data
    uv = mesh.uv_layers.active.data
    world = obj.matrix_world
    samples = []
    for poly in mesh.polygons:
        for loop_index in poly.loop_indices:
            co = world @ mesh.vertices[mesh.loops[loop_index].vertex_index].co
            samples.append((loop_index, co))
    rights = [co.x for _, co in samples]
    ups = [co.y for _, co in samples]
    min_r, max_r = min(rights), max(rights)
    min_u, max_u = min(ups), max(ups)
    span_r = max(max_r - min_r, 1e-8)
    span_u = max(max_u - min_u, 1e-8)
    for loop_index, co in samples:
        uv[loop_index].uv = ((co.x - min_r) / span_r, (co.y - min_u) / span_u)


def build_clue_b(collection, mats):
    """Outdoor reading table with an open book and a short stack of hardcovers."""
    tilt = math.radians(7)
    top_z = 0.742
    desk_origin = (-0.18, 0.04, top_z)
    spine = tilted_point(desk_origin, (0.0, 0.01, 0.028), tilt)
    table = [
        add_cube("B_top", (0, 0, top_z - 0.022), (1.56, 1.02, 0.044), collection, mats["wood"], bevel=0.008, project=True),
        add_cube("B_apron_f", (0, -0.46, 0.68), (1.40, 0.03, 0.07), collection, mats["wood_dark"], bevel=0.004, project=True),
        add_cube("B_apron_b", (0, 0.46, 0.68), (1.40, 0.03, 0.07), collection, mats["wood_dark"], bevel=0.004, project=True),
        add_cube("B_apron_l", (-0.70, 0, 0.68), (0.03, 0.86, 0.07), collection, mats["wood_dark"], bevel=0.004, project=True),
        add_cube("B_apron_r", (0.70, 0, 0.68), (0.03, 0.86, 0.07), collection, mats["wood_dark"], bevel=0.004, project=True),
        add_cube("B_leg_fl", (-0.66, -0.42, 0.35), (0.055, 0.055, 0.70), collection, mats["wood"], bevel=0.006, project=True),
        add_cube("B_leg_fr", (0.66, -0.42, 0.35), (0.055, 0.055, 0.70), collection, mats["wood"], bevel=0.006, project=True),
        add_cube("B_leg_bl", (-0.66, 0.42, 0.35), (0.055, 0.055, 0.70), collection, mats["wood"], bevel=0.006, project=True),
        add_cube("B_leg_br", (0.66, 0.42, 0.35), (0.055, 0.055, 0.70), collection, mats["wood"], bevel=0.006, project=True),
        add_cube("B_stretcher", (0, 0, 0.22), (1.28, 0.04, 0.035), collection, mats["wood_dark"], bevel=0.004, project=True),
    ]
    open_book = [
        *book_half("B_left", -1, spine, tilt, collection, mats, mats["page_left"]),
        *book_half("B_right", 1, spine, tilt, collection, mats, mats["page_right"]),
        add_cube(
            "B_spine",
            tilted_point(spine, (0.0, 0.0, 0.022), tilt),
            (0.042, 0.512, 0.030),
            collection,
            mats["cover_navy_body"],
            rotation=(tilt, 0, 0),
            bevel=0.003,
        ),
        add_cube(
            "B_gutter",
            tilted_point(spine, (0.0, 0.0, 0.048), tilt),
            (0.046, 0.500, 0.028),
            collection,
            mats["page_plain"],
            rotation=(tilt, 0, 0),
            bevel=0.003,
        ),
        add_cube(
            "B_ribbon",
            tilted_point(spine, (0.02, -0.28, 0.010), tilt),
            (0.018, 0.16, 0.006),
            collection,
            mats["teal"],
            rotation=(tilt, 0, 0),
            bevel=0.001,
        ),
    ]
    # Previous exhibit book spanned about a metre. A real open hardcover is closer to 42 cm.
    scale_meshes_around(open_book, (spine[0], spine[1], top_z), 0.42)
    settle_meshes_on(open_book, top_z + 0.001)
    stack = [
        *hardcover("B_stack1", (0.38, 0.18, top_z + 0.022), (0.24, 0.17, 0.038), collection, mats["cover_red_body"], mats["cover_red"], mats, yaw=math.radians(11)),
        *hardcover("B_stack2", (0.39, 0.17, top_z + 0.060), (0.23, 0.165, 0.036), collection, mats["cover_teal_body"], mats["cover_teal"], mats, yaw=math.radians(-6)),
        *hardcover("B_stack3", (0.375, 0.185, top_z + 0.096), (0.225, 0.16, 0.034), collection, mats["cover_gold_body"], mats["cover_gold"], mats, yaw=math.radians(4)),
    ]
    return join_named("Clue_B", [*table, *open_book, *stack], collection)


def hoop_net(collection, material, rim_y, rim_z):
    """Open basketball net: thin diamond cords and a wide mouth at the bottom."""
    parts = []
    rings = 6
    strands = 12
    top_z, bot_z = rim_z - 0.02, rim_z - 0.40
    top_r, bot_r = 0.206, 0.116
    cord = 0.0048
    points = []
    for ring in range(rings):
        t = ring / (rings - 1)
        z = top_z + (bot_z - top_z) * t
        radius = top_r + (bot_r - top_r) * (t ** 0.92)
        row = []
        for i in range(strands):
            angle = i * math.tau / strands + (0.13 if ring % 2 else 0.0)
            row.append((math.cos(angle) * radius, rim_y + math.sin(angle) * radius, z))
        points.append(row)
    parts.append(
        add_torus(
            "C_net_hem",
            (0, rim_y, bot_z),
            bot_r,
            cord * 0.85,
            collection,
            material,
            major_seg=28,
            minor_seg=6,
        )
    )
    for i in range(strands):
        angle = i * math.tau / strands
        attach = (math.cos(angle) * 0.214, rim_y + math.sin(angle) * 0.214, rim_z)
        parts.append(add_strut(f"C_net_loop_{i}", attach, points[0][i], cord * 0.92, collection, material, vertices=5))
    for ring in range(rings - 1):
        for i in range(strands):
            a = points[ring][i]
            b = points[ring + 1][i]
            c = points[ring + 1][(i + 1) % strands]
            parts.append(add_strut(f"C_net_{ring}_{i}_a", a, b, cord, collection, material, vertices=5))
            parts.append(add_strut(f"C_net_{ring}_{i}_b", a, c, cord, collection, material, vertices=5))
    return parts


def build_clue_c(collection, mats):
    """Ground-mounted outdoor hoop at regulation rim height, ball resting nearby."""
    ball_r = 0.12
    rim_y, rim_z = -0.42, 3.05
    board_z = 3.42
    parts = [
        add_cylinder("C_footing", (0, 0.18, 0.035), 0.20, 0.07, collection, mats["stone_dark"], vertices=20, bevel=0.006, project=True),
        add_cylinder("C_pole", (0, 0.18, 1.78), 0.068, 3.42, collection, mats["navy"], vertices=20, bevel=0.004),
        add_cube("C_arm", (0, -0.08, 3.48), (0.06, 0.56, 0.055), collection, mats["navy"], bevel=0.004),
        add_cube("C_brace", (0, 0.02, 3.22), (0.04, 0.36, 0.04), collection, mats["navy"], rotation=(math.radians(38), 0, 0), bevel=0.003),
        add_cube("C_board_frame", (0, -0.34, board_z), (1.80, 0.06, 1.05), collection, mats["navy"], bevel=0.006),
        add_cube("C_board", (0, -0.375, board_z), (1.68, 0.028, 0.96), collection, mats["cream"], bevel=0.003),
        add_cube("C_board_top", (0, -0.392, board_z + 0.40), (1.52, 0.008, 0.02), collection, mats["navy"], bevel=0.001),
        add_cube("C_board_left", (-0.76, -0.392, board_z), (0.02, 0.008, 0.78), collection, mats["navy"], bevel=0.001),
        add_cube("C_board_right", (0.76, -0.392, board_z), (0.02, 0.008, 0.78), collection, mats["navy"], bevel=0.001),
        add_cube("C_target_outer", (0, -0.394, rim_z + 0.30), (0.59, 0.012, 0.45), collection, mats["orange"], bevel=0.002),
        add_cube("C_target_inner", (0, -0.402, rim_z + 0.30), (0.45, 0.010, 0.32), collection, mats["cream"], bevel=0.002),
        add_torus("C_rim", (0, rim_y, rim_z), 0.228, 0.016, collection, mats["orange"], major_seg=36, minor_seg=10),
        add_cube("C_bracket", (0, -0.36, rim_z), (0.08, 0.14, 0.03), collection, mats["navy"], bevel=0.003),
        *hoop_net(collection, mats["net"], rim_y, rim_z),
        add_uv_sphere("C_ball", (0.38, -0.22, ball_r), ball_r, collection, mats["ball"], segments=48, rings=24),
    ]
    return join_named("Clue_C", parts, collection)


def select_export_objects():
    bpy.ops.object.select_all(action="DESELECT")
    selected = []
    for name in EXPORT_NAMES:
        obj = bpy.data.objects.get(name)
        if obj is None:
            raise RuntimeError("Missing required object: " + name)
        obj.location = (0.0, 0.0, 0.0)
        obj.select_set(True)
        selected.append(obj)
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
        export_image_format="AUTO",
        export_jpeg_quality=95,
    )
    try:
        bpy.ops.export_scene.gltf(**kwargs)
    except TypeError:
        kwargs.pop("export_apply", None)
        kwargs.pop("export_image_format", None)
        kwargs.pop("export_jpeg_quality", None)
        bpy.ops.export_scene.gltf(**kwargs)
    subprocess.check_call(
        ["python3", os.path.join(os.path.dirname(__file__), "recompress_glb.py"), GLB_PATH]
    )


def load_materials():
    bake(["--stone", os.path.join(TEXTURE_DIR, "stone.png")])
    bake(["--stone-dark", os.path.join(TEXTURE_DIR, "stone-dark.png")])
    bake(["--wood", os.path.join(TEXTURE_DIR, "wood.png")])
    bake(["--wood-dark", os.path.join(TEXTURE_DIR, "wood-dark.png")])
    bake(["--page", os.path.join(TEXTURE_DIR, "page-left.png"), "left"])
    bake(["--page", os.path.join(TEXTURE_DIR, "page-right.png"), "right"])
    bake(["--page-edge", os.path.join(TEXTURE_DIR, "page-edge.png")])
    bake(["--ball", os.path.join(TEXTURE_DIR, "basketball.png")])
    bake(["--ball-normal", os.path.join(TEXTURE_DIR, "basketball-normal.png"), os.path.join(TEXTURE_DIR, "basketball.png")])
    bake(["--cover", os.path.join(TEXTURE_DIR, "cover-navy.png"), "館藏", "18,32,68"])
    bake(["--cover", os.path.join(TEXTURE_DIR, "cover-red.png"), "校史", "112,28,26"])
    bake(["--cover", os.path.join(TEXTURE_DIR, "cover-teal.png"), "地圖", "16,68,64"])
    bake(["--cover", os.path.join(TEXTURE_DIR, "cover-gold.png"), "手冊", "78,50,16"])
    bake(
        [
            os.path.join(TEXTURE_DIR, "gate-plaque.png"),
            "國立臺中科技大學",
            "92",
            "236,198,78",
            "16,30,56",
            "36",
        ]
    )
    mats = {
        "navy": make_material("NUTC_Navy", (0.08, 0.15, 0.27), roughness=0.32, metallic=0.16),
        "gold": make_material("NUTC_Gold", (0.84, 0.66, 0.24), roughness=0.24, metallic=0.86),
        "bronze": make_material("NUTC_Bronze", (0.46, 0.30, 0.14), roughness=0.34, metallic=0.82),
        "bronze_dark": make_material("NUTC_BronzeDark", (0.28, 0.18, 0.08), roughness=0.42, metallic=0.7),
        "teal": make_material("NUTC_Teal", (0.12, 0.50, 0.48), roughness=0.30, metallic=0.08),
        "cream": make_material("NUTC_Cream", (0.94, 0.91, 0.84), roughness=0.44),
        "stone": image_material("NUTC_Stone", os.path.join(TEXTURE_DIR, "stone.png"), roughness=0.70, bump=0.16),
        "stone_dark": image_material("NUTC_StoneDark", os.path.join(TEXTURE_DIR, "stone-dark.png"), roughness=0.76, bump=0.18),
        "stone_trim": make_material("NUTC_StoneTrim", (0.62, 0.58, 0.50), roughness=0.70),
        "wood": image_material("NUTC_Wood", os.path.join(TEXTURE_DIR, "wood.png"), roughness=0.48, bump=0.05),
        "wood_dark": image_material("NUTC_WoodDark", os.path.join(TEXTURE_DIR, "wood-dark.png"), roughness=0.54, bump=0.04),
        "page_left": image_material("NUTC_PageLeft", os.path.join(TEXTURE_DIR, "page-left.png"), roughness=0.84, interpolation="Linear", extend=True),
        "page_right": image_material("NUTC_PageRight", os.path.join(TEXTURE_DIR, "page-right.png"), roughness=0.84, interpolation="Linear", extend=True),
        "page_plain": make_material("NUTC_PagePlain", (0.95, 0.92, 0.84), roughness=0.64),
        "page_line": make_material("NUTC_PageLine", (0.72, 0.62, 0.46), roughness=0.72),
        "page_edge": image_material("NUTC_PageEdge", os.path.join(TEXTURE_DIR, "page-edge.png"), roughness=0.70),
        "cover_navy": image_material("NUTC_CoverNavy", os.path.join(TEXTURE_DIR, "cover-navy.png"), roughness=0.38, extend=True),
        "cover_red": image_material("NUTC_CoverRed", os.path.join(TEXTURE_DIR, "cover-red.png"), roughness=0.40, extend=True),
        "cover_teal": image_material("NUTC_CoverTeal", os.path.join(TEXTURE_DIR, "cover-teal.png"), roughness=0.40, extend=True),
        "cover_gold": image_material("NUTC_CoverGold", os.path.join(TEXTURE_DIR, "cover-gold.png"), roughness=0.38, extend=True),
        "cover_navy_body": make_material("NUTC_CoverNavyBody", (18 / 255, 32 / 255, 68 / 255), roughness=0.46),
        "cover_red_body": make_material("NUTC_CoverRedBody", (112 / 255, 28 / 255, 26 / 255), roughness=0.48),
        "cover_teal_body": make_material("NUTC_CoverTealBody", (16 / 255, 68 / 255, 64 / 255), roughness=0.48),
        "cover_gold_body": make_material("NUTC_CoverGoldBody", (78 / 255, 50 / 255, 16 / 255), roughness=0.46),
        "orange": make_material("NUTC_Orange", (0.92, 0.38, 0.08), roughness=0.34, metallic=0.18),
        "ball": ball_material(
            "NUTC_Ball",
            os.path.join(TEXTURE_DIR, "basketball.png"),
            os.path.join(TEXTURE_DIR, "basketball-normal.png"),
        ),
        "net": make_material("NUTC_Net", (0.93, 0.91, 0.86), roughness=0.62),
        "label_gate": image_material("NUTC_LabelGate", os.path.join(TEXTURE_DIR, "gate-plaque.png"), roughness=0.36, interpolation="Linear", extend=True),
    }
    return mats


def main():
    collection = ensure_collection()
    mats = load_materials()
    build_base(collection, mats)
    build_clue_a(collection, mats)
    build_clue_b(collection, mats)
    build_clue_c(collection, mats)
    select_export_objects()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    export_glb()
    missing = [name for name in EXPORT_NAMES if bpy.data.objects.get(name) is None]
    if missing:
        raise RuntimeError("Export objects missing after build: " + ", ".join(missing))
    size = os.path.getsize(GLB_PATH)
    if size < 1000 or size > 3_000_000:
        raise RuntimeError(f"GLB size out of range: {size}")
    print("Saved", BLEND_PATH)
    print("Exported", GLB_PATH, size, "bytes")
    print("Objects:", ", ".join(EXPORT_NAMES))


if __name__ == "__main__":
    main()
