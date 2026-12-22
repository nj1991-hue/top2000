"""Draw the app icons (stdlib only): red tile with a white equaliser."""
import struct, zlib, sys

def png(size, path):
    bg, fg = (229, 50, 45), (255, 255, 255)
    bars = [0.45, 0.75, 0.6, 0.9, 0.5]  # relative bar heights
    n = len(bars); margin = size * 0.2; gap = size * 0.04
    bw = (size - 2 * margin - gap * (n - 1)) / n
    base = size - margin
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            c = bg
            for i, h in enumerate(bars):
                x0 = margin + i * (bw + gap)
                if x0 <= x < x0 + bw and base - h * (size - 2 * margin) <= y < base:
                    c = fg
            raw += bytes(c)
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)) \
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    open(path, "wb").write(data)

for s in (180, 192, 512):
    png(s, f"{sys.argv[1]}/icon-{s}.png")
