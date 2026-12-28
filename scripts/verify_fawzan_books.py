#!/usr/bin/env python3
"""Inspect downloaded books and publish the result as GitHub annotations (read-only)."""
import collections, json, os, subprocess, sys, tempfile, unicodedata, zipfile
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

def inspect_other(path):
    """Check non-PDF books by their real content, not only the extension."""
    head = path.read_bytes()[:8]
    if head.startswith(b"PK"):
        try:
            with zipfile.ZipFile(path) as z:
                names = z.namelist()
                if z.testzip():
                    return "DAMAGED"
        except zipfile.BadZipFile:
            return "DAMAGED"
        if "word/document.xml" in names:
            return "valid DOCX"
        return "valid EPUB" if "META-INF/container.xml" in names else "UNKNOWN zip content"
    if head == bytes.fromhex("d0cf11e0a1b11ae1"):
        return "Word DOC (header ok)"
    if head.startswith(b"{\\rtf"):
        return "RTF text"
    return "UNKNOWN first bytes=" + head.hex()

def open_word(path):
    """Open a Word file fully via a temporary PDF copy; the original is only read."""
    with tempfile.TemporaryDirectory() as tmp:
        try:
            subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", tmp, str(path)],
                           capture_output=True, timeout=600)
        except (OSError, subprocess.TimeoutExpired) as exc:
            return f"NOT OPENED ({type(exc).__name__})"
        pdfs = list(Path(tmp).glob("*.pdf"))
        if not pdfs:
            return "NOT OPENED"
        info = run("pdfinfo", str(pdfs[0])).stdout
        pages = next((l.split()[1] for l in info.splitlines() if l.startswith("Pages:")), "0")
        text = run("pdftotext", str(pdfs[0]), "-").stdout
        arabic = sum("\u0621" <= c <= "\u064a" for c in unicodedata.normalize("NFKC", text))
        return f"opened, rendered_pages={pages}, arabic_letters={arabic}, bad_chars={text.count(chr(0xfffd))}"

def main():
    report = json.loads((OUT / "IMPORT_REPORT.json").read_text(encoding="utf-8"))
    rows, bad, seen = [], 0, {}
    for d in report["downloads"]:
        if d["status"] != "downloaded":
            continue
        path = Path(d["file"])
        pages, status = inspect(path) if path.suffix == ".pdf" else (0, f"not-a-pdf {path.suffix}: {inspect_other(path)}")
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
    # Annotations are limited, so show only totals and problems here.
    groups = {
        "Damaged": [r for r in rows if "DAMAGED" in r],
        "Duplicates": [r for r in rows if "DUPLICATE" in r],
        "Failed downloads": [f"id={d['id']} {d.get('error','')[:150]} {d['source_url']}" for d in report["downloads"] if d["status"] == "failed"],
        "API errors": [f"{e['stage']} id={e.get('id','')} {e['error'][:150]}" for e in report["errors"]],
        "Items without a book file": [f"id={i['id']} {i['title'][:60]}" for i in report["items"]
                                      if str(i["id"]) not in {str(d["id"]) for d in report["downloads"]}],
    }
    totals = (f"MB={sum(d['bytes'] for d in report['downloads'] if d['status']=='downloaded')/1048576:.0f} "
              f"need_OCR={sum('scanned' in r for r in rows)}")
    print("::notice title=Totals::" + esc(totals))
    other = [r for r in rows if "not-a-pdf" in r]
    if other:
        kinds = collections.Counter(r.split("not-a-pdf ")[1].split("]")[0].split(",")[0] for r in other)
        print(f"::notice title=Non-PDF files ({len(other)})::" + esc("\n".join(f"{n} x {k}" for k, n in kinds.items())))
    words = [f"id={d['id']} {Path(d['file']).suffix} {open_word(Path(d['file']))} | {d['title'][:45]}"
             for d in report["downloads"]
             if d["status"] == "downloaded" and Path(d["file"]).suffix in (".doc", ".docx")]
    if words:
        print(f"::notice title=Word content ({len(words)})::" + esc("\n".join(words)))
    for title, lines in groups.items():
        if lines:
            print(f"::notice title={title} ({len(lines)})::" + esc("\n".join(lines[:20])))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("## Books check\n\n" + summary + "\n\n" + "".join(f"- {r}\n" for r in rows))
    return 1 if bad or not rows else 0

if __name__ == "__main__":
    sys.exit(main())
