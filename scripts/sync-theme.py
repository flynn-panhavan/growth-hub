#!/usr/bin/env python3
"""Sync Soft Glass theme files from web/assets/vendor/soft-glass into extension/vendor/soft-glass.

Preserves extension-only files such as appearance-init.js.
"""

from __future__ import annotations

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "web/assets/vendor/soft-glass"
DST = ROOT / "extension/vendor/soft-glass"
PRESERVE = {"appearance-init.js"}


def main() -> None:
    if not SRC.is_dir():
        raise SystemExit(f"Source directory not found: {SRC}")
    DST.mkdir(parents=True, exist_ok=True)
    copied = 0
    for item in sorted(SRC.rglob("*")):
        rel = item.relative_to(SRC)
        if rel.name in PRESERVE and len(rel.parts) == 1:
            continue
        target = DST / rel
        if item.is_dir():
            target.mkdir(parents=True, exist_ok=True)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(item, target)
            copied += 1
    print(f"Synced {copied} theme files from {SRC.relative_to(ROOT)} to {DST.relative_to(ROOT)}.")


if __name__ == "__main__":
    main()
