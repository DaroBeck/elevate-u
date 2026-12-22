"""Flag edge ink as a possible clipped source figure, never proof.
Continued pages can have ink at their edges intentionally.
"""
from PIL import Image

def possible_clipped_edges(image):
    gray = image.convert("L")
    w,h = gray.size
    if w < 120 or h < 60:
        return []
    px = gray.load()
    depth = 5
    lo,hi = int(.12*w),int(.88*w)
    result = []
    for edge, rows in (("top",range(depth)),("bottom",range(h-depth,h))):
        continuous = [x for x in range(lo,hi) if all(px[x,y]<135 for y in rows)]
        # Exclude extremely broad black bars, usually page furniture.
        if 3 <= len(continuous) < .25*(hi-lo):
            result.append(edge)
    return result

if __name__ == "__main__":
    # Reproducible pass over the currently checked-in image bundle; no network.
    import hashlib
    import io
    import json
    from pathlib import Path
    import zipfile

    root=Path(__file__).resolve().parents[2]
    bundle=root/"scripts/question-bank/cambridge-crop-bundle"
    manifest=json.loads((bundle/"manifest.json").read_text())
    packed=b"".join((bundle/entry["name"]).read_bytes() for entry in manifest["chunks"])
    if hashlib.sha256(packed).hexdigest()!=manifest["archiveSha256"]:
        raise ValueError("Image archive does not match manifest")
    flagged={}
    with zipfile.ZipFile(io.BytesIO(packed)) as archive:
        for filename, digest in manifest["images"].items():
            data=archive.read(filename)
            if hashlib.sha256(data).hexdigest()!=digest:
                raise ValueError("Image does not match manifest")
            with Image.open(io.BytesIO(data)) as image:
                edges=possible_clipped_edges(image)
            if edges:
                flagged[filename.removesuffix(".webp")]=edges
    target=root/"src/lib/questionBankData/cambridge-crop-quality.json"
    target.write_text(json.dumps({"checked":len(manifest["images"]),"flags":flagged},indent=2)+"\n")
    print("Checked",len(manifest["images"]),"images;",len(flagged),"with edge signals")
