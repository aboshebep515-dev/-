import React, { useEffect, useRef, useState } from 'react';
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
  SkipBack,
  SkipForward,
  Volume2
} from 'lucide-react';
import { AUDIO_SERIES_SOURCE_AUDIT } from '../data/authenticSources';
import { AudioLesson, AudioSeries } from '../types/heritage';
import {
  downloadAllAudiosCatalog,
  downloadAudioLessonPackage,
  downloadAudioSeriesFull
} from '../utils/download';
import { formatBytes, getAudioFromDb, makeAudioLessonKey } from '../utils/localArchiveDb';
import {
  fetchArchiveCombinedAudioTracks,
  importArchiveAudioTrackToDb,
  loadImportCheckpoint,
  saveImportCheckpoint
} from '../utils/remoteArchiveImport';

interface AudioLibraryViewProps {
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

export const AudioLibraryView: React.FC<AudioLibraryViewProps> = ({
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
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [activeSeries, setActiveSeries] = useState<AudioSeries>(initialSeries || seriesList[0]);
  const [activeLesson, setActiveLesson] = useState<AudioLesson>(
    (initialSeries || seriesList[0]).lessons[0]
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [realDurationSec, setRealDurationSec] = useState<number | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [voiceActive, setVoiceActive] = useState(false);
  const [importedAudioUrl, setImportedAudioUrl] = useState<string | null>(null);
  const [importedFileName, setImportedFileName] = useState<string | null>(null);
  const [importingSeriesId, setImportingSeriesId] = useState<string | null>(null);
  const [importingLessonKey, setImportingLessonKey] = useState<string | null>(null);
  const [seriesImportStatus, setSeriesImportStatus] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seriesImportAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialSeries) {
      setActiveSeries(initialSeries);
      setActiveLesson(initialSeries.lessons[0]);
      setElapsedSec(0);
      setIsPlaying(false);
    }
  }, [initialSeries]);

  // Load real imported audio file from IndexedDB whenever the active lesson changes
  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    setImportedAudioUrl(null);
    setImportedFileName(null);
    setRealDurationSec(null);

    getAudioFromDb(activeSeries.id, activeLesson.id)
      .then((rec) => {
        if (cancelled || !rec || rec.sourceType !== 'imported') return;
        objectUrl = URL.createObjectURL(rec.blob);
        setImportedAudioUrl(objectUrl);
        setImportedFileName(rec.fileName);
      })
      .catch(() => {
        // ignore
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [activeSeries.id, activeLesson.id, importedAudioKeys]);

  // Sync playbackRate and auto-play when switching lessons with imported audio
  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl || !importedAudioUrl) return;
    audioEl.playbackRate = playbackSpeed;
    if (isPlaying && audioEl.paused) {
      audioEl.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, [playbackSpeed, importedAudioUrl, isPlaying]);

  // Timer fallback only when there is no real imported HTML5 audio stream
  useEffect(() => {
    if (importedAudioUrl) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (isPlaying) {
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev + 1 >= activeLesson.durationSec) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, Math.round(1000 / playbackSpeed));
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, playbackSpeed, activeLesson.durationSec, importedAudioUrl]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceActive(false);
  };

  const togglePlay = () => {
    if (importedAudioUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().catch(() => {
          setIsPlaying(false);
          onNotify('اضغط تشغيل مرة أخرى لبدء الصوت');
        });
        setIsPlaying(true);
      }
      return;
    }

    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
    } else {
      setIsPlaying(true);
    }
  };

  const toggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (voiceActive) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${activeLesson.title}. ${activeLesson.transcriptExcerpt}`
    );
    utterance.lang = 'ar-SA';
    utterance.rate = playbackSpeed;
    utterance.onend = () => setVoiceActive(false);
    utterance.onerror = () => setVoiceActive(false);
    setVoiceActive(true);
    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const selectSeries = (series: AudioSeries) => {
    stopSpeech();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setActiveSeries(series);
    setActiveLesson(series.lessons[0]);
    setElapsedSec(0);
    setIsPlaying(false);
  };

  const selectLesson = (lesson: AudioLesson) => {
    stopSpeech();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setActiveLesson(lesson);
    setElapsedSec(0);
    setIsPlaying(true);
  };

  const formatTime = (seconds: number) => {
    const total = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const categories = ['الكل', 'العقيدة والتوحيد', 'الفقه وأحكامه', 'الحديث والفقه', 'المنهج والسنة', 'الفتاوى'];

  const filteredSeries =
    selectedCategory === 'الكل'
      ? seriesList
      : seriesList.filter((s) => s.category === selectedCategory);

  const currentLessonIndex = activeSeries.lessons.findIndex((l) => l.id === activeLesson.id);
  const effectiveDuration = realDurationSec || activeLesson.durationSec;
  const activeSeriesImportedCount = activeSeries.lessons.filter((l) =>
    importedAudioKeys.has(makeAudioLessonKey(activeSeries.id, l.id))
  ).length;

  useEffect(() => {
    return () => {
      seriesImportAbortRef.current?.abort();
    };
  }, []);

  const handleStopSeriesImport = () => {
    seriesImportAbortRef.current?.abort();
    setImportingSeriesId(null);
    setSeriesImportStatus('تم إيقاف استيراد السلسلة مؤقتاً — يمكنك الاستئناف في أي وقت.');
  };

  const handleImportSeriesAudio = async (series: AudioSeries) => {
    if (importingSeriesId) return;
    const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
    if (!audit?.verifiedArchiveId) {
      onNotify('لا يوجد مصدر أرشيفي موثق لهذه السلسلة');
      return;
    }

    const controller = new AbortController();
    seriesImportAbortRef.current = controller;
    setImportingSeriesId(series.id);
    setSeriesImportStatus(`جاري جلب فهرس التسجيلات الأصلية لـ ${series.title}...`);

    let importedNow = 0;
    try {
      const tracks = await fetchArchiveCombinedAudioTracks(
        audit.verifiedArchiveId,
        audit.secondaryArchiveId,
        controller.signal,
        audit.extraArchiveIds
      );
      if (tracks.length === 0) {
        throw new Error('لم يتم العثور على ملفات MP3 في مصدر السلسلة');
      }

      const cp = loadImportCheckpoint();
      for (let i = 0; i < series.lessons.length; i++) {
        if (controller.signal.aborted) break;
        const lesson = series.lessons[i];
        const track = tracks[i];
        if (!track) break;

        const key = makeAudioLessonKey(series.id, lesson.id);
        const existing = await getAudioFromDb(series.id, lesson.id);
        if (existing?.sourceType === 'imported' && existing.sizeBytes > 1024) {
          continue;
        }

        setSeriesImportStatus(
          `جاري تنزيل وفحص الدرس ${i + 1} / ${series.lessons.length}: ${lesson.title}...`
        );
        try {
          await importArchiveAudioTrackToDb(
            series,
            lesson,
            track,
            track.archiveItemId || audit.verifiedArchiveId,
            controller.signal
          );
          importedNow++;
          if (!cp.audioCompletedKeys.includes(key)) {
            cp.audioCompletedKeys.push(key);
          }
          cp.lastAudioKey = key;
          cp.updatedAt = new Date().toISOString();
          saveImportCheckpoint(cp);
          onDatabaseChanged?.();
        } catch (err) {
          if (controller.signal.aborted) break;
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setSeriesImportStatus('انقطع الاتصال بالشبكة — توقف الاستيراد مع حفظ التقدم.');
            break;
          }
          onNotify(err instanceof Error ? err.message : `تعذر استيراد الدرس ${lesson.id}`);
        }
      }

      if (!controller.signal.aborted) {
        setSeriesImportStatus(
          importedNow > 0
            ? `اكتمل حفظ ${importedNow} درساً صوتياً جديداً في قاعدة البيانات المحلية.`
            : 'جميع دروس السلسلة المتاحة محفوظة بالفعل في قاعدة البيانات.'
        );
        onNotify(`اكتمل تحديث الصوتيات في القاعدة (${series.title})`);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setSeriesImportStatus(err instanceof Error ? err.message : 'تعذر جلب ملفات السلسلة');
      }
    } finally {
      setImportingSeriesId(null);
      seriesImportAbortRef.current = null;
    }
  };

  const handleImportSingleLessonAudio = async (series: AudioSeries, lesson: AudioLesson, idx: number) => {
    const key = makeAudioLessonKey(series.id, lesson.id);
    if (importingLessonKey || importingSeriesId) return;
    const audit = AUDIO_SERIES_SOURCE_AUDIT[series.id];
    if (!audit?.verifiedArchiveId) {
      onNotify('لا يوجد مصدر أرشيفي موثق لهذه السلسلة');
      return;
    }

    setImportingLessonKey(key);
    try {
      const tracks = await fetchArchiveCombinedAudioTracks(
        audit.verifiedArchiveId,
        audit.secondaryArchiveId,
        undefined,
        audit.extraArchiveIds
      );
      const track = tracks[idx];
      if (!track) {
        throw new Error('لم يُعثر على ملف مطابق لترتيب هذا الدرس في الأرشيف');
      }
      const saved = await importArchiveAudioTrackToDb(
        series,
        lesson,
        track,
        track.archiveItemId || audit.verifiedArchiveId
      );
      const cp = loadImportCheckpoint();
      if (!cp.audioCompletedKeys.includes(key)) {
        cp.audioCompletedKeys.push(key);
      }
      cp.lastAudioKey = key;
      cp.updatedAt = new Date().toISOString();
      saveImportCheckpoint(cp);
      onDatabaseChanged?.();
      onNotify(`تم حفظ صوت الدرس (${formatBytes(saved.sizeBytes)}) بالقاعدة`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر جلب صوت الدرس');
    } finally {
      setImportingLessonKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {importedAudioUrl && (
        <audio
          ref={audioRef}
          src={importedAudioUrl}
          onLoadedMetadata={(e) => {
            e.currentTarget.playbackRate = playbackSpeed;
            const dur = Math.floor(e.currentTarget.duration);
            if (dur > 0) setRealDurationSec(dur);
            if (isPlaying && e.currentTarget.paused) {
              e.currentTarget.play().catch(() => setIsPlaying(false));
            }
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(e) => {
            setElapsedSec(Math.floor(e.currentTarget.currentTime));
          }}
          onError={() => {
            setIsPlaying(false);
            onNotify('تعذر تشغيل الملف الصوتي المستورد؛ تأكد من سلامة الملف وصيغته.');
          }}
          onEnded={() => {
            setIsPlaying(false);
            setElapsedSec(0);
          }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
            المكتبة الصوتية للعلامة صالح الفوزان
          </h1>
          <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
            {seriesList.length} سلسلة علمية · الشروح الصوتية والدروس الأسبوعية وفتاوى نور على الدرب
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onOpenDatabase}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/35 text-[#FACC15] text-xs font-bold hover:bg-[#380B19]"
          >
            <Database className="w-4 h-4" />
            <span>استيراد صوتيات</span>
          </button>

          <button
            onClick={async () => {
              try {
                await downloadAllAudiosCatalog(seriesList);
                onNotify(`تم حفظ فهرس جميع السلاسل الصوتية (${seriesList.length} سلسلة)`);
              } catch (err) {
                onNotify(err instanceof Error ? err.message : 'تعذر حفظ فهرس الصوتيات');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل جميع الصوتيات</span>
          </button>

          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:bg-[#380B19] shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>
        </div>
      </div>

      {/* Active Audio Player Panel */}
      <div className="rounded-3xl bg-gradient-to-b from-[#320916] to-[#1D040C] border border-[#FACC15]/40 p-4 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-[#FEF08A]">{activeSeries.title}</span>
                {importedFileName && (
                  <span className="px-2 py-0.5 rounded bg-[#3D0B1A] border border-[#FACC15] text-[10px] font-bold text-[#FACC15]">
                    صوت مستورد من القاعدة
                  </span>
                )}
              </div>
              <h2 className="font-amiri text-lg sm:text-xl font-bold text-[#FDF6E9] mt-0.5">
                {activeLesson.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {importingSeriesId === activeSeries.id ? (
              <button
                onClick={handleStopSeriesImport}
                className="px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#160309] text-xs font-bold inline-flex items-center gap-1"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span>إيقاف الاستيراد</span>
              </button>
            ) : (
              <button
                disabled={Boolean(importingSeriesId)}
                onClick={() => handleImportSeriesAudio(activeSeries)}
                title="جلب وحفظ جميع ملفات MP3 الأصلية للسلسلة في القاعدة"
                className="px-2.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
              >
                <CloudDownload className="w-3.5 h-3.5" />
                <span>حفظ MP3 للسلسلة ({activeSeriesImportedCount}/{activeSeries.lessons.length})</span>
              </button>
            )}

            <button
              onClick={async () => {
                await downloadAudioSeriesFull(activeSeries);
                onNotify(`تم تنزيل السلسلة الكاملة: ${activeSeries.title}`);
              }}
              title="تنزيل السلسلة كاملة"
              className="px-2.5 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-xs font-bold text-[#FACC15] hover:border-[#FACC15] inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تنزيل السلسلة</span>
            </button>

            <button
              onClick={() => onToggleSaveSeries(activeSeries)}
              aria-label="حفظ السلسلة"
              className="p-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-[#FACC15] hover:border-[#FACC15]"
            >
              <Bookmark
                className={`w-4 h-4 ${
                  savedIds.includes(`audio-${activeSeries.id}`) ? 'fill-[#FACC15]' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {seriesImportStatus && (
          <div className="mt-3 rounded-xl bg-[#160309] border border-[#FACC15]/35 px-3 py-2 text-xs font-bold text-[#FEF08A] flex items-center gap-2">
            {importingSeriesId && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
            <span>{seriesImportStatus}</span>
          </div>
        )}

        <p className="mt-3 text-xs sm:text-sm text-[#E2C7CD] leading-relaxed">
          {activeLesson.summary}
        </p>

        {/* Progress Scrubber */}
        <div className="mt-4">
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            value={elapsedSec}
            onChange={(e) => {
              const nextSec = Number(e.target.value);
              setElapsedSec(nextSec);
              if (importedAudioUrl && audioRef.current) {
                audioRef.current.currentTime = nextSec;
              }
            }}
            aria-label="شريط تقدم الدرس الصوتي"
            className="w-full accent-[#FACC15] cursor-pointer"
          />
          <div className="flex items-center justify-between text-xs text-[#D6B4BC] tabular-nums mt-1">
            <span>{formatTime(elapsedSec)}</span>
            <span>{realDurationSec ? formatTime(realDurationSec) : activeLesson.duration}</span>
          </div>
        </div>

        {/* Player Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const prev = activeSeries.lessons[Math.max(0, currentLessonIndex - 1)];
                if (prev) selectLesson(prev);
              }}
              disabled={currentLessonIndex <= 0}
              className="w-10 h-10 rounded-xl bg-[#160309] border border-[#FACC15]/25 flex items-center justify-center text-[#FACC15] disabled:opacity-40"
              aria-label="الدرس السابق"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={togglePlay}
              className="h-11 px-5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] font-bold text-sm flex items-center gap-2 transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل الدرس'}</span>
            </button>

            <button
              onClick={() => {
                const next =
                  activeSeries.lessons[
                    Math.min(activeSeries.lessons.length - 1, currentLessonIndex + 1)
                  ];
                if (next) selectLesson(next);
              }}
              disabled={currentLessonIndex >= activeSeries.lessons.length - 1}
              className="w-10 h-10 rounded-xl bg-[#160309] border border-[#FACC15]/25 flex items-center justify-center text-[#FACC15] disabled:opacity-40"
              aria-label="الدرس التالي"
            >
              <SkipBack className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleReadAloud}
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                voiceActive
                  ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                  : 'bg-[#160309] text-[#FEF08A] border-[#FACC15]/30 hover:border-[#FACC15]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{voiceActive ? 'إيقاف القراءة' : 'قراءة النص صوتياً'}</span>
            </button>

            <button
              onClick={async () => {
                const res = await downloadAudioLessonPackage(activeSeries, activeLesson);
                onNotify(`جاري تنزيل: ${res.fileName}`);
              }}
              className="px-3 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:border-[#FACC15] flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تنزيل الدرس</span>
            </button>

            <button
              onClick={() =>
                setPlaybackSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))
              }
              className="px-3 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-xs font-bold text-[#FDF6E9] tabular-nums"
            >
              {playbackSpeed}x
            </button>
          </div>
        </div>

        {/* Transcript Excerpt */}
        <div className="mt-4 rounded-2xl bg-[#160309]/85 border border-[#FACC15]/15 p-3.5">
          <span className="text-xs font-bold text-[#FACC15]">مقتطف مفرغ من الدرس:</span>
          <p className="font-amiri text-base text-[#FDF6E9] leading-relaxed mt-1">
            {activeLesson.transcriptExcerpt}
          </p>
        </div>

        {/* Lessons in Selected Series */}
        <div className="mt-4 space-y-2">
          <h3 className="text-xs font-bold text-[#D6B4BC]">
            الدروس المتاحة في هذه السلسلة ({activeSeries.lessons.length}):
          </h3>
          <div className="grid gap-2">
            {activeSeries.lessons.map((lesson, idx) => {
              const isCurrent = lesson.id === activeLesson.id;
              const lessonKey = makeAudioLessonKey(activeSeries.id, lesson.id);
              const isLessonImported = importedAudioKeys.has(lessonKey);
              const isFetchingThis = importingLessonKey === lessonKey;
              return (
                <div
                  key={lesson.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                    isCurrent
                      ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                      : 'bg-[#160309] border-[#FACC15]/15 text-[#FDF6E9] hover:border-[#FACC15]/50'
                  }`}
                >
                  <button
                    onClick={() => selectLesson(lesson)}
                    className="flex-1 text-right text-xs sm:text-sm font-semibold flex flex-wrap items-center gap-2"
                  >
                    <span>{lesson.title}</span>
                    {isLessonImported && (
                      <span className="px-1.5 py-0.5 rounded bg-[#270710] border border-[#FACC15]/50 text-[10px] text-[#FACC15]">
                        MP3 مستورد
                      </span>
                    )}
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs text-[#D6B4BC] tabular-nums">
                      {lesson.duration}
                    </span>
                    {!isLessonImported && (
                      <button
                        disabled={Boolean(importingLessonKey || importingSeriesId)}
                        onClick={() => handleImportSingleLessonAudio(activeSeries, lesson, idx)}
                        aria-label={`جلب MP3 للدرس ${lesson.title}`}
                        title="جلب MP3 الأصلي وحفظه بالقاعدة"
                        className="px-2 py-1 rounded-lg bg-[#270710] border border-[#FACC15]/40 text-[#FEF08A] hover:border-[#FACC15] text-[10px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        {isFetchingThis ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <CloudDownload className="w-3 h-3" />
                        )}
                        <span>{isFetchingThis ? 'جاري...' : 'MP3'}</span>
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        const res = await downloadAudioLessonPackage(activeSeries, lesson);
                        onNotify(`جاري تنزيل: ${res.fileName}`);
                      }}
                      aria-label={`تنزيل ${lesson.title}`}
                      className="p-1.5 rounded-lg bg-[#270710] border border-[#FACC15]/25 text-[#FACC15] hover:border-[#FACC15]"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
              selectedCategory === cat
                ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                : 'bg-[#270710] text-[#E2C7CD] border-[#FACC15]/25 hover:border-[#FACC15]/60'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Series Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredSeries.map((series) => {
          const isSelected = series.id === activeSeries.id;
          return (
            <div
              key={series.id}
              className={`text-right p-4 rounded-2xl border flex flex-col justify-between transition-colors ${
                isSelected
                  ? 'bg-[#360A18] border-[#FACC15]'
                  : 'bg-[#23060F] border-[#FACC15]/20 hover:border-[#FACC15]/50'
              }`}
            >
              <button onClick={() => selectSeries(series)} className="text-right w-full">
                <div className="flex items-center justify-between gap-2 text-xs text-[#FACC15] font-bold">
                  <span>{series.category}</span>
                  <span className="tabular-nums text-[#D6B4BC]">
                    {series.lessonsCount} درساً · {series.totalDuration}
                  </span>
                </div>
                <h3 className="font-amiri text-lg font-bold text-[#FDF6E9] mt-1.5">
                  {series.title}
                </h3>
                <p className="text-xs text-[#D6B4BC] mt-1.5 leading-relaxed line-clamp-2">
                  {series.description}
                </p>
              </button>

              <div className="mt-3 pt-2.5 border-t border-[#FACC15]/15 flex items-center justify-between gap-2">
                <button
                  onClick={() => selectSeries(series)}
                  className="text-xs font-bold text-[#FACC15] hover:underline"
                >
                  فتح الدروس
                </button>
                <button
                  onClick={async () => {
                    await downloadAudioSeriesFull(series);
                    onNotify(`جاري تنزيل السلسلة: ${series.title}`);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#160309] border border-[#FACC15]/30 text-[11px] font-bold text-[#FACC15] hover:border-[#FACC15] inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل السلسلة</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
