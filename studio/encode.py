# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10.1"]
# ///
"""Turn rendered frames into looping WebP files plus a still for visitors who prefer less motion.

    uv run studio/encode.py [scene ...]
"""
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
from pathlib import Path
import struct
import sys

from PIL import Image

STUDIO = Path(__file__).resolve().parent
OUT = STUDIO.parent / "assets" / "3d"
# scene: (frames per second, output width, quality, frame used for the still)
SCENES = {"hero": (20, 1200, 42, 0), **{name: (16, 440, 48, still) for name, still in dict(rescue=0, stockai=48, bekane=0, vocaverse=34, memebooth=40, danhbai=34).items()}}


def load(path, width):
    image = Image.open(path).convert("RGBA")
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


def encode_frame(job):
    path, width, quality = job
    image, buffer = load(path, width), BytesIO()
    # Below about 80 the soft shadow breaks into visible steps on a white page.
    image.save(buffer, "WEBP", quality=quality, alpha_quality=82, method=4)
    data, chunks, at = buffer.getvalue(), b"", 12
    while at < len(data):
        size = struct.unpack("<I", data[at + 4:at + 8])[0]
        end = at + 8 + size + (size & 1)
        if data[at:at + 4] in (b"ALPH", b"VP8 ", b"VP8L"):
            chunks += data[at:end]
        at = end
    return image.size, chunks


def chunk(tag, body):
    return tag + struct.pack("<I", len(body)) + body + b"\0" * (len(body) & 1)


def u24(value):
    return struct.pack("<I", value)[:3]


def animate(frames, ms):
    """Join independent frames into one looping WebP (VP8X, ANIM, then an ANMF per frame)."""
    (w, h), _ = frames[0]
    box = u24(w - 1) + u24(h - 1)
    body = chunk(b"VP8X", bytes([0x12, 0, 0, 0]) + box) + chunk(b"ANIM", struct.pack("<IH", 0, 0))
    for _, data in frames:
        body += chunk(b"ANMF", u24(0) + u24(0) + box + u24(ms) + bytes([2]) + data)
    return b"RIFF" + struct.pack("<I", len(body) + 4) + b"WEBP" + body


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(8) as pool:
        for name in sys.argv[1:] or SCENES:
            fps, width, quality, still = SCENES[name]
            paths = sorted((STUDIO / "frames" / name).glob("*.png"))
            frames = list(pool.map(encode_frame, [(p, width, quality) for p in paths], chunksize=4))
            loop = OUT / f"{name}.webp"
            loop.write_bytes(animate(frames, 1000 // fps))
            load(paths[still], width).save(OUT / f"{name}-still.webp", quality=86, method=6)
            print(f"{name}: {len(frames)} frames, {loop.stat().st_size / 1024:.0f} KB", flush=True)


if __name__ == "__main__":
    main()
