import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CloudDownload,
  Database,
  Download,
  Headphones,
  Loader2,
  Pause,
  PauseCircle,
  Play,
  Search,
  SkipBack,
  SkipForward,
  X
} from 'lucide-react';
import { AUDIO_LESSON_TRACK_FILE_MAP, AUDIO_SERIES_SOURCE_AUDIT } from '../data/authenticSources';
import { AudioLesson, AudioSeries } from '../types/heritage';
import {
  downloadAllAudiosCatalog,
  downloadAudioLessonPackage,
  downloadAudioSeriesFull
} from '../utils/download';
import { formatBytes, getAudioFromDb, makeAudioLessonKey } from '../utils/localArchiveDb';
import {
  ArchiveAudioTrack,
  fetchArchiveCombinedAudioTracks,
  importArchiveAudioTrackToDb,
  loadImportCheckpoint,
  saveImportCheckpoint
} from '../utils/remoteArchiveImport';

interface AudioSeriesViewProps {
  seriesList: AudioSeries[];
  initialSeries?: AudioSeries | null;
  savedIds: string[];
  importedAudioKeys: Set<string>;
  onToggleSaveSeries: (series: AudioSeries) => void;
  onOpenDatabase: () => void;
  onDatabaseChanged?: () => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

export const AudioSeriesView: React.FC<AudioSeriesViewProps> = ({
  seriesList,
  initialSeries = null,
  savedIds,
  importedAudioKeys,
  onToggleSaveSeries,
  onOpenDatabase,
  onDatabaseChanged,
  onNotify,
  onBackHome
}) => {
  // Strictly 2 screens: 'series' grid -> 'lessons' list
  const [selectedSeries, setSelectedSeries] = useState<AudioSeries | null>(initialSeries);
  const [seriesQuery, setSeriesQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [lessonQuery, setLessonQuery] = useState('');

  const [activeLesson, setActiveLesson] = useState<AudioLesson | null>(
    initialSeries?.lessons[0] || null
  );
  const [streamTracks, setStreamTracks] = useState<ArchiveAudioTrack[]>([]);
  const [loadingTracks, setLoadingTracks] = useState(false);

  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [remoteStreamUrl, setRemoteStreamUrl] = useState<string | null>(null);
  const [audioSourceLabel, setAudioSourceLabel] = useState<string>('');
  const [audioLoading, setAudioLoading] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);

  const [importingSeriesId, setImportingSeriesId] = useState<string | null>(null);
  const [importingLessonKey, setImportingLessonKey] = useState<string | null>(null);
  const [downloadingPackageKey, setDownloadingPackageKey] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lessonAbortRef = useRef<AbortController | null>(null);
  const packageAbortRef = useRef<AbortController | null>(null);
  const sourceKeyRef = useRef('');
  const objectUrlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    []
  );
  const seriesImportAbortRef = useRef<AbortController | null>(null);

  const totalLessonsCount = useMemo(
    () => seriesList.reduce((acc, s) => acc + s.lessonsCount, 0),
    [seriesList]
  );

  useEffect(() => {
    if (initialSeries) {
      setSelectedSeries(initialSeries);
      setActiveLesson(initialSeries.lessons[0] || null);
    }
  }, [initialSeries]);

  useEffect(() => {
    return () => {
      seriesImportAbortRef.current?.abort();
      lessonAbortRef.current?.abort();
      packageAbortRef.current?.abort();
    };
  }, []);

  // Load verified Archive.org MP3 tracks index when entering a series (for direct streaming via /api/audio-stream)
  useEffect(() => {
    if (!selectedSeries) {
      setStreamTracks([]);
      return;
    }
    const audit = AUDIO_SERIES_SOURCE_AUDIT[selectedSeries.id];
    if (!audit?.verifiedArchiveId) {
      setStreamTracks([]);
      return;
    }
    const controller = new AbortController();
    setLoadingTracks(true);
    fetchArchiveCombinedAudioTracks(
      audit.verifiedArchiveId,
      audit.secondaryArchiveId,
      controller.signal,
      audit.extraArchiveIds
    )
      .then((tracks) => {
        if (!controller.signal.aborted) setStreamTracks(tracks);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStreamTracks([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingTracks(false);
      });

    return () => controller.abort();
  }, [selectedSeries]);

  // Resolve playback URL: prefer IndexedDB offline MP3 blob, else CORS-free /api/audio-stream proxy
  useEffect(() => {
    if (!selectedSeries || !activeLesson) {
      sourceKeyRef.current = '';
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      setLocalAudioUrl(null);
      setRemoteStreamUrl(null);
      setAudioSourceLabel('');
      return;
    }

    let cancelled = false;
    const lessonKey = makeAudioLessonKey(selectedSeries.id, activeLesson.id);
    // Same lesson already has a source: do not restart it just because another download finished
    if (sourceKeyRef.current !== lessonKey) {
      sourceKeyRef.current = '';
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      setLocalAudioUrl(null);
      setRemoteStreamUrl(null);
      setAudioSourceLabel('');
      setElapsedSec(0);
      setDurationSec(activeLesson.durationSec || 0);
    }

    getAudioFromDb(selectedSeries.id, activeLesson.id)
      .then((rec) => {
        if (cancelled || sourceKeyRef.current === lessonKey) return;
        if (rec && rec.sourceType === 'imported' && rec.blob && rec.sizeBytes > 1024) {
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          const objectUrl = URL.createObjectURL(rec.blob);
          objectUrlRef.current = objectUrl;
          sourceKeyRef.current = lessonKey;
          setLocalAudioUrl(objectUrl);
          setAudioSourceLabel('محفوظ على الجهاز (يعمل بلا إنترنت)');
          return;
        }
        const mappedFileName = AUDIO_LESSON_TRACK_FILE_MAP[selectedSeries.id]?.[activeLesson.id];
        const track = mappedFileName
          ? streamTracks.find((candidate) => candidate.name === mappedFileName)
          : undefined;
        if (track?.downloadUrl) {
          sourceKeyRef.current = lessonKey;
          setRemoteStreamUrl(`/api/audio-stream?url=${encodeURIComponent(track.downloadUrl)}`);
          setAudioSourceLabel('بث مباشر موثق عبر وسيط الخادم');
        } else {
          setAudioSourceLabel(
            loadingTracks
              ? 'جاري التحقق من رابط البث...'
              : 'لا يوجد ربط موثق لهذا الدرس بملف صوتي؛ استورد التسجيل المطابق يدوياً من قاعدة البيانات'
          );
        }
      })
      .catch(() => {
        // ignore
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSeries, activeLesson, streamTracks, importedAudioKeys, loadingTracks]);

  const currentSrc = localAudioUrl || remoteStreamUrl;

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !currentSrc) return;
    el.playbackRate = playbackSpeed;
  }, [playbackSpeed, currentSrc]);

  const categories = useMemo(() => {
    const set = new Set<string>(['الكل']);
    seriesList.forEach((s) => set.add(s.category));
    return Array.from(set);
  }, [seriesList]);

  const filteredSeries = useMemo(() => {
    const q = seriesQuery.trim().toLowerCase();
    return seriesList.filter((s) => {
      if (selectedCategory !== 'الكل' && s.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [seriesList, selectedCategory, seriesQuery]);

  const filteredLessons = useMemo(() => {
    if (!selectedSeries) return [];
    const q = lessonQuery.trim().toLowerCase();
    if (!q) return selectedSeries.lessons;
    return selectedSeries.lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        String(l.number).includes(q)
    );
  }, [selectedSeries, lessonQuery]);

  const formatTime = (sec: number) => {
    const total = Math.max(0, Math.floor(sec));
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const openSeries = (series: AudioSeries) => {
    if (audioRef.current) audioRef.current.pause();
    setSelectedSeries(series);
    setActiveLesson(series.lessons[0] || null);
    setLessonQuery('');
    setIsPlaying(false);
    setImportStatus(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playLesson = (lesson: AudioLesson) => {
    setActiveLesson(lesson);
    const lessonKey = makeAudioLessonKey(selectedSeries?.id || '', lesson.id);
    const hasLocalRecording = importedAudioKeys.has(lessonKey);
    const hasVerifiedRemoteMapping = Boolean(
      selectedSeries && AUDIO_LESSON_TRACK_FILE_MAP[selectedSeries.id]?.[lesson.id]
    );
    if (!hasLocalRecording && !hasVerifiedRemoteMapping) {
      setIsPlaying(false);
      onNotify('لا يوجد تسجيل موثّق مربوط بهذا الدرس حتى الآن. يمكنك استيراد الملف المطابق يدوياً من قاعدة البيانات.');
      return;
    }
    setIsPlaying(true);
    window.setTimeout(() => {
      audioRef.current?.play().catch(() => {
        // will auto-play on onCanPlay when stream attaches
      });
    }, 80);
  };

  const togglePlayPause = () => {
    const el = audioRef.current;
    if (!currentSrc || !el) {
      onNotify('اختر درساً متاحاً أو اجلب ملف MP3 أولاً للتشغيل');
      return;
    }
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          onNotify('تعذر بدء التشغيل حالياً؛ تأكد من اتصال الإنترنت أو استورد الملف محلياً');
        });
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleImportSingleLesson = async (series: AudioSeries, lesson: AudioLesson) => {
    const key = makeAudioLessonKey(series.id, lesson.id);
    if (importingLessonKey || importingSeriesId) return;
    const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
    if (!audit?.verifiedArchiveId) {
      onNotify('لا يوجد مصدر أرشيفي موثق لهذه السلسلة');
      return;
    }
    const mappedFileName = AUDIO_LESSON_TRACK_FILE_MAP[series.id]?.[lesson.id];
    if (!mappedFileName) {
      onNotify('لم يُعتمد بعد اسم ملف التسجيل المطابق لهذا الدرس. استخدم الاختيار اليدوي من قاعدة البيانات حتى تتم مراجعة المطابقة.');
      return;
    }
    setImportingLessonKey(key);
    const controller = new AbortController();
    lessonAbortRef.current = controller;
    try {
      const tracks =
        streamTracks.length > 0
          ? streamTracks
          : await fetchArchiveCombinedAudioTracks(
              audit.verifiedArchiveId,
              audit.secondaryArchiveId,
              controller.signal,
              audit.extraArchiveIds
            );
      const track = tracks.find((candidate) => candidate.name === mappedFileName);
      if (!track) {
        throw new Error('لم يُعتمد بعد اسم ملف التسجيل المطابق لهذا الدرس. استخدم الاختيار اليدوي من قاعدة البيانات حتى تتم مراجعة المطابقة.');
      }
      const saved = await importArchiveAudioTrackToDb(
        series,
        lesson,
        track,
        track.archiveItemId || audit.verifiedArchiveId,
        controller.signal,
        (p) => {
          if (!controller.signal.aborted) {
            setImportStatus(`${lesson.title} — ${p.percent}% (${formatBytes(p.loadedBytes)})`);
          }
        }
      );
      if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      setImportStatus(null);
      const cp = loadImportCheckpoint();
      if (!cp.audioCompletedKeys.includes(key)) cp.audioCompletedKeys.push(key);
      cp.lastAudioKey = key;
      cp.updatedAt = new Date().toISOString();
      saveImportCheckpoint(cp);
      onDatabaseChanged?.();
      onNotify(`تم حفظ صوت الدرس (${formatBytes(saved.sizeBytes)}) في القاعدة المحلية`);
    } catch (err) {
      if (controller.signal.aborted) {
        setImportStatus('تم إيقاف التنزيل مؤقتاً — اضغط مرة أخرى للاستئناف.');
      } else {
        onNotify(err instanceof Error ? err.message : 'تعذر جلب صوت الدرس');
      }
    } finally {
      // An older aborted import must not clear the loading state of a newer import.
      if (lessonAbortRef.current === controller) {
        lessonAbortRef.current = null;
        setImportingLessonKey(null);
      }
    }
  };

  const handleDownloadLessonPackage = async (series: AudioSeries, lesson: AudioLesson) => {
    const key = makeAudioLessonKey(series.id, lesson.id);
    if (downloadingPackageKey || importingLessonKey || importingSeriesId) return;
    const controller = new AbortController();
    packageAbortRef.current = controller;
    setDownloadingPackageKey(key);
    try {
      const result = await downloadAudioLessonPackage(series, lesson, controller.signal);
      if (!controller.signal.aborted) {
        onNotify(result.sourceType === 'imported'
          ? `تم تنزيل الملف الصوتي: ${result.fileName}`
          : `تم تنزيل تفريغ الدرس: ${result.fileName}`);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        onNotify(err instanceof Error ? err.message : 'تعذر تنزيل الدرس');
      }
    } finally {
      if (packageAbortRef.current === controller) {
        packageAbortRef.current = null;
        setDownloadingPackageKey(null);
      }
    }
  };

  const handleImportSeries = async (series: AudioSeries) => {
    if (importingSeriesId) return;
    const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
    if (!audit?.verifiedArchiveId) {
      onNotify('لا يوجد مصدر أرشيفي موثق لهذه السلسلة');
      return;
    }

    const controller = new AbortController();
    seriesImportAbortRef.current = controller;
    setImportingSeriesId(series.id);
    setImportStatus(`جاري تجهيز فهرس تسجيلات «${series.title}»...`);

    let added = 0;
    try {
      const lessonMappings = AUDIO_LESSON_TRACK_FILE_MAP[series.id];
      if (!lessonMappings || series.lessons.some((lesson) => !lessonMappings[lesson.id])) {
        throw new Error('لم تكتمل مطابقة ملفات التسجيلات بدروس هذه السلسلة. أوقفنا الاستيراد التلقائي لمنع حفظ تسجيل تحت عنوان درس غير صحيح؛ استخدم الاختيار اليدوي من قاعدة البيانات.');
      }
      const tracks =
        streamTracks.length > 0
          ? streamTracks
          : await fetchArchiveCombinedAudioTracks(
              audit.verifiedArchiveId,
              audit.secondaryArchiveId,
              controller.signal,
              audit.extraArchiveIds
            );
      const cp = loadImportCheckpoint();

      for (let i = 0; i < series.lessons.length; i++) {
        if (controller.signal.aborted) break;
        const lesson = series.lessons[i];
        const mappedFileName = lessonMappings[lesson.id];
        const track = tracks.find((candidate) => candidate.name === mappedFileName);
        if (!track) {
          throw new Error(`ملف التسجيل المعتمد للدرس رقم ${lesson.number} غير موجود في فهرس المصدر.`);
        }
        const key = makeAudioLessonKey(series.id, lesson.id);
        const existing = await getAudioFromDb(series.id, lesson.id);
        if (controller.signal.aborted) break;
        if (existing?.sourceType === 'imported' && existing.sizeBytes > 1024) continue;

        setImportStatus(`جاري حفظ الدرس ${i + 1} / ${series.lessons.length}: ${lesson.title}...`);
        try {
          await importArchiveAudioTrackToDb(
            series,
            lesson,
            track,
            track.archiveItemId || audit.verifiedArchiveId,
            controller.signal,
            (p) => {
              if (controller.signal.aborted) return;
              setImportStatus(
                `جاري حفظ الدرس ${i + 1} / ${series.lessons.length}: ${lesson.title} — ${p.percent}% (${formatBytes(p.loadedBytes)})`
              );
            }
          );
          if (controller.signal.aborted) break;
          added++;
          if (!cp.audioCompletedKeys.includes(key)) cp.audioCompletedKeys.push(key);
          cp.lastAudioKey = key;
          cp.updatedAt = new Date().toISOString();
          saveImportCheckpoint(cp);
          onDatabaseChanged?.();
        } catch (err) {
          if (controller.signal.aborted) break;
          onNotify(err instanceof Error ? err.message : `تعذر استيراد الدرس ${lesson.id}`);
        }
      }

      if (!controller.signal.aborted) {
        setImportStatus(
          added > 0
            ? `تم حفظ ${added} درساً صوتياً جديداً للعمل دون إنترنت.`
            : 'جميع الدروس المتاحة محفوظة مسبقاً على جهازك.'
        );
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setImportStatus(err instanceof Error ? err.message : 'تعذر جلب ملفات السلسلة');
      }
    } finally {
      if (seriesImportAbortRef.current === controller) {
        setImportingSeriesId(null);
        seriesImportAbortRef.current = null;
      }
    }
  };

  // ==================== SCREEN 1: SERIES GRID ====================
  if (!selectedSeries) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold gold-gradient-text">
              المكتبة الصوتية للعلامة صالح الفوزان
            </h1>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1 tabular-nums">
              {seriesList.length} سلسلة علمية · {totalLessonsCount} موضعاً في الفهرس · تشغيل التسجيلات المتاحة أو حفظها محلياً
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenDatabase}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl emerald-card hover:border-amber-400/50 text-amber-300 text-xs font-bold"
            >
              <Database className="w-4 h-4" />
              <span>استيراد صوتيات</span>
            </button>

            <button
              onClick={async () => {
                try {
                  await downloadAllAudiosCatalog(seriesList);
                  onNotify(`تم حفظ فهرس جميع السلاسل (${seriesList.length} سلسلة)`);
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'تعذر حفظ فهرس الصوتيات');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل الفهرس</span>
            </button>

            <button
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl emerald-card hover:border-amber-400/50 text-xs font-bold text-amber-300"
            >
              <ArrowRight className="w-4 h-4" />
              <span>رجوع</span>
            </button>
          </div>
        </div>

        {/* Search & Category */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl emerald-card focus-within:border-amber-400/60">
            <Search className="w-4 h-4 text-[#FACC15] shrink-0" />
            <input
              type="text"
              value={seriesQuery}
              onChange={(e) => setSeriesQuery(e.target.value)}
              placeholder="ابحث باسم السلسلة أو الموضوع..."
              className="w-full bg-transparent text-sm text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none"
            />
            {seriesQuery && (
              <button
                onClick={() => setSeriesQuery('')}
                aria-label="مسح البحث"
                className="p-1 text-[#B88F99] hover:text-amber-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#FACC15] text-[#160309] border-[#FEF08A]'
                    : 'emerald-card text-[#E2C7CD] hover:border-amber-400/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Series Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSeries.map((series) => {
            const importedCount = series.lessons.filter((l) =>
              importedAudioKeys.has(makeAudioLessonKey(series.id, l.id))
            ).length;
            const isSaved = savedIds.includes(`audio-${series.id}`);

            return (
              <div
                key={series.id}
                className="emerald-card emerald-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => openSeries(series)}
                  className="text-right w-full group"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-amber-300">{series.category}</span>
                    <span className="text-[#B88F99] tabular-nums">
                      {series.lessonsCount} درساً · {series.totalDuration}
                    </span>
                  </div>

                  <h2 className="font-amiri text-xl font-bold text-[#FDF6E9] mt-2 group-hover:text-amber-300 transition-colors">
                    {series.title}
                  </h2>

                  <p className="text-xs text-[#E2C7CD] mt-1.5 leading-relaxed line-clamp-2">
                    {series.description}
                  </p>
                </button>

                <div className="pt-3 border-t border-amber-500/15 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openSeries(series)}
                    className="px-4 py-2 min-h-[38px] rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>عرض الدروس ({series.lessonsCount})</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {importedCount > 0 && (
                      <span className="text-[11px] font-bold text-emerald-300 tabular-nums">
                        محفوظ: {importedCount}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleSaveSeries(series)}
                      aria-label={`حفظ سلسلة ${series.title}`}
                      className={`p-2 rounded-xl border ${
                        isSaved
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-[#1D040C] border-amber-500/25 text-amber-300 hover:border-amber-400/60'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-300' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== SCREEN 2: LESSONS LIST & DIRECT PLAYER ====================
  const activeIdx = activeLesson
    ? selectedSeries.lessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const seriesImportedCount = selectedSeries.lessons.filter((l) =>
    importedAudioKeys.has(makeAudioLessonKey(selectedSeries.id, l.id))
  ).length;

  return (
    <div className="space-y-5">
      {currentSrc && (
        <audio
          ref={audioRef}
          src={currentSrc}
          preload="metadata"
          onLoadStart={() => setAudioLoading(true)}
          onCanPlay={(e) => {
            setAudioLoading(false);
            e.currentTarget.playbackRate = playbackSpeed;
            if (isPlaying && e.currentTarget.paused) {
              e.currentTarget.play().catch(() => setIsPlaying(false));
            }
          }}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
              setDurationSec(Math.floor(e.currentTarget.duration));
            }
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setElapsedSec(Math.floor(e.currentTarget.currentTime))}
          onError={() => {
            setAudioLoading(false);
            setIsPlaying(false);
            onNotify('تعذر تشغيل البث حالياً؛ جرّب تنزيل الدرس أو التأكد من الاتصال');
          }}
          onEnded={() => {
            setIsPlaying(false);
            setElapsedSec(0);
          }}
        />
      )}

      {/* Header with Back to Series Grid */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold text-amber-300">{selectedSeries.category}</span>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold gold-gradient-text mt-0.5">
            {selectedSeries.title}
          </h1>
          <p className="text-xs text-[#D6B4BC] mt-1 tabular-nums">
            {selectedSeries.lessonsCount} درساً · {selectedSeries.totalDuration} · محفوظ محلياً: {seriesImportedCount}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {importingSeriesId === selectedSeries.id ? (
            <button
              onClick={() => {
                seriesImportAbortRef.current?.abort();
                setImportingSeriesId(null);
                setImportStatus('تم إيقاف الحفظ مؤقتاً — يمكنك الاستئناف لاحقاً.');
              }}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-amber-500 text-[#160309] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <PauseCircle className="w-4 h-4" />
              <span>إيقاف</span>
            </button>
          ) : (
            <button
              disabled={Boolean(importingSeriesId)}
              onClick={() => handleImportSeries(selectedSeries)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <CloudDownload className="w-4 h-4" />
              <span>حفظ السلسلة MP3</span>
            </button>
          )}

          <button
            onClick={async () => {
              await downloadAudioSeriesFull(selectedSeries);
              onNotify(`تم تنزيل فهرس السلسلة: ${selectedSeries.title}`);
            }}
            className="px-3 py-2 min-h-[40px] rounded-xl emerald-card hover:border-amber-400/50 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل القائمة</span>
          </button>

          <button
            onClick={() => {
              seriesImportAbortRef.current?.abort();
              lessonAbortRef.current?.abort();
              packageAbortRef.current?.abort();
              if (audioRef.current) audioRef.current.pause();
              setIsPlaying(false);
              setImportingSeriesId(null);
              setImportingLessonKey(null);
              setDownloadingPackageKey(null);
              setSelectedSeries(null);
            }}
            className="px-3.5 py-2 min-h-[40px] rounded-xl emerald-card hover:border-amber-400/50 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>كل السلاسل</span>
          </button>
        </div>
      </div>

      {/* Sticky Direct Player Card */}
      {activeLesson && (
        <div className="emerald-card rounded-3xl p-4 sm:p-5 border-amber-400/35 shadow-xl space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
                {audioLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Headphones className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h2 className="font-amiri text-lg sm:text-xl font-bold text-[#FDF6E9] leading-snug">
                  {activeLesson.title}
                </h2>
                <p className="text-[11px] font-bold text-emerald-300 mt-0.5">{audioSourceLabel}</p>
              </div>
            </div>

            <button
              onClick={() => onToggleSaveSeries(selectedSeries)}
              aria-label="حفظ السلسلة"
              className="p-2 rounded-xl bg-[#1D040C] border border-amber-500/25 text-amber-300 shrink-0"
            >
              <Bookmark
                className={`w-4 h-4 ${savedIds.includes(`audio-${selectedSeries.id}`) ? 'fill-amber-300' : ''}`}
              />
            </button>
          </div>

          {importStatus && (
            <div className="rounded-xl bg-[#160309] border border-amber-500/30 px-3 py-2 text-xs font-bold text-amber-200 flex items-center gap-2">
              {importingSeriesId && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
              <span>{importStatus}</span>
            </div>
          )}

          {/* Scrubber */}
          <div>
            <input
              type="range"
              min={0}
              max={Math.max(1, durationSec)}
              value={Math.min(elapsedSec, Math.max(1, durationSec))}
              onChange={(e) => {
                const next = Number(e.target.value);
                setElapsedSec(next);
                if (audioRef.current) audioRef.current.currentTime = next;
              }}
              aria-label="شريط تقدم الدرس"
              className="w-full accent-[#FACC15] cursor-pointer"
            />
            <div className="flex items-center justify-between text-xs text-[#B88F99] tabular-nums mt-1">
              <span>{formatTime(elapsedSec)}</span>
              <span>{durationSec > 0 ? formatTime(durationSec) : activeLesson.duration}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                disabled={activeIdx <= 0}
                onClick={() => {
                  const prev = selectedSeries.lessons[activeIdx - 1];
                  if (prev) playLesson(prev);
                }}
                aria-label="الدرس السابق"
                className="w-10 h-10 rounded-xl bg-[#1D040C] border border-amber-500/25 text-amber-300 flex items-center justify-center disabled:opacity-40"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                onClick={togglePlayPause}
                className="h-11 px-5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] font-extrabold text-sm inline-flex items-center gap-2 transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل الدرس'}</span>
              </button>

              <button
                disabled={activeIdx < 0 || activeIdx >= selectedSeries.lessons.length - 1}
                onClick={() => {
                  const next = selectedSeries.lessons[activeIdx + 1];
                  if (next) playLesson(next);
                }}
                aria-label="الدرس التالي"
                className="w-10 h-10 rounded-xl bg-[#1D040C] border border-amber-500/25 text-amber-300 flex items-center justify-center disabled:opacity-40"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() =>
                setPlaybackSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : s === 1.5 ? 2 : 1))
              }
              className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#1D040C] border border-amber-500/25 text-xs font-bold text-[#FDF6E9] tabular-nums"
            >
              {playbackSpeed}x
            </button>
          </div>
        </div>
      )}

      {/* Lessons Search */}
      <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl emerald-card focus-within:border-amber-400/60">
        <Search className="w-4 h-4 text-[#FACC15] shrink-0" />
        <input
          type="text"
          value={lessonQuery}
          onChange={(e) => setLessonQuery(e.target.value)}
          placeholder="ابحث داخل دروس هذه السلسلة..."
          className="w-full bg-transparent text-sm text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none"
        />
        {lessonQuery && (
          <button
            onClick={() => setLessonQuery('')}
            aria-label="مسح البحث"
            className="p-1 text-[#B88F99] hover:text-amber-300"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Lessons List */}
      <div className="space-y-2">
        {filteredLessons.map((lesson) => {
          const key = makeAudioLessonKey(selectedSeries.id, lesson.id);
          const isImported = importedAudioKeys.has(key);
          const isCurrent = activeLesson?.id === lesson.id;
          const isFetching = importingLessonKey === key;

          return (
            <div
              key={lesson.id}
              className={`rounded-2xl p-3 border flex items-center justify-between gap-2.5 transition-colors ${
                isCurrent
                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                  : 'emerald-card border-amber-500/15 hover:border-amber-400/40'
              }`}
            >
              <button
                type="button"
                onClick={() => playLesson(lesson)}
                className="flex-1 text-right flex items-center gap-3 min-w-0"
              >
                <span className="w-8 h-8 rounded-xl bg-[#1D040C] border border-amber-500/25 text-amber-300 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {lesson.number}
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#FDF6E9] truncate">
                    {lesson.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-[#B88F99] tabular-nums">
                    <span>{lesson.duration}</span>
                    {isImported ? (
                      <span className="text-emerald-300 font-bold">محفوظ أوفلاين</span>
                    ) : !AUDIO_LESSON_TRACK_FILE_MAP[selectedSeries.id]?.[lesson.id] ? (
                      <span className="text-amber-300">لا يوجد تسجيل مطابق معتمد بعد</span>
                    ) : (
                      <span className="text-emerald-300">ملف التسجيل محدد في سجل المطابقة</span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isImported && (
                  <button
                    disabled={Boolean((importingLessonKey && !isFetching) || importingSeriesId || downloadingPackageKey)}
                    onClick={() =>
                      isFetching
                        ? lessonAbortRef.current?.abort()
                        : handleImportSingleLesson(selectedSeries, lesson)
                    }
                    aria-label={`حفظ MP3 للدرس ${lesson.title}`}
                    className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#1D040C] border border-amber-500/30 text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    {isFetching ? <Loader2 className="w-3 h-3 animate-spin" /> : <CloudDownload className="w-3 h-3" />}
                    <span className="hidden sm:inline">{isFetching ? 'جاري...' : 'MP3'}</span>
                  </button>
                )}

                {downloadingPackageKey === key ? (
                  <button
                    onClick={() => packageAbortRef.current?.abort()}
                    aria-label={`إيقاف تنزيل ${lesson.title}`}
                    className="p-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300"
                  >
                    <PauseCircle className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    disabled={Boolean(downloadingPackageKey || importingLessonKey || importingSeriesId)}
                    onClick={() => handleDownloadLessonPackage(selectedSeries, lesson)}
                    aria-label={`تنزيل بيانات ${lesson.title}`}
                    className="p-2 rounded-lg bg-[#1D040C] border border-amber-500/25 text-amber-300 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filteredLessons.length === 0 && (
          <div className="emerald-card rounded-2xl p-6 text-center text-sm text-[#D6B4BC]">
            لا توجد دروس مطابقة لعبارة «{lessonQuery}».
          </div>
        )}
      </div>
    </div>
  );
};
