import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Columns2,
  Copy,
  Database,
  Download,
  FileText,
  List,
  Loader2,
  Moon,
  NotebookPen,
  Search,
  Share2,
  Square,
  Sun,
  Trash2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import {
  BookBookmarkItem,
  BookItem,
  DownloadProgressState,
  LocalBookRecord,
  ReaderProgressItem
} from '../types/heritage';
import { downloadBookDocument } from '../utils/download';
import {
  cleanPdfArabic,
  formatBytes,
  getBookVolumeFromDb,
  makeBookVolumeKey
} from '../utils/localArchiveDb';
import { importArchiveVolumeToDb, isImportedPdfRecord } from '../utils/remoteArchiveImport';

export interface BookReaderModalProps {
  book: BookItem | null;
  initialVolume?: number;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (book: BookItem) => void;
  onAddExcerptToNotebook: (book: BookItem, customNote?: string) => void;
  onOpenDatabase?: () => void;
  onDatabaseChanged?: () => void;
  onCopy: (text: string) => void;
  onNotify: (msg: string) => void;
}

const READER_PROGRESS_KEY = 'fawzan_reader_progress_v1';
const READER_BOOKMARKS_KEY = 'fawzan_reader_bookmarks_v1';
const READER_THEME_KEY = 'fawzan_reader_theme_v1';
const READER_ZOOM_KEY = 'fawzan_reader_zoom_v1';

let readerPdfWorkerReady = false;

function loadProgressRecord(): Record<string, ReaderProgressItem> {
  try {
    const raw = localStorage.getItem(READER_PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ReaderProgressItem>) : {};
  } catch {
    return {};
  }
}

function saveProgressRecord(bookId: string, volumeNumber: number, pageNumber: number, pageIdx: number) {
  try {
    const map = loadProgressRecord();
    const item: ReaderProgressItem = {
      bookId,
      volumeNumber,
      pageNumber,
      pageIdx,
      updatedAt: new Date().toISOString()
    };
    map[bookId] = item;
    map[`${bookId}::v${volumeNumber}`] = item;
    localStorage.setItem(READER_PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function loadAllBookmarks(): BookBookmarkItem[] {
  try {
    const raw = localStorage.getItem(READER_BOOKMARKS_KEY);
    return raw ? (JSON.parse(raw) as BookBookmarkItem[]) : [];
  } catch {
    return [];
  }
}

function persistBookmarks(items: BookBookmarkItem[]) {
  try {
    localStorage.setItem(READER_BOOKMARKS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({
  book,
  initialVolume = 1,
  isSaved,
  onClose,
  onToggleSave,
  onAddExcerptToNotebook,
  onOpenDatabase,
  onDatabaseChanged,
  onCopy,
  onNotify
}) => {
  const [activeVolume, setActiveVolume] = useState<number>(initialVolume);
  const [dbRecord, setDbRecord] = useState<LocalBookRecord | null>(null);
  const [hasPdfBlob, setHasPdfBlob] = useState(false);
  const [readerMode, setReaderMode] = useState<'text' | 'pdf'>('text');

  // Reader appearance & layout states
  const [readerTheme, setReaderTheme] = useState<'night' | 'day'>(() => {
    try {
      const saved = localStorage.getItem(READER_THEME_KEY);
      return saved === 'day' ? 'day' : 'night';
    } catch {
      return 'night';
    }
  });
  const [zoom, setZoom] = useState<number>(() => {
    try {
      const z = Number(localStorage.getItem(READER_ZOOM_KEY));
      return Number.isFinite(z) && z >= 0.75 && z <= 1.8 ? z : 1;
    } catch {
      return 1;
    }
  });
  const [spreadMode, setSpreadMode] = useState<'single' | 'double'>('single');

  // Navigation & panels
  const [pageIdx, setPageIdx] = useState(0);
  const [pdfPageNum, setPdfPageNum] = useState(1);
  const [pdfTotalPages, setPdfTotalPages] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfRenderError, setPdfRenderError] = useState<string | null>(null);
  const [jumpInput, setJumpInput] = useState('');
  const [showToc, setShowToc] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [inBookSearch, setInBookSearch] = useState('');

  // Bookmarks & selection state
  const [bookmarks, setBookmarks] = useState<BookBookmarkItem[]>(loadAllBookmarks);
  const [selectedText, setSelectedText] = useState('');

  // Direct download progress inside reader
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgressState | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);

  // PDF Canvas & TextLayer refs
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const pdfLoadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const selectableContainerRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const cleanupPdfResources = useCallback(() => {
    if (pdfDocRef.current) {
      void pdfDocRef.current.cleanup();
      pdfDocRef.current = null;
    }
    if (pdfLoadingTaskRef.current) {
      void pdfLoadingTaskRef.current.destroy();
      pdfLoadingTaskRef.current = null;
    }
  }, []);

  // Sync active volume when opening a new book or explicit volume
  useEffect(() => {
    if (!book) return;
    const validMax = book.volumesList.length || 1;
    const targetVol = initialVolume >= 1 && initialVolume <= validMax ? initialVolume : 1;
    setActiveVolume(targetVol);
  }, [book, initialVolume]);

  const activeVolumeMeta = useMemo(() => {
    if (!book) return null;
    return (
      book.volumesList.find((v) => v.volumeNumber === activeVolume) ||
      book.volumesList[0] ||
      null
    );
  }, [book, activeVolume]);

  // Load volume record from IndexedDB & restore last read page
  useEffect(() => {
    let cancelled = false;
    setDbRecord(null);
    setHasPdfBlob(false);
    setPdfTotalPages(0);
    setPdfRenderError(null);
    setShowToc(false);
    setShowBookmarks(false);
    setShowSearch(false);
    setSelectedText('');
    setDownloadProgress(null);

    cleanupPdfResources();

    if (!book) return;

    const progressMap = loadProgressRecord();
    const savedProgress =
      progressMap[`${book.id}::v${activeVolume}`] ||
      (progressMap[book.id]?.volumeNumber === activeVolume ? progressMap[book.id] : undefined);

    getBookVolumeFromDb(book.id, activeVolume)
      .then((rec) => {
        if (cancelled) return;
        setDbRecord(rec);
        const isPdf = isImportedPdfRecord(rec);
        setHasPdfBlob(isPdf);
        const hasPages = Boolean(rec?.parsedPages && rec.parsedPages.length > 0);
        if (isPdf && !hasPages) {
          setReaderMode('pdf');
        } else {
          setReaderMode('text');
        }
        if (savedProgress) {
          const maxIdx = Math.max(0, (rec?.parsedPages?.length || 1) - 1);
          setPageIdx(Math.max(0, Math.min(maxIdx, savedProgress.pageIdx || 0)));
          setPdfPageNum(Math.max(1, savedProgress.pageNumber || 1));
        } else {
          setPageIdx(0);
          setPdfPageNum(1);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPageIdx(0);
          setPdfPageNum(1);
        }
      });

    return () => {
      cancelled = true;
      if (downloadAbortRef.current) {
        downloadAbortRef.current.abort();
        downloadAbortRef.current = null;
      }
      cleanupPdfResources();
    };
  }, [book, activeVolume, cleanupPdfResources]);

  // Load pdfjs document when readerMode === 'pdf' and dbRecord has PDF blob
  useEffect(() => {
    let cancelled = false;
    if (readerMode !== 'pdf' || !hasPdfBlob || !dbRecord) return;

    setPdfLoading(true);
    setPdfRenderError(null);
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        if (!readerPdfWorkerReady) {
          pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            'pdfjs-dist/build/pdf.worker.min.mjs',
            import.meta.url
          ).toString();
          readerPdfWorkerReady = true;
        }
        const rawBytes = new Uint8Array(await dbRecord.blob.arrayBuffer());
        const loadingTask = pdfjs.getDocument({ data: rawBytes.slice() });
        const doc = await loadingTask.promise;
        if (cancelled) {
          await doc.cleanup();
          await loadingTask.destroy();
          return;
        }
        cleanupPdfResources();
        pdfLoadingTaskRef.current = loadingTask;
        pdfDocRef.current = doc;
        setPdfTotalPages(doc.numPages);
        setPdfPageNum((curr) => Math.max(1, Math.min(doc.numPages, curr)));
      } catch {
        if (!cancelled) {
          onNotify('تعذر فتح ملف PDF بالعارض الداخلي');
        }
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [readerMode, hasPdfBlob, dbRecord, onNotify, cleanupPdfResources]);

  // Render active PDF page onto Canvas + Native TextLayer when book.hasTextLayer is true
  useEffect(() => {
    let cancelled = false;
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (readerMode !== 'pdf' || !doc || !canvas || pdfTotalPages === 0 || !book) return;

    let renderTask: ReturnType<Awaited<ReturnType<typeof doc.getPage>>['render']> | null = null;

    setPdfRenderError(null);
    (async () => {
      try {
        const page = await doc.getPage(pdfPageNum);
        if (cancelled) return;

        const baseScale = zoom * 1.15;
        const viewport = page.getViewport({ scale: baseScale });
        // Keep mobile canvas memory bounded; high-DPI full-page canvases can
        // exhaust WebView memory and appear as a black page on mid-range phones.
        const outputScale = Math.min(
          window.devicePixelRatio || 1,
          window.innerWidth < 768 ? 1.25 : 2
        );

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('تعذر إنشاء مساحة رسم PDF');

        ctx.save();
        try {
          ctx.scale(outputScale, outputScale);
          renderTask = page.render({ canvas, canvasContext: ctx, viewport });
          await renderTask.promise;
        } finally {
          ctx.restore();
        }

        if (cancelled) return;

        // Populate transparent selectable spans ONLY if this edition has a real text layer
        const layerEl = textLayerRef.current;
        if (layerEl) {
          layerEl.innerHTML = '';
          layerEl.style.width = `${Math.floor(viewport.width)}px`;
          layerEl.style.height = `${Math.floor(viewport.height)}px`;

          if (book.hasTextLayer) {
            const pdfjs = await import('pdfjs-dist');
            const textContent = await page.getTextContent();
            if (cancelled) return;

            for (const item of textContent.items) {
              if (!('str' in item) || !item.str.trim()) continue;
              const tx = pdfjs.Util.transform(viewport.transform, item.transform);
              const fontHeight = Math.hypot(tx[2], tx[3]) || 12;
              const span = document.createElement('span');
              span.textContent = cleanPdfArabic(item.str) || item.str;
              span.dir = 'rtl';
              span.style.left = `${tx[4]}px`;
              span.style.top = `${tx[5] - fontHeight}px`;
              span.style.fontSize = `${fontHeight}px`;
              span.style.fontFamily = 'Amiri, Cairo, sans-serif';
              layerEl.appendChild(span);
            }
          }
        }
      } catch (err) {
        // Navigation cancels the previous page render intentionally.
        if (!cancelled) {
          setPdfRenderError(
            err instanceof Error ? err.message : 'تعذر عرض صفحة PDF'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [readerMode, pdfPageNum, pdfTotalPages, zoom, book]);

  // Text pages & current displayed page metadata
  const pages = dbRecord?.parsedPages;
  const hasParsedPages = Boolean(pages && pages.length > 0);
  const clampedIdx = hasParsedPages ? Math.max(0, Math.min(pages!.length - 1, pageIdx)) : 0;
  const currentPageObj = hasParsedPages ? pages![clampedIdx] : null;
  const secondPageObj =
    hasParsedPages && spreadMode === 'double' && clampedIdx + 1 < pages!.length
      ? pages![clampedIdx + 1]
      : null;

  const activeDisplayPageNumber =
    readerMode === 'pdf'
      ? pdfPageNum
      : currentPageObj?.page || 1;

  // Save reading progress persistently whenever active page changes
  useEffect(() => {
    if (!book) return;
    if (readerMode === 'text' && currentPageObj) {
      saveProgressRecord(book.id, activeVolume, currentPageObj.page, clampedIdx);
    } else if (readerMode === 'pdf' && pdfTotalPages > 0) {
      saveProgressRecord(book.id, activeVolume, pdfPageNum, pdfPageNum - 1);
    }
  }, [book, activeVolume, readerMode, currentPageObj, clampedIdx, pdfPageNum, pdfTotalPages]);

  const stepAmount = readerMode === 'text' && spreadMode === 'double' ? 2 : 1;

  const goToNextPage = useCallback(() => {
    if (readerMode === 'pdf') {
      setPdfPageNum((p) => (pdfTotalPages > 0 ? Math.min(pdfTotalPages, p + 1) : p));
    } else if (pages && pages.length > 0) {
      setPageIdx((idx) => Math.min(pages.length - 1, idx + stepAmount));
    }
    setSelectedText('');
  }, [readerMode, pdfTotalPages, pages, stepAmount]);

  const goToPrevPage = useCallback(() => {
    if (readerMode === 'pdf') {
      setPdfPageNum((p) => Math.max(1, p - 1));
    } else if (pages && pages.length > 0) {
      setPageIdx((idx) => Math.max(0, idx - stepAmount));
    }
    setSelectedText('');
  }, [readerMode, pages, stepAmount]);

  // RTL Keyboard Navigation: ArrowLeft = Next page, ArrowRight = Previous page
  useEffect(() => {
    if (!book) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToNextPage();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPrevPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [book, onClose, goToNextPage, goToPrevPage]);

  // Capture user text selection strictly inside reader selectable area
  useEffect(() => {
    if (!book || !book.hasTextLayer) return;
    const captureSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      const txt = sel.toString().trim();
      if (!txt) return;
      const container = selectableContainerRef.current;
      const anchor = sel.anchorNode;
      if (container && anchor && container.contains(anchor)) {
        setSelectedText(txt);
      }
    };
    document.addEventListener('mouseup', captureSelection);
    document.addEventListener('touchend', captureSelection);
    return () => {
      document.removeEventListener('mouseup', captureSelection);
      document.removeEventListener('touchend', captureSelection);
    };
  }, [book]);

  const toggleReaderTheme = () => {
    setReaderTheme((prev) => {
      const next = prev === 'night' ? 'day' : 'night';
      try {
        localStorage.setItem(READER_THEME_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const adjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(0.75, Math.min(1.8, Number((prev + delta).toFixed(2))));
      try {
        localStorage.setItem(READER_ZOOM_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const volumeBookmarks = useMemo(() => {
    if (!book) return [];
    return bookmarks.filter((b) => b.bookId === book.id && b.volumeNumber === activeVolume);
  }, [bookmarks, book, activeVolume]);

  const isCurrentPageBookmarked = useMemo(
    () => volumeBookmarks.some((b) => b.pageNumber === activeDisplayPageNumber),
    [volumeBookmarks, activeDisplayPageNumber]
  );

  const handleAddBookmark = (excerptOverride?: string) => {
    if (!book) return;
    const label = `${activeVolumeMeta?.title || `المجلد ${activeVolume}`} · ص ${activeDisplayPageNumber}`;
    const excerpt =
      excerptOverride ||
      (currentPageObj?.text ? currentPageObj.text.slice(0, 120) : book.excerpt);

    setBookmarks((prev) => {
      const exists = prev.some(
        (b) =>
          b.bookId === book.id &&
          b.volumeNumber === activeVolume &&
          b.pageNumber === activeDisplayPageNumber
      );
      if (exists && !excerptOverride) {
        const filtered = prev.filter(
          (b) =>
            !(
              b.bookId === book.id &&
              b.volumeNumber === activeVolume &&
              b.pageNumber === activeDisplayPageNumber
            )
        );
        persistBookmarks(filtered);
        onNotify('تمت إزالة العلامة المرجعية');
        return filtered;
      }

      const item: BookBookmarkItem = {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        bookId: book.id,
        volumeNumber: activeVolume,
        pageNumber: activeDisplayPageNumber,
        pageIdx: readerMode === 'pdf' ? pdfPageNum - 1 : clampedIdx,
        label,
        excerpt,
        createdAt: new Date().toISOString()
      };
      const updated = [item, ...prev.filter((b) => b.id !== item.id)];
      persistBookmarks(updated);
      onNotify(`تم حفظ علامة مرجعية عند صفحة ${activeDisplayPageNumber}`);
      return updated;
    });
  };

  const handleRemoveBookmark = (id: string) => {
    setBookmarks((prev) => {
      const updated = prev.filter((b) => b.id !== id);
      persistBookmarks(updated);
      return updated;
    });
  };

  // In-book text search results
  const inBookMatches = useMemo(() => {
    if (!book?.hasTextLayer || !pages || !inBookSearch.trim()) return [];
    const q = inBookSearch.trim().toLowerCase();
    const hits: Array<{ idx: number; page: number; snippet: string }> = [];
    for (let i = 0; i < pages.length; i++) {
      const text = pages[i].text;
      const pos = text.toLowerCase().indexOf(q);
      if (pos >= 0) {
        const start = Math.max(0, pos - 40);
        const end = Math.min(text.length, pos + q.length + 80);
        hits.push({
          idx: i,
          page: pages[i].page,
          snippet: `${start > 0 ? '...' : ''}${text.slice(start, end)}${end < text.length ? '...' : ''}`
        });
        if (hits.length >= 40) break;
      }
    }
    return hits;
  }, [book, pages, inBookSearch]);

  if (!book) return null;

  const volumeTitle = activeVolumeMeta?.title || `المجلد ${activeVolume}`;
  const formatCitedQuote = (quote: string) =>
    `«${quote}»\n\n— المصدر: ${book.title} (${volumeTitle} · صفحة ${activeDisplayPageNumber}) — ${book.author}`;

  const handleShareSelectedQuote = async (quote: string) => {
    const cited = formatCitedQuote(quote);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        // Strictly share ONLY selected quote + citation, NEVER an app link
        await navigator.share({
          title: `${book.title} — ${volumeTitle}`,
          text: cited
        });
        onNotify('تمت مشاركة النص الموثق');
        return;
      } catch {
        // fall through to clipboard if cancelled or unsupported
      }
    }
    onCopy(cited);
    onNotify('تم نسخ النص الموثق للمشاركة (دون روابط)');
  };

  const handleDownloadVolumeDirect = async () => {
    if (!activeVolumeMeta || downloadAbortRef.current) return;
    const controller = new AbortController();
    downloadAbortRef.current = controller;
    const key = makeBookVolumeKey(book.id, activeVolumeMeta.volumeNumber);
    setDownloadProgress({
      targetKey: key,
      status: 'downloading',
      loadedBytes: 0,
      totalBytes: activeVolumeMeta.pdfSizeBytes,
      percent: 0
    });

    try {
      const saved = await importArchiveVolumeToDb(book, activeVolumeMeta, {
        signal: controller.signal,
        onProgress: (p) => setDownloadProgress(p)
      });
      setDbRecord(saved);
      setHasPdfBlob(true);
      if (!saved.parsedPages || saved.parsedPages.length === 0) {
        setReaderMode('pdf');
      }
      onDatabaseChanged?.();
      onNotify(`تم حفظ ${activeVolumeMeta.title} (${formatBytes(saved.sizeBytes)}) في القاعدة`);
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        onNotify('تم إيقاف التنزيل');
      } else {
        onNotify(err instanceof Error ? err.message : 'تعذر تنزيل المجلد من الأرشيف');
      }
    } finally {
      if (downloadAbortRef.current === controller) {
        downloadAbortRef.current = null;
        setDownloadProgress(null);
      }
    }
  };

  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(jumpInput.trim());
    if (!Number.isFinite(targetNum) || targetNum < 1) return;

    if (readerMode === 'pdf' && pdfTotalPages > 0) {
      setPdfPageNum(Math.max(1, Math.min(pdfTotalPages, Math.floor(targetNum))));
      setJumpInput('');
      return;
    }

    if (pages && pages.length > 0) {
      const exactIdx = pages.findIndex((p) => p.page === targetNum);
      if (exactIdx >= 0) {
        setPageIdx(exactIdx);
      } else {
        setPageIdx(Math.max(0, Math.min(pages.length - 1, Math.floor(targetNum) - 1)));
      }
      setJumpInput('');
    }
  };

  const tocList = dbRecord?.toc;
  const totalPagesLabel =
    readerMode === 'pdf' ? pdfTotalPages || activeVolumeMeta?.pagesCount || 0 : pages?.length || 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`قارئ كتاب ${book.title}`}
    >
      <div
        data-reader-surface={readerTheme}
        className={`w-full max-w-5xl max-h-[94vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl transition-colors ${
          readerTheme === 'day'
            ? 'reader-surface-day border-[#8A5A08]/40'
            : 'reader-surface-night border-[#FACC15]/40'
        }`}
      >
        {/* Reader Header Bar */}
        <div className="reader-toolbar px-4 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold reader-accent">
              <span>{book.category}</span>
              <span>·</span>
              <span>{volumeTitle}</span>
              {dbRecord?.sourceType === 'imported' && (
                <span className="px-2 py-0.5 rounded border border-current/40 text-[11px] tabular-nums">
                  {hasPdfBlob
                    ? `PDF أصلي (${formatBytes(dbRecord.sizeBytes)})`
                    : `متن محفوظ (${pages?.length || 0} ص)`}
                </span>
              )}
            </div>
            <h3 className="font-amiri text-lg sm:text-xl font-bold truncate mt-0.5">
              {book.title}
            </h3>
          </div>

          {/* Primary Visual & Navigation Tools */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              onClick={toggleReaderTheme}
              aria-label={readerTheme === 'night' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
              className="reader-btn px-2.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1"
            >
              {readerTheme === 'night' ? (
                <>
                  <Sun className="w-4 h-4" />
                  <span className="hidden sm:inline">نهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" />
                  <span className="hidden sm:inline">ليلي</span>
                </>
              )}
            </button>

            <button
              onClick={() => adjustZoom(-0.15)}
              aria-label="تصغير الخط والصفحة"
              className="reader-btn p-2 rounded-xl border"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => adjustZoom(0.15)}
              aria-label="تكبير الخط والصفحة"
              className="reader-btn p-2 rounded-xl border"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {readerMode === 'text' && hasParsedPages && (
              <button
                onClick={() => setSpreadMode((m) => (m === 'single' ? 'double' : 'single'))}
                aria-label="تبديل عرض صفحتين"
                className="reader-btn hidden md:inline-flex px-2.5 py-2 rounded-xl border text-xs font-bold items-center gap-1"
              >
                {spreadMode === 'double' ? (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>صفحة</span>
                  </>
                ) : (
                  <>
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>صفحتان</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={onClose}
              aria-label="إغلاق القارئ"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold"
            >
              <ArrowRight className="w-4 h-4" />
              <span>رجوع</span>
            </button>
          </div>
        </div>

        {/* Multi-Volume Switcher Strip */}
        {book.volumesList.length > 1 && (
          <div className="reader-toolbar px-4 py-2 border-b flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
            <span className="font-bold reader-muted shrink-0 ml-1">المجلدات:</span>
            {book.volumesList.map((v) => (
              <button
                key={v.volumeNumber}
                onClick={() => setActiveVolume(v.volumeNumber)}
                className={`px-3 py-1 rounded-lg border font-bold whitespace-nowrap shrink-0 transition-colors ${
                  activeVolume === v.volumeNumber
                    ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                    : 'reader-btn opacity-80 hover:opacity-100'
                }`}
              >
                {v.title} ({v.pagesCount} ص)
              </button>
            ))}
          </div>
        )}

        {/* Scanned PDF Honesty Notice */}
        {!book.hasTextLayer && (
          <div className="mx-4 mt-3 rounded-xl bg-amber-950/60 border border-amber-400/50 p-3 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              تنبيه أمانة علمية: هذه الطبعة نسخة PDF مصوّرة دون طبقة نصية رقمية؛ لذا تتاح قراءتها وتصفحها بالصفحات، ولا تتوفر فيها ميزة تحديد النص أو نسخه أو البحث النصي داخله.
            </span>
          </div>
        )}

        {/* Secondary Toolbar: Mode Switch, Page Navigation, TOC, Search, Bookmarks */}
        {(hasParsedPages || hasPdfBlob) && (
          <div className="reader-toolbar mx-4 mt-3 rounded-2xl border p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={goToPrevPage}
                disabled={readerMode === 'pdf' ? pdfPageNum <= 1 : clampedIdx <= 0}
                aria-label="الصفحة السابقة"
                className="reader-btn p-2 rounded-lg border disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <span className="font-bold tabular-nums px-1.5">
                {readerMode === 'pdf'
                  ? `صفحة ${pdfPageNum} من ${totalPagesLabel}`
                  : `صفحة ${currentPageObj?.page || 1} (${clampedIdx + 1}/${pages!.length})`}
              </span>

              <button
                onClick={goToNextPage}
                disabled={
                  readerMode === 'pdf'
                    ? pdfTotalPages > 0 && pdfPageNum >= pdfTotalPages
                    : pages
                      ? clampedIdx >= pages.length - 1
                      : true
                }
                aria-label="الصفحة التالية"
                className="reader-btn p-2 rounded-lg border disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {hasParsedPages && hasPdfBlob && (
                <button
                  onClick={() => setReaderMode((m) => (m === 'text' ? 'pdf' : 'text'))}
                  className="reader-btn px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 mr-1"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{readerMode === 'text' ? 'عرض PDF المصوّر' : 'قراءة النص المستخرج'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {tocList && tocList.length > 0 && readerMode === 'text' && (
                <button
                  onClick={() => {
                    setShowToc((v) => !v);
                    setShowBookmarks(false);
                    setShowSearch(false);
                  }}
                  className="reader-btn px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1"
                >
                  <List className="w-3.5 h-3.5" />
                  <span>الفهرس</span>
                </button>
              )}

              <button
                disabled={!book.hasTextLayer || !hasParsedPages}
                onClick={() => {
                  setShowSearch((v) => !v);
                  setShowToc(false);
                  setShowBookmarks(false);
                }}
                title={
                  book.hasTextLayer
                    ? 'بحث داخل الكتاب'
                    : 'البحث النصي غير متاح للطبعات المصوّرة بدون طبقة نص'
                }
                className="reader-btn px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Search className="w-3.5 h-3.5" />
                <span>بحث</span>
              </button>

              <button
                onClick={() => {
                  setShowBookmarks((v) => !v);
                  setShowToc(false);
                  setShowSearch(false);
                }}
                className="reader-btn px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1"
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>العلامات ({volumeBookmarks.length})</span>
              </button>

              <button
                onClick={() => handleAddBookmark()}
                aria-label="إضافة أو إزالة علامة مرجعية"
                className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${
                  isCurrentPageBookmarked
                    ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                    : 'reader-btn'
                }`}
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${isCurrentPageBookmarked ? 'fill-[#160309]' : ''}`}
                />
                <span>{isCurrentPageBookmarked ? 'معلمة' : 'علامة'}</span>
              </button>

              <form onSubmit={handleJumpPage} className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value)}
                  placeholder="صفحة..."
                  className="w-16 px-2 py-1 rounded-lg bg-black/15 border border-current/25 text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-[#FACC15] text-[#160309] text-xs font-bold"
                >
                  انتقال
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Contextual Action Bar for Selected Text */}
        {selectedText && book.hasTextLayer && (
          <div
            data-reader-selection-bar="true"
            className="mx-4 mt-2.5 rounded-2xl bg-[#3D0B1A] border border-[#FACC15] px-3.5 py-2.5 text-[#FDF6E9] flex flex-wrap items-center justify-between gap-2 shadow-lg"
          >
            <span className="text-xs text-[#FEF08A] truncate max-w-[220px] sm:max-w-xs">
              المحدد: «{selectedText}»
            </span>

            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              <button
                onClick={() => {
                  onCopy(selectedText);
                  onNotify('تم نسخ النص المحدد');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#23060F] hover:bg-[#160309] border border-[#FACC15]/40 text-[#FDF6E9] inline-flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ</span>
              </button>

              <button
                onClick={() => {
                  onCopy(formatCitedQuote(selectedText));
                  onNotify('تم نسخ النص مع المصدر');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] inline-flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ مع المصدر</span>
              </button>

              <button
                onClick={() => handleShareSelectedQuote(selectedText)}
                className="px-2.5 py-1.5 rounded-lg bg-[#23060F] hover:bg-[#160309] border border-[#FACC15]/40 text-[#FACC15] inline-flex items-center gap-1"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>مشاركة النص</span>
              </button>

              <button
                onClick={() => {
                  setInBookSearch(selectedText.slice(0, 60));
                  setReaderMode('text');
                  setShowSearch(true);
                  setShowToc(false);
                  setShowBookmarks(false);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#23060F] hover:bg-[#160309] border border-[#FACC15]/40 text-[#FDF6E9] inline-flex items-center gap-1"
              >
                <Search className="w-3.5 h-3.5" />
                <span>بحث</span>
              </button>

              <button
                onClick={() => handleAddBookmark(selectedText.slice(0, 140))}
                className="px-2.5 py-1.5 rounded-lg bg-[#23060F] hover:bg-[#160309] border border-[#FACC15]/40 text-[#FDF6E9] inline-flex items-center gap-1"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>علامة مرجعية</span>
              </button>

              <button
                onClick={() => setSelectedText('')}
                aria-label="إغلاق شريط التحديد"
                className="p-1.5 text-[#D6B4BC] hover:text-[#FACC15]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Scrollable Reader Body */}
        <div
          className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4"
          onTouchStart={(e) => {
            if (e.touches.length === 1) {
              touchStartRef.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
              };
            }
          }}
          onTouchEnd={(e) => {
            const start = touchStartRef.current;
            touchStartRef.current = null;
            if (!start || e.changedTouches.length !== 1) return;
            // Never swipe pages when user actually selected text
            const selText = window.getSelection()?.toString().trim();
            if (selText) return;
            const dx = e.changedTouches[0].clientX - start.x;
            const dy = e.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.6) {
              if (dx < 0) {
                goToNextPage();
              } else {
                goToPrevPage();
              }
            }
          }}
        >
          {/* Optional PDF Download Banner when PDF Blob not downloaded yet */}
          {activeVolumeMeta && !hasPdfBlob && (
            <div className="reader-toolbar rounded-2xl border p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex-1 min-w-[200px]">
                <span>
                  {hasParsedPages
                    ? `يتوفر المتن النصي الكامل (${pages!.length} صفحة). يمكنك أيضاً تنزيل PDF الأصلي (${formatBytes(activeVolumeMeta.pdfSizeBytes)}) للعرض المصوّر بلا إنترنت.`
                    : `هذا المجلد مصوّر على الأرشيف (${formatBytes(activeVolumeMeta.pdfSizeBytes)}). نزّله الآن لعرض الصفحات مباشرة دون إنترنت.`}
                </span>
                {downloadProgress && downloadProgress.status === 'downloading' && (
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-[11px] font-bold tabular-nums">
                      <span>جاري التنزيل {downloadProgress.percent}%</span>
                      <span>
                        {formatBytes(downloadProgress.loadedBytes)} /{' '}
                        {formatBytes(downloadProgress.totalBytes)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/20 overflow-hidden">
                      <div
                        className="h-full bg-[#FACC15] transition-all"
                        style={{ width: `${Math.max(5, downloadProgress.percent)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {downloadProgress?.status === 'downloading' ? (
                <button
                  onClick={() => downloadAbortRef.current?.abort()}
                  className="px-3 py-2 rounded-xl bg-amber-900 text-amber-100 font-bold"
                >
                  إلغاء التنزيل
                </button>
              ) : (
                <button
                  onClick={handleDownloadVolumeDirect}
                  className="px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>تنزيل PDF الأصلي</span>
                </button>
              )}
            </div>
          )}

          {/* TOC Drawer */}
          {showToc && tocList && tocList.length > 0 && (
            <div className="reader-page-card rounded-2xl border p-3.5 max-h-56 overflow-y-auto space-y-1">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold reader-accent">فهرس {volumeTitle}:</span>
                <button onClick={() => setShowToc(false)} className="text-xs reader-muted">
                  إغلاق
                </button>
              </div>
              {tocList.map((entry, idx) => (
                <button
                  key={`${entry.page}-${idx}`}
                  onClick={() => {
                    if (pages) {
                      const found = pages.findIndex((p) => p.page === entry.page);
                      setPageIdx(found >= 0 ? found : Math.max(0, entry.page - 1));
                    }
                    setShowToc(false);
                  }}
                  className="w-full text-right px-2.5 py-1.5 rounded-lg hover:bg-black/10 text-xs flex items-center justify-between gap-2"
                >
                  <span>{entry.title}</span>
                  <span className="reader-accent font-bold tabular-nums shrink-0">
                    ص {entry.page}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* In-Book Search Drawer */}
          {showSearch && book.hasTextLayer && (
            <div className="reader-page-card rounded-2xl border p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold reader-accent">
                  البحث داخل {volumeTitle} ({inBookMatches.length} نتيجة)
                </span>
                <button onClick={() => setShowSearch(false)} className="text-xs reader-muted">
                  إغلاق
                </button>
              </div>
              <input
                type="text"
                value={inBookSearch}
                onChange={(e) => setInBookSearch(e.target.value)}
                placeholder="ابحث عن كلمة أو عبارة داخل صفحات المجلد..."
                className="w-full px-3 py-2 rounded-xl bg-black/15 border border-current/25 text-xs sm:text-sm focus:outline-none"
              />
              {inBookSearch.trim() && (
                <div className="max-h-52 overflow-y-auto space-y-1.5">
                  {inBookMatches.length === 0 ? (
                    <p className="text-xs reader-muted py-2 text-center">
                      لم يُعثر على العبارة داخل صفحات هذا المجلد.
                    </p>
                  ) : (
                    inBookMatches.map((m) => (
                      <button
                        key={`${m.idx}-${m.page}`}
                        onClick={() => {
                          setReaderMode('text');
                          setPageIdx(m.idx);
                          setShowSearch(false);
                        }}
                        className="w-full text-right p-2.5 rounded-xl bg-black/10 hover:bg-black/20 border border-current/15 text-xs space-y-1"
                      >
                        <div className="font-bold reader-accent tabular-nums">صفحة {m.page}</div>
                        <p className="reader-page-text leading-relaxed">{m.snippet}</p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Bookmarks Drawer */}
          {showBookmarks && (
            <div className="reader-page-card rounded-2xl border p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold reader-accent">
                  العلامات المرجعية ({volumeBookmarks.length})
                </span>
                <button onClick={() => setShowBookmarks(false)} className="text-xs reader-muted">
                  إغلاق
                </button>
              </div>
              {volumeBookmarks.length === 0 ? (
                <p className="text-xs reader-muted py-2 text-center">
                  لا توجد علامات مرجعية محفوظة لهذا المجلد بعد.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {volumeBookmarks.map((bm) => (
                    <div
                      key={bm.id}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-black/10 border border-current/15 text-xs"
                    >
                      <button
                        onClick={() => {
                          if (readerMode === 'pdf') {
                            setPdfPageNum(bm.pageNumber);
                          } else if (pages) {
                            const found = pages.findIndex((p) => p.page === bm.pageNumber);
                            setPageIdx(found >= 0 ? found : Math.max(0, bm.pageIdx));
                          }
                          setShowBookmarks(false);
                        }}
                        className="text-right flex-1"
                      >
                        <div className="font-bold reader-accent">{bm.label}</div>
                        <p className="reader-muted line-clamp-1 mt-0.5">{bm.excerpt}</p>
                      </button>
                      <button
                        onClick={() => handleRemoveBookmark(bm.id)}
                        aria-label="حذف العلامة المرجعية"
                        className="p-1 text-rose-300 hover:text-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== RENDER CONTENT: TEXT OR PDFJS CANVAS ==================== */}
          <div ref={selectableContainerRef}>
            {hasParsedPages && currentPageObj && readerMode === 'text' ? (
              <div
                className={`grid gap-4 ${
                  spreadMode === 'double' && secondPageObj
                    ? 'grid-cols-1 md:grid-cols-2'
                    : 'grid-cols-1'
                }`}
              >
                {[currentPageObj, ...(secondPageObj ? [secondPageObj] : [])].map((pageObj) => (
                  <article
                    key={pageObj.page}
                    data-reader-selectable="true"
                    className="reader-page-card rounded-2xl border p-5 sm:p-6 select-text cursor-text"
                    style={{ touchAction: 'pan-y' }}
                  >
                    <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-current/15 text-xs">
                      <span className="font-bold reader-accent">{volumeTitle}</span>
                      <span className="reader-muted font-bold tabular-nums">
                        صفحة {pageObj.page}
                      </span>
                    </div>
                    {pageObj.title && (
                      <h4 className="font-amiri text-lg font-bold reader-accent mb-2.5">
                        {pageObj.title}
                      </h4>
                    )}
                    <p
                      className="reader-page-text font-amiri whitespace-pre-line leading-loose select-text"
                      style={{ fontSize: `${Math.round(18 * zoom)}px`, touchAction: 'pan-y' }}
                    >
                      {pageObj.text}
                    </p>
                  </article>
                ))}
              </div>
            ) : hasPdfBlob && readerMode === 'pdf' ? (
              <div className="reader-page-card rounded-2xl border p-3 sm:p-4 flex flex-col items-center">
                {pdfLoading ? (
                  <div className="py-16 flex flex-col items-center gap-2 text-xs reader-muted">
                    <Loader2 className="w-6 h-6 animate-spin text-[#FACC15]" />
                    <span>جاري تجهيز صفحات PDF...</span>
                  </div>
                ) : pdfRenderError ? (
                  <div className="w-full py-10 px-4 text-center text-sm text-rose-200 space-y-2">
                    <p>تعذر عرض هذه الصفحة من ملف PDF.</p>
                    <p className="text-xs opacity-80">{pdfRenderError}</p>
                    <p className="text-xs reader-muted">يمكنك العودة إلى المتن النصي إذا كان متاحاً أو إعادة فتح الكتاب.</p>
                  </div>
                ) : (
                  <div
                    className="relative mx-auto overflow-auto max-w-full rounded-lg shadow-md bg-white"
                    data-reader-selectable="true"
                  >
                    <canvas ref={canvasRef} className="block" />
                    <div ref={textLayerRef} className="pdf-text-layer" />
                  </div>
                )}
              </div>
            ) : (
              /* Fallback book summary card when neither corpus nor PDF downloaded yet */
              <div className="space-y-4">
                <div className="reader-page-card rounded-2xl border p-4">
                  <h4 className="text-xs font-bold reader-accent mb-1.5">التعريف بالكتاب:</h4>
                  <p className="text-sm reader-page-text leading-relaxed">{book.description}</p>
                </div>

                <div className="reader-page-card rounded-2xl border p-4">
                  <h4 className="text-xs font-bold reader-accent mb-2 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" />
                    <span>مقتطف مختار:</span>
                  </h4>
                  <p
                    className="font-amiri text-lg reader-page-text leading-loose select-text"
                    data-reader-selectable="true"
                  >
                    «{book.excerpt}»
                  </p>
                </div>

                {onOpenDatabase && (
                  <div className="reader-toolbar rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="reader-muted">
                      لتحميل المجلد وقراءته دون إنترنت، استخدم زر «تنزيل PDF الأصلي» أعلاه أو افتح قاعدة البيانات المحلية.
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onOpenDatabase();
                      }}
                      className="reader-btn px-3 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>استيراد للقاعدة</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="reader-toolbar px-4 sm:px-5 py-3 border-t flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onToggleSave(book)}
              className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${
                isSaved
                  ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                  : 'reader-btn'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#FACC15]' : ''}`} />
              <span>{isSaved ? 'في المفضلة' : 'مفضلة'}</span>
            </button>

            <button
              onClick={() =>
                onAddExcerptToNotebook(
                  book,
                  selectedText
                    ? formatCitedQuote(selectedText)
                    : currentPageObj
                      ? formatCitedQuote(currentPageObj.text.slice(0, 320))
                      : undefined
                )
              }
              className="reader-btn px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5"
            >
              <NotebookPen className="w-4 h-4" />
              <span>دوّن في الدفتر</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                const res = await downloadBookDocument(book, activeVolume);
                onNotify(
                  res.sourceType === 'imported'
                    ? `تم تصدير المجلد: ${res.fileName}`
                    : `تم تنزيل بطاقة الكتاب: ${res.fileName}`
                );
              }}
              className="reader-btn px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل من القاعدة</span>
            </button>

            {book.hasTextLayer && currentPageObj && (
              <button
                onClick={() => {
                  onCopy(formatCitedQuote(currentPageObj.text));
                  onNotify('تم نسخ الصفحة مع التوثيق');
                }}
                className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>نسخ الصفحة</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
