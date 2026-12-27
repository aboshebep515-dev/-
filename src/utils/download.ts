import { AUDIO_SERIES_SOURCE_AUDIT } from '../data/authenticSources';
import { AudioLesson, AudioSeries, BookItem, LocalAudioRecord } from '../types/heritage';
import {
  fetchArchiveCombinedAudioTracks,
  importArchiveAudioTrackToDb
} from './remoteArchiveImport';
import {
  buildSeededAudioTextBlob,
  buildSeededBookBlob,
  getAllBooksFromDb,
  getAudioFromDb,
  getBookVolumeFromDb,
  makeBookVolumeKey
} from './localArchiveDb';

interface FawzanNativeFileBridge {
  beginFile?: (fileName: string, mimeType: string) => string;
  appendFile?: (id: string, base64Chunk: string) => boolean;
  finishFile?: (id: string, ok: boolean) => boolean;
}

async function saveThroughAndroid(
  bridge: FawzanNativeFileBridge,
  blob: Blob,
  filename: string
): Promise<void> {
  if (!bridge.beginFile || !bridge.appendFile || !bridge.finishFile) {
    throw new Error('واجهة حفظ الملفات في أندرويد غير مكتملة');
  }

  const id = bridge.beginFile(filename, blob.type.split(';')[0]);
  if (!id) throw new Error('تعذر إنشاء ملف في مجلد التنزيلات');

  let completed = false;
  try {
    const step = 256 * 1024;
    for (let offset = 0; offset < blob.size; offset += step) {
      const bytes = new Uint8Array(await blob.slice(offset, offset + step).arrayBuffer());
      let binary = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      if (!bridge.appendFile(id, btoa(binary))) {
        throw new Error('توقف نقل الملف إلى أندرويد قبل اكتماله');
      }
    }
    if (!bridge.finishFile(id, true)) {
      throw new Error('تعذر إنهاء حفظ الملف في مجلد التنزيلات');
    }
    completed = true;
  } finally {
    if (!completed) {
      try { bridge.finishFile(id, false); } catch { /* best-effort cleanup */ }
    }
  }
}

// Native writes are serialized, but each caller receives its own real success/failure.
let nativeQueue: Promise<void> = Promise.resolve();

async function triggerDownload(blob: Blob, filename: string): Promise<void> {
  const native = (window as unknown as { FawzanNative?: FawzanNativeFileBridge }).FawzanNative;
  if (native?.beginFile) {
    const task = nativeQueue.then(() => saveThroughAndroid(native, blob, filename));
    nativeQueue = task.catch(() => undefined);
    await task;
    return;
  }
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

export async function downloadJsonReport(data: unknown, filename: string): Promise<void> {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8'
  });
  await triggerDownload(blob, filename);
}

export async function downloadBookDocument(
  book: BookItem,
  volumeNumber = 1
): Promise<{ sourceType: 'imported' | 'seeded'; fileName: string }> {
  const expectedKey = makeBookVolumeKey(book.id, volumeNumber);
  try {
    const dbRecord = await getBookVolumeFromDb(book.id, volumeNumber);
    if (dbRecord && dbRecord.bookId === expectedKey) {
      await triggerDownload(dbRecord.blob, dbRecord.fileName);
      return { sourceType: dbRecord.sourceType, fileName: dbRecord.fileName };
    }
  } catch {
    // fallback below if IndexedDB unavailable
  }

  const safeName = `${book.title.replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_')}${
    volumeNumber > 1 ? `_مجلد_${volumeNumber}` : ''
  }.txt`;
  await triggerDownload(buildSeededBookBlob(book), safeName);
  return { sourceType: 'seeded', fileName: safeName };
}

export async function downloadAllBooksCatalog(books: BookItem[]): Promise<void> {
  let dbMap = new Map<string, Awaited<ReturnType<typeof getAllBooksFromDb>>[number]>();
  try {
    const allRecords = await getAllBooksFromDb();
    dbMap = new Map(allRecords.map((r) => [r.bookId, r]));
  } catch {
    // ignore and use metadata
  }

  const sections = books.map((b, idx) => {
    const rec = dbMap.get(b.id);
    const importedNote =
      rec?.sourceType === 'imported'
        ? `\n   [ملف مستورد في القاعدة: ${rec.fileName}${
            rec.parsedPages ? ` · ${rec.parsedPages.length} صفحة` : ''
          }]`
        : '';
    return `${idx + 1}. ${b.title} (${b.id})\n   التصنيف: ${b.category} | ${b.volumes} (${b.pages} صفحة)${importedNote}\n   الوصف: ${b.description}\n   المحاور: ${b.keyTopics.join('، ')}\n   مقتطف: «${b.excerpt}»\n`;
  });

  const fullText = [
    '====================================================',
    `الفهرس الكامل لمؤلفات العلامة صالح الفوزان (${books.length} كتاباً موثقاً)`,
    '====================================================',
    '',
    ...sections
  ].join('\n');

  const blob = new Blob(['\uFEFF' + fullText], { type: 'text/plain;charset=utf-8' });
  await triggerDownload(blob, 'فهرس_مؤلفات_العلامة_صالح_الفوزان_الموثقة.txt');
}

export async function downloadAudioLessonPackage(
  series: AudioSeries,
  lesson: AudioLesson,
  signal?: AbortSignal
): Promise<{ sourceType: 'imported' | 'seeded'; fileName: string }> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };
  throwIfAborted();
  let record: LocalAudioRecord | null = null;
  try {
    record = await getAudioFromDb(series.id, lesson.id);
  } catch {
    // IndexedDB unavailable
  }

  throwIfAborted();
  if (record?.sourceType !== 'imported') {
    // Fetch the real recording from the verified archive and keep it for offline use
    try {
      const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
      const index = series.lessons.findIndex((l) => l.id === lesson.id);
      if (audit?.verifiedArchiveId && index >= 0) {
        const tracks = await fetchArchiveCombinedAudioTracks(
          audit.verifiedArchiveId,
          audit.secondaryArchiveId,
          signal,
          audit.extraArchiveIds
        );
        const track = tracks[index];
        if (track) {
          record = await importArchiveAudioTrackToDb(
            series,
            lesson,
            track,
            track.archiveItemId || audit.verifiedArchiveId,
            signal
          );
        }
      }
    } catch (err) {
      if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) throw err;
      // offline or source unavailable: fall back to the transcript only
    }
  }

  throwIfAborted();
  if (record?.sourceType === 'imported') {
    await triggerDownload(record.blob, record.fileName);
    return { sourceType: 'imported', fileName: record.fileName };
  }

  const safeLesson = lesson.title.replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_');
  const fileName = `${safeLesson}_تفريغ.txt`;
  await triggerDownload(buildSeededAudioTextBlob(series, lesson), fileName);
  return { sourceType: 'seeded', fileName };
}

export async function downloadAudioSeriesFull(series: AudioSeries): Promise<void> {
  const lessonsBlock: string[] = [];

  for (const lesson of series.lessons) {
    let extraNote = '';
    try {
      const dbRec = await getAudioFromDb(series.id, lesson.id);
      if (dbRec?.sourceType === 'imported') {
        extraNote = `\\n   [ملف صوتي مستورد في القاعدة: ${dbRec.fileName}]`;
        await triggerDownload(dbRec.blob, dbRec.fileName);
      }
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'تعذر حفظ أحد التسجيلات');
    }

    lessonsBlock.push(
      `[${lesson.number}] ${lesson.title} (${lesson.duration}) [${lesson.id}]${extraNote}\\nالملخص: ${lesson.summary}\\nالتفريغ: ${lesson.transcriptExcerpt}\\n`
    );
  }

  const text = [
    '====================================================',
    `السلسلة الصوتية الكاملة: ${series.title}`,
    `التصنيف: ${series.category} | عدد الدروس: ${series.lessonsCount} | المدة الإجمالية: ${series.totalDuration}`,
    '====================================================',
    series.description,
    '',
    ...lessonsBlock
  ].join('\\n');

  const safeName = series.title.replace(/[^\\u0600-\\u06FFa-zA-Z0-9_-]+/g, '_');
  const blob = new Blob(['\\uFEFF' + text], { type: 'text/plain;charset=utf-8' });
  await triggerDownload(blob, `${safeName}_السلسلة_كاملة.txt`);
}

export async function downloadAllAudiosCatalog(seriesList: AudioSeries[]): Promise<void> {
  const blocks = seriesList.map((series, idx) => {
    const lessonsText = series.lessons
      .map(
        (l) =>
          `   [${l.number}] ${l.title} (${l.duration}) [${l.id}]\n       الملخص: ${l.summary}\n       التفريغ: ${l.transcriptExcerpt}`
      )
      .join('\n');

    return [
      `${idx + 1}. ${series.title}`,
      `   التصنيف: ${series.category} | عدد الدروس: ${series.lessonsCount} | المدة الإجمالية: ${series.totalDuration}`,
      `   الوصف: ${series.description}`,
      lessonsText,
      ''
    ].join('\n');
  });

  const fullText = [
    '====================================================',
    `المكتبة الصوتية الكاملة للعلامة صالح الفوزان (${seriesList.length} سلسلة علمية)`,
    '====================================================',
    '',
    ...blocks
  ].join('\n');

  const blob = new Blob(['\uFEFF' + fullText], { type: 'text/plain;charset=utf-8' });
  await triggerDownload(blob, 'المكتبة_الصوتية_الكاملة_العلامة_صالح_الفوزان.txt');
}
