#!/usr/bin/env python3
"""Collect provenance and rights evidence from the existing archive. Never modifies books."""
import concurrent.futures as cf
import hashlib, html, json, re, subprocess, tempfile, time, unicodedata, zipfile
from pathlib import Path
from xml.etree import ElementTree
import requests

ARC = Path("archive")
DEST = Path("docs/audit/fawzan")
API = "https://api3.islamhouse.com/v3/paV29H2gm56kvLPy/main/get-item/{}/ar/json"
PAGE = "https://islamhouse.com/ar/books/{}/"
RIGHTS = re.compile(r"حقوق ?(ال)?(طبع|نشر|تاليف)|جميع الحقوق|الحقوق محفوظ|محفوظه? للمولف|لا يسمح|يمنع (طبع|نسخ)|"
                    r"الا باذن|يتاح (طباع|نشر)|لا يجوز (طبع|طباع|نشر|نسخ|تصوير)|بموافق[هت] خطي|يحق لكل|لمن اراد طبع|وقف لله|للتوزيع المجاني|رقم الايداع|ردمك|ISBN|©|[Aa]ll rights|"
                    r"دار [ء-ي]{3,}|مكتبه [ء-ي]{3,}|موسسه [ء-ي]{3,}")

def run(*cmd, timeout=180):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, errors="replace", timeout=timeout).stdout
    except (OSError, subprocess.TimeoutExpired):
        return ""

def norm(t):
    t = unicodedata.normalize("NFKC", t)
    t = re.sub("[\u064b-\u065f\u0670\u0640]", "", t)
    return re.sub(r"\s+", " ", t.translate(str.maketrans("أإآةى", "اااهي")))

def hits(text, where):
    t, out, last = norm(text), [], -200
    for m in RIGHTS.finditer(t):
        if m.start() - last > 150 and len(out) < 6:
            out.append({"where": where, "term": m.group(0), "context": t[max(0, m.start()-60): m.end()+320]})
            last = m.start()
    return out

def word_texts(path):
    if path.suffix == ".docx":
        with zipfile.ZipFile(path) as z:
            root = ElementTree.fromstring(z.read("word/document.xml"))
        ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
        return {"docx-xml": "\n".join("".join(x.text or "" for x in p.iter(ns+"t")) for p in root.iter(ns+"p"))}
    return {"catdoc": run("catdoc", "-w", "-d", "utf-8", str(path)),
            "antiword": run("antiword", "-w", "0", "-m", "UTF-8.txt", str(path))}

def inspect_file(job):
    d, path = job
    r = {"id": d["id"], "file": path.name, "bytes": path.stat().st_size, "source_url": d["source_url"],
         "sha256": d["sha256"], "sha256_ok": hashlib.sha256(path.read_bytes()).hexdigest() == d["sha256"],
         "rights_hits": [], "pages": None, "text_layer": None, "ocr_pages": []}
    if path.suffix == ".pdf":
        info = run("pdfinfo", str(path))
        r["pages"] = n = next((int(l.split()[1]) for l in info.splitlines() if l.startswith("Pages:")), 0)
        full = run("pdftotext", str(path), "-")
        r["text_layer"] = n > 0 and sum(c.isalpha() for c in full) / n > 100
        parts = full.split("\f")
        for i in sorted({*range(1, min(n, 6)+1), *range(max(1, n-1), n+1)}):
            r["rights_hits"] += hits(parts[i-1] if i <= len(parts) else "", f"page {i} text")
            with tempfile.TemporaryDirectory() as tmp:  # detection only; OCR text is not stored
                run("pdftoppm", "-f", str(i), "-l", str(i), "-r", "150", "-gray", "-png", "-singlefile", str(path), tmp+"/p")
                r["rights_hits"] += hits(run("tesseract", tmp+"/p.png", "-", "-l", "ara+eng"), f"page {i} OCR")
                r["ocr_pages"].append(i)
    else:
        for tool, text in word_texts(path).items():
            r["rights_hits"] += hits(text[:6000] + "\n" + text[-3000:], f"start/end ({tool})")
    r["rights_hits"] = r["rights_hits"][:14]
    return r

def fffd(files):
    out = {"id": 75915, "tools": {}}
    for d, path in files:
        if str(d["id"]) != "75915" or path.suffix not in (".doc", ".docx"):
            continue
        out["file"], out["sha256"] = path.name, d["sha256"]
        for tool, text in word_texts(path).items():
            found = []
            for line_no, line in enumerate(text.split("\n"), 1):
                for m in re.finditer("\ufffd", line):
                    found.append({"line": line_no, "column": m.start()+1,
                                  "before": line[max(0, m.start()-40):m.start()], "after": line[m.end():m.end()+40]})
            out["tools"][tool] = {"count": len(found), "positions": found}
    return out

def main():
    DEST.mkdir(parents=True, exist_ok=True)
    report = json.loads((ARC / "IMPORT_REPORT.json").read_text(encoding="utf-8"))
    files = []
    for d in report["downloads"]:
        if d["status"] == "downloaded":
            files.append((d, ARC / "books" / Path(d["file"]).name))
    session = requests.Session()
    session.headers["User-Agent"] = "FawzanRightsAudit/1.0"
    items = []
    for it in report["items"]:
        rec = {"id": it["id"], "title": it["title"], "item_page": PAGE.format(it["id"]), "api_url": API.format(it["id"])}
        for attempt in range(3):
            try:
                res = session.get(rec["api_url"], timeout=60)
                res.raise_for_status()
                rec["api"] = res.json()
                full = rec["api"].pop("full_description", None)  # may contain the whole book text
                rec["has_full_description"] = bool(full)
                break
            except Exception as exc:
                rec["api_error"] = str(exc)
                time.sleep(5)
        try:
            page = session.get(rec["item_page"], timeout=60)
            body = re.sub(r"(?s)<(script|style).*?</\1>|<[^>]+>", " ", page.content.decode("utf-8", "replace"))
            body = html.unescape(body)
            rec["page"] = {"status": page.status_code, "shows_title": norm(it["title"])[:25] in norm(body),
                           "rights_hits": hits(body, "item page")}
        except Exception as exc:
            rec["page"] = {"error": str(exc)}
        items.append(rec)
    with cf.ThreadPoolExecutor(4) as pool:
        inspected = list(pool.map(inspect_file, files))
    for name, data in (("items.json", items), ("files.json", inspected), ("fffd-75915.json", fffd(files))):
        (DEST / name).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(items), "items;", len(inspected), "files;", sum(f["sha256_ok"] for f in inspected), "hashes match")

if __name__ == "__main__":
    main()
