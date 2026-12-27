#!/usr/bin/env python3
"""Download Arabic Sheikh Salih al-Fawzan materials from the public IslamHouse API."""
import concurrent.futures as cf
import hashlib, json, os, re, sys, time, zipfile
from pathlib import Path
from urllib.parse import urlparse
import requests

BASE = "https://api3.islamhouse.com/v3/paV29H2gm56kvLPy"
AUTHOR_ID = "6829"
OUT = Path("dist/islamhouse-fawzan")
MAX_BYTES = 95 * 1024 * 1024
LIMIT = 50
KINDS = {"books": {".pdf", ".doc", ".docx", ".epub"},
         "audios": {".mp3", ".m4a", ".ogg", ".wav"},
         "videos": {".mp4", ".webm", ".mov"}}
S = requests.Session()
S.headers.update({"User-Agent": "FawzanHeritageDownloader/1.0 (GitHub Actions)", "Testing": "1"})

def get_json(url):
    r = S.get(url, timeout=(20, 90))
    r.raise_for_status()
    return r.json()

def unwrap_list(obj):
    if isinstance(obj, list):
        return obj
    if isinstance(obj, dict):
        for k in ("data", "items", "results", "content", "response"):
            if isinstance(obj.get(k), list):
                return obj[k]
        for v in obj.values():
            if isinstance(v, list):
                return v
    return []

def safe_name(s):
    s = re.sub(r"[^\w\u0600-\u06FF.-]+", "_", str(s), flags=re.UNICODE).strip("._")
    return (s[:100] or "material")

def extension(att):
    ext = str(att.get("extension_type") or att.get("extension") or "").lower().strip()
    if ext and not ext.startswith("."):
        ext = "." + ext
    if ext in {e for values in KINDS.values() for e in values}:
        return ext
    path = urlparse(str(att.get("url") or "")).path.lower()
    ext = Path(path).suffix
    return ext if ext in {e for values in KINDS.values() for e in values} else ""

def item_id(x):
    return x.get("id") or x.get("item_id") or x.get("source_id")

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = {"source": "IslamHouse.com", "author_id": AUTHOR_ID, "language": "ar",
              "generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
              "items": [], "downloads": [], "errors": []}
    items = []
    for kind in KINDS:
        page = 1
        while True:
            url = f"{BASE}/main/get-author-items/{AUTHOR_ID}/{kind}/ar/ar/{page}/{LIMIT}/json"
            try:
                batch = unwrap_list(get_json(url))
            except Exception as e:
                report["errors"].append({"stage": "list", "kind": kind, "page": page, "error": str(e)})
                break
            if not batch:
                break
            for item in batch:
                item["_requested_kind"] = kind
                items.append(item)
            if len(batch) < LIMIT:
                break
            page += 1
            if page > 30:
                report["errors"].append({"stage": "list", "kind": kind, "error": "Safety page limit reached"})
                break

    jobs = []
    for item in items:
        iid = item_id(item)
        kind = item["_requested_kind"]
        if not iid:
            report["errors"].append({"stage": "detail", "kind": kind, "title": item.get("title"), "error": "Missing item id"})
            continue
        try:
            detail_url = f"{BASE}/main/get-item/{iid}/ar/json"
            detail = get_json(detail_url)
            if isinstance(detail, list):
                detail = detail[0] if detail else {}
            if isinstance(detail, dict) and isinstance(detail.get("data"), dict):
                detail = detail["data"]
            attachments = detail.get("attachments", []) if isinstance(detail, dict) else []
            report["items"].append({"id": iid, "kind": kind, "title": item.get("title") or detail.get("title"),
                                    "api_url": detail_url, "attachments": len(attachments)})
            for n, att in enumerate(attachments):
                if not isinstance(att, dict) or not att.get("url"):
                    continue
                ext = extension(att)
                if ext not in KINDS[kind]:
                    continue
                jobs.append((iid, kind, item.get("title") or detail.get("title") or str(iid), n, att, ext))
        except Exception as e:
            report["errors"].append({"stage": "detail", "kind": kind, "id": iid, "error": str(e)})

    def download(job):
        iid, kind, title, n, att, ext = job
        url = att["url"]
        try:
            with S.get(url, stream=True, timeout=(30, 180)) as r:
                r.raise_for_status()
                length = int(r.headers.get("Content-Length") or 0)
                if length > MAX_BYTES:
                    raise ValueError(f"File exceeds {MAX_BYTES} byte safety limit")
                chunks, total, digest, head = [], 0, hashlib.sha256(), b""
                for chunk in r.iter_content(1024 * 256):
                    if not chunk:
                        continue
                    total += len(chunk)
                    if total > MAX_BYTES:
                        raise ValueError(f"File exceeded {MAX_BYTES} byte safety limit")
                    if len(head) < 32:
                        head += chunk[:32-len(head)]
                    digest.update(chunk)
                    chunks.append(chunk)
            valid = ((ext == ".pdf" and head.startswith(b"%PDF")) or
                     (ext == ".mp3" and (head.startswith(b"ID3") or head[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2"))) or
                     (ext in {".mp4", ".m4a", ".mov"} and len(head) >= 12 and head[4:8] == b"ftyp") or
                     (ext not in {".pdf", ".mp3", ".mp4", ".m4a", ".mov"} and total > 0))
            if not valid:
                raise ValueError("Downloaded file signature does not match its declared format")
            folder = OUT / kind
            folder.mkdir(parents=True, exist_ok=True)
            filename = f"{iid}_{n+1}_{safe_name(title)}{ext}"
            path = folder / filename
            with path.open("wb") as f:
                for chunk in chunks:
                    f.write(chunk)
            return {"id": iid, "kind": kind, "title": title, "file": str(path),
                    "bytes": total, "sha256": digest.hexdigest(), "source_url": url, "status": "downloaded"}
        except Exception as e:
            return {"id": iid, "kind": kind, "title": title, "source_url": url,
                    "status": "failed", "error": str(e)}

    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        for result in pool.map(download, jobs):
            report["downloads"].append(result)
    report["summary"] = {
        "listed_items": len(items), "items_with_details": len(report["items"]),
        "attachments_selected": len(jobs),
        "downloaded": sum(x["status"] == "downloaded" for x in report["downloads"]),
        "failed": sum(x["status"] == "failed" for x in report["downloads"]),
        "list_or_detail_errors": len(report["errors"])
    }
    (OUT / "IMPORT_REPORT.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / "README_AR.txt").write_text(
        "مواد الشيخ صالح الفوزان من IslamHouse.com\n"
        "تم تنزيل الملفات الأصلية دون تعديل النصوص أو إعادة ترميزها.\n"
        "المصدر وبيانات كل ملف وبصمة SHA-256 موجودة في IMPORT_REPORT.json.\n"
        "راجع شروط إعادة النشر وحقوق كل مادة قبل إدخالها في إصدار التطبيق.\n",
        encoding="utf-8")
    zip_path = Path("islamhouse-fawzan-download.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for p in OUT.rglob("*"):
            if p.is_file():
                z.write(p, p.relative_to(OUT.parent))
    print(json.dumps(report["summary"], ensure_ascii=False))
    if not items:
        sys.exit("No author items were returned; see IMPORT_REPORT.json")
    if not report["downloads"]:
        sys.exit("Items were found, but no supported downloadable attachments were returned")
if __name__ == "__main__":
    main()
