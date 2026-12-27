"""Builds public/engine: Python, Django and the Inventory project in one file.

    python scripts/engine/build.py [path-to-Inventory-Management-API]

Needs Python, npm and git. Run it only when the Inventory project changes: the
result is kept in the repository, so the site itself builds without it.
"""

import gzip
import io
import json
import pathlib
import re
import shutil
import struct
import subprocess
import sys
import tarfile
import tempfile
import zipfile

PYODIDE = "314.0.8"
PROJECT = "https://github.com/moibhub/Inventory-Management-API"
HERE = pathlib.Path(__file__).parent
OUT = HERE.parents[1] / "public" / "engine"
SKIP = re.compile(r"/(tests?|locale|static|gis|jinja2|testing_data)/|\.(po|mo|exe|pyi)$|/test_[^/]*\.py$|^django/contrib/(flatpages|redirects|sitemaps|syndication|postgres)/")
KEEP = re.compile(r"/locale/(__init__\.py|en/)|^django/test/")


def main():
    npm = shutil.which("npm")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        if len(sys.argv) > 1:
            project = pathlib.Path(sys.argv[1])
        else:
            project = tmp / "project"
            subprocess.run(["git", "clone", "-q", "--depth", "1", PROJECT, str(project)], check=True)

        wheels = tmp / "wheels"
        pip = [sys.executable, "-m", "pip", "download", "-q", "--no-binary", ":none:", "--only-binary", ":all:"]
        subprocess.run([*pip, "-r", str(project / "requirements.txt"), "tzdata", "-d", str(wheels)], check=True)

        site = io.BytesIO()
        with zipfile.ZipFile(site, "w", zipfile.ZIP_STORED) as z:
            for wheel in sorted(wheels.glob("*.whl")):
                with zipfile.ZipFile(wheel) as w:
                    for name in w.namelist():
                        if name.endswith("/") or (SKIP.search(name) and not KEEP.search(name)):
                            continue
                        z.writestr(f"site/{name}", w.read(name))
            for app in ("inventory_project", "inventory", "accounts"):
                for file in sorted((project / app).rglob("*.py")):
                    if file.name != "tests.py":
                        z.write(file, f"site/{file.relative_to(project).as_posix()}")

        subprocess.run([npm, "pack", f"pyodide@{PYODIDE}", "--silent"], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
        with tarfile.open(tmp / f"pyodide-{PYODIDE}.tgz") as t:
            pack = lambda name: t.extractfile(f"package/{name}").read()  # noqa: E731
            loader = pack("pyodide.mjs").decode().replace("pyodide.asm.mjs", "pyodide.asm.js")
            glue = pack("pyodide.asm.mjs")
            parts = [(n, pack(n)) for n in ("pyodide.asm.wasm", "python_stdlib.zip")]
        parts += [
            ("pyodide-lock.json", b'{"info":{"abi_version":"2026_0","arch":"wasm32","platform":"emscripten_5_0_3","python":"3.14.2"},"packages":{}}'),
            ("site.zip", site.getvalue()),
            ("boot.py", (HERE / "boot.py").read_bytes()),
        ]

        # one file: the length of the list, the list, then every part in order
        index = json.dumps([[name, len(data)] for name, data in parts]).encode()
        raw = struct.pack("<I", len(index)) + index + b"".join(data for _, data in parts)
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / "engine.bin").write_bytes(gzip.compress(raw, 9, mtime=0))
        (OUT / "pyodide.js").write_text(re.sub(r"\n//# sourceMappingURL.*", "", loader), encoding="utf-8")
        (OUT / "pyodide.asm.js").write_bytes(re.sub(rb"\n//# sourceMappingURL.*", b"", glue))
        for file in sorted(OUT.iterdir()):
            print(f"{file.name:16} {file.stat().st_size / 1e6:6.2f} MB")


main()
