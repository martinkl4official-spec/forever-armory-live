from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

addon_dir = Path(__file__).resolve().parent
destination = addon_dir.parent / "public" / "downloads" / "forever-armory-addon.zip"
destination.parent.mkdir(parents=True, exist_ok=True)

with ZipFile(destination, "w") as archive:
    for path in sorted((addon_dir / "ForeverArmory").iterdir()):
        entry = ZipInfo(f"ForeverArmory/{path.name}")
        archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
    archive.writestr("README.md", (addon_dir / "README.md").read_bytes(), compress_type=ZIP_DEFLATED)
