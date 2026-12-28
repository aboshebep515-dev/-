#!/usr/bin/env python3
"""Build the Arabic audit report from the collected evidence. Decisions are listed explicitly."""
import json
from pathlib import Path

D = Path("docs/audit/fawzan")
items = json.loads((D / "items.json").read_text(encoding="utf-8"))
files = json.loads((D / "files.json").read_text(encoding="utf-8"))
fffd = json.loads((D / "fffd-75915.json").read_text(encoding="utf-8"))

ACCEPT = {
    200121: "ملف PDF فقط: صفحة 2 تنص على إتاحة الطباعة والنشر بشرط ذكر المصدر وعدم تغيير النص (دار الإسلام/جمعية الربوة). ملف Word لا يحمل الإشعار فيبقى غير محسوم",
    2068: "ملف PDF فقط: صفحة 2 تنص على إتاحة الطباعة والنشر بشرط ذكر المصدر وعدم تغيير النص (دار الإسلام/جمعية الربوة). ملف Word لا يحمل الإشعار فيبقى غير محسوم",
}
EXCLUDE = {
    2845377: "إشعار «حقوق الطبع محفوظة» مع منع إعادة النشر في صفحة 3 من 8 مجلدات (2 و5 إلى 10 و12)، ولم يُرصد إذن. المجلدات 1 و3 و4 لم يُرصد فيها الإشعار وعوملت مع المجموعة احتياطاً",
    2826708: "© دار كنوز إشبيليا «جميع حقوق الطبع محفوظة» (صفحة 4)، ولم يُرصد إذن",
    794465: "«حقوق الطبع محفوظة للناشر» الرئاسة العامة للبحوث العلمية والإفتاء (صفحة 4)، ولم يُرصد إذن",
    794466: "© الرئاسة العامة للبحوث العلمية والإفتاء (صفحة 4). عبارة «وقف لله» ليست إذناً صريحاً بإعادة النشر",
    314814: "يشترط موافقة خطية من المؤلف (صفحة 2)، ولا توجد موافقة",
    396345: "المؤلف طرف ثالث (محمد بن مرزوق الدعجاني) والشيخ مُراجع فقط، ولم يُرصد إذن",
}
NOTE = {2808339: "عليه «وقف لله» وتوزيع مكتب دعوة: ليس إذناً صريحاً بإعادة النشر"}

def word(n):
    return "✓" if n else "—"

def esc(s):
    return str(s).replace("|", "/").replace("\n", " ")

rows, decisions = [], []
for it in items:
    iid, api = int(it["id"]), it["api"]
    people = api.get("prepared_by") or []
    def names(*kinds):
        return "، ".join(p["title"] for p in people if p.get("kind") in kinds)
    fs = [f for f in files if int(f["id"]) == iid]
    status = "مقبول (مشروط)" if iid in ACCEPT else "مستبعد" if iid in EXCLUDE else "غير محسوم"
    reason = ACCEPT.get(iid) or EXCLUDE.get(iid) or NOTE.get(iid)
    if not reason:
        src = names("source", "publisher")
        reason = (f"المصدر/الناشر المسجل: {src}؛ " if src else "") + "لم يُرصد إذن خاص بالمادة ولا منع صريح في الصفحات المفحوصة"
    meta = {
        "title": api.get("title"), "description": api.get("description"), "author": names("author"),
        "translator": names("translator"), "reviewer": names("reviewer"), "publisher": names("publisher"),
        "source": names("source"), "language": api.get("source_language"), "item_page": it["item_page"],
        "attachments": api.get("attachments"),
    }
    missing = [k for k, v in meta.items() if not v and k != "translator"]
    intact = bool(fs) and all(f["sha256_ok"] and (f["pages"] is None or f["pages"] > 0) for f in fs)
    notes = []
    scanned = sum(f["text_layer"] is False for f in fs)
    if scanned:
        notes.append(f"{scanned} ملف PDF نصه ضعيف (مرشح OCR)")
    if any(f["file"].endswith((".doc", ".docx")) for f in fs):
        notes.append("فيه Word، التنسيق لم يُراجع بصرياً")
    if iid == 75915:
        notes.append("12 رمز U+FFFD في استخراج catdoc")
    decisions.append({"id": iid, "status": status, "reason": reason, "metadata": meta, "missing_fields": missing,
                      "files": [{k: f[k] for k in ("file", "sha256", "sha256_ok", "pages", "text_layer", "source_url")} for f in fs]})
    rows.append((status, iid, meta, missing, intact, len(fs), "؛ ".join(notes) or "—", reason))

(D / "decisions.json").write_text(json.dumps(decisions, ensure_ascii=False, indent=1), encoding="utf-8")
count = {s: sum(r[0] == s for r in rows) for s in ("مقبول (مشروط)", "مستبعد", "غير محسوم")}
pdfs = sum(f["file"].endswith(".pdf") for f in files)
out = ["# تقرير تدقيق كتب الشيخ صالح الفوزان (إسلام هاوس)", "",
       f"- الكتب: {len(rows)}، الملفات: {len(files)} (منها {pdfs} PDF)، البصمات المطابقة: {sum(f['sha256_ok'] for f in files)}",
       "- " + "، ".join(f"{k}: {v}" for k, v in count.items()),
       "- لم يُستورد أي كتاب، ولم يتغير محتوى أي ملف، ولم يُحذف شيء من الأرشيف.", "",
       "## حدود الفحص", "",
       "- هذا فرز أولي للأدلة وليس رأياً قانونياً.",
       "- فُحصت أول 6 صفحات وآخر صفحتين من كل PDF (نص وOCR للكشف عن الإشعارات فقط)، وبداية ونهاية ملفات Word. OCR قد يفوّت إشعارات، فعدم رصد منع ليس إذناً.",
       "- صفحات المواد الـ48 فُتحت وظهر فيها العنوان؛ عبارات الحقوق العامة في الموقع لم تُعتبر دليلاً لمادة بعينها.",
       "- سياسة إسلام هاوس العامة لم تُعتبر كافية وحدها.",
       "- «مقبول (مشروط)»: يلزم ذكر المصدر وعدم تغيير النص، ومراجعة بشرية لصفحة الإشعار.", ""]
for status in count:
    out += [f"## {status} ({count[status]})", "", "| الرقم | العنوان | السبب |", "|---|---|---|"]
    out += [f"| [{r[1]}]({r[2]['item_page']}) | {esc(r[2]['title'])} | {esc(r[7])} |" for r in rows if r[0] == status]
    out.append("")
out += ["## لكل كتاب: البيانات وسلامة الملف وملاحظات النص", "",
        "«سليم» تعني: البصمة مطابقة وملف PDF يفتح. لا تعني اكتمال النص. حقل المترجم لا ينطبق على الأصل العربي.", "",
        "| الرقم | الحقوق | المؤلف | المراجع | الناشر | المصدر | الوصف | الحقول الناقصة | الملفات | السلامة | ملاحظات |",
        "|---|---|---|---|---|---|---|---|---|---|---|"]
AR = {"title": "العنوان", "description": "الوصف", "author": "المؤلف", "reviewer": "المراجع", "publisher": "الناشر",
      "source": "المصدر", "language": "اللغة", "item_page": "الرابط", "attachments": "المرفقات"}
for status, iid, m, missing, intact, n, notes, _ in rows:
    out.append(f"| {iid} | {status} | {word(m['author'])} | {word(m['reviewer'])} | {word(m['publisher'])} | {word(m['source'])} | "
               f"{word(m['description'])} | {'، '.join(AR[k] for k in missing) or 'لا يوجد'} | {n} | {'سليم' if intact else 'يحتاج فحص'} | {notes} |")
out += ["", "## كتاب التوحيد 75915: مواضع U+FFFD", "", f"الملف: `{fffd['file']}` — لم يُعدّل، ولم يُستبدل أي رمز.", "",
        "| الأداة | السطر | العمود |", "|---|---|---|"]
for tool, v in fffd["tools"].items():
    out += [f"| {tool} | {p['line']} | {p['column']} |" for p in v["positions"]] or [f"| {tool} | لا يوجد رموز | — |"]
out += ["", "الأرقام تخص النص المستخرج لا صفحات Word. الرموز تقع وسط بيانات غير نصية، وأداة antiword لا تُظهرها، فالأرجح أنها أثر استخراج. "
        "هذا ترجيح غير مؤكد ويحتاج فتح الملف في Word.", "",
        "## حفظ الأصول", "",
        "- `fawzan-originals-preserved` في تشغيلات التدقيق (مدة 90 يوماً). يلزم نسخة دائمة خارج GitHub.",
        "- البيانات الكاملة لكل كتاب: `items.json` و`decisions.json`، وأدلة الإشعارات: `files.json`.", ""]
(D / "REPORT_AR.md").write_text("\n".join(out), encoding="utf-8")
print(count, "intact:", sum(r[4] for r in rows), "missing:", {k: sum(k in r[3] for r in rows) for k in AR})
