"""Create an answer-free student folder. The destination must not exist and must be outside this kit."""
import csv
from pathlib import Path
import shutil
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify_sources import ROOT, FIELDS, inventory

KEEP = {
    ".gitattributes", "REQUIREMENTS.md", "ENVIRONMENT.md", "STARTER.md",
    "serve.mjs", "verify_sources.py", "vendor/phaser.min.js", "vendor/Contains.cjs",
    "art/brush.mjs", "art/scene.mjs", "art/stage.mjs", "art/launch.js", "art/crest.svg",
    "LICENSES/Phaser.txt", "LICENSES/EventEmitter3.txt", "LICENSES/Original.md",
    "starter/app.mjs", "starter/engine.mjs", "starter/index.html", "starter/starter.css",
}


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: python3 make_starter.py ../student")
    dest = Path(sys.argv[1]).resolve()
    if dest == ROOT or ROOT in dest.parents or dest.exists():
        sys.exit("choose a new path outside the release")
    rows = inventory()
    if not KEEP.issubset(rows):
        sys.exit("missing starter files")
    dest.mkdir(parents=True)
    with (dest / "SOURCES.csv").open("x", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        for name in sorted(KEEP):
            path = dest / name
            path.parent.mkdir(exist_ok=True)
            shutil.copyfile(ROOT / name, path)
            writer.writerow(rows[name])
    inventory(dest)
    print(f"STARTER PASS  {len(KEEP)} listed files + SOURCES.csv, no reference or test imports")


if __name__ == "__main__":
    main()
