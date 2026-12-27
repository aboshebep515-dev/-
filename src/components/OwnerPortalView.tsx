import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Database,
  Headphones,
  RefreshCw,
  Server,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { AUDIO_SERIES_SOURCE_AUDIT, BOOK_SOURCE_AUDIT } from '../data/authenticSources';
import { AudioSeries, BookItem, LocalAudioRecord, LocalBookRecord } from '../types/heritage';
import {
  ArchiveIntegrityReport,
  formatBytes,
  getAllAudiosFromDb,
  getAllBooksFromDb,
  makeAudioLessonKey,
  verifyLocalDatabaseIntegrity
} from '../utils/localArchiveDb';
import { isImportedPdfRecord } from '../utils/remoteArchiveImport';

interface OwnerPortalViewProps {
  books: BookItem[];
  seriesList: AudioSeries[];
  onNotify: (msg: string) => void;
  onExitPortal: () => void;
}

interface OwnerDashboardPayload {
  legalOwnerName: string;
  passwordProtected: boolean;
  serverHealth: {
    status: 'healthy' | 'degraded';
    uptimeSec: number;
    nodeVersion: string;
    exportZipEndpointReady: boolean;
    corpusDirectoryVerified: boolean;
  };
  catalogOverview: {
    books: {
      totalBooks: number;
      totalVolumes?: number;
      verifiedPdfSources: number;
      textCorpusBooks: number;
      textCorpusVolumesCount?: number;
      textCorpusFilesVerified: number;
      textCorpusTotalPages: number;
      textCorpusCompressedBytes: number;
      imageOnlyPdfBooks: number;
      needsExternalSource: number;
    };
    audios: {
      totalSeries: number;
      totalLessons: number;
    };
  };
}

export const OwnerPortalView: React.FC<OwnerPortalViewProps> = ({
  books,
  seriesList,
  onNotify,
  onExitPortal
}) => {
  const [dashboard, setDashboard] = useState<OwnerDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<'overview' | 'books' | 'audios'>('overview');

  const [bookRecords, setBookRecords] = useState<Map<string, LocalBookRecord>>(new Map());
  const [audioRecords, setAudioRecords] = useState<Map<string, LocalAudioRecord>>(new Map());
  const [integrityReport, setIntegrityReport] = useState<ArchiveIntegrityReport | null>(null);
  const [storageQuota, setStorageQuota] = useState<{ usage: number; quota: number } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [res, bArr, aArr, integrity] = await Promise.all([
        fetch('/api/owner/dashboard', { cache: 'no-store' }),
        getAllBooksFromDb().catch(() => [] as LocalBookRecord[]),
        getAllAudiosFromDb().catch(() => [] as LocalAudioRecord[]),
        verifyLocalDatabaseIntegrity(books, seriesList).catch(() => null)
      ]);

      if (res.ok) {
        const data = (await res.json()) as OwnerDashboardPayload;
        setDashboard(data);
      }

      setBookRecords(new Map(bArr.map((b) => [b.bookId, b])));
      setAudioRecords(new Map(aArr.map((a) => [a.lessonKey, a])));
      if (integrity) setIntegrityReport(integrity);

      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        setStorageQuota({ usage: est.usage || 0, quota: est.quota || 0 });
      }
    } catch {
      onNotify('تعذر تحديث بيانات لوحة المتابعة حالياً');
    } finally {
      setLoading(false);
    }
  }, [books, seriesList, onNotify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const localStats = useMemo(() => {
    let importedBooks = 0;
    let textBooks = 0;
    let pdfBooks = 0;
    let totalBookBytes = 0;

    bookRecords.forEach((rec) => {
      totalBookBytes += rec.sizeBytes;
      if (rec.sourceType === 'imported') {
        importedBooks++;
        if (rec.parsedPages && rec.parsedPages.length > 0) textBooks++;
        if (isImportedPdfRecord(rec)) pdfBooks++;
      }
    });

    let importedAudios = 0;
    let totalAudioBytes = 0;
    audioRecords.forEach((rec) => {
      totalAudioBytes += rec.sizeBytes;
      if (rec.sourceType === 'imported') importedAudios++;
    });

    return {
      importedBooks,
      textBooks,
      pdfBooks,
      importedAudios,
      totalLocalBytes: totalBookBytes + totalAudioBytes
    };
  }, [bookRecords, audioRecords]);

  if (loading && !dashboard) {
    return (
      <div className="py-16 text-center text-sm text-[#D6B4BC]">
        جاري تحميل بيانات المكتبة والخادم...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-b from-[#2E0713] to-[#1A040B] border border-[#FACC15]/45 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#FEF08A]">
                لوحة إدارة ومتابعة الموسوعة (مفتوحة بدون كلمة سر)
              </div>
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15] mt-0.5">
                المالك القانوني: {dashboard?.legalOwnerName || 'أبو شبيب مصباح الجلالي'}
              </h1>
              <p className="text-xs text-[#D6B4BC] mt-1">
                متابعة حالة الكتب الموثقة والسلاسل الصوتية والتخزين المحلي وسلامة الخادم
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/35 text-xs font-bold text-[#FACC15] hover:bg-[#380B19] inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث البيانات</span>
            </button>

            <button
              type="button"
              onClick={onExitPortal}
              className="px-3.5 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-xs font-bold text-[#D6B4BC] hover:text-[#FACC15] inline-flex items-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>العودة للتطبيق</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#FACC15]/20 text-xs font-bold">
          {(
            [
              ['overview', 'نظرة عامة وحالة النظام'],
              ['books', `الكتب الموثقة (${dashboard?.catalogOverview.books.totalBooks ?? books.length})`],
              ['audios', `السلاسل الصوتية (${dashboard?.catalogOverview.audios.totalSeries ?? seriesList.length})`]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`px-3.5 py-2 rounded-xl border transition-colors ${
                activeSection === id
                  ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                  : 'bg-[#160309] text-[#E2C7CD] border-[#FACC15]/25 hover:border-[#FACC15]/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview */}
      {activeSection === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15]">
                <BookOpen className="w-4 h-4" />
                <span>الكتب الموثقة</span>
              </div>
              <div className="font-amiri text-2xl font-bold text-[#FDF6E9] tabular-nums">
                {dashboard?.catalogOverview.books.totalBooks ?? books.length} كتاباً ·{' '}
                {dashboard?.catalogOverview.books.totalVolumes ?? 68} مجلداً
              </div>
              <div className="text-xs text-[#D6B4BC] tabular-nums">
                {dashboard?.catalogOverview.books.textCorpusBooks ?? 46} نص كامل (
                {(dashboard?.catalogOverview.books.textCorpusTotalPages ?? 0).toLocaleString('en-US')} ص) +{' '}
                {dashboard?.catalogOverview.books.imageOnlyPdfBooks ?? 3} PDF مصوّر
              </div>
            </div>

            <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15]">
                <Headphones className="w-4 h-4" />
                <span>السلاسل الصوتية</span>
              </div>
              <div className="font-amiri text-2xl font-bold text-[#FDF6E9] tabular-nums">
                {dashboard?.catalogOverview.audios.totalSeries ?? seriesList.length} سلسلة ·{' '}
                {dashboard?.catalogOverview.audios.totalLessons ?? 912} درساً
              </div>
              <div className="text-xs text-[#D6B4BC] tabular-nums">
                محفوظ MP3 محلياً بهذا المتصفح: {localStats.importedAudios} /{' '}
                {dashboard?.catalogOverview.audios.totalLessons ?? 912}
              </div>
            </div>

            <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15]">
                <Database className="w-4 h-4" />
                <span>التخزين المحلي (IndexedDB)</span>
              </div>
              <div className="font-amiri text-2xl font-bold text-[#FDF6E9] tabular-nums">
                {formatBytes(localStats.totalLocalBytes)}
              </div>
              <div className="text-xs text-[#D6B4BC] tabular-nums">
                كتب محفوظة: {localStats.importedBooks} ({localStats.textBooks} نص · {localStats.pdfBooks} PDF)
                {storageQuota
                  ? ` · المتاح: ${formatBytes(Math.max(0, storageQuota.quota - storageQuota.usage))}`
                  : ''}
              </div>
            </div>

            <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15]">
                <Server className="w-4 h-4" />
                <span>سلامة التطبيق والخادم</span>
              </div>
              <div className="font-amiri text-2xl font-bold text-emerald-300">
                {dashboard?.serverHealth.status === 'healthy' && integrityReport?.isHealthy
                  ? 'سليم ومتطابق 100%'
                  : 'يعمل — يراجع التفاصيل'}
              </div>
              <div className="text-xs text-[#D6B4BC] tabular-nums">
                ملفات المتون على الخادم: {dashboard?.catalogOverview.books.textCorpusFilesVerified ?? 0}/
                {dashboard?.catalogOverview.books.textCorpusVolumesCount ?? 0}
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-[#23060F] border border-[#FACC15]/30 p-5 space-y-2 text-xs text-[#E2C7CD]">
            <div className="flex items-center gap-2 font-bold text-sm text-[#FACC15]">
              <ShieldCheck className="w-4 h-4" />
              <span>ملخص حالة التطبيق</span>
            </div>
            <div>اسم المالك القانوني: <strong className="text-[#FDF6E9]">{dashboard?.legalOwnerName || 'أبو شبيب مصباح الجلالي'}</strong></div>
            <div>الحماية بكلمة سر / PIN: <strong className="text-emerald-300">تمت إزالتها بالكامل بناءً على طلبك</strong></div>
            {dashboard && (
              <div>حزم المتون المضغوطة على الخادم: <strong className="text-[#FDF6E9]">{formatBytes(dashboard.catalogOverview.books.textCorpusCompressedBytes)}</strong></div>
            )}
          </div>
        </div>
      )}

      {/* Books Tab */}
      {activeSection === 'books' && (
        <div className="rounded-3xl bg-[#23060F] border border-[#FACC15]/30 p-5 space-y-3">
          <h2 className="font-amiri text-xl font-bold text-[#FACC15]">
            جرد الكتب الموثقة ({books.length} كتاباً)
          </h2>
          <div className="space-y-2 max-h-[540px] overflow-y-auto">
            {books.map((book) => {
              const audit = BOOK_SOURCE_AUDIT[book.id];
              const rec = bookRecords.get(book.id);
              const isImported = rec?.sourceType === 'imported';
              const hasPdf = Boolean(rec && isImportedPdfRecord(rec));
              const pagesCount = rec?.parsedPages?.length || 0;
              return (
                <div
                  key={book.id}
                  className="p-3 rounded-2xl bg-[#160309] border border-[#FACC15]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#FDF6E9]">
                      <span className="text-[#FACC15] ml-1.5" dir="ltr">[{book.id}]</span>
                      {book.title}
                    </div>
                    <div className="text-[#D6B4BC] mt-0.5">
                      {book.category} · {book.volumes} · {book.pages} ص فهرسية
                      {audit?.verifiedArchiveId ? ` · معرف الأرشيف: ${audit.verifiedArchiveId}` : ''}
                    </div>
                  </div>
                  <div className="shrink-0 font-bold tabular-nums">
                    {hasPdf && pagesCount > 0 ? (
                      <span className="px-2 py-1 rounded-lg bg-emerald-950 text-emerald-300">
                        PDF أصلي + نص ({pagesCount} ص)
                      </span>
                    ) : hasPdf ? (
                      <span className="px-2 py-1 rounded-lg bg-emerald-950 text-emerald-300">
                        PDF مصوّر محفوظ ({formatBytes(rec!.sizeBytes)})
                      </span>
                    ) : isImported && pagesCount > 0 ? (
                      <span className="px-2 py-1 rounded-lg bg-[#270710] border border-[#FACC15]/40 text-[#FEF08A]">
                        متن نصي محفوظ ({pagesCount} ص)
                      </span>
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-[#3D0B1A] text-amber-200">
                        متاح بالأرشيف
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Audios Tab */}
      {activeSection === 'audios' && (
        <div className="rounded-3xl bg-[#23060F] border border-[#FACC15]/30 p-5 space-y-3">
          <h2 className="font-amiri text-xl font-bold text-[#FACC15]">
            السلاسل الصوتية الاثنتا عشرة (912 درساً)
          </h2>
          <div className="space-y-2">
            {seriesList.map((series) => {
              const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
              let importedCount = 0;
              let bytes = 0;
              for (const lesson of series.lessons) {
                const rec = audioRecords.get(makeAudioLessonKey(series.id, lesson.id));
                if (rec?.sourceType === 'imported') {
                  importedCount++;
                  bytes += rec.sizeBytes;
                }
              }
              return (
                <div
                  key={series.id}
                  className="p-3.5 rounded-2xl bg-[#160309] border border-[#FACC15]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#FDF6E9] text-sm">{series.title}</div>
                    <div className="text-[#D6B4BC] mt-0.5">
                      {series.category} · المصدر الموثق:{' '}
                      <span dir="ltr" className="text-[#FACC15]">{audit?.verifiedArchiveId}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0 font-bold tabular-nums">
                    <span className="px-2.5 py-1 rounded-lg bg-[#270710] text-[#FDF6E9]">
                      الدروس: {series.lessons.length}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-300">
                      محفوظ محلياً: {importedCount} ({formatBytes(bytes)})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
