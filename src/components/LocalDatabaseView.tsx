import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  CloudDownload,
  Database,
  Download,
  ExternalLink,
  FileCheck2,
  FolderUp,
  Headphones,
  HelpCircle,
  Loader2,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Upload,
  X
} from 'lucide-react';
import {
  AUDIO_LESSON_TRACK_FILE_MAP,
  AUDIO_SERIES_SOURCE_AUDIT,
  BOOK_SOURCE_AUDIT,
  EXCLUDED_BOOK_SOURCE_AUDIT,
  buildContentReadinessReport
} from '../data/authenticSources';
import { EXCLUDED_UNVERIFIED_BOOKS } from '../data/books';
import {
  AudioLesson,
  AudioSeries,
  BookItem,
  LocalAudioRecord,
  LocalBookRecord
} from '../types/heritage';
import {
  downloadAudioLessonPackage,
  downloadBookDocument,
  downloadJsonReport
} from '../utils/download';
import {
  ArchiveIntegrityReport,
  formatBytes,
  getAllAudiosFromDb,
  getAllBooksFromDb,
  getAudioFromDb,
  getBookFromDb,
  inferMimeType,
  makeAudioLessonKey,
  matchFileToAudioLessonStrict,
  matchFileToBookStrict,
  parseImportedBookStructure,
  resetAudioInDbToSeeded,
  resetBookInDbToSeeded,
  saveImportedAudioToDb,
  saveImportedBookToDb,
  validateImportFile,
  verifyLocalDatabaseIntegrity
} from '../utils/localArchiveDb';
import {
  ArchiveAudioTrack,
  BatchCheckpointState,
  ImportBatchLogEntry,
  clearImportCheckpoint,
  fetchArchiveCombinedAudioTracks,
  importArchiveAudioTrackToDb,
  importArchiveBookToDb,
  isImportedPdfRecord,
  loadImportCheckpoint,
  saveImportCheckpoint
} from '../utils/remoteArchiveImport';

interface LocalDatabaseViewProps {
  books: BookItem[];
  seriesList: AudioSeries[];
  onDatabaseChanged: () => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

interface PendingImportFile {
  id: string;
  file: File;
  kind: 'book' | 'audio';
  mimeType: string;
  parsedPagesCount?: number;
  tocCount?: number;
  errorMessage?: string;
  targetId: string; // bookId or `${seriesId}::${lessonId}` or ''
}

export const LocalDatabaseView: React.FC<LocalDatabaseViewProps> = ({
  books,
  seriesList,
  onDatabaseChanged,
  onNotify,
  onBackHome
}) => {
  const [activeTab, setActiveTab] = useState<'books' | 'audios' | 'audit'>('books');
  const [auditBookFilter, setAuditBookFilter] = useState<'all' | 'verified' | 'missing' | 'imported'>('all');
  const [selectedAudioSeriesId, setSelectedAudioSeriesId] = useState<string>(
    seriesList[0]?.id || 'audio-tawheed'
  );
  const [searchText, setSearchText] = useState('');
  const [bookRecords, setBookRecords] = useState<Map<string, LocalBookRecord>>(new Map());
  const [audioRecords, setAudioRecords] = useState<Map<string, LocalAudioRecord>>(new Map());
  const [integrityReport, setIntegrityReport] = useState<ArchiveIntegrityReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showSchemaHelp, setShowSchemaHelp] = useState(false);

  // Direct verified Archive.org MP3 importer state
  const [remoteTarget, setRemoteTarget] = useState<{
    series: AudioSeries;
    lesson: AudioLesson;
    archiveId: string;
  } | null>(null);
  const [remoteTracks, setRemoteTracks] = useState<ArchiveAudioTrack[]>([]);
  const [remoteTrackFilter, setRemoteTrackFilter] = useState('');
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [importingTrackName, setImportingTrackName] = useState<string | null>(null);
  const [importingBookId, setImportingBookId] = useState<string | null>(null);
  const [storageEstimate, setStorageEstimate] = useState<{ usageBytes: number; quotaBytes: number } | null>(null);

  // Resumable incremental batch runner state
  const [batchMode, setBatchMode] = useState<'books' | 'audio-series' | 'all-audios' | 'complete-library'>('books');
  const [batchSeriesId, setBatchSeriesId] = useState<string>(
    seriesList[0]?.id || 'audio-tawheed'
  );
  const [batchLimit, setBatchLimit] = useState<number>(5);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchStatusMsg, setBatchStatusMsg] = useState<string | null>(null);
  const [batchLogs, setBatchLogs] = useState<ImportBatchLogEntry[]>([]);
  const [checkpoint, setCheckpoint] = useState<BatchCheckpointState>(() => loadImportCheckpoint());
  const batchAbortRef = useRef<AbortController | null>(null);

  // Per-slot targeted upload refs (also routed through pre-save review)
  const singleBookInputRef = useRef<HTMLInputElement>(null);
  const targetBookRef = useRef<BookItem | null>(null);

  const singleAudioInputRef = useRef<HTMLInputElement>(null);
  const targetLessonRef = useRef<{ series: AudioSeries; lesson: AudioLesson } | null>(null);

  // Pre-save review staging queue (used by both single and bulk imports)
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const reviewBoxRef = useRef<HTMLDivElement>(null);
  const [pendingImports, setPendingImports] = useState<PendingImportFile[]>([]);

  const loadSnapshot = async () => {
    setIsLoading(true);
    try {
      const report = await verifyLocalDatabaseIntegrity(books, seriesList);
      setIntegrityReport(report);
      const [allB, allA] = await Promise.all([getAllBooksFromDb(), getAllAudiosFromDb()]);
      setBookRecords(new Map(allB.map((r) => [r.bookId, r])));
      setAudioRecords(new Map(allA.map((r) => [r.lessonKey, r])));
      if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        if (typeof est.quota === 'number' && typeof est.usage === 'number') {
          setStorageEstimate({ usageBytes: est.usage, quotaBytes: est.quota });
        }
      }
    } catch {
      onNotify('تعذر الوصول إلى قاعدة البيانات المحلية');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allLessonsFlat = useMemo(() => {
    const list: { series: AudioSeries; lesson: AudioLesson; key: string }[] = [];
    for (const s of seriesList) {
      for (const l of s.lessons) {
        list.push({ series: s, lesson: l, key: makeAudioLessonKey(s.id, l.id) });
      }
    }
    return list;
  }, [seriesList]);

  const stats = useMemo(() => {
    let importedBooks = 0;
    let importedTextBooks = 0;
    let importedPdfs = 0;
    let importedAudios = 0;
    let totalBytes = 0;

    bookRecords.forEach((r) => {
      totalBytes += r.sizeBytes;
      if (r.sourceType === 'imported') {
        importedBooks++;
        if (r.parsedPages && r.parsedPages.length > 0) importedTextBooks++;
        if (isImportedPdfRecord(r)) importedPdfs++;
      }
    });
    audioRecords.forEach((r) => {
      totalBytes += r.sizeBytes;
      if (r.sourceType === 'imported') importedAudios++;
    });

    return {
      totalBooks: bookRecords.size,
      importedBooks,
      importedTextBooks,
      importedPdfs,
      totalLessons: audioRecords.size,
      importedAudios,
      totalSizeLabel: formatBytes(totalBytes)
    };
  }, [bookRecords, audioRecords]);

  const readinessReport = useMemo(() => {
    const importedBookIds = new Set<string>();
    bookRecords.forEach((r, k) => {
      if (r.sourceType === 'imported') importedBookIds.add(k);
    });
    const importedAudioKeys = new Set<string>();
    audioRecords.forEach((r, k) => {
      if (r.sourceType === 'imported') importedAudioKeys.add(k);
    });
    return buildContentReadinessReport(books, seriesList, importedBookIds, importedAudioKeys);
  }, [books, seriesList, bookRecords, audioRecords]);

  // Detect duplicate targets inside pre-save review queue
  const duplicateTargets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of pendingImports) {
      if (!item.targetId) continue;
      counts.set(item.targetId, (counts.get(item.targetId) || 0) + 1);
    }
    const dups = new Set<string>();
    counts.forEach((c, k) => {
      if (c > 1) dups.add(k);
    });
    return dups;
  }, [pendingImports]);

  const filteredBooks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }, [books, searchText]);

  const filteredSeries = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return seriesList;
    return seriesList.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.lessons.some(
          (l) => l.title.toLowerCase().includes(q) || l.id.toLowerCase().includes(q)
        )
    );
  }, [seriesList, searchText]);

  const stageFilesForReview = async (
    entries: Array<{ file: File; forcedKind?: 'book' | 'audio'; forcedTargetId?: string }>
  ) => {
    const staged: PendingImportFile[] = await Promise.all(
      entries.map(async ({ file, forcedKind, forcedTargetId }, idx) => {
        const lower = file.name.toLowerCase();
        const isAudio =
          forcedKind === 'audio' ||
          (!forcedKind &&
            (file.type.startsWith('audio/') ||
              /\.(mp3|m4a|wav|ogg|aac|opus)$/i.test(lower)));

        if (isAudio) {
          const validationError = validateImportFile(file, 'audio');
          const match = forcedTargetId ? null : matchFileToAudioLessonStrict(file.name, seriesList);
          return {
            id: `stage-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            file,
            kind: 'audio',
            mimeType: inferMimeType(file, 'audio'),
            errorMessage: validationError || undefined,
            targetId: forcedTargetId || (match ? makeAudioLessonKey(match.series.id, match.lesson.id) : '')
          };
        }

        const validationError = validateImportFile(file, 'book');
        const parsed = validationError ? {} : await parseImportedBookStructure(file);
        const bookMatch = forcedTargetId ? null : matchFileToBookStrict(file.name, books);
        return {
          id: `stage-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          file,
          kind: 'book',
          mimeType: inferMimeType(file, 'book'),
          parsedPagesCount: parsed.parsedPages?.length,
          tocCount: parsed.toc?.length,
          errorMessage: validationError || parsed.parseError || undefined,
          targetId: forcedTargetId || (bookMatch ? bookMatch.id : '')
        };
      })
    );

    setPendingImports((prev) => [...prev, ...staged]);
    window.setTimeout(() => {
      reviewBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const handleTargetedBookClick = (book: BookItem) => {
    targetBookRef.current = book;
    if (singleBookInputRef.current) {
      singleBookInputRef.current.value = '';
      singleBookInputRef.current.click();
    }
  };

  const handleTargetedBookFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const book = targetBookRef.current;
    if (!file || !book) return;
    await stageFilesForReview([{ file, forcedKind: 'book', forcedTargetId: book.id }]);
    onNotify('تمت إضافة الملف للمراجعة قبل الحفظ');
  };

  const handleTargetedAudioClick = (series: AudioSeries, lesson: AudioLesson) => {
    targetLessonRef.current = { series, lesson };
    if (singleAudioInputRef.current) {
      singleAudioInputRef.current.value = '';
      singleAudioInputRef.current.click();
    }
  };

  const handleTargetedAudioFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = targetLessonRef.current;
    if (!file || !target) return;
    await stageFilesForReview([
      {
        file,
        forcedKind: 'audio',
        forcedTargetId: makeAudioLessonKey(target.series.id, target.lesson.id)
      }
    ]);
    onNotify('تمت إضافة الصوتية للمراجعة قبل الحفظ');
  };

  const handleBulkFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    await stageFilesForReview(files.map((file) => ({ file })));
  };

  const handleCommitBulkImport = async () => {
    const hasErrors = pendingImports.some((p) => Boolean(p.errorMessage));
    if (hasErrors) {
      onNotify('توجد ملفات غير صالحة أو تالفة في قائمة المراجعة — احذفها أولاً قبل الحفظ');
      return;
    }
    const valid = pendingImports.filter((p) => p.targetId !== '' && !p.errorMessage);
    if (valid.length === 0) {
      onNotify('اختر الكتاب أو الدرس المقابل لكل ملف أولاً لضمان عدم حدوث خلط');
      return;
    }
    if (duplicateTargets.size > 0) {
      onNotify('يوجد تكرار في اختيار نفس الكتاب أو الدرس لأكثر من ملف — صحّح الربط أولاً');
      return;
    }

    let savedCount = 0;
    for (const item of valid) {
      if (item.kind === 'book') {
        const book = books.find((b) => b.id === item.targetId);
        if (book) {
          await saveImportedBookToDb(book, item.file);
          savedCount++;
        }
      } else {
        const found = allLessonsFlat.find((x) => x.key === item.targetId);
        if (found) {
          await saveImportedAudioToDb(found.series, found.lesson, item.file);
          savedCount++;
        }
      }
    }

    setPendingImports([]);
    await loadSnapshot();
    onDatabaseChanged();
    onNotify(`تم حفظ ${savedCount} ملفاً في قاعدة البيانات بدقة وبدون أي خلط`);
  };

  const handleOpenRemoteAudioPicker = async (series: AudioSeries, lesson: AudioLesson) => {
    const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
    if (!audit?.verifiedArchiveId) {
      onNotify('لا يوجد معرّف أرشيف موثق لهذه السلسلة بعد');
      return;
    }
    setRemoteTarget({ series, lesson, archiveId: audit.verifiedArchiveId });
    setRemoteTracks([]);
    setRemoteTrackFilter('');
    setRemoteError(null);
    setRemoteLoading(true);
    try {
      const tracks = await fetchArchiveCombinedAudioTracks(
        audit.verifiedArchiveId,
        audit.secondaryArchiveId,
        undefined,
        audit.extraArchiveIds
      );
      setRemoteTracks(tracks);
      if (tracks.length === 0) {
        setRemoteError('لم يتم العثور على ملفات MP3 صالحة في هذا الأرشيف');
      }
    } catch {
      setRemoteError('تعذر الاتصال بأرشيف الإنترنت (Archive.org)؛ تحقق من اتصالك بالشبكة.');
    } finally {
      setRemoteLoading(false);
    }
  };

  const handleImportRemoteTrack = async (track: ArchiveAudioTrack) => {
    if (!remoteTarget) return;
    setImportingTrackName(track.name);
    try {
      const saved = await importArchiveAudioTrackToDb(
        remoteTarget.series,
        remoteTarget.lesson,
        track,
        track.archiveItemId || remoteTarget.archiveId
      );
      await loadSnapshot();
      onDatabaseChanged();
      onNotify(
        `تم التحقق وحفظ التسجيل (${formatBytes(saved.sizeBytes)}${
          saved.verifiedAudioDurationSec
            ? ` · ${Math.floor(saved.verifiedAudioDurationSec / 60)} د`
            : ''
        }) للدرس ${remoteTarget.lesson.id}`
      );
      setRemoteTarget(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر تنزيل التسجيل الصوتي وحفظه في القاعدة');
    } finally {
      setImportingTrackName(null);
    }
  };

  const handleImportRemoteBookPdf = async (book: BookItem) => {
    const audit = BOOK_SOURCE_AUDIT[book.id];
    if (!audit?.verifiedArchiveId) {
      onNotify('لا يوجد مصدر أرشيفي موثق لهذا الكتاب بعد');
      return;
    }
    setImportingBookId(book.id);
    try {
      const saved = await importArchiveBookToDb(book, audit.verifiedArchiveId);
      const cp = loadImportCheckpoint();
      if (!cp.booksCompletedIds.includes(book.id)) {
        cp.booksCompletedIds.push(book.id);
      }
      cp.lastBookId = book.id;
      cp.updatedAt = new Date().toISOString();
      saveImportCheckpoint(cp);
      setCheckpoint(cp);
      await loadSnapshot();
      onDatabaseChanged();
      onNotify(
        `تم حفظ PDF الأصل (${formatBytes(saved.sizeBytes)})${
          saved.parsedPages ? ` مع استخراج ${saved.parsedPages.length} صفحة` : ''
        } للكتاب ${book.id}`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر تنزيل PDF وحفظه للكتاب');
    } finally {
      setImportingBookId(null);
    }
  };

  const appendBatchLog = (entry: ImportBatchLogEntry) => {
    setBatchLogs((prev) => [entry, ...prev].slice(0, 60));
  };

  const handlePauseBatchImport = () => {
    batchAbortRef.current?.abort();
    setBatchRunning(false);
    setBatchStatusMsg('تم إيقاف الدفعة مؤقتاً — يمكنك استئنافها من آخر نقطة في أي وقت.');
  };

  const handleRunResumableBatch = async () => {
    if (batchRunning) return;
    const controller = new AbortController();
    batchAbortRef.current = controller;
    setBatchRunning(true);
    setBatchStatusMsg('جاري فحص السجلات المحفوظة واستئناف الاستيراد التدريجي...');

    let processed = 0;
    const cp = loadImportCheckpoint();

    const runBooksBatch = async () => {
      const verifiedBooks = books.filter(
        (b) => BOOK_SOURCE_AUDIT[b.id]?.sourceStatus === 'archive_pdf_verified'
      );

      for (const book of verifiedBooks) {
        if (controller.signal.aborted) break;
        if (batchLimit > 0 && processed >= batchLimit) break;

        const existing = await getBookFromDb(book.id);
        if (controller.signal.aborted) break;
        if (isImportedPdfRecord(existing)) {
          if (!cp.booksCompletedIds.includes(book.id)) {
            cp.booksCompletedIds.push(book.id);
            saveImportCheckpoint(cp);
            setCheckpoint({ ...cp });
          }
          continue;
        }

        const arcId = BOOK_SOURCE_AUDIT[book.id]?.verifiedArchiveId;
        if (!arcId) continue;

        setBatchStatusMsg(`جاري جلب والتحقق من PDF كتاب [${book.id}]: ${book.title}...`);
        try {
          const saved = await importArchiveBookToDb(book, arcId, controller.signal);
          if (controller.signal.aborted) break;
          processed++;
          if (!cp.booksCompletedIds.includes(book.id)) {
            cp.booksCompletedIds.push(book.id);
          }
          cp.lastBookId = book.id;
          cp.updatedAt = new Date().toISOString();
          saveImportCheckpoint(cp);
          setCheckpoint({ ...cp });
          appendBatchLog({
            timestamp: new Date().toISOString(),
            kind: 'book',
            targetId: book.id,
            title: book.title,
            status: 'imported',
            sizeBytes: saved.sizeBytes,
            pagesCount: saved.parsedPages?.length,
            sha256: saved.sha256,
            message: `حُفظ PDF الأصلي (${formatBytes(saved.sizeBytes)})${
              saved.parsedPages
                ? ` · ${saved.parsedPages.length} صفحة (${saved.textExtractionMethod || 'extracted'})`
                : ''
            }`
          });
          await loadSnapshot();
          onDatabaseChanged();
        } catch (err) {
          if (controller.signal.aborted) break;
          appendBatchLog({
            timestamp: new Date().toISOString(),
            kind: 'book',
            targetId: book.id,
            title: book.title,
            status: 'error',
            message: err instanceof Error ? err.message : 'فشل تنزيل الكتاب'
          });
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setBatchStatusMsg('انقطع الاتصال بالشبكة — توقف الاستيراد مع حفظ نقطة الاستئناف.');
            break;
          }
        }
      }
    };

    const runAudiosForSeriesList = async (targetSeriesList: AudioSeries[]) => {
      for (const series of targetSeriesList) {
        if (controller.signal.aborted) break;
        if (batchLimit > 0 && processed >= batchLimit) break;

        const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
        if (!audit?.verifiedArchiveId) continue;

        const lessonMappings = AUDIO_LESSON_TRACK_FILE_MAP[series.id];
        if (!lessonMappings || series.lessons.some((lesson) => !lessonMappings[lesson.id])) {
          appendBatchLog({
            timestamp: new Date().toISOString(),
            kind: 'audio',
            targetId: series.id,
            title: series.title,
            status: 'error',
            message: 'تم تجاوز السلسلة: لا توجد مطابقة موثقة لكل ملف صوتي مع درسه. لم نحفظ أي تسجيل اعتماداً على ترتيب القائمة.'
          });
          continue;
        }

        setBatchStatusMsg(`جاري جلب فهرس التسجيلات الأصلية لـ ${series.title}...`);
        let tracks: ArchiveAudioTrack[] = [];
        try {
          tracks = await fetchArchiveCombinedAudioTracks(
            audit.verifiedArchiveId,
            audit.secondaryArchiveId,
            controller.signal,
            audit.extraArchiveIds
          );
        } catch (err) {
          if (controller.signal.aborted) break;
          appendBatchLog({
            timestamp: new Date().toISOString(),
            kind: 'audio',
            targetId: series.id,
            title: series.title,
            status: 'error',
            message: err instanceof Error ? err.message : 'تعذر جلب فهرس السلسلة'
          });
          continue;
        }

        for (let idx = 0; idx < series.lessons.length; idx++) {
          if (controller.signal.aborted) break;
          if (batchLimit > 0 && processed >= batchLimit) break;

          const lesson = series.lessons[idx];
          const mappedFileName = lessonMappings[lesson.id];
          const track = tracks.find((candidate) => candidate.name === mappedFileName);
          if (!track) {
            appendBatchLog({
              timestamp: new Date().toISOString(),
              kind: 'audio',
              targetId: makeAudioLessonKey(series.id, lesson.id),
              title: lesson.title,
              status: 'error',
              message: `ملف التسجيل المعتمد «${mappedFileName}» غير موجود في فهرس المصدر؛ تم تجاوز الدرس دون حفظ.`
            });
            continue;
          }

          const lessonKey = makeAudioLessonKey(series.id, lesson.id);
          const existing = await getAudioFromDb(series.id, lesson.id);
          if (controller.signal.aborted) break;
          if (existing?.sourceType === 'imported' && existing.sizeBytes > 1024) {
            if (!cp.audioCompletedKeys.includes(lessonKey)) {
              cp.audioCompletedKeys.push(lessonKey);
              saveImportCheckpoint(cp);
              setCheckpoint({ ...cp });
            }
            continue;
          }

          setBatchStatusMsg(
            `جاري جلب وفحص [${series.title} · ${lesson.id}] (${track.name})${
              batchLimit > 0 ? ` — ${processed + 1}/${batchLimit}` : ` — ملف #${processed + 1}`
            }...`
          );

          try {
            const saved = await importArchiveAudioTrackToDb(
              series,
              lesson,
              track,
              track.archiveItemId || audit.verifiedArchiveId,
              controller.signal
            );
            if (controller.signal.aborted) break;
            processed++;
            if (!cp.audioCompletedKeys.includes(lessonKey)) {
              cp.audioCompletedKeys.push(lessonKey);
            }
            cp.lastAudioKey = lessonKey;
            cp.updatedAt = new Date().toISOString();
            saveImportCheckpoint(cp);
            setCheckpoint({ ...cp });
            appendBatchLog({
              timestamp: new Date().toISOString(),
              kind: 'audio',
              targetId: lessonKey,
              title: `${lesson.title} (${track.name})`,
              status: 'imported',
              sizeBytes: saved.sizeBytes,
              durationSec: saved.verifiedAudioDurationSec,
              sha256: saved.sha256,
              message: `حُفظ وفُحص: ${formatBytes(saved.sizeBytes)}${
                saved.verifiedAudioDurationSec
                  ? ` · ${Math.floor(saved.verifiedAudioDurationSec / 60)} دقيقة`
                  : ''
              }`
            });
            await loadSnapshot();
            onDatabaseChanged();
          } catch (err) {
            if (controller.signal.aborted) break;
            appendBatchLog({
              timestamp: new Date().toISOString(),
              kind: 'audio',
              targetId: lessonKey,
              title: lesson.title,
              status: 'error',
              message: err instanceof Error ? err.message : 'فشل تنزيل أو فحص التسجيل'
            });
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
              setBatchStatusMsg('انقطع الاتصال بالشبكة — توقف الاستيراد مع حفظ نقطة الاستئناف.');
              break;
            }
          }
        }
      }
    };

    try {
      if (batchMode === 'books') {
        await runBooksBatch();
      } else if (batchMode === 'audio-series') {
        const series = seriesList.find((s) => s.id === batchSeriesId);
        if (!series) {
          throw new Error('لم يتم العثور على السلسلة المحددة');
        }
        await runAudiosForSeriesList([series]);
      } else if (batchMode === 'all-audios') {
        await runAudiosForSeriesList(seriesList);
      } else {
        await runBooksBatch();
        if (!controller.signal.aborted && (batchLimit === 0 || processed < batchLimit)) {
          await runAudiosForSeriesList(seriesList);
        }
      }

      if (!controller.signal.aborted) {
        setBatchStatusMsg(
          processed > 0
            ? `اكتملت الدفعة بنجاح: تم التحقق وحفظ ${processed} ملفاً جديداً في القاعدة.`
            : 'لم تُحفظ ملفات جديدة. قد تكون محفوظة مسبقاً، أو تم تجاوز بعض السلاسل لعدم اكتمال المطابقة الموثقة. راجع سجل الدفعة للتفاصيل.'
        );
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setBatchStatusMsg(err instanceof Error ? err.message : 'تعذر إكمال الدفعة');
      }
    } finally {
      if (batchAbortRef.current === controller) {
        setBatchRunning(false);
        batchAbortRef.current = null;
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden File Inputs */}
      <input
        ref={singleBookInputRef}
        type="file"
        accept=".pdf,.txt,.json,.epub,.doc,.docx"
        onChange={handleTargetedBookFileChange}
        className="hidden"
      />
      <input
        ref={singleAudioInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus"
        onChange={handleTargetedAudioFileChange}
        className="hidden"
      />
      <input
        ref={bulkInputRef}
        type="file"
        multiple
        accept=".pdf,.txt,.json,.epub,audio/*,.mp3,.m4a,.wav,.ogg,.opus"
        onChange={handleBulkFilesSelected}
        className="hidden"
      />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
              قاعدة البيانات المحلية والأرشيف الموثق
            </h1>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
              كل كتاب ودرس مخزّن بمعرّف فريد في قاعدة بيانات جهازك لضمان نزول الملف الصحيح تماماً دون أي خلط
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/api/export-project.zip"
            download="fawzan-heritage-encyclopedia-final.zip"
            onClick={() => onNotify('بدأ تنزيل حزمة المشروع النهائية الكاملة (.ZIP)')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-xs font-bold text-[#160309] shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل المشروع كاملاً (.ZIP)</span>
          </a>

          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:bg-[#380B19] shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>
        </div>
      </div>

      {/* Integrity Verification Status Bar */}
      {integrityReport && (
        <div
          className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
            integrityReport.isHealthy
              ? 'bg-[#23060F] border-[#FACC15]/45 text-[#FDF6E9]'
              : 'bg-[#3D0B1A] border-amber-400 text-[#FACC15]'
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span>
              فحص القاعدة التلقائي: {integrityReport.booksCount}/{integrityReport.expectedBooksCount} كتاباً ·{' '}
              {integrityReport.seriesCount} سلسلة ({integrityReport.lessonsCount}/{integrityReport.expectedLessonsCount} درساً) ·{' '}
              {integrityReport.uniqueBookIds && integrityReport.uniqueLessonKeys
                ? 'المعرّفات فريدة 100%'
                : 'يوجد تعارض في المعرفات'}
            </span>
          </div>
          <span className="text-[#FACC15]">
            {integrityReport.isHealthy ? 'جاهزة دون إنترنت' : 'تحتاج إعادة تهيئة'}
          </span>
        </div>
      )}

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15]">
            <BookOpen className="w-4 h-4" />
            <span>قاعدة الكتب</span>
          </div>
          <div className="mt-1.5 font-amiri text-2xl font-bold text-[#FDF6E9] tabular-nums">
            {stats.totalBooks} / {books.length} مخزّن
          </div>
          <div className="text-xs text-[#D6B4BC] mt-0.5 tabular-nums">
            محفوظة بالقاعدة: {stats.importedBooks} ({stats.importedTextBooks} بمتن نصي · {stats.importedPdfs} PDF أصلي)
          </div>
        </div>

        <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15]">
            <Headphones className="w-4 h-4" />
            <span>قاعدة الصوتيات</span>
          </div>
          <div className="mt-1.5 font-amiri text-2xl font-bold text-[#FDF6E9] tabular-nums">
            {stats.totalLessons} / {allLessonsFlat.length} درساً مخزّناً
          </div>
          <div className="text-xs text-[#D6B4BC] mt-0.5 tabular-nums">
            تسجيلات صوتية مستوردة: {stats.importedAudios} درساً
          </div>
        </div>

        <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15]">
            <FileCheck2 className="w-4 h-4" />
            <span>حجم القاعدة المحلية</span>
          </div>
          <div className="mt-1.5 font-amiri text-2xl font-bold text-[#FDF6E9] tabular-nums">
            {stats.totalSizeLabel}
          </div>
          <div className="text-xs text-[#D6B4BC] mt-0.5 tabular-nums">
            {storageEstimate
              ? `سعة المتصفح المتاحة: ${formatBytes(Math.max(0, storageEstimate.quotaBytes - storageEstimate.usageBytes))}`
              : 'تعمل بالكامل بلا إنترنت (IndexedDB)'}
          </div>
        </div>
      </div>

      {/* Resumable Incremental Archive Batch Importer */}
      <div className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/45 p-5 space-y-4 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-amiri text-xl font-bold text-[#FACC15]">
              الاستيراد التدريجي من Archive.org (قابل للاستئناف والانقطاع)
            </h2>
            <p className="text-xs sm:text-sm text-[#E2C7CD] mt-1">
              تنزيل ملف تلو الآخر دون استهلاك الذاكرة، مع فحص SHA-256 والمدة والترويسة ومنع تكرار أو استبدال السجلات الصحيحة
            </p>
          </div>
          <div className="text-[11px] font-bold text-[#FEF08A] bg-[#160309] border border-[#FACC15]/30 px-3 py-1.5 rounded-xl tabular-nums">
            نقطة الاستئناف: {checkpoint.booksCompletedIds.length} كتاب · {checkpoint.audioCompletedKeys.length} صوتية
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          <select
            aria-label="نوع الاستيراد التدريجي"
            value={batchMode}
            disabled={batchRunning}
            onChange={(e) =>
              setBatchMode(
                e.target.value as 'books' | 'audio-series' | 'all-audios' | 'complete-library'
              )
            }
            className="px-3 py-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/35 text-[#FDF6E9] font-bold"
          >
            <option value="books">الكتب الموثقة ({readinessReport.books.verifiedArchiveSourceCount} كتاباً PDF + استخراج نص)</option>
            <option value="audio-series">سلسلة صوتية واحدة (MP3 + فحص المدة)</option>
            <option value="all-audios">جميع السلاسل الصوتية الاثنتي عشرة ({allLessonsFlat.length} درس MP3)</option>
            <option value="complete-library">استيراد المكتبة الكاملة ({readinessReport.books.verifiedArchiveSourceCount} PDF + {allLessonsFlat.length} MP3)</option>
          </select>

          {batchMode === 'audio-series' ? (
            <select
              aria-label="اختيار السلسلة الصوتية للاستيراد"
              value={batchSeriesId}
              disabled={batchRunning}
              onChange={(e) => setBatchSeriesId(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/35 text-[#FDF6E9] font-bold"
            >
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.lessons.length} درساً)
                </option>
              ))}
            </select>
          ) : (
            <div className="px-3 py-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/20 text-[#D6B4BC] flex items-center">
              {batchMode === 'books'
                ? `يجلب ملفات PDF الأصلية الموثقة (${readinessReport.books.verifiedArchiveSourceCount} مصدراً: ${readinessReport.books.bundledTextBooksCount} بنص مستخرج + ${readinessReport.books.scannedPdfOnlyBooksCount} مصوّر) ويتجاوز المحفوظة`
                : batchMode === 'all-audios'
                  ? `يمر على الـ ${seriesList.length} سلسلة كاملة (${allLessonsFlat.length} درساً) دون تكرار`
                  : `يبدأ بالكتب الموثقة (${readinessReport.books.verifiedArchiveSourceCount} PDF) ثم جميع الصوتيات (${allLessonsFlat.length} MP3)`}
            </div>
          )}

          <select
            aria-label="حجم الدفعة"
            value={batchLimit}
            disabled={batchRunning}
            onChange={(e) => setBatchLimit(Number(e.target.value))}
            className="px-3 py-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/35 text-[#FDF6E9] font-bold"
          >
            <option value={3}>دفعة تدريجية: 3 ملفات</option>
            <option value={5}>دفعة تدريجية: 5 ملفات</option>
            <option value={10}>دفعة تدريجية: 10 ملفات</option>
            <option value={25}>دفعة تدريجية: 25 ملفاً</option>
            <option value={0}>كل المتاح (استيراد كامل تدريجي)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!batchRunning ? (
            <button
              onClick={handleRunResumableBatch}
              className="px-4 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
            >
              <PlayCircle className="w-4 h-4" />
              <span>بدء / استئناف الدفعة</span>
            </button>
          ) : (
            <button
              onClick={handlePauseBatchImport}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#160309] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
            >
              <PauseCircle className="w-4 h-4" />
              <span>إيقاف مؤقت مع حفظ النقطة</span>
            </button>
          )}

          <button
            disabled={batchRunning}
            onClick={() => {
              clearImportCheckpoint();
              setCheckpoint(loadImportCheckpoint());
              setBatchLogs([]);
              setBatchStatusMsg('تم تصفير نقطة الاستئناف (الملفات المحفوظة بـ IndexedDB تبقى آمنة).');
            }}
            className="px-3 py-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-xs font-bold text-[#D6B4BC] hover:text-[#FACC15] disabled:opacity-50"
          >
            تصفير سجل الدفعة
          </button>

          {batchStatusMsg && (
            <span className="text-xs font-bold text-[#FEF08A] flex items-center gap-1.5">
              {batchRunning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{batchStatusMsg}</span>
            </span>
          )}
        </div>

        {batchLogs.length > 0 && (
          <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/25 p-3 max-h-44 overflow-y-auto space-y-1.5 text-[11px]">
            {batchLogs.map((entry, idx) => (
              <div
                key={`${entry.targetId}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FACC15]/10 pb-1 last:border-0"
              >
                <span
                  className={
                    entry.status === 'imported'
                      ? 'text-emerald-300 font-bold'
                      : entry.status === 'error'
                        ? 'text-red-400 font-bold'
                        : 'text-[#D6B4BC]'
                  }
                >
                  [{entry.targetId}] {entry.title}: {entry.message}
                </span>
                {entry.sha256 && (
                  <span className="text-[#D6B4BC] tabular-nums" dir="ltr">
                    SHA-256: {entry.sha256.slice(0, 12)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bulk Smart Import Box + Pre-Save Review Queue */}
      <div
        ref={reviewBoxRef}
        className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/40 p-5 space-y-4 shadow-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-amiri text-xl font-bold text-[#FACC15]">
              استيراد ملفات الكتب الكاملة والصوتيات الأصلية
            </h2>
            <p className="text-xs sm:text-sm text-[#E2C7CD] mt-1">
              اختر ملفاتك (PDF / JSON / TXT أو MP3 / M4A) وسيتم مراجعتها ومطابقتها بدقة قبل الحفظ
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowSchemaHelp((v) => !v)}
              className="px-3 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-xs font-bold text-[#FACC15] inline-flex items-center gap-1.5"
            >
              <HelpCircle className="w-4 h-4" />
              <span>صيغة مطابقة الصفحات</span>
            </button>

            <button
              onClick={() => bulkInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm"
            >
              <FolderUp className="w-4 h-4" />
              <span>استيراد ملفات متعددة</span>
            </button>
          </div>
        </div>

        {showSchemaHelp && (
          <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/25 p-4 text-xs text-[#E2C7CD] space-y-2">
            <p className="font-bold text-[#FACC15]">
              كيف تضمن مطابقة الصفحات والفهرس بالطبعات الرقمية؟
            </p>
            <ul className="list-disc pr-5 space-y-1">
              <li>
                <strong>ملفات PDF الرسمية:</strong> تُحفظ وتُعرض وتُنزّل مباشرة كما صدرت من مطابع الشيخ وموقعه.
              </li>
              <li>
                <strong>ملفات TXT المرقمة بالصفحات:</strong> ضع علامة <code dir="ltr">--- صفحة 1 ---</code> قبل نص كل صفحة ليقرأها التطبيق صفحة بصفحة.
              </li>
              <li>
                <strong>ملفات JSON للطبعات الرقمية:</strong> <code dir="ltr">{`{"toc": [{"title": "المقدمة", "page": 1}], "pages": [{"page": 1, "text": "..."}]}`}</code>.
              </li>
              <li>
                <strong>للمطابقة التلقائية السريعة:</strong> سمِّ الملف بمعرّف الكتاب أو الدرس (مثل <code dir="ltr">book-01.pdf</code> أو <code dir="ltr">taw-01.mp3</code>) أو باسم الكتاب، وستراجع الربط قبل الحفظ.
              </li>
            </ul>
          </div>
        )}

        {/* Staging Verification List before Committing Import */}
        {pendingImports.length > 0 && (
          <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/45 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#FACC15]/20">
              <span className="text-xs sm:text-sm font-bold text-[#FACC15]">
                مراجعة الملفات قبل الحفظ ({pendingImports.length} ملف) — تحقّق لمنع أي خلط:
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPendingImports([])}
                  className="px-3 py-1.5 rounded-lg bg-[#270710] border border-[#FACC15]/25 text-xs font-bold text-[#D6B4BC]"
                >
                  إلغاء الكل
                </button>
                <button
                  onClick={handleCommitBulkImport}
                  className="px-4 py-1.5 rounded-lg bg-[#FACC15] text-[#160309] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>تأكيد وحفظ في القاعدة</span>
                </button>
              </div>
            </div>

            {duplicateTargets.size > 0 && (
              <div className="p-2.5 rounded-xl bg-[#3D0B1A] border border-amber-400 text-xs font-bold text-[#FACC15] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>تنبيه: يوجد أكثر من ملف مربوط بنفس الكتاب أو الدرس. اختر هدفاً فريداً لكل ملف.</span>
              </div>
            )}

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {pendingImports.map((item) => {
                const isDuplicate = item.targetId !== '' && duplicateTargets.has(item.targetId);
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl bg-[#23060F] border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      item.errorMessage
                        ? 'border-red-500'
                        : isDuplicate
                          ? 'border-amber-400'
                          : 'border-[#FACC15]/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#FDF6E9] truncate" dir="ltr">
                        {item.file.name} ({formatBytes(item.file.size)})
                      </div>
                      <div className="text-[11px] text-[#FACC15] flex flex-wrap gap-2 mt-0.5">
                        <span>{item.kind === 'book' ? 'كتاب' : 'درس صوتي'}</span>
                        <span className="opacity-80" dir="ltr">
                          {item.mimeType}
                        </span>
                        {item.parsedPagesCount ? (
                          <span>· {item.parsedPagesCount} صفحة جاهزة</span>
                        ) : null}
                        {item.tocCount ? <span>· {item.tocCount} عنصر فهرس</span> : null}
                      </div>
                      {item.errorMessage && (
                        <div className="text-[11px] font-bold text-red-400 mt-1">
                          خطأ: {item.errorMessage}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={item.targetId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPendingImports((prev) =>
                            prev.map((p) => (p.id === item.id ? { ...p, targetId: val } : p))
                          );
                        }}
                        className="w-full sm:w-64 px-2.5 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/35 text-xs text-[#FDF6E9] focus:outline-none"
                      >
                        <option value="">-- اختر المقابل الدقيق في القاعدة --</option>
                        {item.kind === 'book'
                          ? books.map((b) => (
                              <option key={b.id} value={b.id}>
                                [{b.id}] {b.title}
                              </option>
                            ))
                          : allLessonsFlat.map(({ series, lesson, key }) => (
                              <option key={key} value={key}>
                                [{lesson.id}] {series.title} — {lesson.title}
                              </option>
                            ))}
                      </select>

                      <button
                        onClick={() =>
                          setPendingImports((prev) => prev.filter((p) => p.id !== item.id))
                        }
                        aria-label="إزالة الملف من المراجعة"
                        className="p-2 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-[#D6B4BC] hover:text-[#FACC15]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Tabs + Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('books')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'books'
                  ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                  : 'bg-[#270710] text-[#E2C7CD] border-[#FACC15]/25'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>سجلات الكتب ({books.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('audios')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'audios'
                  ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                  : 'bg-[#270710] text-[#E2C7CD] border-[#FACC15]/25'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span>سجلات الصوتيات ({allLessonsFlat.length} درساً)</span>
            </button>

            <button
              onClick={() => setActiveTab('audit')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'audit'
                  ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                  : 'bg-[#270710] text-[#E2C7CD] border-[#FACC15]/25'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>تقرير المصادر والمحتوى</span>
            </button>
          </div>

          <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#250610] border border-[#FACC15]/30 focus-within:border-[#FACC15]">
            <Search className="w-4 h-4 text-[#FACC15] shrink-0" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="ابحث بالاسم أو المعرّف (مثل book-01)..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Books / Audios Lists */}
      {isLoading ? (
        <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/20 p-8 text-center text-sm text-[#D6B4BC]">
          جاري تحميل فهرس قاعدة البيانات المحلية...
        </div>
      ) : activeTab === 'books' ? (
        <div className="space-y-2.5">
          {filteredBooks.map((book) => {
            const rec = bookRecords.get(book.id);
            const isImported = rec?.sourceType === 'imported';
            const srcAudit = BOOK_SOURCE_AUDIT[book.id];
            return (
              <div
                key={book.id}
                className={`rounded-2xl bg-[#23060F] border p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                  isImported ? 'border-[#FACC15]/70' : 'border-[#FACC15]/20'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span
                      className="px-2 py-0.5 rounded-md bg-[#160309] border border-[#FACC15]/30 text-[#FACC15] tabular-nums"
                      dir="ltr"
                    >
                      {book.id}
                    </span>
                    <span className="text-[#D6B4BC]">{book.category}</span>
                    {isImported ? (
                      isImportedPdfRecord(rec) ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#3D0B1A] border border-[#FACC15] text-[#FACC15]">
                          PDF أصلي كامل ({formatBytes(rec.sizeBytes)})
                          {rec.parsedPages ? ` · ${rec.parsedPages.length} صفحة` : ''}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-[#270710] border border-[#FACC15]/60 text-[#FEF08A]">
                          متن كامل مستخرج ({rec.parsedPages?.length || 0} صفحة · {formatBytes(rec.sizeBytes)})
                        </span>
                      )
                    ) : (
                      <span className="text-[#D6B4BC]/80">
                        سجل تعريفي فقط (غير مكتمل النص · {book.pages} صفحة مطبوعة)
                      </span>
                    )}
                    {rec?.sha256 && (
                      <span className="text-[10px] text-[#D6B4BC] tabular-nums" dir="ltr">
                        SHA256:{rec.sha256.slice(0, 8)}
                      </span>
                    )}
                    {srcAudit?.verifiedArchiveId ? (
                      <a
                        href={`https://archive.org/details/${srcAudit.verifiedArchiveId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#160309] border border-[#FACC15]/30 text-[#FEF08A] hover:border-[#FACC15]"
                      >
                        <span>مصدر أرشيفي موثق</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-[#160309] border border-[#FACC15]/15 text-[#D6B4BC]">
                        يحتاج توفير مصدره الكامل
                      </span>
                    )}
                  </div>
                  <h3 className="font-amiri text-lg font-bold text-[#FDF6E9]">{book.title}</h3>
                  {rec && (
                    <p className="text-[11px] text-[#D6B4BC] truncate" dir="ltr">
                      {rec.fileName}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {srcAudit?.verifiedArchiveId && (
                    <button
                      disabled={importingBookId === book.id}
                      onClick={() => handleImportRemoteBookPdf(book)}
                      className="px-3 py-2 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-[#FACC15]/45 text-[#FEF08A] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {importingBookId === book.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudDownload className="w-3.5 h-3.5" />
                      )}
                      <span>{importingBookId === book.id ? 'جاري الجلب...' : 'جلب PDF من الأرشيف'}</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleTargetedBookClick(book)}
                    className="px-3 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isImported ? 'تحديث الملف' : 'استيراد لهذا الكتاب'}</span>
                  </button>

                  <button
                    onClick={async () => {
                      const res = await downloadBookDocument(book);
                      onNotify(`تم تنزيل: ${res.fileName}`);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#160309] hover:bg-[#380B19] border border-[#FACC15]/35 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل من القاعدة</span>
                  </button>

                  {isImported && (
                    <button
                      onClick={async () => {
                        await resetBookInDbToSeeded(book);
                        await loadSnapshot();
                        onDatabaseChanged();
                        onNotify(`تمت استعادة البيانات الأساسية لـ ${book.title}`);
                      }}
                      title="استعادة النسخة الأساسية"
                      className="p-2 rounded-xl bg-[#160309] border border-[#FACC15]/25 text-[#D6B4BC] hover:text-[#FACC15]"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'audios' ? (
        <div className="space-y-4">
          {/* Fast series selector so displaying 912 lessons stays responsive */}
          {!searchText.trim() && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {seriesList.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedAudioSeriesId(s.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                    selectedAudioSeriesId === s.id
                      ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                      : 'bg-[#23060F] text-[#E2C7CD] border-[#FACC15]/25'
                  }`}
                >
                  {s.title} ({s.lessons.length})
                </button>
              ))}
            </div>
          )}

          {(searchText.trim()
            ? filteredSeries
            : filteredSeries.filter((s) => s.id === selectedAudioSeriesId)
          ).map((series) => (
            <div
              key={series.id}
              className="rounded-3xl bg-[#23060F] border border-[#FACC15]/25 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#FACC15]/15">
                <div>
                  <span className="text-xs font-bold text-[#FACC15]">{series.category}</span>
                  <h3 className="font-amiri text-xl font-bold text-[#FDF6E9]">{series.title}</h3>
                </div>
                <span className="text-xs text-[#D6B4BC] tabular-nums">
                  {series.lessons.length} دروس مفهرسة
                </span>
              </div>

              <div className="space-y-2 max-h-[34rem] overflow-y-auto pr-1">
                {series.lessons.map((lesson) => {
                  const key = makeAudioLessonKey(series.id, lesson.id);
                  const rec = audioRecords.get(key);
                  const isImported = rec?.sourceType === 'imported';
                  return (
                    <div
                      key={lesson.id}
                      className={`p-3 rounded-2xl bg-[#160309] border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        isImported ? 'border-[#FACC15]/70' : 'border-[#FACC15]/15'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="px-1.5 py-0.5 rounded bg-[#270710] text-[#FACC15] font-bold" dir="ltr">
                            {lesson.id}
                          </span>
                          <span className="text-[#D6B4BC] tabular-nums">{lesson.duration}</span>
                          {isImported ? (
                            <span className="text-[#FACC15] font-bold">
                              صوت مستورد ({formatBytes(rec.sizeBytes)})
                            </span>
                          ) : (
                            <span className="text-[#D6B4BC]/75">تفريغ أساسي</span>
                          )}
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-[#FDF6E9] mt-1">
                          {lesson.title}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleOpenRemoteAudioPicker(series, lesson)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-[#FACC15]/40 text-[#FEF08A] text-xs font-bold inline-flex items-center gap-1"
                        >
                          <CloudDownload className="w-3.5 h-3.5" />
                          <span>جلب من الأرشيف</span>
                        </button>

                        <button
                          onClick={() => handleTargetedAudioClick(series, lesson)}
                          className="px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isImported ? 'تحديث الصوت' : 'استيراد MP3 / M4A'}</span>
                        </button>

                        <button
                          onClick={async () => {
                            const res = await downloadAudioLessonPackage(series, lesson);
                            onNotify(`تم تنزيل: ${res.fileName}`);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-[#FACC15]/30 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>تنزيل</span>
                        </button>

                        {isImported && (
                          <button
                            onClick={async () => {
                              await resetAudioInDbToSeeded(series, lesson);
                              await loadSnapshot();
                              onDatabaseChanged();
                              onNotify(`تمت استعادة البيانات الأساسية للدرس`);
                            }}
                            title="استعادة النسخة الأساسية"
                            className="p-1.5 rounded-xl bg-[#270710] border border-[#FACC15]/25 text-[#D6B4BC] hover:text-[#FACC15]"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Remote Verified Archive Audio Picker Modal */}
      {remoteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-3xl bg-[#22050E] border border-[#FACC15]/45 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-[#FACC15]/20 flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-[#FACC15]" dir="ltr">
                  Archive.org / {remoteTarget.archiveId} · {remoteTarget.series.id}::{remoteTarget.lesson.id}
                </span>
                <h3 className="font-amiri text-lg sm:text-xl font-bold text-[#FDF6E9] mt-0.5">
                  استيراد تسجيل حقيقي: {remoteTarget.lesson.title}
                </h3>
              </div>
              <button
                onClick={() => setRemoteTarget(null)}
                aria-label="إغلاق نافذة الأرشيف"
                className="p-2 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-[#FACC15]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2">
              {remoteLoading && (
                <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#FACC15]">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>جاري جلب قائمة التسجيلات الأصلية من Archive.org...</span>
                </div>
              )}

              {remoteError && (
                <div className="p-4 rounded-2xl bg-[#3D0B1A] border border-red-400/60 text-xs sm:text-sm text-[#FDF6E9]">
                  {remoteError}
                </div>
              )}

              {!remoteLoading && !remoteError && remoteTracks.length > 20 && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/25 mb-1">
                  <Search className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                  <input
                    type="text"
                    value={remoteTrackFilter}
                    onChange={(e) => setRemoteTrackFilter(e.target.value)}
                    placeholder={`ابحث ضمن ${remoteTracks.length} ملفاً صوتياً بالرقم أو الاسم...`}
                    className="w-full bg-transparent text-xs text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none"
                  />
                </div>
              )}

              {!remoteLoading &&
                !remoteError &&
                remoteTracks
                  .filter((t) =>
                    !remoteTrackFilter.trim()
                      ? true
                      : t.name.toLowerCase().includes(remoteTrackFilter.trim().toLowerCase())
                  )
                  .slice(0, 150)
                  .map((track) => {
                  const isBusy = importingTrackName === track.name;
                  return (
                    <div
                      key={track.name}
                      className="p-3 rounded-2xl bg-[#160309] border border-[#FACC15]/20 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#FDF6E9] truncate" dir="ltr">
                          {track.name}
                        </div>
                        <div className="text-[11px] text-[#D6B4BC] mt-0.5 tabular-nums">
                          {formatBytes(track.sizeBytes)}
                          {track.durationSec
                            ? ` · المدة: ${Math.floor(track.durationSec / 60)} دقيقة`
                            : ''}
                        </div>
                      </div>
                      <button
                        disabled={Boolean(importingTrackName)}
                        onClick={() => handleImportRemoteTrack(track)}
                        className="px-3 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] disabled:opacity-50 text-[#160309] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CloudDownload className="w-3.5 h-3.5" />
                        )}
                        <span>{isBusy ? 'جاري الحفظ...' : 'حفظ في القاعدة'}</span>
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Sources & Content Readiness Report Tab */}
      {!isLoading && activeTab === 'audit' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-[#23060F] border border-[#FACC15]/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#FACC15]">
                  التقرير العلمي والفني لجاهزية المحتوى والمصادر
                </h2>
                <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
                  حصر دقيق لما هو متاح فعلياً وما هو سجل تعريفي فقط وما يحتاج توفير مصادره الكاملة
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/api/export-project.zip"
                  download="fawzan-heritage-encyclopedia-final.zip"
                  onClick={() => onNotify('بدأ تنزيل حزمة المشروع النهائية الكاملة (.ZIP)')}
                  className="px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/45 hover:bg-[#380B19] text-[#FACC15] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>تنزيل حزمة المشروع (.ZIP)</span>
                </a>
                <button
                  onClick={async () => {
                    try {
                      await downloadJsonReport(
                        {
                          report: readinessReport,
                          booksAudit: books.map((b) => ({
                            ...b,
                            importedInDb: bookRecords.get(b.id)?.sourceType === 'imported',
                            audit: BOOK_SOURCE_AUDIT[b.id]
                          })),
                          audioSeriesAudit: seriesList.map((s) => ({
                            seriesId: s.id,
                            title: s.title,
                            catalogedSlots: s.lessons.length,
                            audit: AUDIO_SERIES_SOURCE_AUDIT[s.id]
                          }))
                        },
                        'تقرير_جاهزية_محتوى_تراث_الفوزان.json'
                      );
                      onNotify('تم حفظ تقرير الجرد والمصادر بصيغة JSON');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'تعذر حفظ تقرير الجرد');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير التقرير JSON</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/25 p-3.5">
                <div className="text-[#FACC15] font-bold">الكتب الموثقة (إجمالي الصفحات)</div>
                <div className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1 tabular-nums">
                  {readinessReport.books.totalCataloged} كتاباً · {readinessReport.books.totalVolumesCount} مجلداً ({readinessReport.books.totalNominalPages.toLocaleString('en-US')} ص)
                </div>
                <div className="text-[#D6B4BC] mt-0.5 tabular-nums">
                  سجلات محفوظة بالقاعدة: {readinessReport.books.importedInLocalDbCount}
                </div>
              </div>

              <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/25 p-3.5">
                <div className="text-[#FACC15] font-bold">تفصيل النصوص والمصوّر والاستبعاد</div>
                <div className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1 tabular-nums">
                  {readinessReport.books.verifiedArchiveSourceCount} كتاباً موثقاً بالكامل
                </div>
                <div className="text-[#D6B4BC] mt-0.5 tabular-nums">
                  {readinessReport.books.bundledTextBooksCount} بنص مستخرج ({readinessReport.books.bundledTextVolumesCount} مجلداً) +{' '}
                  {readinessReport.books.scannedPdfOnlyBooksCount} PDF مصوّر (استُبعد {readinessReport.books.excludedUnverifiedCount} لغياب ملف موثق)
                </div>
              </div>

              <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/25 p-3.5">
                <div className="text-[#FACC15] font-bold">السلاسل الصوتية (12 سلسلة)</div>
                <div className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1 tabular-nums">
                  {readinessReport.audios.totalRequiredLessonsCount} درساً مطلوباً
                </div>
                <div className="text-[#D6B4BC] mt-0.5">
                  خانات مفهرسة حالياً بالتطبيق: {readinessReport.audios.catalogedLessonSlotsCount} خانة
                </div>
              </div>

              <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/25 p-3.5">
                <div className="text-[#FACC15] font-bold">المتاح على Archive.org صوتياً</div>
                <div className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1 tabular-nums">
                  {readinessReport.audios.verifiedArchiveAvailableCount} تسجيلاً موثقاً
                </div>
                <div className="text-[#D6B4BC] mt-0.5">
                  مستورد بقاعدة جهازك: {readinessReport.audios.importedInLocalDbCount} درساً
                </div>
              </div>
            </div>
          </div>

          {/* 12 Audio Series Audit Table */}
          <div className="rounded-3xl bg-[#23060F] border border-[#FACC15]/30 p-5 space-y-3">
            <h3 className="font-amiri text-lg font-bold text-[#FACC15]">
              جرد السلاسل الصوتية الاثنتي عشرة (المطلوب مقابل المتاح في المصادر الموثقة)
            </h3>
            <div className="space-y-2">
              {seriesList.map((series) => {
                const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
                const req = audit?.requiredLessonsCount ?? series.lessonsCount;
                const avail = audit?.verifiedArchiveFileCount ?? 0;
                const gap = Math.max(0, req - avail);
                return (
                  <div
                    key={series.id}
                    className="p-3.5 rounded-2xl bg-[#160309] border border-[#FACC15]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-[#FDF6E9] text-sm">{series.title}</div>
                      <div className="text-[#D6B4BC]">
                        المصدر الموثق:{' '}
                        <span className="text-[#FACC15]" dir="ltr">
                          {audit?.verifiedArchiveId}
                        </span>{' '}
                        · خانات مفهرسة محلياً: {series.lessons.length}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 tabular-nums font-bold">
                      <span className="px-2 py-1 rounded-lg bg-[#270710] text-[#FDF6E9]">
                        المطلوب: {req}
                      </span>
                      <span className="px-2 py-1 rounded-lg bg-[#270710] text-[#FACC15]">
                        متاح بالأرشيف: {avail}
                      </span>
                      <span
                        className={`px-2 py-1 rounded-lg ${
                          gap === 0 ? 'bg-emerald-950 text-emerald-300' : 'bg-[#3D0B1A] text-amber-300'
                        }`}
                      >
                        {gap === 0 ? 'مكتمل المصدر' : `يحتاج استكمال: ${gap}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Verified Books Audit Filter & List */}
          <div className="rounded-3xl bg-[#23060F] border border-[#FACC15]/30 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-amiri text-lg font-bold text-[#FACC15]">
                حصر الكتب الموثقة ({books.length} كتاباً) والمواد المستبعدة ({EXCLUDED_UNVERIFIED_BOOKS.length})
              </h3>
              <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                {(
                  [
                    ['all', `الكل الموثق (${books.length})`],
                    ['verified', `مصدر موثق (${readinessReport.books.verifiedArchiveSourceCount})`],
                    ['imported', `مستورد بالقاعدة (${readinessReport.books.importedInLocalDbCount})`],
                    ['missing', `مستبعدة لعدم التوثيق (${EXCLUDED_UNVERIFIED_BOOKS.length})`]
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setAuditBookFilter(key)}
                    className={`px-2.5 py-1.5 rounded-lg border ${
                      auditBookFilter === key
                        ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                        : 'bg-[#160309] text-[#E2C7CD] border-[#FACC15]/25'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {auditBookFilter === 'missing'
                ? EXCLUDED_UNVERIFIED_BOOKS.map((ex) => {
                    const exAudit = EXCLUDED_BOOK_SOURCE_AUDIT[ex.id];
                    return (
                      <div
                        key={ex.id}
                        className="p-3 rounded-xl bg-[#160309] border border-[#FACC15]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#FDF6E9]">
                            <span className="text-[#FACC15] ml-1.5" dir="ltr">
                              [{ex.id}]
                            </span>
                            {ex.title}
                          </div>
                          <div className="text-[#D6B4BC] mt-0.5">
                            سبب الاستبعاد من المكتبة الظاهرة: {ex.reason} ({exAudit?.recommendedOrigin})
                          </div>
                        </div>
                        <span className="px-2 py-1 rounded-lg bg-[#270710] text-amber-200 font-bold shrink-0">
                          مستبعد من الفهرس
                        </span>
                      </div>
                    );
                  })
                : books
                    .filter((b) => {
                      const audit = BOOK_SOURCE_AUDIT[b.id];
                      const isImp = bookRecords.get(b.id)?.sourceType === 'imported';
                      if (auditBookFilter === 'verified') return audit?.sourceStatus === 'archive_pdf_verified';
                      if (auditBookFilter === 'imported') return isImp;
                      return true;
                    })
                    .map((book) => {
                      const audit = BOOK_SOURCE_AUDIT[book.id];
                      const rec = bookRecords.get(book.id);
                      const isImp = rec?.sourceType === 'imported';
                      return (
                        <div
                          key={book.id}
                          className="p-3 rounded-xl bg-[#160309] border border-[#FACC15]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#FDF6E9]">
                              <span className="text-[#FACC15] ml-1.5" dir="ltr">
                                [{book.id}]
                              </span>
                              {book.title} ({book.volumes} · {book.pages} ص)
                            </div>
                            <div className="text-[#D6B4BC] mt-0.5">
                              {audit?.recommendedOrigin} — {audit?.notes}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isImp ? (
                              <span className="px-2 py-1 rounded-lg bg-emerald-950 text-emerald-300 font-bold">
                                مستورد بالقاعدة
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded-lg bg-[#270710] text-[#D6B4BC] font-bold">
                                بطاقة فقط
                              </span>
                            )}
                            {audit?.verifiedArchiveId && (
                              <a
                                href={`https://archive.org/details/${audit.verifiedArchiveId}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded-lg bg-[#270710] border border-[#FACC15]/35 text-[#FACC15] font-bold inline-flex items-center gap-1"
                              >
                                <span>فتح الأرشيف</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
