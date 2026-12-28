#!/usr/bin/env python3
"""Download and verify Arabic Sheikh Salih al-Fawzan materials from IslamHouse API v3."""
import concurrent.futures as cf
import hashlib, json, re, sys, time, zipfile
from pathlib import Path
from urllib.parse import urlparse
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

BASE = "https://api3.islamhouse.com/v3/paV29H2gm56kvLPy"
AUTHOR_ID = "6829"
OUT = Path("dist/islamhouse-fawzan")
MAX_BYTES = 95 * 1024 * 1024
LIMIT = 25
MAX_PAGES = 30
KINDS = {
    "books": {".pdf", ".doc", ".docx", ".epub"},
    "audios": {".mp3", ".m4a", ".ogg", ".wav"},
    "videos": {".mp4", ".webm", ".mov"},
}
ALL_EXTS = set().union(*KINDS.values())
SESSION = requests.Session()
SESSION.headers.update({
    "User-Agent": "FawzanHeritageDownloader/1.1 (+https://github.com/aboshebep515-dev/-)",
    "Accept": "application/json",
    "Testing": "1",
})
retry = Retry(total=4, connect=4, read=3, backoff_factor=1.2,
              status_forcelist=(429, 500, 502, 503, 504),
              allowed_methods=frozenset(["GET"]))
adapter = HTTPAdapter(max_retries=retry, pool_connections=4, pool_maxsize=4)
SESSION.mount("https://", adapter)

def get_json(url):
    response = SESSION.get(url, timeout=(20, 75))
    response.raise_for_status()
    try:
        return response.json()
    except ValueError as exc:
        sample = response.text[:300].replace("\\n", " ")
        raise ValueError(f"Expected JSON from {url}; response began: {sample}") from exc

def find_list(obj):
    """Find the actual list in common API wrappers without assuming one schema."""
    if isinstance(obj, list):
        return obj
    if isinstance(obj, dict):
        for key in ("data", "items", "results", "content", "response", "records"):
            if key in obj:
                found = find_list(obj[key])
                if found is not None:
                    return found
        for value in obj.values():
            found = find_list(value)
            if found is not None:
                return found
    return None

def unwrap_object(obj):
    if isinstance(obj, dict):
        for key in ("data", "item", "result", "response"):
            value = obj.get(key)
            if isinstance(value, dict):
                return unwrap_object(value)
        return obj
    if isinstance(obj, list):
        return unwrap_object(obj[0]) if obj and isinstance(obj[0], dict) else {}
    return {}

def safe_name(value):
    value = re.sub(r"[^\w\u0600-\u06FF.-]+", "_", str(value), flags=re.UNICODE).strip("._")
    return value[:100] or "material"

def get_ext(att):
    raw = str(att.get("extension_type") or att.get("extension") or "").lower().strip()
    ext = raw if raw.startswith(".") else "." + raw if raw else ""
    if ext in ALL_EXTS:
        return ext
    url = att.get("url") or att.get("file_url") or ""
    ext = Path(urlparse(str(url)).path.lower()).suffix
    return ext if ext in ALL_EXTS else ""

def get_url(att):
    value = att.get("url") or att.get("file_url") or att.get("download_url")
    if isinstance(value, dict):
        return value.get("url") or value.get("href")
    return value if isinstance(value, str) else None

def get_id(item):
    return item.get("id") or item.get("item_id") or item.get("source_id")

def item_attachments(detail):
    for key in ("attachments", "files", "media"):
        value = detail.get(key)
        if isinstance(value, list):
            return value
    return []

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = {
        "source": "IslamHouse.com API v3", "author_id": AUTHOR_ID, "language": "ar",
        "generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "author_verification": {}, "listing": {}, "items": [], "downloads": [], "errors": [],
    }

    # Confirm the numeric author ID before downloading any material.
    try:
        author = unwrap_object(get_json(f"{BASE}/main/get-author/{AUTHOR_ID}/ar/json"))
        author_name = str(author.get("name") or author.get("title") or "")
        report["author_verification"] = {"name": author_name, "id": author.get("id", AUTHOR_ID)}
        if not author_name or "فوزان" not in author_name:
            raise RuntimeError(f"Author ID did not resolve to Sheikh al-Fawzan; API name was: {author_name!r}")
    except Exception as exc:
        report["errors"].append({"stage": "author_verification", "error": str(exc)})
        write_outputs(report)
        return

    listed = []
    for kind in KINDS:
        page, seen, kind_count = 1, set(), 0
        while page <= MAX_PAGES:
            url = f"{BASE}/main/get-author-items/{AUTHOR_ID}/{kind}/ar/ar/{page}/{LIMIT}/json"
            try:
                payload = get_json(url)
                batch = find_list(payload)
                if batch is None:
                    raise ValueError(f"Unrecognized list response type={type(payload).__name__}, keys={list(payload)[:20] if isinstance(payload, dict) else 'n/a'}")
                if not batch:
                    break
                fresh = 0
                for entry in batch:
                    if not isinstance(entry, dict):
                        continue
                    iid = get_id(entry)
                    if iid is None or str(iid) in seen:
                        continue
                    seen.add(str(iid))
                    entry["_requested_kind"] = kind
                    listed.append(entry)
                    kind_count += 1
                    fresh += 1
                if len(batch) < LIMIT or fresh == 0:
                    break
                page += 1
            except Exception as exc:
                report["errors"].append({"stage": "list", "kind": kind, "page": page, "error": str(exc)})
                break
        report["listing"][kind] = {"items": kind_count, "pages_checked": page}

    jobs = []
    for item in listed:
        iid, kind = get_id(item), item["_requested_kind"]
        title = item.get("title") or str(iid)
        try:
            detail_url = f"{BASE}/main/get-item/{iid}/ar/json"
            detail = unwrap_object(get_json(detail_url))
            attachments = item_attachments(detail)
            if not attachments:
                # The API also exposes a dedicated attachment-check endpoint.
                check = get_json(f"{BASE}/main/check-attachment/{iid}/json")
                attachments = find_list(check) or []
            prepared_by = detail.get("prepared_by") or item.get("prepared_by") or []
            report["items"].append({
                "id": iid, "kind": kind, "title": detail.get("title") or title,
                "api_url": detail_url, "attachments": len(attachments),
                "prepared_by": prepared_by,
                "source_language": detail.get("source_language") or item.get("source_language"),
            })
            for n, att in enumerate(attachments):
                if not isinstance(att, dict):
                    continue
                url = get_url(att)
                ext = get_ext(att)
                if not url or ext not in KINDS[kind]:
                    continue
                jobs.append((iid, kind, detail.get("title") or title, n, att, ext, url))
        except Exception as exc:
            report["errors"].append({"stage": "detail", "kind": kind, "id": iid, "error": str(exc)})

    def download(job):
        iid, kind, title, n, att, ext, url = job
        try:
            with SESSION.get(url, stream=True, timeout=(25, 120)) as response:
                response.raise_for_status()
                length = int(response.headers.get("Content-Length") or 0)
                if length > MAX_BYTES:
                    raise ValueError(f"File exceeds {MAX_BYTES} byte safety limit")
                folder = OUT / kind
                folder.mkdir(parents=True, exist_ok=True)
                path = folder / f"{iid}_{n+1}_{safe_name(title)}{ext}"
                digest, total, head = hashlib.sha256(), 0, b""
                with path.open("wb") as output:
                    for chunk in response.iter_content(256 * 1024):
                        if not chunk:
                            continue
                        total += len(chunk)
                        if total > MAX_BYTES:
                            raise ValueError(f"File exceeded {MAX_BYTES} byte safety limit")
                        if len(head) < 32:
                            head += chunk[:32-len(head)]
                        digest.update(chunk)
                        output.write(chunk)
            signatures = {
                ".pdf": head.startswith(b"%PDF"),
                ".mp3": head.startswith((b"ID3", b"\xff\xfb", b"\xff\xf3", b"\xff\xf2")),
                ".mp4": len(head) >= 12 and head[4:8] == b"ftyp",
                ".m4a": len(head) >= 12 and head[4:8] == b"ftyp",
                ".mov": len(head) >= 12 and head[4:8] == b"ftyp",
                ".ogg": head.startswith(b"OggS"),
                ".wav": head.startswith(b"RIFF"),
                ".webm": head.startswith(b"\x1aE\xdf\xa3"),
                ".docx": head.startswith(b"PK"),
                ".epub": head.startswith(b"PK"),
                ".doc": total > 0,
            }
            if not total or not signatures.get(ext, False):
                path.unlink(missing_ok=True)
                raise ValueError(f"File signature mismatch for {ext}; first bytes={head[:12].hex()}")
            return {"id": iid, "kind": kind, "title": title, "file": str(path),
                    "bytes": total, "sha256": digest.hexdigest(), "source_url": url, "status": "downloaded"}
        except Exception as exc:
            return {"id": iid, "kind": kind, "title": title, "source_url": url,
                    "status": "failed", "error": str(exc)}

    with cf.ThreadPoolExecutor(max_workers=3) as pool:
        for result in pool.map(download, jobs):
            report["downloads"].append(result)

    report["summary"] = {
        "listed_items": len(listed), "items_with_details": len(report["items"]),
        "attachments_selected": len(jobs),
        "downloaded": sum(x["status"] == "downloaded" for x in report["downloads"]),
        "failed": sum(x["status"] == "failed" for x in report["downloads"]),
        "errors": len(report["errors"]),
    }
    write_outputs(report)
    print("ISLAMHOUSE_DOWNLOAD_SUMMARY=" + json.dumps(report["summary"], ensure_ascii=False), flush=True)
    if report["errors"]:
        print("ISLAMHOUSE_DIAGNOSTICS=" + json.dumps(report["errors"], ensure_ascii=False), flush=True)
    # Keep exit status successful so the diagnostic artifact is uploaded even if
    # the API returns no files; never silently treat an empty result as success.

def write_outputs(report):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "IMPORT_REPORT.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / "README_AR.txt").write_text(
        "مواد منسوبة إلى الشيخ صالح الفوزان من IslamHouse.com.\\n"
        "حُفظت الملفات الأصلية دون تعديل. راجع IMPORT_REPORT.json لكل مادة ومرفق وبصمة SHA-256.\\n"
        "هذا التقرير لا يمنح إذنًا مستقلًا لأي مادة طرف ثالث؛ راجع الحقوق قبل إدخالها في التطبيق.\\n",
        encoding="utf-8")
    archive = Path("islamhouse-fawzan-download.zip")
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
        for file in OUT.rglob("*"):
            if file.is_file():
                z.write(file, file.relative_to(OUT.parent))

if __name__ == "__main__":
    main()
