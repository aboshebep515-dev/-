import {
  AudioLesson,
  AudioSeries,
  BookItem,
  BookTocItem,
  LocalAudioRecord,
  LocalBookRecord,
  ParsedBookPage
} from '../types/heritage';

const DB_NAME = 'fawzan_heritage_archive_db';
const DB_VERSION = 1;
const BOOK_STORE = 'bookFiles';
const AUDIO_STORE = 'audioFiles';

let activeSeedPromise: Promise<void> | null = null;
let pdfWorkerConfigured = false;

export async function computeBlobSha256(blob: Blob): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buffer = await blob.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `size-${blob.size}`;
}

export async function verifyPdfBlobHeader(blob: Blob): Promise<boolean> {
  if (!blob || blob.size < 64) return false;
  const headerSlice = await blob.slice(0, 16).text();
  return headerSlice.includes('%PDF-');
}

export async function verifyAudioBlobMetadata(
  blob: Blob
): Promise<{ durationSec: number }> {
  if (!blob || blob.size < 512) {
    throw new Error('حجم الملف الصوتي صغير جداً أو تالف');
  }
  if (typeof document === 'undefined') {
    return { durationSec: 0 };
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const audio = document.createElement('audio');
    let settled = false;
    const cleanup = () => {
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
    };
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('انتهت مهلة فحص سلامة الصوت'));
    }, 12000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      cleanup();
      if (dur <= 0) {
        reject(new Error('الملف الصوتي بلا مدة زمنية صالحة'));
        return;
      }
      resolve({ durationSec: dur });
    };
    audio.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('تعذر فك ترميز الملف الصوتي (ملف غير صالح)'));
    };
    audio.src = url;
  });
}

export function makeAudioLessonKey(seriesId: string, lessonId: string): string {
  return `${seriesId}::${lessonId}`;
}

export function makeBookVolumeKey(bookId: string, volumeNumber = 1): string {
  const vol = Number.isFinite(volumeNumber) && volumeNumber > 1 ? Math.floor(volumeNumber) : 1;
  return vol <= 1 ? bookId : `${bookId}-v${vol}`;
}

export function parseBookVolumeKey(key: string): { bookId: string; volumeNumber: number } {
  const m = key.match(/^(book-\d+)-v(\d+)$/i);
  if (m) {
    return { bookId: m[1], volumeNumber: Math.max(1, Number(m[2]) || 1) };
  }
  return { bookId: key, volumeNumber: 1 };
}

export function inferMimeType(file: File, kind: 'book' | 'audio'): string {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.txt')) return 'text/plain;charset=utf-8';
  if (lower.endsWith('.epub')) return 'application/epub+zip';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.opus')) return 'audio/opus';
  if (file.type) return file.type;
  return kind === 'audio' ? 'audio/mpeg' : 'application/octet-stream';
}

async function requestPersistentStorage(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      const already = await navigator.storage.persisted?.();
      if (!already) {
        await navigator.storage.persist();
      }
    }
  } catch {
    // ignore browser restrictions
  }
}

function openArchiveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB غير مدعوم في هذا المتصفح'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BOOK_STORE)) {
        db.createObjectStore(BOOK_STORE, { keyPath: 'bookId' });
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE, { keyPath: 'lessonKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('تعذر فتح قاعدة البيانات المحلية'));
  });
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^\u0600-\u06FFa-zA-Z0-9._-]+/g, '_');
}

export function buildSeededBookBlob(book: BookItem): Blob {
  const content = [
    '====================================================',
    'موسوعة تراث بقية السلف العلامة صالح بن فوزان الفوزان',
    '====================================================',
    `معرف الكتاب في القاعدة: ${book.id}`,
    `عنوان الكتاب: ${book.title}`,
    `التصنيف العلمي: ${book.category}`,
    `عدد الأجزاء / المجلدات: ${book.volumes}`,
    `عدد صفحات الطبعة الرقمية: ${book.pages} صفحة`,
    '',
    '----------------------------------------------------',
    'التعريف بالكتاب:',
    book.description,
    '',
    'أبرز المحاور والفهرس الموضوعي:',
    ...book.keyTopics.map((t, i) => `  ${i + 1}. ${t}`),
    '',
    '----------------------------------------------------',
    'مقتطف مختار من الكتاب:',
    `«${book.excerpt}»`,
    '',
    '====================================================',
    'ملاحظة: لاستبدال هذه البطاقة بالكتاب الكامل مطابقاً بالصفحات،',
    'افتح قسم «قاعدة البيانات المحلية» واستورد ملف PDF أو JSON أو TXT للكتاب.',
    '===================================================='
  ].join('\n');

  return new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
}

export function buildSeededAudioTextBlob(series: AudioSeries, lesson: AudioLesson): Blob {
  const content = [
    '====================================================',
    'المكتبة الصوتية — تراث بقية السلف العلامة صالح الفوزان',
    '====================================================',
    `معرف السلسلة: ${series.id}`,
    `معرف الدرس: ${lesson.id}`,
    `السلسلة: ${series.title}`,
    `التصنيف: ${series.category}`,
    `الدرس: ${lesson.title}`,
    `المدة: ${lesson.duration}`,
    '',
    'ملخص الدرس:',
    lesson.summary,
    '',
    'التفريغ النصي:',
    lesson.transcriptExcerpt,
    '',
    '====================================================',
    'ملاحظة: لاستبدال هذا الملف بالتسجيل الصوتي الكامل (MP3/M4A) للشيخ،',
    'افتح قسم «قاعدة البيانات المحلية» واستورد ملف الصوت لهذا الدرس.',
    '===================================================='
  ].join('\n');

  return new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
}

export function validateImportFile(file: File, kind: 'book' | 'audio'): string | null {
  if (!file || file.size === 0) {
    return 'الملف فارغ (0 بايت) ولا يمكن استيراده';
  }
  const lower = file.name.toLowerCase();
  if (kind === 'audio') {
    const validAudioExt = /\.(mp3|m4a|wav|ogg|aac|opus)$/i.test(lower);
    if (!validAudioExt && !file.type.startsWith('audio/')) {
      return 'صيغة الصوت غير مدعومة (المتاح: MP3, M4A, WAV, OGG)';
    }
  } else {
    const validBookExt = /\.(pdf|json|txt|epub|doc|docx)$/i.test(lower);
    if (!validBookExt && !file.type.startsWith('text/') && file.type !== 'application/pdf' && file.type !== 'application/json') {
      return 'صيغة الكتاب غير مدعومة (المتاح: PDF, JSON, TXT, EPUB)';
    }
  }
  return null;
}

export function cleanPdfArabic(raw: string): string {
  if (!raw) return '';
  let str = raw.replace(/\uFDF2/g, 'الله');
  str = str.replace(
    /([\uFEA0\uFEA4\uFEA8\uFE9C\uFE92\uFE98\uFEB4\uFEE8])\uFEE4\uFEDF/g,
    '\uFEDF\uFEE4$1'
  );
  str = str.replace(
    /\uFEEC([\uFE8B\uFE91\uFE97\uFE9B\uFE9F\uFEA3\uFEA7\uFEB3\uFEB7\uFEBB\uFEBF\uFEC3\uFEC7\uFECB\uFECF\uFED3\uFED7\uFEDB\uFEDF\uFEE3\uFEE7\uFEEB\uFEF3])/g,
    '$1\uFEEC'
  );

  // If significant Arabic Presentation Forms are present in visual LTR order, normalize runs
  const pfMatches = str.match(/[\uFE70-\uFEFF\uFB50-\uFDFF]/g);
  const arMatches = str.match(/[\u0621-\u064A\uFE70-\uFEFF\uFB50-\uFDFF]/g);
  const isVisualPf = Boolean(
    pfMatches && arMatches && pfMatches.length > 4 && pfMatches.length / arMatches.length > 0.25
  );

  if (isVisualPf) {
    str = str
      .split('\n')
      .map((line) =>
        line.replace(/[\uFE70-\uFEFF\uFB50-\uFDFF\u0621-\u064A\u064B-\u065F]+/g, (token) => {
          if (/[\uFE70-\uFEFF\uFB50-\uFDFF]/.test(token)) {
            return [...token].reverse().join('');
          }
          return token;
        })
      )
      .join('\n');
  }

  return str
    .normalize('NFKC')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\u0000/g, '')
    .trim();
}

export async function extractPdfPagesAndToc(
  blob: Blob,
  signal?: AbortSignal
): Promise<{ parsedPages?: ParsedBookPage[]; toc?: BookTocItem[] }> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };
  try {
    throwIfAborted();
    const pdfjs = await import('pdfjs-dist');
    throwIfAborted();
    if (!pdfWorkerConfigured) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
      ).toString();
      pdfWorkerConfigured = true;
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());
    throwIfAborted();
    const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
    const pdf = await loadingTask.promise;

    try {
      throwIfAborted();
      const parsedPages: ParsedBookPage[] = [];
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        throwIfAborted();
        const page = await pdf.getPage(pageNum);
        throwIfAborted();
        const textContent = await page.getTextContent();
        throwIfAborted();
        const rawText = textContent.items
          .map((item) => ('str' in item ? String(item.str) : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        const text = cleanPdfArabic(rawText);
        page.cleanup();
        if (text.length > 0) {
          parsedPages.push({ page: pageNum, text });
        }
      }

      const toc: BookTocItem[] = [];
      try {
        const outline = await pdf.getOutline();
        if (Array.isArray(outline)) {
          const walk = async (items: typeof outline) => {
            for (const entry of items) {
              throwIfAborted();
              if (!entry?.title) continue;
              let resolvedPage = 1;
              try {
                let dest = entry.dest;
                if (typeof dest === 'string') {
                  dest = await pdf.getDestination(dest);
                }
                if (Array.isArray(dest) && dest[0]) {
                  const idx = await pdf.getPageIndex(dest[0] as Parameters<typeof pdf.getPageIndex>[0]);
                  resolvedPage = idx + 1;
                }
              } catch {
                // fallback page 1
              }
              toc.push({ title: cleanPdfArabic(entry.title.trim()) || entry.title.trim(), page: resolvedPage });
              if (Array.isArray(entry.items) && entry.items.length > 0) {
                await walk(entry.items);
              }
            }
          };
          await walk(outline);
          throwIfAborted();
        }
      } catch {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        // outline optional
      }

      throwIfAborted();
      return {
        parsedPages: parsedPages.length > 0 ? parsedPages : undefined,
        toc: toc.length > 0 ? toc : undefined
      };
    } finally {
      pdf.cleanup();
      await loadingTask.destroy();
    }
  } catch {
    return {};
  }
}

/**
 * Parses imported PDF, JSON, or TXT book files into exact page-numbered structures & TOC when available.
 */
export async function parseImportedBookStructure(
  file: File
): Promise<{
  parsedPages?: ParsedBookPage[];
  toc?: BookTocItem[];
  parseError?: string;
  extractionMethod?: LocalBookRecord['textExtractionMethod'];
}> {
  const lower = file.name.toLowerCase();
  const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';
  const isJson = lower.endsWith('.json') || file.type === 'application/json';
  const isTxt = lower.endsWith('.txt') || file.type.startsWith('text/');

  if (isPdf) {
    const validHeader = await verifyPdfBlobHeader(file);
    if (!validHeader) {
      return { parseError: 'ملف PDF غير صالح أو تالف (لا يبدأ بترويسة %PDF-)' };
    }
    const extracted = await extractPdfPagesAndToc(file);
    return {
      parsedPages: extracted.parsedPages,
      toc: extracted.toc,
      extractionMethod: extracted.parsedPages ? 'pdf_text' : undefined
    };
  }

  if (!isJson && !isTxt) {
    return {};
  }

  try {
    const rawText = (await file.text()).replace(/^\uFEFF/, '');

    if (isJson) {
      let rawJson:
        | Array<{ page?: number; pageNumber?: number; title?: string; text?: string; content?: string }>
        | {
            pages?: Array<{
              page?: number;
              pageNumber?: number;
              title?: string;
              text?: string;
              content?: string;
            }>;
            toc?: Array<{ title?: string; label?: string; page?: number }>;
          };
      try {
        rawJson = JSON.parse(rawText);
      } catch {
        return { parseError: 'ملف JSON غير صالح (خطأ في البنية النصية)' };
      }

      const rawPagesArray = Array.isArray(rawJson) ? rawJson : rawJson?.pages;
      const rawTocArray = !Array.isArray(rawJson) ? rawJson?.toc : undefined;

      const parsedPages: ParsedBookPage[] = Array.isArray(rawPagesArray)
        ? rawPagesArray
            .map((p, idx) => ({
              page: Number(p.page ?? p.pageNumber ?? idx + 1),
              title: p.title,
              text: String(p.text ?? p.content ?? '')
            }))
            .filter((p) => p.text.trim().length > 0)
        : [];

      if (parsedPages.length === 0) {
        return { parseError: 'ملف JSON لا يحتوي على صفحات نصية صالحة (pages)' };
      }

      const toc: BookTocItem[] = Array.isArray(rawTocArray)
        ? rawTocArray
            .filter((t) => (t.title || t.label) && typeof t.page === 'number')
            .map((t) => ({
              title: String(t.title ?? t.label),
              page: Number(t.page)
            }))
        : parsedPages
            .filter((p) => p.title && p.title.trim().length > 0)
            .map((p) => ({ title: p.title!.trim(), page: p.page }));

      return {
        parsedPages,
        toc: toc.length > 0 ? toc : undefined,
        extractionMethod: 'json'
      };
    }

    // TXT parser: check for explicit page markers like "--- صفحة 12 ---" or "=== صفحة 12 ===" or "[صفحة 12]"
    const markerRegex =
      /(?:^|\n)\s*(?:---|===|\[)?\s*(?:صفحة|ص)\s*:?\s*(\d+)\s*(?:---|===|\])?\s*(?:\n|$)/g;
    const matches = [...rawText.matchAll(markerRegex)];

    if (matches.length >= 2) {
      const parsedPages: ParsedBookPage[] = [];
      for (let i = 0; i < matches.length; i++) {
        const current = matches[i];
        const next = matches[i + 1];
        const pageNum = Number(current[1]) || i + 1;
        const startIdx = (current.index ?? 0) + current[0].length;
        const endIdx = next ? next.index ?? rawText.length : rawText.length;
        const slice = rawText.slice(startIdx, endIdx).trim();
        if (slice) {
          parsedPages.push({ page: pageNum, text: slice });
        }
      }
      return {
        parsedPages: parsedPages.length > 0 ? parsedPages : undefined,
        extractionMethod: 'txt'
      };
    }

    // Fallback for plain text book: split into ~1800 char pages on paragraph boundaries
    const trimmed = rawText.trim();
    if (trimmed.length > 0) {
      const paragraphs = trimmed.split(/\n{2,}/);
      const parsedPages: ParsedBookPage[] = [];
      let buffer = '';
      let pageCounter = 1;

      for (const para of paragraphs) {
        if ((buffer + '\n\n' + para).length > 1800 && buffer.length > 0) {
          parsedPages.push({ page: pageCounter++, text: buffer.trim() });
          buffer = para;
        } else {
          buffer = buffer ? `${buffer}\n\n${para}` : para;
        }
      }
      if (buffer.trim()) {
        parsedPages.push({ page: pageCounter, text: buffer.trim() });
      }
      return { parsedPages, extractionMethod: 'txt' };
    }
    return { parseError: 'الملف النصي فارغ من المحتوى' };
  } catch {
    return { parseError: 'تعذر قراءة محتوى الملف' };
  }
}

export async function ensureArchiveSeeded(
  books: BookItem[],
  seriesList: AudioSeries[]
): Promise<void> {
  if (activeSeedPromise) {
    return activeSeedPromise;
  }

  activeSeedPromise = (async () => {
    const db = await openArchiveDb();

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([BOOK_STORE, AUDIO_STORE], 'readwrite');
      const bookStore = tx.objectStore(BOOK_STORE);
      const audioStore = tx.objectStore(AUDIO_STORE);
      const now = new Date().toISOString();

      for (const book of books) {
        const checkReq = bookStore.getKey(book.id);
        checkReq.onsuccess = () => {
          if (!checkReq.result) {
            const blob = buildSeededBookBlob(book);
            const record: LocalBookRecord = {
              bookId: book.id,
              parentBookId: book.id,
              volumeNumber: 1,
              bookTitle: book.title,
              fileName: `${sanitizeFileName(book.title)}.txt`,
              mimeType: 'text/plain;charset=utf-8',
              sizeBytes: blob.size,
              blob,
              sourceType: 'seeded',
              sourceLabel: 'بيانات الفهرس الأساسية بالتطبيق',
              importedAt: now
            };
            bookStore.put(record);
          }
        };
      }

      for (const series of seriesList) {
        for (const lesson of series.lessons) {
          const lessonKey = makeAudioLessonKey(series.id, lesson.id);
          const checkReq = audioStore.getKey(lessonKey);
          checkReq.onsuccess = () => {
            if (!checkReq.result) {
              const blob = buildSeededAudioTextBlob(series, lesson);
              const record: LocalAudioRecord = {
                lessonKey,
                seriesId: series.id,
                lessonId: lesson.id,
                seriesTitle: series.title,
                lessonTitle: lesson.title,
                fileName: `${sanitizeFileName(lesson.title)}_تفريغ.txt`,
                mimeType: 'text/plain;charset=utf-8',
                sizeBytes: blob.size,
                blob,
                sourceType: 'seeded',
                sourceLabel: 'تفريغ أساسي بالتطبيق',
                importedAt: now
              };
              audioStore.put(record);
            }
          };
        }
      }

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('فشل تهيئة قاعدة البيانات المحلية'));
      };
    });
  })().finally(() => {
    activeSeedPromise = null;
  });

  return activeSeedPromise;
}

export async function getBookFromDb(bookId: string): Promise<LocalBookRecord | null> {
  const db = await openArchiveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BOOK_STORE, 'readonly');
    const req = tx.objectStore(BOOK_STORE).get(bookId);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as LocalBookRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function getAllBooksFromDb(): Promise<LocalBookRecord[]> {
  const db = await openArchiveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BOOK_STORE, 'readonly');
    const req = tx.objectStore(BOOK_STORE).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as LocalBookRecord[]) ?? []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function getBookVolumeFromDb(
  bookId: string,
  volumeNumber = 1
): Promise<LocalBookRecord | null> {
  return getBookFromDb(makeBookVolumeKey(bookId, volumeNumber));
}

export async function getBookVolumesFromDb(bookId: string): Promise<LocalBookRecord[]> {
  const all = await getAllBooksFromDb();
  return all
    .filter((rec) => {
      const parsed = parseBookVolumeKey(rec.bookId);
      return rec.parentBookId === bookId || parsed.bookId === bookId;
    })
    .sort((a, b) => {
      const va = a.volumeNumber ?? parseBookVolumeKey(a.bookId).volumeNumber;
      const vb = b.volumeNumber ?? parseBookVolumeKey(b.bookId).volumeNumber;
      return va - vb;
    });
}

export interface SaveBookOptions {
  signal?: AbortSignal;
  volumeNumber?: number;
  sha256?: string;
  archiveItemId?: string;
  parsedPagesOverride?: ParsedBookPage[];
  tocOverride?: BookTocItem[];
  textExtractionMethod?: LocalBookRecord['textExtractionMethod'];
  skipIfValidExists?: boolean;
}

export async function saveImportedBookToDb(
  book: BookItem,
  file: File,
  sourceLabel = 'ملف مستورد من المستخدم',
  options: SaveBookOptions = {}
): Promise<LocalBookRecord> {
  const throwIfAborted = () => {
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };
  throwIfAborted();
  await requestPersistentStorage();
  throwIfAborted();
  if (!file || file.size === 0) {
    throw new Error('الملف فارغ (0 بايت) — لا يمكن استبدال سجل صحيح بملف ناقص');
  }

  const volumeNumber =
    options.volumeNumber && options.volumeNumber > 1 ? Math.floor(options.volumeNumber) : 1;
  const volumeKey = makeBookVolumeKey(book.id, volumeNumber);

  const existing = await getBookFromDb(volumeKey);
  if (options.skipIfValidExists && existing?.sourceType === 'imported' && existing.sizeBytes > 0) {
    return existing;
  }

  const mimeType = inferMimeType(file, 'book');
  const parsed =
    options.parsedPagesOverride !== undefined
      ? {
          parsedPages:
            options.parsedPagesOverride.length > 0 ? options.parsedPagesOverride : undefined,
          toc: options.tocOverride,
          extractionMethod: options.textExtractionMethod
        }
      : await parseImportedBookStructure(file);

  if ('parseError' in parsed && parsed.parseError) {
    throw new Error(parsed.parseError);
  }

  const blob = file.slice(0, file.size, mimeType);
  const sha256 = options.sha256 || (await computeBlobSha256(blob));

  // Prevent saving identical duplicate file already assigned to a different book/volume
  const allBooks = await getAllBooksFromDb();
  const duplicate = allBooks.find(
    (b) => b.sourceType === 'imported' && b.bookId !== volumeKey && b.sha256 && b.sha256 === sha256
  );
  if (duplicate) {
    throw new Error(`الملف مكرر ومطابق ببصمة SHA-256 للسجل المحفوظ مسبقاً (${duplicate.bookId})`);
  }

  const volLabel =
    book.volumesList?.find((v) => v.volumeNumber === volumeNumber)?.title ||
    (volumeNumber > 1 ? `المجلد ${volumeNumber}` : '');

  const record: LocalBookRecord = {
    bookId: volumeKey,
    parentBookId: book.id,
    volumeNumber,
    bookTitle: volLabel && book.volumesList.length > 1 ? `${book.title} — ${volLabel}` : book.title,
    fileName: file.name,
    mimeType,
    sizeBytes: file.size,
    blob,
    sourceType: 'imported',
    sourceLabel,
    parsedPages: parsed.parsedPages,
    toc: parsed.toc,
    sha256,
    archiveItemId: options.archiveItemId,
    textExtractionMethod: parsed.extractionMethod || options.textExtractionMethod,
    importedAt: new Date().toISOString()
  };

  const db = await openArchiveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BOOK_STORE, 'readwrite');
    tx.objectStore(BOOK_STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
  return record;
}

export async function resetBookInDbToSeeded(book: BookItem): Promise<LocalBookRecord> {
  const blob = buildSeededBookBlob(book);
  const record: LocalBookRecord = {
    bookId: book.id,
    parentBookId: book.id,
    volumeNumber: 1,
    bookTitle: book.title,
    fileName: `${sanitizeFileName(book.title)}.txt`,
    mimeType: 'text/plain;charset=utf-8',
    sizeBytes: blob.size,
    blob,
    sourceType: 'seeded',
    sourceLabel: 'بيانات الفهرس الأساسية بالتطبيق',
    importedAt: new Date().toISOString()
  };
  const db = await openArchiveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BOOK_STORE, 'readwrite');
    tx.objectStore(BOOK_STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
  return record;
}

export async function deleteBookVolumeFromDb(
  book: BookItem,
  volumeNumber = 1
): Promise<void> {
  if (volumeNumber <= 1) {
    await resetBookInDbToSeeded(book);
    return;
  }
  const key = makeBookVolumeKey(book.id, volumeNumber);
  const db = await openArchiveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BOOK_STORE, 'readwrite');
    tx.objectStore(BOOK_STORE).delete(key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function deleteAllBookVolumesFromDb(book: BookItem): Promise<void> {
  await resetBookInDbToSeeded(book);
  const existing = await getBookVolumesFromDb(book.id);
  const extraKeys = existing
    .filter((rec) => rec.bookId !== book.id)
    .map((rec) => rec.bookId);
  if (extraKeys.length === 0) return;

  const db = await openArchiveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BOOK_STORE, 'readwrite');
    const store = tx.objectStore(BOOK_STORE);
    for (const k of extraKeys) {
      store.delete(k);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAudioFromDb(
  seriesId: string,
  lessonId: string
): Promise<LocalAudioRecord | null> {
  const key = makeAudioLessonKey(seriesId, lessonId);
  const db = await openArchiveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readonly');
    const req = tx.objectStore(AUDIO_STORE).get(key);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as LocalAudioRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function getAllAudiosFromDb(): Promise<LocalAudioRecord[]> {
  const db = await openArchiveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readonly');
    const req = tx.objectStore(AUDIO_STORE).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as LocalAudioRecord[]) ?? []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export interface SaveAudioOptions {
  sha256?: string;
  verifiedAudioDurationSec?: number;
  archiveItemId?: string;
  skipIfValidExists?: boolean;
  verifyPlayableAudio?: boolean;
  signal?: AbortSignal;
}

export async function saveImportedAudioToDb(
  series: AudioSeries,
  lesson: AudioLesson,
  file: File,
  sourceLabel = 'تسجيل صوتي مستورد من المستخدم',
  options: SaveAudioOptions = {}
): Promise<LocalAudioRecord> {
  const throwIfAborted = () => {
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };
  throwIfAborted();
  await requestPersistentStorage();
  throwIfAborted();
  if (!file || file.size === 0) {
    throw new Error('الملف الصوتي فارغ (0 بايت) — لا يمكن استبدال سجل صحيح');
  }

  const lessonKey = makeAudioLessonKey(series.id, lesson.id);
  const existing = await getAudioFromDb(series.id, lesson.id);
  throwIfAborted();
  if (options.skipIfValidExists && existing?.sourceType === 'imported' && existing.sizeBytes > 512) {
    return existing;
  }

  const mimeType = inferMimeType(file, 'audio');
  const blob = file.slice(0, file.size, mimeType);

  let verifiedAudioDurationSec = options.verifiedAudioDurationSec;
  if (options.verifyPlayableAudio !== false && verifiedAudioDurationSec === undefined) {
    try {
      const meta = await verifyAudioBlobMetadata(blob);
      verifiedAudioDurationSec = meta.durationSec;
      throwIfAborted();
    } catch (err) {
      if (options.signal?.aborted || (err instanceof Error && err.name === 'AbortError')) throw err;
      // Manual imports must be playable by default; only an explicit false opts out.
      if (options.verifyPlayableAudio !== false) {
        throw err;
      }
    }
  }

  const sha256 = options.sha256 || (await computeBlobSha256(blob));
  throwIfAborted();

  // Prevent storing an identical audio file under two different lesson keys
  const allAudios = await getAllAudiosFromDb();
  throwIfAborted();
  const duplicate = allAudios.find(
    (a) =>
      a.sourceType === 'imported' &&
      a.lessonKey !== lessonKey &&
      a.sha256 &&
      a.sha256 === sha256
  );
  if (duplicate) {
    throw new Error(`الملف الصوتي مكرر ومطابق ببصمة SHA-256 للدرس (${duplicate.lessonKey})`);
  }

  const record: LocalAudioRecord = {
    lessonKey,
    seriesId: series.id,
    lessonId: lesson.id,
    seriesTitle: series.title,
    lessonTitle: lesson.title,
    fileName: file.name,
    mimeType,
    sizeBytes: file.size,
    blob,
    sourceType: 'imported',
    sourceLabel,
    sha256,
    verifiedAudioDurationSec,
    archiveItemId: options.archiveItemId,
    importedAt: new Date().toISOString()
  };

  throwIfAborted();
  const db = await openArchiveDb();
  if (options.signal?.aborted) {
    db.close();
    throw new DOMException('Aborted', 'AbortError');
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    let settled = false;
    const cleanup = () => options.signal?.removeEventListener('abort', onAbort);
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      db.close();
      callback();
    };
    const onAbort = () => {
      try { tx.abort(); } catch { /* transaction may already be complete */ }
    };
    if (options.signal?.aborted) {
      onAbort();
      finish(() => reject(new DOMException('Aborted', 'AbortError')));
      return;
    }
    options.signal?.addEventListener('abort', onAbort, { once: true });
    tx.objectStore(AUDIO_STORE).put(record);
    tx.oncomplete = () => finish(() => resolve());
    tx.onerror = () => finish(() => reject(tx.error));
    tx.onabort = () => finish(() => reject(
      options.signal?.aborted ? new DOMException('Aborted', 'AbortError') : tx.error
    ));
  });
  throwIfAborted();
  return record;
}

export async function resetAudioInDbToSeeded(
  series: AudioSeries,
  lesson: AudioLesson
): Promise<LocalAudioRecord> {
  const lessonKey = makeAudioLessonKey(series.id, lesson.id);
  const blob = buildSeededAudioTextBlob(series, lesson);
  const record: LocalAudioRecord = {
    lessonKey,
    seriesId: series.id,
    lessonId: lesson.id,
    seriesTitle: series.title,
    lessonTitle: lesson.title,
    fileName: `${sanitizeFileName(lesson.title)}_تفريغ.txt`,
    mimeType: 'text/plain;charset=utf-8',
    sizeBytes: blob.size,
    blob,
    sourceType: 'seeded',
    sourceLabel: 'تفريغ أساسي بالتطبيق',
    importedAt: new Date().toISOString()
  };

  const db = await openArchiveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
  return record;
}

export function normalizeArabicForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0600-\u06FFa-z0-9]+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasExactTokenMatch(haystack: string, idToken: string): boolean {
  const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(idToken.toLowerCase())}(?:$|[^a-z0-9])`);
  return pattern.test(haystack.toLowerCase());
}

/**
 * Deterministic matcher for bulk file imports:
 * 1) Matches exact bounded book.id (e.g. "book-01")
 * 2) Matches normalized book title words in filename
 * Returns null if ambiguous so the user is never exposed to wrong pairing!
 */
export function matchFileToBookStrict(fileName: string, books: BookItem[]): BookItem | null {
  const baseName = fileName.replace(/\.[^.]+$/, '');

  const idMatch = books.find((b) => hasExactTokenMatch(baseName, b.id));
  if (idMatch) return idMatch;

  const normFile = normalizeArabicForMatch(baseName);
  if (!normFile) return null;

  const candidates = books.filter((b) => {
    const normTitle = normalizeArabicForMatch(b.title);
    if (!normTitle) return false;
    if (normFile.includes(normTitle) || normTitle.includes(normFile)) return true;
    const titleWords = normTitle.split(' ').filter((w) => w.length >= 3);
    const matchedWords = titleWords.filter((w) => normFile.includes(w));
    return titleWords.length >= 2 && matchedWords.length >= Math.ceil(titleWords.length * 0.7);
  });

  if (candidates.length === 1) {
    return candidates[0];
  }
  return null;
}

/**
 * Deterministic matcher for bulk audio file imports:
 * 1) Matches exact bounded lesson.id (e.g. "taw-01")
 * 2) Otherwise null so user picks the exact lesson manually with zero mix-up.
 */
export function matchFileToAudioLessonStrict(
  fileName: string,
  seriesList: AudioSeries[]
): { series: AudioSeries; lesson: AudioLesson } | null {
  const baseName = fileName.replace(/\.[^.]+$/, '');
  for (const series of seriesList) {
    for (const lesson of series.lessons) {
      if (hasExactTokenMatch(baseName, lesson.id)) {
        return { series, lesson };
      }
    }
  }
  return null;
}

export interface ArchiveIntegrityReport {
  booksCount: number;
  expectedBooksCount: number;
  uniqueBookIds: boolean;
  seriesCount: number;
  lessonsCount: number;
  expectedLessonsCount: number;
  uniqueLessonKeys: boolean;
  allBlobsValid: boolean;
  isHealthy: boolean;
}

export async function verifyLocalDatabaseIntegrity(
  books: BookItem[],
  seriesList: AudioSeries[]
): Promise<ArchiveIntegrityReport> {
  await ensureArchiveSeeded(books, seriesList);
  const [dbBooks, dbAudios] = await Promise.all([getAllBooksFromDb(), getAllAudiosFromDb()]);

  const bookIdSet = new Set(dbBooks.map((b) => b.bookId));
  const lessonKeySet = new Set(dbAudios.map((a) => a.lessonKey));
  const seriesIdSet = new Set(seriesList.map((s) => s.id));
  const expectedLessonsCount = seriesList.reduce((acc, s) => acc + s.lessons.length, 0);

  const allBooksPresent = books.every((b) => bookIdSet.has(b.id));
  const allLessonsPresent = seriesList.every((s) =>
    s.lessons.every((l) => lessonKeySet.has(makeAudioLessonKey(s.id, l.id)))
  );
  const allBlobsValid =
    dbBooks.every((b) => b.blob instanceof Blob && b.sizeBytes > 0) &&
    dbAudios.every((a) => a.blob instanceof Blob && a.sizeBytes > 0);

  return {
    booksCount: dbBooks.length,
    expectedBooksCount: books.length,
    uniqueBookIds: bookIdSet.size === dbBooks.length && allBooksPresent,
    seriesCount: seriesIdSet.size,
    lessonsCount: dbAudios.length,
    expectedLessonsCount,
    uniqueLessonKeys: lessonKeySet.size === dbAudios.length && allLessonsPresent,
    allBlobsValid,
    isHealthy:
      allBooksPresent &&
      allLessonsPresent &&
      bookIdSet.size === dbBooks.length &&
      lessonKeySet.size === dbAudios.length &&
      allBlobsValid
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} م.ب`;
}
