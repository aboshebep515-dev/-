import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookMarked,
  BookOpen,
  CheckCircle2,
  CloudDownload,
  Database,
  Download,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  PauseCircle,
  Search,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { BookCategory, BookItem, BookVolumeMeta, DownloadProgressState } from '../types/heritage';
import { downloadAllBooksCatalog, downloadBookDocument } from '../utils/download';
import {
  deleteAllBookVolumesFromDb,
  deleteBookVolumeFromDb,
  formatBytes,
  makeBookVolumeKey
} from '../utils/localArchiveDb';
import { importArchiveVolumeToDb } from '../utils/remoteArchiveImport';
import { BookCoverCard } from './BookCoverCard';

interface LibraryViewProps {
  books: BookItem[];
  savedIds: string[];
  importedBookIds: Set<string>;
  importedPdfBookIds: Set<string>;
  importedBookPagesMap?: Record<string, number>;
  importedVolumeKeys?: Set<string>;
  importedPdfVolumeKeys?: Set<string>;
  importedVolumePagesMap?: Record<string, number>;
  onOpenBook: (book: BookItem, volumeNumber?: number) => void;
  onToggleSaveBook: (book: BookItem) => void;
  onOpenDatabase: () => void;
  onDatabaseChanged?: () => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

type ScientificCategory = Exclude<BookCategory, 'الكل'>;

interface SectionMetaInfo {
  category: ScientificCategory;
  subtitle: string;
}

const ORDERED_SECTION_META: SectionMetaInfo[] = [
  {
    category: 'العقيدة والتوحيد',
    subtitle: 'أصول التوحيد ونواقض الإسلام والولاء والبراء والعقيدة الصحيحة'
  },
  {
    category: 'شروح المتون',
    subtitle: 'الشروح العلمية المؤصلة على متون العقيدة والسنة والمنهج'
  },
  {
    category: 'الفقه وأحكامه',
    subtitle: 'الفقه الإسلامي الميسّر، الجنايات، الدماء، الحج، والصيام'
  },
  {
    category: 'المنهج والردود',
    subtitle: 'الردود العلمية، التحذير من البدع، والضوابط المنهجية السلفية'
  },
  {
    category: 'الفتاوى والرسائل',
    subtitle: 'المنتقى من فتاوى فضيلة الشيخ ومجموع الرسائل العلمية'
  },
  {
    category: 'الخطب والمواعظ',
    subtitle: 'الخطب المنبرية والمواعظ التربوية من الحرمين والمنابر'
  },
  {
    category: 'التفسير وعلوم القرآن',
    subtitle: 'التأملات القرآنية وفوائد السور والآيات الكريمة'
  }
];

type LibraryStage = 'sections' | 'books' | 'details';
type BookFormatFilter = 'all' | 'text' | 'scanned' | 'saved';

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  savedIds,
  importedBookIds,
  importedPdfBookIds,
  importedVolumeKeys = new Set(),
  importedPdfVolumeKeys = new Set(),
  importedVolumePagesMap = {},
  onOpenBook,
  onToggleSaveBook,
  onOpenDatabase,
  onDatabaseChanged,
  onNotify,
  onBackHome
}) => {
  const [stage, setStage] = useState<LibraryStage>('sections');
  const [selectedCategory, setSelectedCategory] = useState<ScientificCategory | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [formatFilter, setFormatFilter] = useState<BookFormatFilter>('all');
  const [filterText, setFilterText] = useState('');
  const [progressMap, setProgressMap] = useState<Record<string, DownloadProgressState>>({});
  const [batchDownloadingBookId, setBatchDownloadingBookId] = useState<string | null>(null);
  const abortControllersRef = useRef<Record<string, AbortController>>({});

  const activeBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) || null,
    [books, selectedBookId]
  );

  // Aggregate library totals dynamically strictly from verified books
  const libraryStats = useMemo(() => {
    let totalVolumes = 0;
    let totalPages = 0;
    let textBooks = 0;
    let scannedBooks = 0;
    let savedVolumesCount = 0;

    for (const b of books) {
      totalVolumes += b.volumesList.length;
      totalPages += b.pages;
      if (b.hasTextCorpus || b.hasTextLayer) {
        textBooks++;
      } else {
        scannedBooks++;
      }
      for (const vol of b.volumesList) {
        const key = makeBookVolumeKey(b.id, vol.volumeNumber);
        if (importedVolumeKeys.has(key) || (vol.volumeNumber === 1 && importedBookIds.has(b.id))) {
          savedVolumesCount++;
        }
      }
    }

    return {
      totalBooks: books.length,
      totalVolumes,
      totalPages,
      textBooks,
      scannedBooks,
      savedBooksCount: importedBookIds.size,
      savedPdfBooksCount: importedPdfBookIds.size,
      savedVolumesCount
    };
  }, [books, importedBookIds, importedPdfBookIds, importedVolumeKeys]);

  // Only include strictly non-empty scientific sections
  const nonEmptySections = useMemo(() => {
    return ORDERED_SECTION_META.map((meta) => {
      const sectionBooks = books.filter((b) => b.category === meta.category);
      if (sectionBooks.length === 0) return null;

      let volumesCount = 0;
      let pagesCount = 0;
      let savedVols = 0;
      for (const b of sectionBooks) {
        volumesCount += b.volumesList.length;
        pagesCount += b.pages;
        for (const v of b.volumesList) {
          const key = makeBookVolumeKey(b.id, v.volumeNumber);
          if (importedVolumeKeys.has(key)) savedVols++;
        }
      }

      return {
        ...meta,
        books: sectionBooks,
        volumesCount,
        pagesCount,
        savedVols
      };
    }).filter((s): s is NonNullable<typeof s> => s !== null);
  }, [books, importedVolumeKeys]);

  const searchMatches = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return [];
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.keyTopics.some((t) => t.toLowerCase().includes(q)) ||
        b.id.toLowerCase().includes(q)
    );
  }, [books, filterText]);

  const sectionBooksFiltered = useMemo(() => {
    if (!selectedCategory) return [];
    const q = filterText.trim().toLowerCase();
    return books.filter((b) => {
      if (b.category !== selectedCategory) return false;
      const isText = b.hasTextCorpus || b.hasTextLayer;
      const isSavedLocally =
        importedBookIds.has(b.id) ||
        b.volumesList.some((v) => importedVolumeKeys.has(makeBookVolumeKey(b.id, v.volumeNumber)));

      if (formatFilter === 'text' && !isText) return false;
      if (formatFilter === 'scanned' && isText) return false;
      if (formatFilter === 'saved' && !isSavedLocally) return false;

      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.keyTopics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [books, selectedCategory, filterText, formatFilter, importedBookIds, importedVolumeKeys]);

  const handleStageBack = () => {
    if (stage === 'details') {
      if (selectedCategory) {
        setStage('books');
      } else {
        setStage('sections');
      }
      setSelectedBookId(null);
      return;
    }
    if (stage === 'books') {
      setStage('sections');
      setSelectedCategory(null);
      setFormatFilter('all');
      return;
    }
    onBackHome();
  };

  const openSection = (cat: ScientificCategory) => {
    setSelectedCategory(cat);
    setFormatFilter('all');
    setStage('books');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBookDetails = (book: BookItem) => {
    setSelectedCategory(book.category);
    setSelectedBookId(book.id);
    setStage('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelDownload = (targetKey: string) => {
    const controller = abortControllersRef.current[targetKey];
    if (controller) {
      controller.abort();
      delete abortControllersRef.current[targetKey];
    }
    setProgressMap((prev) => {
      const curr = prev[targetKey];
      if (!curr) return prev;
      return {
        ...prev,
        [targetKey]: { ...curr, status: 'paused', errorMessage: 'تم إيقاف التنزيل مؤقتاً' }
      };
    });
  };

  const handleDownloadVolume = async (book: BookItem, volume: BookVolumeMeta) => {
    const targetKey = makeBookVolumeKey(book.id, volume.volumeNumber);
    if (abortControllersRef.current[targetKey]) return 'busy' as const;

    const controller = new AbortController();
    abortControllersRef.current[targetKey] = controller;

    setProgressMap((prev) => ({
      ...prev,
      [targetKey]: {
        targetKey,
        status: 'downloading',
        loadedBytes: 0,
        totalBytes: volume.pdfSizeBytes,
        percent: 0
      }
    }));

    try {
      const saved = await importArchiveVolumeToDb(book, volume, {
        signal: controller.signal,
        onProgress: (p) => {
          setProgressMap((prev) => ({ ...prev, [targetKey]: p }));
        }
      });
      onDatabaseChanged?.();
      onNotify(
        `تم حفظ ${volume.title} (${formatBytes(saved.sizeBytes)}) في قاعدة الجهاز`
      );
      return 'done' as const;
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        onNotify(`تم إيقاف تنزيل ${volume.title}`);
        return 'aborted' as const;
      } else {
        const msg = err instanceof Error ? err.message : 'تعذر تنزيل المجلد';
        setProgressMap((prev) => ({
          ...prev,
          [targetKey]: {
            targetKey,
            status: 'error',
            loadedBytes: 0,
            totalBytes: volume.pdfSizeBytes,
            percent: 0,
            errorMessage: msg
          }
        }));
        onNotify(msg);
        return 'error' as const;
      }
    } finally {
      delete abortControllersRef.current[targetKey];
    }
  };

  const handleDownloadAllBookVolumes = async (book: BookItem) => {
    if (batchDownloadingBookId) return;
    setBatchDownloadingBookId(book.id);
    let completed = 0;

    try {
      for (const vol of book.volumesList) {
        const volKey = makeBookVolumeKey(book.id, vol.volumeNumber);
        if (importedPdfVolumeKeys.has(volKey)) {
          completed++;
          continue;
        }
        const result = await handleDownloadVolume(book, vol);
        if (result === 'aborted') break;
        if (result === 'done') completed++;
      }
      if (completed > 0) {
        onNotify(`اكتمل تجهيز ${completed} من ${book.volumesList.length} مجلدات لكتاب «${book.title}»`);
      }
    } finally {
      setBatchDownloadingBookId(null);
    }
  };

  const handleDeleteVolume = async (book: BookItem, volume: BookVolumeMeta) => {
    await deleteBookVolumeFromDb(book, volume.volumeNumber);
    const key = makeBookVolumeKey(book.id, volume.volumeNumber);
    setProgressMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    onDatabaseChanged?.();
    onNotify(`تم حذف بيانات ${volume.title} من الجهاز`);
  };

  const handleDeleteAllBookData = async (book: BookItem) => {
    await deleteAllBookVolumesFromDb(book);
    setProgressMap((prev) => {
      const next = { ...prev };
      for (const vol of book.volumesList) {
        delete next[makeBookVolumeKey(book.id, vol.volumeNumber)];
      }
      return next;
    });
    onDatabaseChanged?.();
    onNotify(`تم حذف جميع مجلدات «${book.title}» المحفوظة محلياً`);
  };

  const getBookSavedVolumesCount = (book: BookItem) => {
    let count = 0;
    for (const v of book.volumesList) {
      const key = makeBookVolumeKey(book.id, v.volumeNumber);
      if (importedVolumeKeys.has(key)) count++;
    }
    return count;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
            {stage === 'details' && activeBook
              ? activeBook.title
              : stage === 'books' && selectedCategory
                ? selectedCategory
                : 'المكتبة العلمية الموثقة'}
          </h1>
          <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1 tabular-nums">
            {libraryStats.totalBooks} كتاباً موثقاً · {libraryStats.totalVolumes} مجلداً ·{' '}
            {libraryStats.totalPages.toLocaleString('en-US')} صفحة ({libraryStats.textBooks} نصي +{' '}
            {libraryStats.scannedBooks} PDF مصوّر)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onOpenDatabase}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/35 text-[#FACC15] text-xs font-bold hover:bg-[#380B19]"
          >
            <Database className="w-4 h-4" />
            <span>القاعدة والاستيراد</span>
          </button>

          <button
            onClick={async () => {
              await downloadAllBooksCatalog(books);
              onNotify(`تم تنزيل فهرس الكتب الموثقة (${books.length} كتاباً)`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل الفهرس</span>
          </button>

          <button
            onClick={handleStageBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:bg-[#380B19]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>
        </div>
      </div>

      {/* Stage Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#D6B4BC]">
        <button
          onClick={() => {
            setStage('sections');
            setSelectedCategory(null);
            setSelectedBookId(null);
          }}
          className={`px-2.5 py-1 rounded-lg border transition-colors ${
            stage === 'sections'
              ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15] font-bold'
              : 'bg-[#23060F] border-[#FACC15]/20 hover:border-[#FACC15]/50'
          }`}
        >
          الأقسام العلمية ({nonEmptySections.length})
        </button>

        {selectedCategory && (
          <>
            <span>/</span>
            <button
              onClick={() => {
                setStage('books');
                setSelectedBookId(null);
              }}
              className={`px-2.5 py-1 rounded-lg border transition-colors ${
                stage === 'books'
                  ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15] font-bold'
                  : 'bg-[#23060F] border-[#FACC15]/20 hover:border-[#FACC15]/50'
              }`}
            >
              {selectedCategory}
            </button>
          </>
        )}

        {stage === 'details' && activeBook && (
          <>
            <span>/</span>
            <span className="px-2.5 py-1 rounded-lg bg-[#3D0B1A] border border-[#FACC15] text-[#FACC15] font-bold truncate max-w-[240px]">
              {activeBook.title}
            </span>
          </>
        )}
      </div>

      {/* Search Bar on Sections & Books stages */}
      {stage !== 'details' && (
        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#250610] border border-[#FACC15]/30 focus-within:border-[#FACC15]">
          <Search className="w-4 h-4 text-[#FACC15] shrink-0" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="ابحث باسم الكتاب أو الموضوع أو التصنيف..."
            className="w-full bg-transparent text-sm text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none"
          />
          {filterText && (
            <button
              onClick={() => setFilterText('')}
              aria-label="مسح البحث"
              className="p-1 text-[#D6B4BC] hover:text-[#FACC15]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* ==================== STAGE 1: SCIENTIFIC SECTIONS ==================== */}
      {stage === 'sections' && (
        <>
          {filterText.trim() ? (
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#FACC15]">
                نتائج البحث السريع في المكتبة ({searchMatches.length})
              </div>
              {searchMatches.length === 0 ? (
                <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/20 p-6 text-center text-sm text-[#D6B4BC]">
                  لا توجد كتب موثقة مطابقة لعبارة «{filterText}».
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {searchMatches.map((book) => (
                    <div
                      key={book.id}
                      className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-3.5 flex gap-3.5 items-stretch hover:border-[#FACC15]/70 transition-colors"
                    >
                      <BookCoverCard book={book} size="sm" />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#FACC15] font-bold">
                            <span>{book.category}</span>
                            <span className="tabular-nums text-[#D6B4BC]">
                              {book.volumes} · {book.pages} ص
                            </span>
                          </div>
                          <h3 className="font-amiri text-lg font-bold text-[#FDF6E9] mt-1 leading-snug">
                            {book.title}
                          </h3>
                          <p className="text-xs text-[#D6B4BC] mt-1 line-clamp-2">
                            {book.description}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            onClick={() => onOpenBook(book, 1)}
                            className="px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>قراءة</span>
                          </button>
                          <button
                            onClick={() => openBookDetails(book)}
                            className="px-3 py-1.5 rounded-xl bg-[#160309] hover:bg-[#380B19] border border-[#FACC15]/35 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>المجلدات ({book.volumesList.length})</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {nonEmptySections.map((sec) => (
                <button
                  key={sec.category}
                  type="button"
                  onClick={() => openSection(sec.category)}
                  className="text-right rounded-2xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/30 hover:border-[#FACC15] p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all shadow-md group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-10 h-10 rounded-xl bg-[#3B0C1A] border border-[#FACC15]/40 text-[#FACC15] flex items-center justify-center shrink-0">
                        <BookMarked className="w-5 h-5" />
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#160309] border border-[#FACC15]/30 text-xs font-bold text-[#FACC15] tabular-nums">
                        {sec.books.length} كتاباً
                      </span>
                    </div>

                    <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#FDF6E9] mt-3 group-hover:text-[#FACC15] transition-colors">
                      {sec.category}
                    </h2>
                    <p className="text-xs text-[#D6B4BC] mt-1.5 leading-relaxed">
                      {sec.subtitle}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#FACC15]/15 flex items-center justify-between text-xs text-[#E2C7CD] tabular-nums">
                    <span>
                      {sec.volumesCount} مجلداً · {sec.pagesCount.toLocaleString('en-US')} ص
                    </span>
                    <span className="font-bold text-[#FACC15]">
                      محفوظ: {sec.savedVols}/{sec.volumesCount}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* ==================== STAGE 2: SECTION BOOKS GRID ==================== */}
      {stage === 'books' && selectedCategory && (
        <div className="space-y-4">
          {/* Format Filter Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            {(
              [
                ['all', 'جميع كتب القسم'],
                ['text', 'نص قابل للنسخ والبحث'],
                ['scanned', 'PDF مصوّر فقط'],
                ['saved', 'محفوظة على الجهاز']
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFormatFilter(key)}
                className={`px-3 py-1.5 rounded-xl border transition-colors ${
                  formatFilter === key
                    ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                    : 'bg-[#270710] text-[#E2C7CD] border-[#FACC15]/25 hover:border-[#FACC15]/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sectionBooksFiltered.map((book) => {
              const isSavedFav = savedIds.includes(`book-${book.id}`);
              const savedVols = getBookSavedVolumesCount(book);
              const totalVols = book.volumesList.length;
              const isTextBook = book.hasTextCorpus || book.hasTextLayer;

              return (
                <div
                  key={book.id}
                  className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 hover:border-[#FACC15]/70 p-4 flex flex-col justify-between gap-3.5 transition-colors"
                >
                  <div className="flex gap-3.5">
                    <BookCoverCard book={book} size="md" />

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span
                            className={`px-2 py-0.5 rounded border font-bold ${
                              isTextBook
                                ? 'bg-[#3D0B1A] border-[#FACC15]/60 text-[#FACC15]'
                                : 'bg-[#250610] border-amber-400/50 text-amber-200'
                            }`}
                          >
                            {isTextBook ? 'نص كامل قابل للبحث' : 'PDF مصوّر'}
                          </span>
                          <span className="text-[#D6B4BC] tabular-nums">
                            {book.volumes} · {book.pages.toLocaleString('en-US')} ص
                          </span>
                        </div>

                        <h3 className="font-amiri text-xl font-bold text-[#FDF6E9] mt-2 leading-snug">
                          {book.title}
                        </h3>

                        <p className="text-xs text-[#D6B4BC] mt-1">{book.author}</p>

                        <p className="text-xs text-[#E2C7CD] mt-1.5 leading-relaxed line-clamp-2">
                          {book.description}
                        </p>
                      </div>

                      <div className="mt-2 text-[11px] font-bold text-[#FEF08A] tabular-nums">
                        التخزين المحلي: {savedVols} / {totalVols}{' '}
                        {totalVols === 1 ? 'مجلد' : 'مجلدات'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#FACC15]/15 flex items-center justify-between gap-2">
                    <button
                      onClick={() => openBookDetails(book)}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-[#FACC15]/40 text-[#FACC15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>التفاصيل والمجلدات ({totalVols})</span>
                    </button>

                    <button
                      onClick={() => onOpenBook(book, 1)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>قراءة</span>
                    </button>

                    <button
                      onClick={() => onToggleSaveBook(book)}
                      aria-label={`حفظ كتاب ${book.title} في المفضلة`}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                        isSavedFav
                          ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                          : 'bg-[#160309] border-[#FACC15]/25 text-[#FACC15] hover:border-[#FACC15]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSavedFav ? 'fill-[#FACC15]' : ''}`} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {sectionBooksFiltered.length === 0 && (
            <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/20 p-8 text-center text-sm text-[#D6B4BC]">
              لا توجد كتب مطابقة لهذا التصنيف أو الفلتر.
            </div>
          )}
        </div>
      )}

      {/* ==================== STAGE 3: BOOK DETAILS & PER-VOLUME MANAGER ==================== */}
      {stage === 'details' && activeBook && (
        <div className="space-y-5">
          {/* Book Hero Card */}
          <div className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1C040B] border border-[#FACC15]/40 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <div className="mx-auto sm:mx-0">
                <BookCoverCard book={activeBook} size="lg" />
              </div>

              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-[#3D0B1A] border border-[#FACC15]/60 font-bold text-[#FACC15]">
                    {activeBook.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-[#FDF6E9] font-bold tabular-nums">
                    {activeBook.volumes} · {activeBook.pages.toLocaleString('en-US')} صفحة
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg border font-bold ${
                      activeBook.hasTextLayer
                        ? 'bg-[#160309] border-emerald-400/50 text-emerald-200'
                        : 'bg-[#160309] border-amber-400/50 text-amber-200'
                    }`}
                  >
                    {activeBook.hasTextLayer
                      ? 'يدعم النسخ والبحث النصي'
                      : 'طبعة PDF مصوّرة (بدون طبقة نص)'}
                  </span>
                </div>

                <div>
                  <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FDF6E9]">
                    {activeBook.title}
                  </h2>
                  <p className="text-sm font-bold text-[#FACC15] mt-1">{activeBook.author}</p>
                </div>

                <p className="text-sm text-[#E2C7CD] leading-relaxed">{activeBook.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {activeBook.keyTopics.map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-1 rounded-lg bg-[#160309] border border-[#FACC15]/20 text-xs text-[#FDF6E9]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>

                {!activeBook.hasTextLayer && (
                  <div className="rounded-xl bg-[#160309] border border-amber-400/45 p-3 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
                    <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      هذا الكتاب نسخة PDF مصوّرة عالية الدقة دون طبقة نصية رقمية؛ لذا تتاح قراءته وتصفح صفحاته مباشرة عبر عارض PDF، ولا يتاح فيه تحديد النص أو نسخه أو البحث النصي داخله.
                    </span>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => onOpenBook(activeBook, 1)}
                    className="px-4 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>فتح القارئ التفاعلي</span>
                  </button>

                  <button
                    disabled={Boolean(batchDownloadingBookId)}
                    onClick={() => handleDownloadAllBookVolumes(activeBook)}
                    className="px-4 py-2.5 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-[#FACC15]/45 text-[#FACC15] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {batchDownloadingBookId === activeBook.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CloudDownload className="w-4 h-4" />
                    )}
                    <span>
                      {batchDownloadingBookId === activeBook.id
                        ? 'جاري تنزيل المجلدات...'
                        : `تنزيل PDF (${activeBook.volumesList.length} مجلدات)`}
                    </span>
                  </button>

                  {getBookSavedVolumesCount(activeBook) > 0 && (
                    <button
                      onClick={() => handleDeleteAllBookData(activeBook)}
                      className="px-3.5 py-2.5 rounded-xl bg-[#160309] hover:bg-rose-950/70 border border-rose-400/40 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>حذف بيانات الكتاب من الجهاز</span>
                    </button>
                  )}

                  <button
                    onClick={() => onToggleSaveBook(activeBook)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${
                      savedIds.includes(`book-${activeBook.id}`)
                        ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                        : 'bg-[#160309] border-[#FACC15]/30 text-[#FDF6E9]'
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        savedIds.includes(`book-${activeBook.id}`) ? 'fill-[#FACC15]' : ''
                      }`}
                    />
                    <span>{savedIds.includes(`book-${activeBook.id}`) ? 'في المفضلة' : 'مفضلة'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Independent Per-Volume Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-amiri text-xl font-bold text-[#FACC15] flex items-center gap-2">
                <Layers className="w-5 h-5" />
                <span>مجلدات الكتاب المستقلة ({activeBook.volumesList.length})</span>
              </h3>
              <span className="text-xs text-[#D6B4BC] tabular-nums">
                معرّف الكتاب: <span dir="ltr">{activeBook.id}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeBook.volumesList.map((vol) => {
                const volKey = makeBookVolumeKey(activeBook.id, vol.volumeNumber);
                const isImported = importedVolumeKeys.has(volKey);
                const isPdfSaved = importedPdfVolumeKeys.has(volKey);
                const extractedPagesCount = importedVolumePagesMap[volKey] || 0;
                const progress = progressMap[volKey];
                const isDownloading = progress?.status === 'downloading';

                return (
                  <div
                    key={volKey}
                    data-volume-card={volKey}
                    className={`rounded-2xl bg-[#23060F] border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isPdfSaved
                        ? 'border-[#FACC15]/80'
                        : isImported
                          ? 'border-[#FACC15]/45'
                          : 'border-[#FACC15]/20'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-[#3D0B1A] border border-[#FACC15]/50 font-bold text-[#FACC15]">
                          {vol.title}
                        </span>
                        <span className="text-[#D6B4BC] tabular-nums">
                          {vol.pagesCount.toLocaleString('en-US')} صفحة ·{' '}
                          {formatBytes(vol.pdfSizeBytes)}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                        {isPdfSaved ? (
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              PDF أصلي محفوظ محلياً
                              {extractedPagesCount > 0 ? ` (${extractedPagesCount} ص نص)` : ''}
                            </span>
                          </span>
                        ) : isImported ? (
                          <span className="inline-flex items-center gap-1 text-[#FEF08A] font-bold">
                            <FileText className="w-3.5 h-3.5" />
                            <span>متن نصي جاهز دون إنترنت ({extractedPagesCount} ص)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#D6B4BC]">
                            <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                            <span>متاح للتنزيل والحفظ من المصدر الموثق</span>
                          </span>
                        )}
                      </div>

                      {/* Real Streaming Progress Bar */}
                      {progress && (isDownloading || progress.status === 'paused' || progress.status === 'error') && (
                        <div className="mt-3 rounded-xl bg-[#160309] border border-[#FACC15]/25 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] tabular-nums">
                            <span className="text-[#FACC15] font-bold">
                              {isDownloading
                                ? `جاري التنزيل... ${progress.percent}%`
                                : progress.errorMessage || 'متوقف مؤقتاً'}
                            </span>
                            <span className="text-[#D6B4BC]">
                              {formatBytes(progress.loadedBytes)} /{' '}
                              {formatBytes(progress.totalBytes)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#2B0712] overflow-hidden">
                            <div
                              className="h-full bg-[#FACC15] transition-all duration-200"
                              style={{ width: `${Math.max(4, progress.percent)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#FACC15]/15 flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => onOpenBook(activeBook, vol.volumeNumber)}
                        className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>قراءة المجلد</span>
                      </button>

                      {isDownloading ? (
                        <button
                          onClick={() => handleCancelDownload(volKey)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-950/70 hover:bg-amber-900 border border-amber-400/50 text-amber-200 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>إلغاء</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDownloadVolume(activeBook, vol)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-[#FACC15]/40 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1"
                        >
                          <CloudDownload className="w-3.5 h-3.5" />
                          <span>{isPdfSaved ? 'تحديث PDF' : 'تنزيل PDF'}</span>
                        </button>
                      )}

                      {isImported && (
                        <>
                          <button
                            onClick={async () => {
                              const res = await downloadBookDocument(activeBook, vol.volumeNumber);
                              onNotify(`تم تصدير: ${res.fileName}`);
                            }}
                            aria-label={`تصدير ${vol.title}`}
                            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#160309] hover:bg-[#380B19] border border-[#FACC15]/30 text-[#FDF6E9] text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteVolume(activeBook, vol)}
                            aria-label={`حذف ${vol.title} من الجهاز`}
                            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#160309] hover:bg-rose-950/70 border border-rose-400/40 text-rose-200 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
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
