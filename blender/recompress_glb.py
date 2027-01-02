"""Keep leaf cards as PNG alpha, and store opaque maps as JPEG so the GLB stays under 3 MB."""

from __future__ import annotations

import io
import json
import struct
import sys

from PIL import Image


def recompress_glb(path):
    data = open(path, "rb").read()
    json_len = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + json_len])
    bin_start = 20 + json_len
    bin_len = struct.unpack_from("<I", data, bin_start)[0]
    blob = data[bin_start + 8 : bin_start + 8 + bin_len]
    image_views = {}
    for image in gltf.get("images", []):
        image_views[image["bufferView"]] = image
    rebuilt = bytearray()
    for index, view in enumerate(gltf.get("bufferViews", [])):
        start = view.get("byteOffset", 0)
        chunk = blob[start : start + view["byteLength"]]
        image = image_views.get(index)
        image_name = (image.get("name") or "") if image is not None else ""
        keep_png = image is not None and any(token in image_name for token in ("leaf", "mark100", "library-sign"))
        if image is not None and not keep_png:
            picture = Image.open(io.BytesIO(chunk)).convert("RGB")
            out = io.BytesIO()
            if "basketball" in image_name and "normal" not in image_name:
                picture = picture.resize((768, 384), Image.Resampling.LANCZOS)
            if any(token in image_name for token in ("plaque", "page", "cover", "stone")):
                quality = 90
            elif "normal" in image_name:
                quality = 84
            elif "foliage" in image_name:
                picture = picture.resize((768, 768) if "normal" not in image_name else (384, 384), Image.Resampling.LANCZOS)
                quality = 80
            else:
                quality = 86
            picture.save(out, format="JPEG", quality=quality, optimize=True)
            chunk = out.getvalue()
            image["mimeType"] = "image/jpeg"
        elif keep_png:
            picture = Image.open(io.BytesIO(chunk))
            if "mark100" in image_name and max(picture.size) > 1536:
                picture.thumbnail((1536, 1536), Image.Resampling.LANCZOS)
            if picture.mode != "RGBA" and "mark100" in image_name:
                picture = picture.convert("RGBA")
            out = io.BytesIO()
            picture.save(out, format="PNG", optimize=True)
            chunk = out.getvalue()
            image["mimeType"] = "image/png"
        pad = (4 - (len(rebuilt) % 4)) % 4
        rebuilt.extend(b"\x00" * pad)
        view["byteOffset"] = len(rebuilt)
        view["byteLength"] = len(chunk)
        rebuilt.extend(chunk)
    for material in gltf.get("materials", []):
        name = material.get("name") or ""
        if material.get("alphaMode") == "BLEND" and "Leaf" in name:
            material["alphaMode"] = "MASK"
            material["alphaCutoff"] = 0.35
        if "Mark100" in name:
            material["alphaMode"] = "MASK"
            material["alphaCutoff"] = 0.35
            material["doubleSided"] = True
    gltf["buffers"][0]["byteLength"] = len(rebuilt)
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad
    bin_pad = (4 - (len(rebuilt) % 4)) % 4
    rebuilt.extend(b"\x00" * bin_pad)
    total = 12 + 8 + len(json_bytes) + 8 + len(rebuilt)
    out = bytearray()
    out.extend(struct.pack("<4sII", b"glTF", 2, total))
    out.extend(struct.pack("<I4s", len(json_bytes), b"JSON"))
    out.extend(json_bytes)
    out.extend(struct.pack("<I4s", len(rebuilt), b"BIN\x00"))
    out.extend(rebuilt)
    open(path, "wb").write(out)


if __name__ == "__main__":
    recompress_glb(sys.argv[1])
