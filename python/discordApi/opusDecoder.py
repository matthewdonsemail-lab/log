from __future__ import annotations

import ctypes
import ctypes.util
import glob
import os
from pathlib import Path
from typing import Any

import numpy as np

RATE = 48000
CHANNELS = 2
LONGEST_FRAME = 5760


def bundled_opus() -> str | None:
    try:
        import av
    except Exception:
        return None
    home = Path(av.__file__).parent
    found = [path for folder in (home.parent / "av.libs", home / ".dylibs") for path in glob.glob(str(folder / "libopus*"))]
    return found[0] if found else None


def opened_library() -> Any:
    named = ctypes.util.find_library("opus")
    if named:
        try:
            return ctypes.CDLL(named)
        except OSError:
            pass
    bundled = bundled_opus()
    if not bundled:
        raise OSError("no Opus sound library on this machine: install PyAV (av) into LOG_PYTHON")
    if hasattr(os, "add_dll_directory"):
        os.add_dll_directory(os.path.dirname(bundled))
    return ctypes.CDLL(bundled)


def library() -> Any:
    if not hasattr(library, "held"):
        lib = opened_library()
        lib.opus_decoder_create.argtypes = [ctypes.c_int32, ctypes.c_int, ctypes.POINTER(ctypes.c_int)]
        lib.opus_decoder_create.restype = ctypes.c_void_p
        lib.opus_decode_float.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_int32, ctypes.c_void_p, ctypes.c_int, ctypes.c_int]
        lib.opus_decode_float.restype = ctypes.c_int
        lib.opus_decoder_destroy.argtypes = [ctypes.c_void_p]
        lib.opus_decoder_destroy.restype = None
        library.held = lib
    return library.held


class OpusDecoder:
    def __init__(self) -> None:
        self.library = library()
        failed = ctypes.c_int(0)
        self.state = self.library.opus_decoder_create(RATE, CHANNELS, ctypes.byref(failed))
        if failed.value or not self.state:
            raise OSError(f"the Opus decoder didn't start ({failed.value})")

    def decode(self, packet: bytes) -> np.ndarray:
        sound = np.empty((LONGEST_FRAME, CHANNELS), dtype=np.float32)
        count = self.library.opus_decode_float(self.state, packet, len(packet), sound.ctypes.data, LONGEST_FRAME, 0)
        if count < 0:
            raise ValueError(f"Opus refused the packet ({count})")
        return sound[:count].copy()

    def __del__(self) -> None:
        state, self.state = getattr(self, "state", None), None
        if state:
            self.library.opus_decoder_destroy(state)
