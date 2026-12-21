"""Build frontend/public/models/shoulder-bp3d.glb from BodyParts3D OBJ meshes.

Source: BodyParts3D (https://lifesciencedb.jp/bp3d/), (c) The Database Center for Life Science,
licensed under CC Attribution-Share Alike 2.1 Japan. Data: partof_BP3D_4.0_obj_99.zip from
https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/

Usage: python scripts/build_bp3d_glb.py /path/to/partof_BP3D_4.0_obj_99

BP3D frame (mm): +x = patient left, -y = anterior, +z = superior.
Scene frame: glenohumeral (humeral head) center at origin, +x = patient left, +y = up,
+z = anterior (toward the X-ray tube), 1 unit = 100 mm.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np

SCALE = 0.01
HEAD_CENTER = np.array([-163.02, -75.33, 1315.11])  # least-squares sphere fit to the right humeral head

PARTS = {
    "humerus": ["FJ3368"],  # right humerus
    "scapula": ["FJ3384"],  # right scapula
    "clavicle": ["FJ3362"],  # right clavicle
    # Context: right ribs 1-5, manubrium + body of sternum, T1-T5
    "thorax": ["FJ3334", "FJ3336", "FJ3338", "FJ3340", "FJ3342", "FJ3290", "FJ3178",
               "FJ3158", "FJ3160", "FJ3163", "FJ3166", "FJ3169"],
}


def load_obj(path: Path):
    verts, faces = [], []
    for line in path.read_text().splitlines():
        if line.startswith("v "):
            verts.append([float(t) for t in line.split()[1:4]])
        elif line.startswith("f "):
            idx = [int(t.split("/")[0]) - 1 for t in line.split()[1:]]
            for i in range(1, len(idx) - 1):
                faces.append([idx[0], idx[i], idx[i + 1]])
    return np.array(verts, np.float64), np.array(faces, np.int64)


def to_scene(v):
    p = v - HEAD_CENTER
    return np.stack([p[:, 0], p[:, 2], -p[:, 1]], axis=1) * SCALE  # proper rotation, winding preserved


def normals(v, f):
    n = np.zeros_like(v)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], fn)
    n /= np.linalg.norm(n, axis=1, keepdims=True).clip(1e-9)
    return n


def build(src: Path, out: Path):
    bin_chunks, buffer_views, accessors, meshes, nodes = [], [], [], [], []
    offset = 0

    def add_view(data: bytes, target: int):
        nonlocal offset
        pad = (-len(data)) % 4
        bin_chunks.append(data + b"\x00" * pad)
        buffer_views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
        offset += len(data) + pad
        return len(buffer_views) - 1

    for name, ids in PARTS.items():
        vs, fs, base = [], [], 0
        for fid in ids:
            v, f = load_obj(src / f"{fid}.obj")
            vs.append(to_scene(v))
            fs.append(f + base)
            base += len(v)
        v = np.concatenate(vs).astype(np.float32)
        f = np.concatenate(fs)
        n = normals(v.astype(np.float64), f).astype(np.float32)
        idx_type, idx_dtype = (5123, np.uint16) if len(v) < 65536 else (5125, np.uint32)

        pv = add_view(v.tobytes(), 34962)
        accessors.append({"bufferView": pv, "componentType": 5126, "count": len(v), "type": "VEC3",
                          "min": v.min(0).tolist(), "max": v.max(0).tolist()})
        pa = len(accessors) - 1
        nv = add_view(n.tobytes(), 34962)
        accessors.append({"bufferView": nv, "componentType": 5126, "count": len(n), "type": "VEC3"})
        na = len(accessors) - 1
        iv = add_view(f.astype(idx_dtype).ravel().tobytes(), 34963)
        accessors.append({"bufferView": iv, "componentType": idx_type, "count": f.size, "type": "SCALAR"})
        ia = len(accessors) - 1

        meshes.append({"name": name, "primitives": [{"attributes": {"POSITION": pa, "NORMAL": na}, "indices": ia}]})
        nodes.append({"name": name, "mesh": len(meshes) - 1})
        print(f"{name}: {len(v)} verts, {len(f)} tris")

    binary = b"".join(bin_chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "build_bp3d_glb.py",
                  "copyright": "BodyParts3D, (c) The Database Center for Life Science, CC BY-SA 2.1 JP"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes, "meshes": meshes, "accessors": accessors, "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(binary)}],
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((-len(js)) % 4)
    total = 12 + 8 + len(js) + 8 + len(binary)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("wb") as fh:
        fh.write(struct.pack("<III", 0x46546C67, 2, total))
        fh.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        fh.write(struct.pack("<II", len(binary), 0x004E4942) + binary)
    print(f"wrote {out} ({total // 1024} KB)")


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "frontend/public/models/shoulder-bp3d.glb")
