"""Install only the verified, content-addressed Cambridge Biology image bundle."""
from pathlib import Path
from hashlib import sha256
import io
import json
import re
import zipfile

root = Path(__file__).resolve().parents[2]
bundle = root / "scripts/question-bank/cambridge-crop-bundle"
manifest = json.loads((bundle / "manifest.json").read_text())
payload = bytearray()
for chunk in manifest["chunks"]:
    name = chunk["name"]
    if not re.fullmatch(r"images-\d{2}\.part", name):
        raise ValueError("Invalid bundle chunk")
    data = (bundle / name).read_bytes()
    if len(data) != chunk["size"] or sha256(data).hexdigest() != chunk["sha256"]:
        raise ValueError(f"Invalid chunk {name}")
    payload.extend(data)
if sha256(payload).hexdigest() != manifest["archiveSha256"]:
    raise ValueError("Invalid image bundle")
destination = root / "public/question-bank/local-crops/cambridge-a-level-biology"
with zipfile.ZipFile(io.BytesIO(payload)) as archive:
    names = archive.namelist()
    if len(names) != len(set(names)) or set(names) != set(manifest["images"]):
        raise ValueError("Image bundle manifest mismatch")
    for name in names:
        if not re.fullmatch(r"[0-9a-f]{16}\.webp", name):
            raise ValueError("Invalid image name")
        data = archive.read(name)
        if data[:4] != b"RIFF" or data[8:12] != b"WEBP" or sha256(data).hexdigest() != manifest["images"][name]:
            raise ValueError(f"Invalid image {name}")
        destination.mkdir(parents=True, exist_ok=True)
        (destination / name).write_bytes(data)
print(f"Installed {len(names)} Cambridge Biology crops")
