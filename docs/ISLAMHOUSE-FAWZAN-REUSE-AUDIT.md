# IslamHouse reuse audit — Sheikh Salih al-Fawzan

Audit date: 2026-12-27
Target branch: `repair/fawzan-source-20261227`

## Reuse permission

The official IslamHouse-API developer hub states that content published through IslamHouse may be downloaded, republished, stored offline, and integrated into applications and commercial or non-commercial projects without prior permission, provided that:
- the original text is not altered;
- IslamHouse.com is clearly credited;
- author, translator, and publisher metadata are retained when available;
- the original source/version metadata is preserved and updated when a newer version appears;
- Quran/Hadith content is not displayed beside inappropriate advertising.

It also says not to claim ownership or exclusive rights, or register the material as a new edition under another publisher.

Policy source:
- https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub/blob/main/README_AR.md
- Arabic policy lines in the published README: sections “ما الذي نسمح به؟”, “شروط إعادة النشر”, “ISBN والحقوق الحصرية”, “التطبيقات والذكاء الاصطناعي”.

API documentation:
- https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub/blob/main/openapi/islamhouse.json
- API lists books, audios, videos, and attachments (PDF/DOCX/EPUB/MP3/MP4).

## Sheikh author inventory (Arabic)

IslamHouse author pages currently show:
- Books: 48 Arabic entries — https://islamhouse.com/ar/author/6829/books/ar/1/
- Audios: 116 Arabic entries — https://islamhouse.com/ar/author/6829/audios/ar/1/
- Videos: 36 Arabic entries — https://islamhouse.com/ar/author/6829/videos/ar/1/
- Combined Arabic author feed: 222 entries — https://islamhouse.com/ar/author/6829/showall/ar/1/

These are inventory counts, not counts of downloaded/installed assets.

## Import acceptance rules

1. Import only records returned under the Sheikh's IslamHouse author identity, and retain the API item ID and original item URL.
2. For each item, preserve the full original metadata: title, description, author/lecturer, translator, reviewer, publisher, language, source, and attachment details when supplied.
3. Only accept downloadable attachments matching the content type: PDF/DOC/DOCX/EPUB for books, MP3 for audio, MP4 for video.
4. Preserve original file URLs and source attribution. Do not silently transcode, OCR-correct, rewrite, or summarize original religious text.
5. Exclude records whose item details identify a third-party author/rights holder or a source outside IslamHouse unless that item's own publication page explicitly grants reuse under the same terms.
6. Deduplicate by stable IslamHouse item ID and attachment URL/hash, never by similar titles alone.
7. Do not remove the existing library until replacement records and files have been downloaded, verified, and tested.
8. Keep all imported material in a separate source-backed catalog until file integrity, completeness, and app rendering have been checked.

## Current project status

This file records the verified reuse policy and author inventory only. It does not claim that the 48 books, 116 audio items, or 36 videos have been downloaded or imported. The current legacy catalog and corpus remain untouched pending a complete source-backed import and verification.
