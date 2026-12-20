#!/usr/bin/env python3
"""Sanity-check Growth Hub: JSON validity, CSP inline-script hashes, and JS syntax."""

from __future__ import annotations

import base64
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ERRORS: list[str] = []


def fail(msg: str) -> None:
    ERRORS.append(msg)
    print(f"FAIL: {msg}")


def ok(msg: str) -> None:
    print(f"OK:   {msg}")


def check_json_files() -> None:
    for rel in [
        "database.rules.json",
        "firebase.json",
        "web/manifest.json",
        "extension/manifest.json",
    ]:
        path = ROOT / rel
        try:
            json.loads(path.read_text(encoding="utf-8"))
            ok(f"JSON valid: {rel}")
        except Exception as exc:
            fail(f"JSON invalid ({rel}): {exc}")


def inline_script_hashes(html_path: Path) -> set[str]:
    text = html_path.read_text(encoding="utf-8")
    scripts = re.findall(r"<script(?:\s[^>]*)?>(.*?)</script>", text, flags=re.S)
    hashes = set()
    for body in scripts:
        if not body.strip():
            continue
        digest = base64.b64encode(hashlib.sha256(body.encode("utf-8")).digest()).decode("ascii")
        hashes.add(f"sha256-{digest}")
    return hashes


def check_csp_hashes() -> None:
    expected = set()
    for rel in ["web/index.html", "web/login.html"]:
        expected |= inline_script_hashes(ROOT / rel)

    headers_text = (ROOT / "web/_headers").read_text(encoding="utf-8")
    headers_hashes = set(re.findall(r"sha256-[A-Za-z0-9+/=]+", headers_text))

    firebase_json = json.loads((ROOT / "firebase.json").read_text(encoding="utf-8"))
    fb_hashes = set(re.findall(r"sha256-[A-Za-z0-9+/=]+", json.dumps(firebase_json)))

    if expected and expected.issubset(headers_hashes):
        ok(f"CSP hash matches web/_headers ({', '.join(sorted(expected))})")
    else:
        fail(f"CSP hash mismatch in web/_headers: expected {sorted(expected)}, found {sorted(headers_hashes)}")

    if expected and expected.issubset(fb_hashes):
        ok(f"CSP hash matches firebase.json ({', '.join(sorted(expected))})")
    else:
        fail(f"CSP hash mismatch in firebase.json: expected {sorted(expected)}, found {sorted(fb_hashes)}")


def check_js_syntax() -> None:
    node = shutil.which("node")
    if not node:
        print("SKIP: node not installed; skipping JS syntax checks.")
        return
    js_files = sorted(
        list((ROOT / "web/assets/js").glob("*.js"))
        + [ROOT / "web/sw.js", ROOT / "extension/background.js", ROOT / "extension/popup/popup.js"]
    )
    for path in js_files:
        proc = subprocess.run([node, "--check", str(path)], capture_output=True, text=True)
        rel = path.relative_to(ROOT)
        if proc.returncode == 0:
            ok(f"JS syntax: {rel}")
        else:
            fail(f"JS syntax error in {rel}: {proc.stderr.strip()}")


def main() -> int:
    check_json_files()
    check_csp_hashes()
    check_js_syntax()
    if ERRORS:
        print(f"\n{len(ERRORS)} check(s) failed.")
        return 1
    print("\nAll checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
