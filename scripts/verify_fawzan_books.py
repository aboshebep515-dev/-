#!/usr/bin/env python3
"""Inspect downloaded books and publish the result as GitHub annotations (read-only)."""
import json, os, subprocess, sys, unicodedata
from pathlib import Path

OUT = Path("dist/islamhouse-fawzan")

def run(*cmd):
    return subprocess.run(cmd, capture_output=True, text=True, errors="replace", timeout=180)

def inspect(path):
    info = run("pdfinfo", str(path))
    pages = next((int(l.split()[1]) for l in info.stdout.splitlines() if l.startswith("Pages:")), 0)
    if info.returncode or not pages:
        return 0, "DAMAGED"
    full = run("pdftotext", str(path), "-")
    if full.returncode:
        return pages, "DAMAGED"
    first = unicodedata.normalize("NFKC", "".join(full.stdout.split("\f")[:5]))
    letters = sum(c.isalpha() for c in full.stdout)
    text = "text" if letters / pages > 100 else "scanned-or-little-text"
    name = "name-found" if any(n in first for n in ("الفوزان", "نازوفلا", "Fawzan")) else "name-not-detected"
    return pages, f"{text}, {name}"

def main():
    report = json.loads((OUT / "IMPORT_REPORT.json").read_text(encoding="utf-8"))
    rows, bad, seen = [], 0, {}
    for d in report["downloads"]:
        if d["status"] != "downloaded":
            continue
        path = Path(d["file"])
        pages, status = inspect(path) if path.suffix == ".pdf" else (0, "not-a-pdf")
        if d["sha256"] in seen:
            status += f", DUPLICATE of #{seen[d['sha256']]}"
        seen.setdefault(d["sha256"], len(rows) + 1)
        bad += status.startswith("DAMAGED")
        rows.append(f"#{len(rows)+1} id={d['id']} pages={pages} MB={d['bytes']/1048576:.1f} [{status}] {d['title'][:70]}")
    summary = (f"items={len(report['items'])} files={len(rows)} unique={len(seen)} damaged={bad} "
               f"failed={sum(d['status']=='failed' for d in report['downloads'])}")
    (OUT / "VERIFICATION.txt").write_text("\n".join([summary] + rows), encoding="utf-8")
    print(summary, *rows, sep="\n")
    esc = lambda s: s.replace("%", "%25").replace("\r", "").replace("\n", "%0A")
    print("::notice title=Books check::" + esc(summary))
    for i in range(0, len(rows), 8)[:8]:
        print(f"::notice title=Files {i+1}-{min(i+8, len(rows))}::" + esc("\n".join(rows[i:i+8])))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("## Books check\n\n" + summary + "\n\n" + "".join(f"- {r}\n" for r in rows))
    return 1 if bad or not rows else 0

if __name__ == "__main__":
    sys.exit(main())
