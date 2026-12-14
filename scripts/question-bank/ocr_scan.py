"""Give a scanned question paper an OCR text layer, for split_scanned().

    python3 ocr_scan.py scan.pdf out.pdf work_dir

Each page is rendered at 300 dpi and read by Tesseract (page segmentation
mode 6, which keeps the labels that sit beside dotted answer lines); the
result is Tesseract's page image with an invisible text layer.
"""
import os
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


if __name__ == "__main__":
    main(*sys.argv[1:4])
