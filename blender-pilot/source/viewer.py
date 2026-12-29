"""Turns the export meshes into something nice to look at in Blender: whole leaves, bark, hung fruit, sun, camera."""
import math

import bpy
import numpy as np
from mathutils import Euler, Matrix


def material(name, image, tint, rough, cut=None):
    """image x (tint channel of the Color attribute)"""
    mat = bpy.data.materials.new(name)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = rough
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    out = tex.outputs["Color"]
    if tint:
        attr, mul = nodes.new("ShaderNodeVertexColor"), nodes.new("ShaderNodeVectorMath")
        attr.layer_name, mul.operation = tint, "MULTIPLY"
        links.new(out, mul.inputs[0])
        links.new(attr.outputs["Color"], mul.inputs[1])
        out = mul.outputs[0]
    links.new(out, bsdf.inputs["Base Color"])
    return mat


def floats(collection, name, width):
    a = np.empty(len(collection) * width, np.float32)
    collection.foreach_get(name, a)
    return a.reshape(-1, width)


def paint(me, rgb):
    layer = me.color_attributes.new("Lihat", "FLOAT_COLOR", "POINT")
    layer.data.foreach_set("color", np.concatenate([rgb, np.ones((len(rgb), 1))], 1).astype(np.float32).ravel())


def whole_leaves(ob, blade, atlas):
    """One triangle per leaf becomes a curved leaf with its painted skin."""
    v = floats(ob.data.vertices, "co", 3).reshape(-1, 3, 3)
    state = floats(ob.data.color_attributes["Color"].data, "color", 4)[::3]
    skin = (floats(ob.data.uv_layers[0].data, "uv", 2)[::3, 0] * 16).astype(int)
    x, half = v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]
    size = np.linalg.norm(x, axis=1, keepdims=True)
    x, side = x / size, half / (size * 0.5)
    up = np.cross(x, side)
    up *= np.where(up[:, 2:3] < -0.3, -1, 1)
    n, rings = len(v), len(blade)
    verts, uvs = [], []
    for u, w, _ in blade:
        for s in (-1, 0, 1):
            rise = abs(s) * w * 0.34 - (0.05 + 0.34 * state[:, 2]) * u * u
            verts.append(v[:, 0] + size * (x * (u - 0.1 * state[:, 2:3] * u * u) + up * rise[:, None] + side * s * w))
            uvs.append(np.stack([(skin % 2 + 0.03 + u * 0.94) / 2, (skin // 2 + 0.5 + s * 0.46) / atlas.LEAF_ROWS], 1))
    verts, uvs = np.stack(verts, 1), np.stack(uvs, 1)
    quads = np.array([[i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3] for i in range(rings - 1) for j in (0, 1)])
    loops = (quads[None] + (np.arange(n) * rings * 3)[:, None, None]).reshape(-1)
    me = bpy.data.meshes.new(ob.name + "_utuh")
    me.vertices.add(n * rings * 3)
    me.vertices.foreach_set("co", verts.astype(np.float32).ravel())
    me.loops.add(len(loops))
    me.loops.foreach_set("vertex_index", loops.astype(np.int32))
    me.polygons.add(len(loops) // 4)
    me.polygons.foreach_set("loop_start", np.arange(0, len(loops), 4, dtype=np.int32))
    me.update(calc_edges=True)
    me.uv_layers.new(name="UV").data.foreach_set("uv", uvs.reshape(-1, 2)[loops].astype(np.float32).ravel())
    paint(me, np.repeat(np.clip(0.3 + 0.8 * state[:, :1], 0, 1) * [1, 1, 1] * (0.8 + 0.3 * state[:, 1:2]), rings * 3, 0))
    me.shade_smooth()
    return me


def bark(wood, image, tile):
    """The bark picture, wrapped a whole number of times around each branch."""
    me = wood.data
    ring, radii = floats(me.uv_layers["UV0"].data, "uv", 2), floats(me.uv_layers["UV2"].data, "uv", 2)
    r = np.repeat(radii[:, 0].reshape(-1, 3).mean(1), 3)
    turns = np.maximum(1, np.round(2 * math.pi * r / tile[0]))
    me.uv_layers["UV0"].data.foreach_set("uv", np.stack([ring[:, 0] * turns, ring[:, 1] / tile[1]], 1).astype(np.float32).ravel())
    me.uv_layers.active = me.uv_layers["UV0"]
    me.uv_layers["UV0"].active_render = True
    paint(me, np.repeat(0.4 + 0.6 * floats(me.color_attributes["Color"].data, "color", 4)[:, :1], 3, 1))
    me.materials.append(material("Kulit kayu", image, "Lihat", 0.9))


def stage(path, show, middle, far):
    """Sun, sky, camera and view, then save. middle = height to look at, far = distance."""
    scene = bpy.context.scene
    sun = bpy.data.lights.new("Matahari", "SUN")
    sun.energy = 4
    show("Matahari", sun, Euler((0.72, 0, 0.63)).to_matrix().to_4x4())
    scene.camera = show("Kamera", bpy.data.cameras.new("Kamera"), Matrix.Translation((far * 0.2, -far * 1.077, middle * 0.733)) @ Euler((1.6, 0, 0.18)).to_matrix().to_4x4())
    scene.world = bpy.data.worlds.new("Langit")
    sky = next((n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None) if scene.world.node_tree else None
    if sky:
        sky.inputs["Color"].default_value, sky.inputs["Strength"].default_value = (0.5, 0.66, 0.8, 1), 0.9
    scene.world.color = (0.5, 0.66, 0.8)
    scene.render.resolution_x, scene.render.resolution_y = 1080, 1350
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.shading.type = "MATERIAL"
                view = area.spaces.active.region_3d
                view.view_location, view.view_distance = (0, 0, middle), far
                view.view_rotation = Euler((1.45, 0, 0.3)).to_quaternion()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)


def save(path, wood, leaves, mango, blade, images, tile, atlas):
    scene = bpy.context.scene

    def show(name, data, at=None):
        ob = bpy.data.objects.new(name, data)
        if at is not None:
            ob.matrix_world = at
        scene.collection.objects.link(ob)
        return ob

    bark(wood, images["kulit"], tile)

    leaf_mat = material("Daun", images["daun"], "Lihat", 0.4)
    for ob in leaves:
        whole = whole_leaves(ob, blade, atlas)
        whole.materials.append(leaf_mat)
        show(ob.name + "_utuh", whole)
        bpy.data.objects.remove(ob)
    mango.data.materials.append(material("Buah", images["matang"], None, 0.4))
    for hook in [o for o in scene.objects if o.name.startswith("Buah_")]:
        size, _, stalk = hook.scale
        at = Matrix.Translation(hook.location - Matrix.Identity(3).col[2] * stalk) @ Euler((0, 0, hook.rotation_euler.z)).to_matrix().to_4x4() @ Matrix.Scale(size, 4)
        show("Mangga" + hook.name[4:], mango.data, at)
        bpy.data.objects.remove(hook)
    bpy.data.objects.remove(mango)

    stage(path, show, 3, 13)


def scatter(frames, twig, image, cells, cell=None):
    """Hangs the twig on every triangle of `frames` with geometry nodes, which keeps the file small."""
    v = floats(frames.data.vertices, "co", 3).reshape(-1, 3, 3)
    x, half = v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]
    size = np.linalg.norm(x, axis=1, keepdims=True)
    x, side = x / size, half / (size * 0.5)
    turn = [Matrix(np.stack([a, b, np.cross(a, b)], 1).tolist()).to_euler() for a, b in zip(x, side)]

    me = twig.data.copy()
    part, uv = np.empty(len(me.vertices), np.float32), floats(me.uv_layers["UV0"].data, "uv", 2)
    me.attributes["_part"].data.foreach_get("value", part)
    index = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", index)
    where = part[index].astype(int) % cells[0] if cell is None else np.full(len(index), cell)
    uv = np.stack([(where % 2 + 0.03 + uv[:, 0] * 0.94) / 2, (where // 2 + 0.5 + (uv[:, 1] - 0.5) * 0.92) / cells[1]], 1)
    me.uv_layers["UV0"].data.foreach_set("uv", uv.astype(np.float32).ravel())
    me.materials.append(material(frames.name, image, None, 0.45))
    if cell is not None:  # one leaf only
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(me)
        layer = bm.verts.layers.float["_part"]
        bmesh.ops.delete(bm, geom=[q for q in bm.verts if q[layer] > 0.5], context="VERTS")
        bm.to_mesh(me)
        bm.free()
    leaf = bpy.data.objects.new(frames.name + "_contoh", me)
    bpy.context.scene.collection.objects.link(leaf)
    leaf.hide_render = True
    leaf.hide_set(True)

    points = bpy.data.meshes.new(frames.name + "_titik")
    points.from_pydata(v[:, 0].tolist(), [], [])
    points.attributes.new("putar", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.array(turn, np.float32).ravel())
    points.attributes.new("besar", "FLOAT", "POINT").data.foreach_set("value", size.ravel().astype(np.float32))
    ob = bpy.data.objects.new(frames.name + "_utuh", points)
    bpy.context.scene.collection.objects.link(ob)
    group = bpy.data.node_groups.new(frames.name, "GeometryNodeTree")
    for way in ("INPUT", "OUTPUT"):
        group.interface.new_socket("Geometry", in_out=way, socket_type="NodeSocketGeometry")
    new, link = group.nodes.new, group.links.new
    enter, leave, hang, info = new("NodeGroupInput"), new("NodeGroupOutput"), new("GeometryNodeInstanceOnPoints"), new("GeometryNodeObjectInfo")
    info.inputs["Object"].default_value = leaf
    turn_, big, euler = new("GeometryNodeInputNamedAttribute"), new("GeometryNodeInputNamedAttribute"), new("FunctionNodeEulerToRotation")
    turn_.data_type, turn_.inputs["Name"].default_value = "FLOAT_VECTOR", "putar"
    big.data_type, big.inputs["Name"].default_value = "FLOAT", "besar"
    link(enter.outputs[0], hang.inputs["Points"])
    link(info.outputs["Geometry"], hang.inputs["Instance"])
    link(next(o for o in turn_.outputs if o.enabled), euler.inputs[0])
    link(euler.outputs[0], hang.inputs["Rotation"])
    link(next(o for o in big.outputs if o.enabled), hang.inputs["Scale"])
    link(hang.outputs[0], leave.inputs[0])
    ob.modifiers.new("Daun", "NODES").node_group = group
    bpy.data.objects.remove(frames)


def skinned(ob, image, sobek=0.7):
    """A part made with plant.Sheets: its picture, darkened in the folds; big leaves as torn as in the videos."""
    me = ob.data
    paint(me, 0.35 + 0.65 * floats(me.color_attributes["Color"].data, "color", 4)[:, :1] * [1, 1, 1])
    if "_sobek" in me.attributes:
        s = floats(me.attributes["_sobek"].data, "vector", 3)
        co = floats(me.vertices, "co", 3) + sobek * np.stack([s[:, 0], -s[:, 2], s[:, 1]], 1)
        me.vertices.foreach_set("co", co.astype(np.float32).ravel())
        me.update()
    me.materials.append(material(ob.name, image, "Lihat", 0.6))


def show(name, data, at=None):
    ob = bpy.data.objects.new(name, data)
    if at is not None:
        ob.matrix_world = at
    bpy.context.scene.collection.objects.link(ob)
    return ob
