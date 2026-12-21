"""Build smooth, colored GLB variants from the supplied tactile-switch STEP CAD.

Requires CadQuery 2.8 (kept outside the application dependency tree). Source
STEP files are never modified. Generated GLBs retain the source dimensions,
component origin, and the CAD's black/silver appearance.
"""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import cadquery as cq

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Custom Components/tactile-switches-6mm-smt-1.snapshot.2/models3d/Switches"
OUTPUT = ROOT / "public/models"
MATERIALS = [
    {"name": "Black housing and actuator", "pbrMetallicRoughness": {"baseColorFactor": [0.012, 0.013, 0.014, 1], "metallicFactor": 0.0, "roughnessFactor": 0.82}},
    {"name": "Brushed silver cover and terminals", "pbrMetallicRoughness": {"baseColorFactor": [0.54, 0.55, 0.56, 1], "metallicFactor": 0.62, "roughnessFactor": 0.42}},
]


def align4(data: bytearray) -> None:
    while len(data) % 4:
        data.append(0)


def build(path: Path) -> Path:
    source = cq.importers.importStep(str(path)).val()
    box = source.BoundingBox()
    height = float(path.stem.rsplit("H-", 1)[1])
    measured = (box.xlen, box.ylen, box.zlen)
    if max(abs(a - b) for a, b in zip(measured, (8, 6, height))) > 0.002:
        raise ValueError(f"Unexpected source bounds in {path.name}: {measured}")

    binary = bytearray()
    views, accessors, meshes, nodes = [], [], [], []

    def append_accessor(values, component_type, element_type, count, target, bounds=None):
        align4(binary)
        offset = len(binary)
        binary.extend(values)
        view_index = len(views)
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(values), "target": target})
        accessor = {"bufferView": view_index, "componentType": component_type, "count": count, "type": element_type}
        if bounds:
            accessor.update(bounds)
        accessors.append(accessor)
        return len(accessors) - 1

    for index, solid in enumerate(source.Solids()):
        # Fine linear/angular deflection keeps curved caps round at normal zoom.
        vertices, triangles = solid.tessellate(0.015, 0.045)
        points = [(p.x - (box.xmin + box.xmax) / 2, p.y - (box.ymin + box.ymax) / 2, p.z - height / 2) for p in vertices]
        accum = [[0.0, 0.0, 0.0] for _ in points]
        for a, b, c in triangles:
            pa, pb, pc = points[a], points[b], points[c]
            u = [pb[i] - pa[i] for i in range(3)]
            v = [pc[i] - pa[i] for i in range(3)]
            normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
            for vertex in (a, b, c):
                for axis in range(3):
                    accum[vertex][axis] += normal[axis]
        normals = []
        for normal in accum:
            length = math.sqrt(sum(v * v for v in normal)) or 1
            normals.extend(v / length for v in normal)
        flat_positions = [coordinate for point in points for coordinate in point]
        flat_indices = [index for triangle in triangles for index in triangle]
        minp = [min(point[axis] for point in points) for axis in range(3)]
        maxp = [max(point[axis] for point in points) for axis in range(3)]
        position = append_accessor(struct.pack(f"<{len(flat_positions)}f", *flat_positions), 5126, "VEC3", len(points), 34962,
                                   {"min": minp, "max": maxp})
        normal = append_accessor(struct.pack(f"<{len(normals)}f", *normals), 5126, "VEC3", len(points), 34962)
        indices = append_accessor(struct.pack(f"<{len(flat_indices)}I", *flat_indices), 5125, "SCALAR", len(flat_indices), 34963)
        material = 0 if index == 0 or index == 6 else 1
        meshes.append({"name": f"Switch solid {index + 1}", "primitives": [{"attributes": {"POSITION": position, "NORMAL": normal}, "indices": indices, "material": material}]})
        nodes.append({"mesh": index, "name": f"Switch solid {index + 1}"})

    align4(binary)
    gltf = {"asset": {"version": "2.0", "generator": "Circuit Studio CadQuery tactile switch conversion"},
            "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": meshes,
            "materials": MATERIALS, "buffers": [{"byteLength": len(binary)}], "bufferViews": views, "accessors": accessors}
    document = json.dumps(gltf, separators=(",", ":")).encode()
    document += b" " * ((4 - len(document) % 4) % 4)
    total = 12 + 8 + len(document) + 8 + len(binary)
    output = OUTPUT / f"tactile-switch-6mm-smt-h{height:.1f}.glb"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(b"glTF" + struct.pack("<II", 2, total) + struct.pack("<I4s", len(document), b"JSON") + document + struct.pack("<I4s", len(binary), b"BIN\0") + binary)
    return output


if __name__ == "__main__":
    results = [build(SOURCE / f"TS6-SMT_H-{height:.1f}.step") for height in (4.3, 5, 6, 7, 8)]
    for result in results:
        print(result.relative_to(ROOT), result.stat().st_size)
