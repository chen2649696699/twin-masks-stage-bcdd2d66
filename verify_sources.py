"""Strict inventory check. Audit the SHA-256 of the exact release bytes, including notices."""
import csv
import hashlib
import re
import sys
from zipfile import ZipFile, BadZipFile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent
FIELDS = ["path", "author", "origin", "version", "license", "notice", "sha256"]


def require(predicate, detail):
    if not predicate:
        raise ValueError(detail)


def inventory(base=ROOT):
    manifest = base / "SOURCES.csv"
    require(manifest.is_file() and not manifest.is_symlink(), "invalid SOURCES.csv")
    actual = set()
    for p in base.rglob("*"):
        rel = p.relative_to(base)
        if rel.parts[0] == ".git":
            continue
        require(not p.is_symlink(), f"symlink: {rel.as_posix()}")
        if p.is_dir() or p == manifest:
            continue
        require(p.is_file(), f"non-file: {rel.as_posix()}")
        actual.add(rel.as_posix())
    rows = {}
    with manifest.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        require(reader.fieldnames == FIELDS, "bad header")
        for row in reader:
            require(set(row) == set(FIELDS) and all(s and s.strip() == s for s in row.values()),
                    f"bad row {reader.line_num}")
            name = row["path"]
            require(name not in rows, "duplicate: " + name)
            require(re.fullmatch(r"[A-Za-z0-9_./-]+", name) and
                    ".." not in PurePosixPath(name).parts and not name.startswith("/"), "path: " + name)
            rows[name] = row
    for name in sorted(actual - rows.keys()):
        raise ValueError("not listed: " + name)
    for name in sorted(rows.keys() - actual):
        raise ValueError("file missing: " + name)
    notices = {"LICENSES/Phaser.txt", "LICENSES/EventEmitter3.txt", "LICENSES/Original.md"}
    require(notices <= actual, "missing notices: " + ", ".join(sorted(notices - actual)))
    for name, row in rows.items():
        require(row["version"] and row["origin"] and row["author"], "missing origin: " + name)
        digest = hashlib.sha256((base / name).read_bytes()).hexdigest()
        require(digest == row["sha256"], "digest: " + name)
        if name == "TwinMasks-Starter-1.0.zip":
            expected = ["LICENSES/Original.md", "LICENSES/Phaser.txt", "LICENSES/EventEmitter3.txt"]
            require(row["license"] == "Mixed-See-Inside", "student distribution notice")
        elif name.startswith("vendor/") or name == "LICENSES/Phaser.txt":
            expected = ["LICENSES/Phaser.txt"]
            if name.endswith("phaser.min.js"):
                expected.append("LICENSES/EventEmitter3.txt")
            require(row["version"] == "3.90.0" and row["license"] == "MIT", "Phaser: " + name)
        elif name == "LICENSES/EventEmitter3.txt":
            expected = [name]
            require(row["license"] == "MIT", "EventEmitter3: " + name)
        else:
            expected = ["LICENSES/Original.md"]
            require(row["license"] == "Original-Commission" and row["version"] == "1.0",
                    "original grant: " + name)
        require(row["notice"].split("|") == expected, "license path: " + name)
        require(all(p in actual and (base / p).stat().st_size > 100 for p in expected), "notice: " + name)
    if "TwinMasks-Starter-1.0.zip" in rows:
        check_student(base, rows)
    require("双面戏" in (base / "LICENSES/Original.md").read_text(encoding="utf-8"), "grant text")
    return rows


def check_student(base, rows):
    # Read bytes without extracting. Enforce a fixed list; a copied answer file is an error.
    import io
    allowed = {
        ".gitattributes", "REQUIREMENTS.md", "ENVIRONMENT.md", "STARTER.md",
        "serve.mjs", "verify_sources.py", "vendor/phaser.min.js", "vendor/Contains.cjs",
        "art/brush.mjs", "art/scene.mjs", "art/stage.mjs", "art/launch.js", "art/crest.svg",
        "LICENSES/Phaser.txt", "LICENSES/EventEmitter3.txt", "LICENSES/Original.md",
        "starter/app.mjs", "starter/engine.mjs", "starter/index.html", "starter/starter.css",
    }
    prefix = "TwinMasks-Starter-1.0/"
    with ZipFile(base / "TwinMasks-Starter-1.0.zip") as archive:
        expected = {prefix + p for p in allowed | {"SOURCES.csv"}}
        require(set(archive.namelist()) == expected and len(archive.namelist()) == len(expected),
                "student ZIP file set differs")
        manifest = archive.read(prefix + "SOURCES.csv").decode("utf-8")
        reader = csv.DictReader(io.StringIO(manifest))
        require(reader.fieldnames == FIELDS and list(reader) == [rows[p] for p in sorted(allowed)],
                "student ZIP inventory differs")
        for path in sorted(allowed):
            require(archive.read(prefix + path) == (base / path).read_bytes(), "student ZIP differs: " + path)


if __name__ == "__main__":
    try:
        files = inventory()
        print(f"SOURCES PASS  {len(files)} files, 100% listed, SHA-256 matched, 3 notices")
    except (ValueError, OSError, csv.Error, BadZipFile, KeyError) as exc:
        print("SOURCES FAIL  " + str(exc), file=sys.stderr)
        sys.exit(1)
