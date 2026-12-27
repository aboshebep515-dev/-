import {
  AUDIO_SERIES_SOURCE_AUDIT,
  BOOK_SOURCE_AUDIT
} from '../data/authenticSources';
import {
  AudioLesson,
  AudioSeries,
  BookItem,
  BookTocItem,
  BookVolumeMeta,
  DownloadProgressState,
  LocalAudioRecord,
  LocalBookRecord,
  ParsedBookPage
} from '../types/heritage';
import {
  computeBlobSha256,
  extractPdfPagesAndToc,
  getBookVolumeFromDb,
  makeBookVolumeKey,
  saveImportedAudioToDb,
  saveImportedBookToDb,
  verifyAudioBlobMetadata,
  verifyPdfBlobHeader
} from './localArchiveDb';

export interface ArchiveAudioTrack {
  name: string;
  sizeBytes: number;
  durationSec: number | null;
  downloadUrl: string;
  archiveItemId: string;
}

export interface ArchiveBookAssetInfo {
  archiveItemId: string;
  pdfName: string;
  pdfSizeBytes: number;
  pdfUrl: string;
  djvuXmlUrl?: string;
  djvuTxtUrl?: string;
}

export interface ImportBatchLogEntry {
  timestamp: string;
  kind: 'book' | 'audio';
  targetId: string;
  title: string;
  status: 'imported' | 'skipped' | 'error';
  sizeBytes?: number;
  durationSec?: number;
  pagesCount?: number;
  sha256?: string;
  message: string;
}

export interface BatchCheckpointState {
  booksCompletedIds: string[];
  audioCompletedKeys: string[];
  lastBookId?: string;
  lastAudioKey?: string;
  updatedAt: string;
}

const CHECKPOINT_STORAGE_KEY = 'fawzan_import_checkpoint_v1';

interface ArchiveMetadataFile {
  name?: string;
  size?: string | number;
  length?: string | number;
  source?: string;
  format?: string;
}

export function encodeArchiveFileUrl(archiveItemId: string, fileName: string): string {
  return `https://archive.org/download/${encodeURIComponent(archiveItemId)}/${fileName
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
}

export function buildProxyUrl(targetUrl: string): string {
  return `/api/archive-proxy?url=${encodeURIComponent(targetUrl)}`;
}

async function fetchScholarResource(
  targetUrl: string,
  preferProxy: boolean,
  signal?: AbortSignal,
  rangeStart = 0
): Promise<Response> {
  const init: RequestInit = { signal };
  if (rangeStart > 0) init.headers = { Range: `bytes=${rangeStart}-` };
  if (preferProxy) {
    let proxyRes: Response;
    try {
      proxyRes = await fetch(buildProxyUrl(targetUrl), init);
    } catch (err) {
      // Do not silently bypass a failed proxy or its host validation.
      if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) throw err;
      throw new Error('تعذر الاتصال بوسيط التنزيل الآمن؛ تحقق من الاتصال وأعد المحاولة');
    }
    if (proxyRes.ok) return proxyRes;
    // Direct access is permitted only when this app has no proxy route at all.
    if (proxyRes.status !== 404) {
      throw new Error(`فشل التنزيل عبر الوسيط المحلي (${proxyRes.status})`);
    }
  }
  // The local proxy validates every redirect hop against the allowlist.
  // If it is unavailable, do not let the browser silently follow an unchecked redirect.
  const direct = await fetch(targetUrl, { ...init, redirect: 'error' });
  if (!direct.ok) {
    throw new Error(`تعذر جلب الملف من المصدر (${direct.status})`);
  }
  return direct;
}

/** Bytes kept from stopped/interrupted downloads so the next attempt resumes (current session only). */
const partialDownloads = new Map<string, { chunks: Uint8Array[]; loaded: number; total: number }>();

export interface FetchWithProgressOptions {
  preferProxy?: boolean;
  signal?: AbortSignal;
  fallbackTotalBytes?: number;
  targetKey?: string;
  onProgress?: (progress: DownloadProgressState) => void;
}

export async function fetchWithProgress(
  url: string,
  options: FetchWithProgressOptions = {}
): Promise<{ blob: Blob; totalBytes: number }> {
  const {
    preferProxy = true,
    signal,
    fallbackTotalBytes = 0,
    targetKey = url,
    onProgress
  } = options;

  // Claim the partial buffer so two parallel downloads never share it
  const partial = partialDownloads.get(url);
  partialDownloads.delete(url);

  let response: Response;
  try {
    response = await fetchScholarResource(url, preferProxy, signal, partial?.loaded ?? 0);
  } catch (err) {
    if (partial) partialDownloads.set(url, partial);
    throw err;
  }

  // Resume only when the server honoured the Range request from the exact offset
  const rangeMatch = /bytes (\d+)-\d+\/(\d+)/.exec(response.headers.get('content-range') || '');
  const resumed = Boolean(
    partial && response.status === 206 && rangeMatch && Number(rangeMatch[1]) === partial.loaded
  );
  if (response.status === 206 && !resumed) {
    response = await fetchScholarResource(url, preferProxy, signal);
  }

  const headerTotal = resumed
    ? Number(rangeMatch![2])
    : Number(response.headers.get('content-length') || 0);
  const totalBytes = headerTotal > 0 ? headerTotal : fallbackTotalBytes;
  const contentType = response.headers.get('content-type') || 'application/octet-stream';

  const reader = response.body?.getReader();
  if (!reader) {
    const blob = await response.blob();
    const resolvedTotal = totalBytes > 0 ? totalBytes : blob.size;
    onProgress?.({
      targetKey,
      status: 'downloading',
      loadedBytes: blob.size,
      totalBytes: resolvedTotal,
      percent: 100
    });
    return { blob, totalBytes: resolvedTotal };
  }

  const chunks: Uint8Array[] = resumed ? partial!.chunks : [];
  let loadedBytes = resumed ? partial!.loaded : 0;

  const report = () => {
    const effectiveTotal = totalBytes > 0 ? Math.max(totalBytes, loadedBytes) : loadedBytes;
    const percent =
      totalBytes > 0 ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100)) : loadedBytes ? 50 : 0;
    onProgress?.({
      targetKey,
      status: 'downloading',
      loadedBytes,
      totalBytes: effectiveTotal,
      percent
    });
  };
  report();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        chunks.push(value);
        loadedBytes += value.byteLength;
        report();
      }
    }
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (headerTotal > 0 && loadedBytes < headerTotal) {
      throw new Error('انقطع التنزيل قبل اكتمال الملف — أعد المحاولة للاستئناف');
    }
  } catch (err) {
    if (loadedBytes > 0 && (headerTotal === 0 || loadedBytes < headerTotal)) {
      partialDownloads.set(url, { chunks, loaded: loadedBytes, total: headerTotal });
    }
    try {
      await reader.cancel();
    } catch {
      // ignore cancel cleanup failure
    }
    throw err;
  }

  const blob = new Blob(chunks as BlobPart[], { type: contentType });
  const finalTotal = totalBytes > 0 ? totalBytes : blob.size;
  onProgress?.({
    targetKey,
    status: 'downloading',
    loadedBytes: blob.size,
    totalBytes: finalTotal,
    percent: 100
  });
  return { blob, totalBytes: finalTotal };
}

/**
 * Fetches verified authentic MP3 track list from Archive.org metadata API (CORS-enabled).
 * Deduplicates multi-codec pairs like .mp3/.ogg with the same stem, preferring .mp3.
 */
export async function fetchArchiveAudioTracks(
  archiveItemId: string,
  signal?: AbortSignal
): Promise<ArchiveAudioTrack[]> {
  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(archiveItemId)}`, {
    signal
  });
  if (!res.ok) {
    throw new Error(`تعذر جلب بيانات الأرشيف (${res.status})`);
  }
  const data = (await res.json()) as { files?: ArchiveMetadataFile[] };
  const files = Array.isArray(data.files) ? data.files : [];

  const candidates = files.filter((f) => {
    if (
      typeof f.name !== 'string' ||
      !/\.(mp3|m4a|ogg)$/i.test(f.name) ||
      f.source === 'metadata' ||
      /_(?:2|64kb)\.mp3$/i.test(f.name)
    ) return false;

    // Do not treat UI sounds, previews, thumbnails, or test clips as lecture recordings.
    const name = f.name.toLowerCase();
    return !/(?:^|[\\/_ .-])(?:ringtone|notification|alarm|alert|preview|sample|thumbnail|thumb|cover|artwork|sfx|sound[-_ ]?effect|test|demo|نغمة|جرس|تنبيه)(?:[\\/_ .-]|$)/i.test(name);
  });

  // Prefer .mp3 over .ogg/.m4a for the same stem
  const byStem = new Map<string, ArchiveMetadataFile>();
  for (const f of candidates) {
    if (!f.name) continue;
    const match = f.name.match(/^(.*)\.(mp3|m4a|ogg)$/i);
    const stem = match ? match[1] : f.name;
    const ext = match ? match[2].toLowerCase() : '';
    const prev = byStem.get(stem);
    if (!prev || ext === 'mp3') {
      byStem.set(stem, f);
    }
  }

  const parseArchiveDurationSeconds = (rawLen?: string | number): number | null => {
    if (typeof rawLen === 'number') {
      return Number.isFinite(rawLen) && rawLen > 0 ? Math.round(rawLen) : null;
    }
    if (typeof rawLen !== 'string' || !rawLen.trim()) return null;
    const trimmed = rawLen.trim();
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const n = Number(trimmed);
      return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
    }
    const parts = trimmed.split(':').map(Number);
    if (parts.every((p) => Number.isFinite(p) && p >= 0)) {
      if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
      if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
    }
    return null;
  };

  const tracks: ArchiveAudioTrack[] = [];
  for (const f of byStem.values()) {
    if (!f.name) continue;
    const sizeBytes = Number(f.size) || 0;
    tracks.push({
      name: f.name,
      sizeBytes,
      durationSec: parseArchiveDurationSeconds(f.length),
      downloadUrl: encodeArchiveFileUrl(archiveItemId, f.name),
      archiveItemId
    });
  }

  return tracks.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}

export async function fetchArchiveCombinedAudioTracks(
  primaryId: string,
  secondaryId?: string,
  signal?: AbortSignal,
  extraIds?: string[]
): Promise<ArchiveAudioTrack[]> {
  const ids = [primaryId, secondaryId, ...(extraIds || [])].filter(
    (id, idx, arr): id is string => Boolean(id) && arr.indexOf(id) === idx
  );
  const combined: ArchiveAudioTrack[] = [];
  for (const id of ids) {
    try {
      const part = await fetchArchiveAudioTracks(id, signal);
      combined.push(...part);
    } catch (err) {
      if (
        signal?.aborted ||
        (err instanceof Error && err.name === 'AbortError') ||
        id === primaryId
      ) throw err;
    }
  }
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  return combined;
}

/**
 * Fetches verified authentic PDF + OCR XML/TXT asset info from Archive.org metadata.
 * Also supports .zip-packaged collections (e.g. AlMaram-AlFawzan) via Archive.org zip directory browse.
 */
export async function fetchArchiveBookAssets(
  archiveItemId: string,
  signal?: AbortSignal
): Promise<ArchiveBookAssetInfo | null> {
  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(archiveItemId)}`, {
    signal
  });
  if (!res.ok) {
    throw new Error(`تعذر جلب بيانات الكتاب من الأرشيف (${res.status})`);
  }
  const data = (await res.json()) as { files?: ArchiveMetadataFile[] };
  const files = Array.isArray(data.files) ? data.files : [];

  const pdfs = files
    .filter(
      (f) =>
        typeof f.name === 'string' &&
        /\.pdf$/i.test(f.name) &&
        f.source !== 'metadata'
    )
    .sort((a, b) => {
      const aIsText = /_text\.pdf$/i.test(a.name || '') ? 1 : 0;
      const bIsText = /_text\.pdf$/i.test(b.name || '') ? 1 : 0;
      if (aIsText !== bIsText) return aIsText - bIsText;
      return (a.name || '').localeCompare(b.name || '', 'en', { numeric: true });
    });

  const primaryPdf = pdfs[0];
  if (primaryPdf?.name) {
    const baseStem = primaryPdf.name.replace(/(?:_text)?\.pdf$/i, '');
    const xmlFile =
      files.find((f) => f.name === `${baseStem}_djvu.xml`) ||
      files.find((f) => typeof f.name === 'string' && /_djvu\.xml$/i.test(f.name));
    const txtFile =
      files.find((f) => f.name === `${baseStem}_djvu.txt`) ||
      files.find((f) => typeof f.name === 'string' && /_djvu\.txt$/i.test(f.name));

    return {
      archiveItemId,
      pdfName: primaryPdf.name,
      pdfSizeBytes: Number(primaryPdf.size) || 0,
      pdfUrl: encodeArchiveFileUrl(archiveItemId, primaryPdf.name),
      djvuXmlUrl: xmlFile?.name ? encodeArchiveFileUrl(archiveItemId, xmlFile.name) : undefined,
      djvuTxtUrl: txtFile?.name ? encodeArchiveFileUrl(archiveItemId, txtFile.name) : undefined
    };
  }

  // Fallback for zip-packaged multi-volume Archive collections (e.g. AlMaram-AlFawzan)
  const zipFile = files.find(
    (f) => typeof f.name === 'string' && /\.zip$/i.test(f.name) && f.source !== 'metadata'
  );
  if (zipFile?.name) {
    const zipIndexUrl = `${encodeArchiveFileUrl(archiveItemId, zipFile.name)}/`;
    const listRes = await fetchScholarResource(zipIndexUrl, true, signal);
    const html = await listRes.text();
    const pdfMatches = [...html.matchAll(/href="([^"]+\.pdf)"/gi)].map((m) =>
      decodeURIComponent(m[1])
    );
    if (pdfMatches.length > 0) {
      const chosen = pdfMatches[0].startsWith('//') ? `https:${pdfMatches[0]}` : pdfMatches[0];
      const normalizedUrl = chosen.startsWith('http') ? chosen : `${zipIndexUrl}${chosen}`;
      return {
        archiveItemId,
        pdfName: normalizedUrl.split('/').pop() || `${archiveItemId}.pdf`,
        pdfSizeBytes: 0,
        pdfUrl: normalizedUrl
      };
    }
  }

  return null;
}

function isReadableArabicText(sample: string): boolean {
  const nonWs = sample.replace(/\s+/g, '');
  if (nonWs.length < 80) return false;
  const arabicMatches = nonWs.match(/[\u0621-\u064A\u0660-\u0669]/g);
  const arabicCount = arabicMatches ? arabicMatches.length : 0;
  const ratio = arabicCount / nonWs.length;
  // Reject garbled OCR with heavy Latin/mojibake symbols
  return arabicCount >= 80 && ratio >= 0.45;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export function parseDjvuXmlPages(xmlText: string): ParsedBookPage[] | undefined {
  const objectMatches = [...xmlText.matchAll(/<OBJECT[^>]*>([\s\S]*?)<\/OBJECT>/g)];
  if (objectMatches.length === 0) return undefined;

  const pages: ParsedBookPage[] = [];
  let totalArabicText = '';

  for (let idx = 0; idx < objectMatches.length; idx++) {
    const objBody = objectMatches[idx][1];
    const lineMatches = [...objBody.matchAll(/<LINE[^>]*>([\s\S]*?)<\/LINE>/g)];
    const lines: string[] = [];

    for (const lm of lineMatches) {
      const words = [...lm[1].matchAll(/<WORD[^>]*>([^<]+)<\/WORD>/g)].map((w) =>
        decodeXmlEntities(w[1].trim())
      );
      if (words.length > 0) {
        lines.push(words.join(' '));
      }
    }

    const pageText = lines.join('\n').trim();
    if (pageText.length >= 20) {
      pages.push({ page: idx + 1, text: pageText });
      if (totalArabicText.length < 8000) {
        totalArabicText += ' ' + pageText;
      }
    }
  }

  if (pages.length === 0 || !isReadableArabicText(totalArabicText)) {
    return undefined;
  }
  return pages;
}

export function parseDjvuTxtPages(rawText: string): ParsedBookPage[] | undefined {
  if (!isReadableArabicText(rawText.slice(0, 12000))) {
    return undefined;
  }
  const formFeedSplit = rawText.split('\f');
  if (formFeedSplit.length >= 3) {
    const pages: ParsedBookPage[] = [];
    formFeedSplit.forEach((chunk, idx) => {
      const cleaned = chunk.trim();
      if (cleaned.length >= 20) {
        pages.push({ page: idx + 1, text: cleaned });
      }
    });
    if (pages.length >= 2) return pages;
  }

  const paragraphs = rawText.trim().split(/\n{2,}/);
  const pages: ParsedBookPage[] = [];
  let buf = '';
  let pageNum = 1;
  for (const para of paragraphs) {
    if ((buf + '\n\n' + para).length > 1800 && buf.length > 0) {
      pages.push({ page: pageNum++, text: buf.trim() });
      buf = para;
    } else {
      buf = buf ? `${buf}\n\n${para}` : para;
    }
  }
  if (buf.trim()) {
    pages.push({ page: pageNum, text: buf.trim() });
  }
  return pages.length > 0 ? pages : undefined;
}

/**
 * Downloads a real verified MP3 file from Archive.org, verifies its size, playable audio duration,
 * and SHA-256 checksum, then stores it in IndexedDB under `${series.id}::${lesson.id}`.
 */
export async function importArchiveAudioTrackToDb(
  series: AudioSeries,
  lesson: AudioLesson,
  track: ArchiveAudioTrack,
  archiveItemId: string,
  signal?: AbortSignal,
  onProgress?: (progress: DownloadProgressState) => void
): Promise<LocalAudioRecord> {
  const { blob } = await fetchWithProgress(track.downloadUrl, {
    signal,
    fallbackTotalBytes: track.sizeBytes,
    onProgress
  });
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  if (!blob || blob.size < 1024) {
    throw new Error('الملف الصوتي المسترجع فارغ أو ناقص جداً');
  }

  // Verify no premature truncation if metadata reported exact expected file size
  if (track.sizeBytes > 0 && blob.size < Math.floor(track.sizeBytes * 0.95)) {
    throw new Error(
      `الملف الصوتي غير مكتمل (${blob.size} بايت من أصل ${track.sizeBytes} بايت)`
    );
  }

  const [{ durationSec }, sha256] = await Promise.all([
    verifyAudioBlobMetadata(blob),
    computeBlobSha256(blob)
  ]);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const baseName = track.name.split('/').pop() || `${lesson.id}.mp3`;
  const file = new File([blob], baseName, {
    type: blob.type || 'audio/mpeg'
  });

  return saveImportedAudioToDb(
    series,
    lesson,
    file,
    `أرشيف موثق (Archive.org/${archiveItemId})`,
    {
      sha256,
      verifiedAudioDurationSec: durationSec,
      archiveItemId,
      verifyPlayableAudio: true,
      signal
    }
  );
}

/**
 * Downloads a verified original PDF book from Archive.org via streaming proxy,
 * verifies %PDF- header, size & SHA-256, extracts page-numbered text & TOC (PDF text or _djvu.xml OCR),
 * and stores it safely in IndexedDB under book.id.
 */
export async function importArchiveBookToDb(
  book: BookItem,
  archiveItemId: string,
  signal?: AbortSignal
): Promise<LocalBookRecord> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };
  throwIfAborted();
  const assets = await fetchArchiveBookAssets(archiveItemId, signal);
  throwIfAborted();
  if (!assets) {
    throw new Error(`لا يوجد ملف PDF متاح في الأرشيف (${archiveItemId})`);
  }

  const { blob: pdfBlob } = await fetchWithProgress(assets.pdfUrl, {
    signal,
    fallbackTotalBytes: assets.pdfSizeBytes
  });
  throwIfAborted();
  if (!pdfBlob || pdfBlob.size < 4096) {
    throw new Error('ملف PDF المسترجع فارغ أو تالف');
  }

  if (assets.pdfSizeBytes > 0 && pdfBlob.size < Math.floor(assets.pdfSizeBytes * 0.95)) {
    throw new Error(
      `ملف PDF غير مكتمل (${pdfBlob.size} بايت من أصل ${assets.pdfSizeBytes} بايت)`
    );
  }

  const isValidPdf = await verifyPdfBlobHeader(pdfBlob);
  throwIfAborted();
  if (!isValidPdf) {
    throw new Error('المحتوى المسترجع ليس ملف PDF صحيحاً (%PDF- مفقودة)');
  }

  const sha256 = await computeBlobSha256(pdfBlob);
  throwIfAborted();

  // Extract embedded text & outline TOC directly from PDF first
  const pdfExtracted = await extractPdfPagesAndToc(pdfBlob, signal);
  throwIfAborted();
  let parsedPages: ParsedBookPage[] | undefined = pdfExtracted.parsedPages;
  const toc: BookTocItem[] | undefined = pdfExtracted.toc;
  let extractionMethod: LocalBookRecord['textExtractionMethod'] =
    parsedPages && parsedPages.length > 0 ? 'pdf_text' : undefined;

  // If scanned image PDF lacks readable embedded text, try Archive.org per-page _djvu.xml OCR
  if (!parsedPages || parsedPages.length < 3 || !isReadableArabicText(parsedPages.slice(0, 5).map((p) => p.text).join(' '))) {
    if (assets.djvuXmlUrl) {
      try {
        const xmlRes = await fetchScholarResource(assets.djvuXmlUrl, true, signal);
        const xmlText = await xmlRes.text();
        const ocrPages = parseDjvuXmlPages(xmlText);
        if (ocrPages && ocrPages.length > 0) {
          parsedPages = ocrPages;
          extractionMethod = 'djvu_xml_ocr';
        }
      } catch {
        // fallback to _djvu.txt below
      }
    }
    if (!parsedPages && assets.djvuTxtUrl) {
      try {
        const txtRes = await fetchScholarResource(assets.djvuTxtUrl, true, signal);
        const txt = await txtRes.text();
        const ocrPages = parseDjvuTxtPages(txt);
        if (ocrPages && ocrPages.length > 0) {
          parsedPages = ocrPages;
          extractionMethod = 'djvu_txt_ocr';
        }
      } catch {
        // leave PDF-only if OCR isn't readable
      }
    }
  }
  throwIfAborted();

  const baseName = assets.pdfName.split('/').pop() || `${book.id}.pdf`;
  const file = new File([pdfBlob], baseName, { type: 'application/pdf' });

  return saveImportedBookToDb(
    book,
    file,
    `أرشيف موثق (Archive.org/${archiveItemId})`,
    {
      sha256,
      archiveItemId,
      parsedPagesOverride: parsedPages,
      tocOverride: toc,
      textExtractionMethod: extractionMethod,
      signal
    }
  );
}

/**
 * Downloads a specific verified volume PDF via streaming proxy with real byte progress & AbortController,
 * validates %PDF- header + minimum size, preserves or extracts text pages when text layer is present,
 * and saves under IndexedDB key `makeBookVolumeKey(book.id, volumeMeta.volumeNumber)`.
 */
export async function importArchiveVolumeToDb(
  book: BookItem,
  volumeMeta: BookVolumeMeta,
  options: {
    signal?: AbortSignal;
    onProgress?: (progress: DownloadProgressState) => void;
  } = {}
): Promise<LocalBookRecord> {
  const targetKey = makeBookVolumeKey(book.id, volumeMeta.volumeNumber);
  const { blob: pdfBlob } = await fetchWithProgress(volumeMeta.pdfUrl, {
    preferProxy: true,
    signal: options.signal,
    fallbackTotalBytes: volumeMeta.pdfSizeBytes,
    targetKey,
    onProgress: options.onProgress
  });
  if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  if (!pdfBlob || pdfBlob.size < 4096) {
    throw new Error('ملف PDF المسترجع فارغ أو تالف');
  }

  if (
    volumeMeta.pdfSizeBytes > 0 &&
    pdfBlob.size < Math.floor(volumeMeta.pdfSizeBytes * 0.9)
  ) {
    throw new Error(
      `ملف PDF غير مكتمل (${pdfBlob.size} بايت من أصل ${volumeMeta.pdfSizeBytes} بايت)`
    );
  }

  const isValidPdf = await verifyPdfBlobHeader(pdfBlob);
  if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  if (!isValidPdf) {
    throw new Error('المحتوى المسترجع ليس ملف PDF صحيحاً (%PDF- مفقودة)');
  }

  const sha256 = await computeBlobSha256(pdfBlob);
  if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  // Preserve verified extracted text pages when this volume already has clean corpus or embedded text
  let parsedPages: ParsedBookPage[] | undefined;
  let toc: BookTocItem[] | undefined;
  let extractionMethod: LocalBookRecord['textExtractionMethod'];

  if (volumeMeta.hasTextLayer) {
    const existing = await getBookVolumeFromDb(book.id, volumeMeta.volumeNumber);
    if (existing?.parsedPages && existing.parsedPages.length > 0) {
      parsedPages = existing.parsedPages;
      toc = existing.toc;
      extractionMethod = existing.textExtractionMethod || volumeMeta.textExtractionMethod;
    } else if (volumeMeta.hasTextCorpus && volumeMeta.corpusFileName) {
      try {
        const corpusRes = await fetch(
          `/api/books-corpus/${encodeURIComponent(volumeMeta.corpusFileName)}.json`,
          { signal: options.signal }
        );
        if (corpusRes.ok) {
          const payload = (await corpusRes.json()) as CorpusBookPayload;
          if (Array.isArray(payload.pages) && payload.pages.length > 0) {
            parsedPages = payload.pages;
            toc = payload.toc && payload.toc.length > 0 ? payload.toc : undefined;
            extractionMethod =
              payload.textExtractionMethod || volumeMeta.textExtractionMethod;
          }
        }
      } catch (err) {
        if (options.signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
          throw err;
        }
      }
    }

    if (!parsedPages || parsedPages.length === 0) {
      const pdfExtracted = await extractPdfPagesAndToc(pdfBlob, options.signal);
      if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      if (pdfExtracted.parsedPages && pdfExtracted.parsedPages.length > 0) {
        parsedPages = pdfExtracted.parsedPages;
        toc = pdfExtracted.toc;
        extractionMethod = 'pdf_text';
      }
    }
  }

  if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const baseName =
    volumeMeta.pdfName ||
    volumeMeta.pdfUrl.split('/').pop() ||
    `${targetKey}.pdf`;
  const file = new File([pdfBlob], baseName, { type: 'application/pdf' });

  const saved = await saveImportedBookToDb(
    book,
    file,
    `أرشيف موثق (Archive.org/${volumeMeta.archiveItemId})`,
    {
      volumeNumber: volumeMeta.volumeNumber,
      sha256,
      archiveItemId: volumeMeta.archiveItemId,
      parsedPagesOverride: parsedPages || [],
      tocOverride: toc,
      textExtractionMethod: extractionMethod,
      signal: options.signal
    }
  );

  options.onProgress?.({
    targetKey,
    status: 'done',
    loadedBytes: pdfBlob.size,
    totalBytes: pdfBlob.size,
    percent: 100
  });

  return saved;
}

export function loadImportCheckpoint(): BatchCheckpointState {
  try {
    const raw = localStorage.getItem(CHECKPOINT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BatchCheckpointState>;
      return {
        booksCompletedIds: Array.isArray(parsed.booksCompletedIds) ? parsed.booksCompletedIds : [],
        audioCompletedKeys: Array.isArray(parsed.audioCompletedKeys) ? parsed.audioCompletedKeys : [],
        lastBookId: parsed.lastBookId,
        lastAudioKey: parsed.lastAudioKey,
        updatedAt: parsed.updatedAt || new Date().toISOString()
      };
    }
  } catch {
    // ignore storage failures
  }
  return {
    booksCompletedIds: [],
    audioCompletedKeys: [],
    updatedAt: new Date().toISOString()
  };
}

export function saveImportCheckpoint(state: BatchCheckpointState): void {
  try {
    localStorage.setItem(CHECKPOINT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage failures
  }
}

export function clearImportCheckpoint(): void {
  try {
    localStorage.removeItem(CHECKPOINT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getBookAuditSource(bookId: string) {
  return BOOK_SOURCE_AUDIT[bookId];
}

export function getAudioSeriesAuditSource(seriesId: string) {
  return AUDIO_SERIES_SOURCE_AUDIT[seriesId];
}

export interface CorpusVolumeManifestEntry {
  volumeNumber: number;
  title: string;
  corpusFileName?: string;
  archiveItemId: string;
  pdfUrl: string;
  pdfName: string;
  pdfSizeBytes: number;
  hasTextCorpus: boolean;
  hasTextLayer: boolean;
  textExtractionMethod?: LocalBookRecord['textExtractionMethod'];
  pagesCount: number;
  tocCount: number;
  compressedBytes: number;
  sha256?: string;
}

export interface CorpusManifestEntry {
  bookId: string;
  title: string;
  archiveItemId: string;
  volumesCount: number;
  hasTextCorpus: boolean;
  hasTextLayer: boolean;
  textExtractionMethod?: LocalBookRecord['textExtractionMethod'];
  pagesCount: number;
  tocCount: number;
  compressedBytes: number;
  sha256?: string;
  volumes?: CorpusVolumeManifestEntry[];
}

export interface CorpusManifestResponse {
  verifiedBooksCount: number;
  totalVolumesCount: number;
  fullTextCorpusCount: number;
  scannedOnlyCount: number;
  totalExtractedPages: number;
  totalCatalogPages: number;
  totalCompressedBytes: number;
  books: CorpusManifestEntry[];
}

interface CorpusBookPayload {
  bookId: string;
  volumeNumber?: number;
  title: string;
  archiveItemId: string;
  textExtractionMethod?: LocalBookRecord['textExtractionMethod'];
  toc?: BookTocItem[];
  pages?: ParsedBookPage[];
}

export function isImportedPdfRecord(rec: LocalBookRecord | null | undefined): boolean {
  if (!rec || rec.sourceType !== 'imported') return false;
  return (
    (rec.mimeType === 'application/pdf' || rec.fileName.toLowerCase().endsWith('.pdf')) &&
    rec.sizeBytes > 4096
  );
}

let activeHydrationPromise: Promise<{ hydratedCount: number; totalAvailable: number }> | null = null;

/**
 * Hydrates verified extracted full-text book volumes from /api/books-corpus/ into IndexedDB
 * for every volume not already stored as an imported PDF/corpus record.
 */
export function hydrateBooksCorpusToDb(
  books: BookItem[],
  onProgress?: (hydratedCount: number, totalAvailable: number) => void
): Promise<{ hydratedCount: number; totalAvailable: number }> {
  if (activeHydrationPromise) {
    return activeHydrationPromise;
  }

  activeHydrationPromise = (async () => {
    let manifestRes: Response;
    try {
      manifestRes = await fetch('/api/books-corpus/manifest.json');
      if (!manifestRes.ok) return { hydratedCount: 0, totalAvailable: 0 };
    } catch {
      return { hydratedCount: 0, totalAvailable: 0 };
    }

    const manifest = (await manifestRes.json()) as CorpusManifestResponse;
    const volumeJobs: Array<{
      book: BookItem;
      volumeNumber: number;
      corpusFileName: string;
      archiveItemId: string;
      textExtractionMethod?: LocalBookRecord['textExtractionMethod'];
      sha256?: string;
    }> = [];

    for (const entry of manifest.books || []) {
      const book = books.find((b) => b.id === entry.bookId);
      if (!book) continue;

      if (Array.isArray(entry.volumes) && entry.volumes.length > 0) {
        for (const vol of entry.volumes) {
          if (vol.hasTextCorpus && vol.corpusFileName && vol.pagesCount > 0) {
            volumeJobs.push({
              book,
              volumeNumber: vol.volumeNumber || 1,
              corpusFileName: vol.corpusFileName,
              archiveItemId: vol.archiveItemId || entry.archiveItemId,
              textExtractionMethod: vol.textExtractionMethod || entry.textExtractionMethod,
              sha256: vol.sha256
            });
          }
        }
      } else if (entry.hasTextCorpus && entry.pagesCount > 0) {
        volumeJobs.push({
          book,
          volumeNumber: 1,
          corpusFileName: `${entry.bookId}-v1`,
          archiveItemId: entry.archiveItemId,
          textExtractionMethod: entry.textExtractionMethod,
          sha256: entry.sha256
        });
      }
    }

    if (volumeJobs.length === 0) {
      return { hydratedCount: 0, totalAvailable: 0 };
    }

    let hydratedCount = 0;
    for (const job of volumeJobs) {
      const existing = await getBookVolumeFromDb(job.book.id, job.volumeNumber);
      if (existing?.sourceType === 'imported' && existing.sizeBytes > 0) {
        continue;
      }

      try {
        const bookRes = await fetch(
          `/api/books-corpus/${encodeURIComponent(job.corpusFileName)}.json`
        );
        if (!bookRes.ok) continue;
        const jsonText = await bookRes.text();
        const payload = JSON.parse(jsonText) as CorpusBookPayload;
        if (!Array.isArray(payload.pages) || payload.pages.length === 0) continue;

        const file = new File([jsonText], `${job.corpusFileName}_corpus.json`, {
          type: 'application/json'
        });

        await saveImportedBookToDb(
          job.book,
          file,
          `متن كامل موثق (Archive.org/${job.archiveItemId})`,
          {
            volumeNumber: job.volumeNumber,
            sha256: job.sha256,
            archiveItemId: job.archiveItemId,
            parsedPagesOverride: payload.pages,
            tocOverride: payload.toc && payload.toc.length > 0 ? payload.toc : undefined,
            textExtractionMethod: payload.textExtractionMethod || job.textExtractionMethod,
            skipIfValidExists: true
          }
        );

        hydratedCount++;
        onProgress?.(hydratedCount, volumeJobs.length);
      } catch {
        // ignore individual volume fetch error cleanly so background hydration continues
      }
    }

    return { hydratedCount, totalAvailable: volumeJobs.length };
  })().finally(() => {
    activeHydrationPromise = null;
  });

  return activeHydrationPromise;
}

