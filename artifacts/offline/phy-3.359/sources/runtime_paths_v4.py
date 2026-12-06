"""Own V4 process setup for new 3.359 jobs; no installer/device/network."""
import importlib.abc
import os
from pathlib import Path
import re
import sys

BASE = Path(__file__).resolve().parent
PREFIX = (BASE.parents[3] / "private" / "rt358").resolve()
HANDLES = []


def inside(parent, child):
    return Path(child).resolve().is_relative_to(Path(parent).resolve())


class SoftwareOnlyImports(importlib.abc.MetaPathFinder):
    def find_spec(self, fullname, path=None, target=None):
        parts = fullname.lower().split(".")
        forbidden = {"uhd", "osmosdr", "soapysdr", "soapy", "iio", "qtgui",
                     "qtpy", "pyqt5", "pyqt6", "pyside2", "pyside6", "tkinter",
                     "gi", "serial", "usb", "hackrf", "libhackrf", "zeromq"}
        if forbidden.intersection(parts) or fullname == "gnuradio.network":
            raise ImportError("Outside software-only graph: " + fullname)
        return None


def new_job(name, category):
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,48}", name):
        raise ValueError("Bounded new run name required")
    expected = (PREFIX / "python.exe").resolve()
    if Path(sys.executable).resolve() != expected:
        raise RuntimeError("Use explicit project-prefix python.exe: " + str(expected))
    parent = BASE / category
    if parent.exists() and not inside(BASE, parent):
        raise RuntimeError("Output parent escapes runtime work directory")
    parent.mkdir(exist_ok=True)
    job = parent / name
    job.mkdir(exist_ok=False)
    for leaf in ("prefs", "state", "cache", "temp", "hierarchy"):
        (job / leaf).mkdir()
    # Primary constants.cc.in: explicit GR_PREFIX avoids DLL-path inference.
    os.environ["GR_PREFIX"] = str(PREFIX / "Library")
    # Explicit GNU Radio 3.10.12 sys_paths.cc overrides. HOME/APPDATA unchanged.
    for key, leaf in (("GR_PREFS_PATH", "prefs"), ("GR_STATE_PATH", "state"),
                      ("GR_CACHE_PATH", "cache"), ("GRC_HIER_PATH", "hierarchy"),
                      ("TMP", "temp"), ("TEMP", "temp")):
        os.environ[key] = str(job / leaf)
    # Existing project files avoid grc.main legacy-user-path fallback.
    (job / "prefs" / "grc.conf").write_text("", encoding="utf-8")
    os.environ["PYTHONDONTWRITEBYTECODE"] = "1"
    sys.dont_write_bytecode = True
    os.environ["GRC_BLOCKS_PATH"] = str(PREFIX / "Library/share/gnuradio/grc/blocks")
    os.environ["GR_CONF_CONTROLPORT_ON"] = "False"
    if os.name == "nt":
        HANDLES.append(os.add_dll_directory(str(PREFIX / "Library/bin")))
    sys.meta_path.insert(0, SoftwareOnlyImports())
    return job


def package_origin(name):
    spec = __import__("importlib.util", fromlist=["find_spec"]).find_spec(name)
    if not spec or not spec.origin or not inside(PREFIX, spec.origin):
        raise ImportError("Package must originate inside pinned prefix: " + name)
    return spec.origin
