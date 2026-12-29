"""Destructive fixtures run on separate temporary copies. Never edits the source kit."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CORE = ["node", "verify.mjs", "--core"]
CHECK = [sys.executable, "-IB", "verify_sources.py"]


def exercise(case, command, mutate=None, diagnostic=None):
    with tempfile.TemporaryDirectory(prefix="mask-check-") as tmp:
        target = Path(tmp) / "copy"
        shutil.copytree(ROOT, target, ignore=shutil.ignore_patterns(".git"))
        if mutate:
            mutate(target)
        p = subprocess.run(command, cwd=target, capture_output=True, text=True, timeout=45)
        log = (p.stderr + p.stdout).strip()
        if diagnostic:
            if not p.returncode or diagnostic not in log:
                raise RuntimeError(f"{case} missed expected diagnostic {diagnostic!r}: {log[:280]}")
            detail = "temporary unlisted file rejected" if case == "unlisted-asset" else diagnostic
            print(f"CAUGHT {case}  exit={p.returncode}  {detail}")
        elif p.returncode:
            raise RuntimeError(f"{case} failed clean validation: {log[:280]}")
        else:
            print(f"PASS {case}  exit=0")


def replace(name, old, new):
    def mutate(folder):
        p = folder / name
        s = p.read_text(encoding="utf-8")
        if s.count(old) != 1:
            raise ValueError(f"fixture token changed in {name}")
        p.write_text(s.replace(old, new), encoding="utf-8")
    return mutate


def drop(name, prefix):
    def mutate(folder):
        p = folder / name
        lines = p.read_text(encoding="utf-8").splitlines(keepends=True)
        chosen = [line for line in lines if not line.startswith(prefix)]
        if len(chosen) != len(lines) - 1:
            raise ValueError(f"ambiguous mutation in {name}")
        p.write_text("".join(chosen), encoding="utf-8")
    return mutate


def leak_reference(folder):
    # Alter the outer digest too. The nested file set must independently reject the extra file.
    import hashlib
    from zipfile import ZipFile
    name = "TwinMasks-Starter-1.0.zip"
    archive = folder / name
    before = hashlib.sha256(archive.read_bytes()).hexdigest()
    with ZipFile(archive, "a") as z:
        z.writestr(name[:-4] + "/final/engine.mjs", b"forbidden fixture")
    after = hashlib.sha256(archive.read_bytes()).hexdigest()
    replace("SOURCES.csv", before, after)(folder)


if __name__ == "__main__":
    exercise("clean-core", CORE)
    exercise("clean-sources", CHECK)
    exercise("no-T2", CORE, drop("TRACE.csv", "R2,T2,"), "R2/T2")
    exercise("inclusive-box", CORE,
             replace("final/engine.mjs", "x: zone.lo - 0.25, y: -0.25, width: zone.hi - zone.lo + 0.5, height: 0.5",
                     "x: zone.lo, y: 0, width: zone.hi - zone.lo + 1, height: 1"), "T1b")
    exercise("short-guard", CORE, replace("final/engine.mjs", "p.age < 3", "p.age < 2"), "T2a")
    exercise("changed-replay", CORE,
             replace("evidence/exchanges.json", '"actual":[9,1,2,"trade"]', '"actual":[9,2,2,"trade"]'),
             "replay differs evidence/exchanges.json")
    exercise("lost-mask-row", CHECK, drop("SOURCES.csv", "art/masks.mjs,"), "not listed: art/masks.mjs")
    exercise("changed-pixels", CHECK, replace("art/crest.svg", "#181723", "#181724"), "digest: art/crest.svg")
    exercise("lost-license", CHECK, lambda root: (root / "LICENSES/Phaser.txt").unlink(), "LICENSES/Phaser.txt")
    exercise("unlisted-asset", CHECK,
             lambda root: (root / "art/unknown.txt").write_text("fixture", encoding="utf-8"),
             "not listed: art/unknown.txt")
    exercise("short-freeze", CORE, replace("final/engine.mjs", "s.stop = 4", "s.stop = 3"), "R3/T3 freeze")
    exercise("bad-grid", CORE,
             replace("evidence/grid.csv", "1,1,Q,Q,-6,2,2,3,0,2,hit,8", "1,1,Q,Q,-6,2,2,3,0,1,hit,8"),
             "replay differs evidence/grid.csv")
    exercise("wrong-time-shift", CORE,
             replace("tests/oracle.mjs", "offset:-c.offset", "offset:c.offset"), "R5/T5")
    exercise("same-direction", CORE,
             replace("final/modes.mjs", "get inward() { return this.side===1 ? 'R' : 'L' }",
                     "get inward() { return 'R' }"), "R6/T6 direction")
    exercise("leaked-reference", CHECK, leak_reference, "student ZIP file set differs")
    print("MUTATIONS PASS  2 clean controls, 13 faults rejected")
