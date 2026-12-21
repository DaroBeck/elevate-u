"""Find the printed answer boxes in question crops (tick boxes, Edexcel's option
boxes, OCR's "Your answer" box) and store them on each exported part as `bx`:
[crop index, left, top, right, bottom] in crop pixels. The question bank makes
them clickable on the paper.

    python3 answer_boxes.py <exported bank json> <crop image dir> [more dirs...]

A box is a square-ish outline 16-90px across whose lines stop at its corners (so
table cells and grids don't count) and whose inside is empty (so numbered tiles
don't). Two passes, a dark one and a pale one, catch both black and grey boxes.
"""
import glob
import json
import os
import sys

import numpy as np
from PIL import Image


def _runs(mask, lo, hi):
    out = {}
    for y in range(mask.shape[0]):
        d = np.diff(np.concatenate(([0], mask[y].view(np.int8), [0])))
        starts, ends = np.flatnonzero(d == 1), np.flatnonzero(d == -1) - 1
        keep = (ends - starts + 1 >= lo) & (ends - starts + 1 <= hi)
        if keep.any():
            out[y] = list(zip(starts[keep].tolist(), ends[keep].tolist()))
    return out


def _boxes(gray, dark, lo=16, hi=90):
    m = gray < dark
    H = m.shape[0]
    rows = _runs(m, lo, hi)
    light = lambda a: a.size == 0 or a.mean() < .3
    found = []
    for y, runs in rows.items():
        for x0, x1 in runs:
            w = x1 - x0 + 1
            if any(abs(b[0] - x0) <= 3 and abs(b[2] - x1) <= 3 and -1 <= y - b[1] <= 4 for b in found):
                continue
            for dy in range(int(w * .7), int(w * 1.4) + 1):
                y2 = y + dy
                if y2 >= H:
                    break
                if not any(abs(a - x0) <= 2 and abs(b - x1) <= 2 for a, b in rows.get(y2, [])):
                    continue
                if m[y:y2 + 1, x0:x0 + 3].any(axis=1).mean() < .95 or m[y:y2 + 1, x1 - 2:x1 + 1].any(axis=1).mean() < .95:
                    continue
                inner = m[y + 5:y2 - 4, x0 + 5:x1 - 4]
                if inner.size == 0 or inner.mean() > .003:
                    continue
                if not (light(m[max(0, y - 4):y - 1, x0:x0 + 2]) and light(m[y2 + 2:y2 + 5, x0:x0 + 2])
                        and light(m[max(0, y - 4):y - 1, x1 - 1:x1 + 1]) and light(m[y:y + 2, max(0, x0 - 4):x0 - 1])
                        and light(m[y:y + 2, x1 + 2:x1 + 5]) and light(m[y2 - 1:y2 + 1, x1 + 2:x1 + 5])):
                    continue
                found.append((x0, y, x1, y2))
                break
    out = []
    for b in sorted(found, key=lambda b: b[2] - b[0], reverse=True):
        if not any(o[0] - 3 <= b[0] and b[2] <= o[2] + 3 and o[1] - 3 <= b[1] and b[3] <= o[3] + 3 for o in out):
            out.append(b)
    return out


def answer_boxes(path):
    gray = np.asarray(Image.open(path).convert("L"))
    boxes = _boxes(gray, 150)
    overlap = lambda p, q: not (p[2] < q[0] or q[2] < p[0] or p[3] < q[1] or q[3] < p[1])
    for b in _boxes(gray, 215):
        if not any(overlap(b, o) for o in boxes):
            boxes.append(b)
    return sorted(boxes, key=lambda b: (b[1], b[0]))


def main(bank, *dirs):
    images = {}
    for d in dirs:
        for f in glob.glob(os.path.join(d, "**", "*.webp"), recursive=True):
            images.setdefault(os.path.basename(f)[:-5], f)
    data = json.load(open(bank, encoding="utf-8"))
    found = 0
    for route in data.values():
        for part in route["parts"]:
            bx = [[i, *b] for i, img in enumerate(part["q"]) if img[0] in images for b in answer_boxes(images[img[0]])]
            if bx:
                part["bx"] = bx
                found += 1
            else:
                part.pop("bx", None)
    with open(bank, "w", encoding="utf-8") as f:
        f.write(json.dumps(data, separators=(",", ":"), ensure_ascii=False))
    print(f"{found} parts with answer boxes")


if __name__ == "__main__":
    main(*sys.argv[1:])
