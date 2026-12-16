"""Give a scanned question paper an OCR text layer, for split_scanned().

    python3 ocr_scan.py scan.pdf out.pdf work_dir
    python3 ocr_scan.py --lines scan.pdf out.pdf work_dir    # pages of ruled answer space

Each page is rendered at 300 dpi and read by Tesseract (page segmentation
mode 6, which keeps the labels that sit beside dotted answer lines); the
result is Tesseract's page image with an invisible text layer.
"""
import os
import re
import subprocess
import sys

import pymupdf


def main(src, out, work):
    os.makedirs(work, exist_ok=True)
    d = pymupdf.open(src)
    res = pymupdf.open()
    for i, p in enumerate(d):
        png = os.path.join(work, f"p{i:02d}.png")
        pix = p.get_pixmap(dpi=300, colorspace=pymupdf.csGRAY)
        pix.set_dpi(300, 300)
        pix.save(png)
        base = os.path.join(work, f"p{i:02d}")
        subprocess.run(["tesseract", png, base, "--dpi", "300", "--psm", "6", "pdf"], check=True, capture_output=True)
        res.insert_pdf(pymupdf.open(base + ".pdf"))
    res.save(out, garbage=3, deflate=True)


def _digits(crop, r, png):
    """A question number misread, read again as digits only."""
    x, y, w, h = (int(r[k]) for k in ("left", "top", "width", "height"))
    import numpy as np
    word = np.pad(crop[max(0, y - 4):y + h + 4, max(0, x - 4):x + w + 4], 30, constant_values=255).copy()
    pymupdf.Pixmap(pymupdf.csGRAY, word.shape[1], word.shape[0], word.tobytes(), False).save(png)
    res = subprocess.run(["tesseract", png, "-", "--dpi", "300", "--psm", "10", "-c", "tessedit_char_whitelist=0123456789."],
                         capture_output=True, text=True, env={**os.environ, "OMP_THREAD_LIMIT": "1"})
    t = res.stdout.strip()
    return t if re.fullmatch(r"\d{1,2}\.", t) else None


def main_lines(src, out, work):
    """For pages of ruled answer space, which defeat a whole-page read: each text
    row is found from the page image (with the ruled lines masked out) and read on
    its own (mode 7), and its words written on a copy of the paper as invisible
    text at their places. The copy is the paper itself, so its pages and size match."""
    import csv
    import io

    import numpy as np
    os.makedirs(work, exist_ok=True)
    doc = pymupdf.open(src)
    zoom = 300 / 72
    for pno, page in enumerate(doc):
        W, H = page.rect.width, page.rect.height
        pix = page.get_pixmap(dpi=300, colorspace=pymupdf.csGRAY)
        img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width).copy()
        x0, x1 = int(0.055 * W * zoom), int(0.945 * W * zoom)
        dark = img[:, x0:x1] < 200                           # marks are printed in grey
        dark[dark.mean(axis=1) > 0.6] = False                 # ruled lines
        dark[:, dark.mean(axis=0) > 0.4] = False              # the frame's sides
        ink = dark.sum(axis=1) > 2
        rows, start = [], None
        for y, on in enumerate(list(ink) + [False]):
            if on and start is None:
                start = y
            elif not on and start is not None:
                if y - start >= 12:                          # taller than a speck
                    rows.append((start, y))
                start = None
        for i, (a, b) in enumerate(rows):
            crop = img[max(0, a - 6):b + 6, x0:x1].copy()
            crop[(crop < 200).mean(axis=1) > 0.6] = 255       # the ruled lines in the crop too
            crop[:, (img[:, x0:x1] < 200).mean(axis=0) > 0.4] = 255
            png = os.path.join(work, f"p{pno:02d}r{i:03d}.png")
            pymupdf.Pixmap(pymupdf.csGRAY, crop.shape[1], crop.shape[0], crop.tobytes(), False).save(png)
            res = subprocess.run(["tesseract", png, "-", "--dpi", "300", "--psm", "7", "tsv"],
                                 capture_output=True, text=True, env={**os.environ, "OMP_THREAD_LIMIT": "1"})
            for r in csv.DictReader(io.StringIO(res.stdout), delimiter="\t", quoting=csv.QUOTE_NONE):
                t = (r.get("text") or "").strip()
                if not t or float(r.get("conf") or -1) < 0:
                    continue
                left = (x0 + int(r["left"])) / zoom
                top = (max(0, a - 6) + int(r["top"])) / zoom
                h = int(r["height"]) / zoom
                if left < 0.09 * W and re.fullmatch(r"\S{1,3}\.", t) and not t[:-1].isdigit():
                    t = _digits(crop, r, os.path.join(work, f"p{pno:02d}r{i:03d}n.png")) or t   # "DS." for a bold "5."
                page.insert_text((left, top + 0.8 * h), t, fontsize=max(4, 0.9 * h), render_mode=3)
    doc.save(out, garbage=3, deflate=True)


if __name__ == "__main__":
    if sys.argv[1] == "--lines":
        main_lines(*sys.argv[2:5])
    else:
        main(*sys.argv[1:4])
