import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Play,
  Settings,
  Square,
  Volume2
} from 'lucide-react';
import { BookItem, ParsedBookPage } from '../types/heritage';
import { getBookVolumeFromDb } from '../utils/localArchiveDb';

interface TtsEngineInfo {
  packageName: string;
  label: string;
}

interface TtsVoiceInfo {
  name: string;
  shortId: string;
  locale: string;
  status: 'offline' | 'online' | 'not_installed';
  installed: boolean;
  networkRequired?: boolean;
}

interface NativeTtsStatus {
  state: 'ready' | 'ready_no_arabic' | 'unavailable' | 'initializing';
  enginePackage: string;
  savedVoice: string;
  rate: number;
  pitch: number;
  installedArabicCount: number;
  engines: TtsEngineInfo[];
  voices: TtsVoiceInfo[];
}

interface FawzanNativeTtsBridge {
  getTtsStatus?: () => string;
  getEngines?: () => string;
  getVoices?: () => string;
  setEngine?: (pkg: string) => void;
  saveTtsPreferences?: (voiceName: string, rate: number, pitch: number) => void;
  speak?: (text: string, voiceName: string, rate: number, pitch: number) => string;
  stop?: () => void;
  openInstallTtsData?: () => void;
  openTtsSettings?: () => void;
}

interface NativeEventPayload {
  type: 'status' | 'start' | 'done' | 'stop' | 'error';
  code?: string;
  state?: string;
  utteranceId?: string;
  payload?: NativeTtsStatus;
}

const TTS_PREFS_KEY = 'fawzan_tts_reader_prefs_v1';

function getNativeTtsBridge(): FawzanNativeTtsBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { FawzanNative?: FawzanNativeTtsBridge };
  return w.FawzanNative && typeof w.FawzanNative.speak === 'function' ? w.FawzanNative : null;
}

function isAndroidWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android/i.test(ua) && (/\bwv\b/i.test(ua) || /Version\/\d+\.\d+.*Chrome/i.test(ua));
}

function mapTtsErrorCodeToArabic(code?: string): string {
  if (!code) return 'حدث خطأ غير معروف في محرك القراءة الصوتية.';
  if (code === 'code_-8') return 'تعذر بدء النطق بسبب تعارض المخرج الصوتي أو عدم جاهزية المحرك (code_-8).';
  if (code === 'code_-3') return 'المحرك يرفض الشبكة أو يحتاج لتنزيل حزمة الصوت العربي للعمل دون إنترنت (code_-3).';
  if (code === 'code_-1') return 'فشل عام في توليد النطق العربي (code_-1). جرّب اختيار صوت آخر مثبّت.';
  if (code.startsWith('speak_rc_')) return `رفض محرك الصوت طلب القراءة (${code}). أعد اختيار الصوت أو افتح إعدادات TTS.`;
  if (code === 'init_failed') return 'تعذرت تهيئة محرك تحويل النص إلى كلام على الجهاز (init_failed).';
  if (code === 'missing_arabic') return 'بيانات اللغة العربية غير مثبّتة في المحرك الحالي. اضغط «تنزيل بيانات الصوت العربي».';
  if (code === 'unavailable') return 'محرك القراءة الصوتية غير متاح حالياً على هذا الجهاز.';
  return `تعذر تشغيل الصوت (${code}).`;
}

function voiceStatusLabel(status: TtsVoiceInfo['status']): string {
  if (status === 'offline') return 'أوفلاين';
  if (status === 'online') return 'أونلاين';
  return 'غير مثبّت';
}

function splitForTts(text: string, max = 3500): string[] {
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    let cut = rest.lastIndexOf(' ', max);
    if (cut <= 0) cut = max;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

interface TtsBookReaderViewProps {
  books: BookItem[];
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

export const TtsBookReaderView: React.FC<TtsBookReaderViewProps> = ({
  books,
  onNotify,
  onBackHome
}) => {
  const readableBooks = useMemo(
    () => books.filter((b) => b.hasTextCorpus || b.hasTextLayer),
    [books]
  );

  const [selectedBookId, setSelectedBookId] = useState<string>(
    readableBooks[0]?.id || books[0]?.id || ''
  );
  const [selectedVolume, setSelectedVolume] = useState<number>(1);
  const [pages, setPages] = useState<ParsedBookPage[]>([]);
  const [pageIdx, setPageIdx] = useState<number>(0);
  const [loadingBook, setLoadingBook] = useState<boolean>(false);

  // Playback strictly transitions to 'playing' ONLY after actual start event!
  const [playbackState, setPlaybackState] = useState<'idle' | 'starting' | 'playing' | 'error'>('idle');
  const [errorText, setErrorText] = useState<string | null>(null);

  const savedPrefs = useMemo(() => {
    try {
      const raw = localStorage.getItem(TTS_PREFS_KEY);
      if (raw) return JSON.parse(raw) as { engine?: string; voice?: string; rate?: number; pitch?: number };
    } catch {
      // ignore
    }
    return {};
  }, []);

  const [engines, setEngines] = useState<TtsEngineInfo[]>([]);
  const [voices, setVoices] = useState<TtsVoiceInfo[]>([]);
  const [selectedEngine, setSelectedEngine] = useState<string>(savedPrefs.engine || '');
  const [selectedVoice, setSelectedVoice] = useState<string>(savedPrefs.voice || '');
  const [rate, setRate] = useState<number>(typeof savedPrefs.rate === 'number' ? savedPrefs.rate : 1.0);
  const [pitch, setPitch] = useState<number>(typeof savedPrefs.pitch === 'number' ? savedPrefs.pitch : 1.0);
  const [installedArabicCount, setInstalledArabicCount] = useState<number>(0);
  const [bridgeState, setBridgeState] = useState<NativeTtsStatus['state'] | 'browser_preview' | 'webview_missing'>('initializing');

  const nativeBridge = useMemo(() => getNativeTtsBridge(), []);
  const inAndroidWv = useMemo(() => isAndroidWebView(), []);
  const useBrowserFallback = !nativeBridge && !inAndroidWv;

  const activeBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) || readableBooks[0] || books[0],
    [books, readableBooks, selectedBookId]
  );
  const currentPage = pages[pageIdx] || null;
  const speakQueueRef = useRef<string[]>([]);
  const speakNextRef = useRef<() => void>(() => {});
  const activeNativeUtteranceIdRef = useRef<string | null>(null);
  const pageIdxRef = useRef(pageIdx);
  pageIdxRef.current = pageIdx;

  // Save prefs to localStorage + native SharedPreferences
  useEffect(() => {
    try {
      localStorage.setItem(
        TTS_PREFS_KEY,
        JSON.stringify({ engine: selectedEngine, voice: selectedVoice, rate, pitch })
      );
    } catch {
      // ignore
    }
    nativeBridge?.saveTtsPreferences?.(selectedVoice, rate, pitch);
  }, [selectedEngine, selectedVoice, rate, pitch, nativeBridge]);

  // Wire window.__onFawzanNativeTtsEvent listener
  useEffect(() => {
    if (!nativeBridge) {
      if (inAndroidWv) {
        setBridgeState('webview_missing');
        setErrorText('جسر القراءة الصوتية الأصلي غير موصول داخل WebView. استخدم نسخة APK المبنية بملف MainActivity.kt المرفق.');
        return;
      }

      setBridgeState('browser_preview');
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const loadWebVoices = () => {
          const arVoices = window.speechSynthesis
            .getVoices()
            .filter((v) => v.lang.toLowerCase().startsWith('ar'));
          const mapped: TtsVoiceInfo[] = arVoices.map((v) => ({
            name: v.name,
            shortId: v.name.length > 22 ? `${v.name.slice(0, 22)}…` : v.name,
            locale: v.lang,
            status: v.localService ? 'offline' : 'online',
            installed: true,
            networkRequired: !v.localService
          }));
          setVoices(mapped);
          setInstalledArabicCount(mapped.length);
        };
        loadWebVoices();
        window.speechSynthesis.onvoiceschanged = loadWebVoices;
        return () => {
          window.speechSynthesis.onvoiceschanged = null;
          window.speechSynthesis.cancel();
        };
      }
      return;
    }

    const applyStatus = (st: NativeTtsStatus) => {
      setBridgeState(st.state);
      setEngines(Array.isArray(st.engines) ? st.engines : []);
      setVoices(Array.isArray(st.voices) ? st.voices : []);
      setInstalledArabicCount(Number(st.installedArabicCount || 0));
      if (st.enginePackage && !selectedEngine) setSelectedEngine(st.enginePackage);
      if (st.savedVoice) setSelectedVoice(st.savedVoice);
      if (st.state === 'ready_no_arabic') {
        setErrorText(mapTtsErrorCodeToArabic('missing_arabic'));
      } else if (st.state === 'unavailable') {
        setErrorText(mapTtsErrorCodeToArabic('unavailable'));
      }
    };

    try {
      const raw = nativeBridge.getTtsStatus?.();
      if (raw) applyStatus(JSON.parse(raw) as NativeTtsStatus);
    } catch {
      // ignore initial parse error
    }

    const handler = (event: NativeEventPayload) => {
      if (!event || typeof event !== 'object') return;
      if (event.type === 'status' && event.payload) {
        applyStatus(event.payload);
      } else if (event.type === 'start' || event.type === 'done' || event.type === 'error') {
        const activeId = activeNativeUtteranceIdRef.current;
        // Ignore late callbacks from a chunk that was stopped or superseded.
        // An empty active ID keeps compatibility with older installed APK bridges.
        if (activeId && event.utteranceId !== activeId) return;

        if (event.type === 'start') {
          // Show "يعمل" STRICTLY after the active utterance starts.
          setPlaybackState('playing');
          setErrorText(null);
        } else if (event.type === 'done') {
          activeNativeUtteranceIdRef.current = null;
          if (speakQueueRef.current.length > 0) speakNextRef.current();
          else setPlaybackState('idle');
        } else {
          activeNativeUtteranceIdRef.current = null;
          speakQueueRef.current = [];
          setPlaybackState('error');
          setErrorText(mapTtsErrorCodeToArabic(event.code));
        }
      } else if (event.type === 'stop') {
        // A delayed stop notification must not overwrite a newly started utterance.
        if (activeNativeUtteranceIdRef.current) return;
        setPlaybackState('idle');
      }
    };

    (window as unknown as { __onFawzanNativeTtsEvent?: (e: NativeEventPayload) => void }).__onFawzanNativeTtsEvent = handler;

    return () => {
      activeNativeUtteranceIdRef.current = null;
      nativeBridge.stop?.();
      delete (window as unknown as { __onFawzanNativeTtsEvent?: (e: NativeEventPayload) => void }).__onFawzanNativeTtsEvent;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nativeBridge, inAndroidWv]);

  // Load real book pages from IndexedDB (fallback to /api/books-corpus/)
  useEffect(() => {
    if (!activeBook) return;
    let cancelled = false;
    setLoadingBook(true);
    setPages([]);
    setPageIdx(0);
    setPlaybackState('idle');
    speakQueueRef.current = [];
    activeNativeUtteranceIdRef.current = null;
    nativeBridge?.stop?.();
    if (useBrowserFallback && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const loadBookPages = async () => {
      try {
        const rec = await getBookVolumeFromDb(activeBook.id, selectedVolume);
        if (!cancelled && rec?.parsedPages && rec.parsedPages.length > 0) {
          setPages(rec.parsedPages);
          return;
        }

        const volMeta =
          activeBook.volumesList.find((v) => v.volumeNumber === selectedVolume) ||
          activeBook.volumesList[0];
        if (volMeta?.hasTextCorpus && volMeta.corpusFileName) {
          const res = await fetch(`/api/books-corpus/${encodeURIComponent(volMeta.corpusFileName)}.json`);
          if (res.ok) {
            const payload = (await res.json()) as { pages?: ParsedBookPage[] };
            if (!cancelled && Array.isArray(payload.pages) && payload.pages.length > 0) {
              setPages(payload.pages);
              return;
            }
          }
        }

        if (!cancelled) {
          setPages([
            {
              page: 1,
              title: activeBook.title,
              text: activeBook.excerpt || activeBook.description
            }
          ]);
        }
      } catch {
        if (!cancelled) {
          setPages([
            {
              page: 1,
              title: activeBook.title,
              text: activeBook.excerpt || activeBook.description
            }
          ]);
        }
      } finally {
        if (!cancelled) setLoadingBook(false);
      }
    };

    void loadBookPages();
    return () => {
      cancelled = true;
    };
  }, [activeBook, selectedVolume, nativeBridge, useBrowserFallback]);

  const handleStop = () => {
    speakQueueRef.current = [];
    activeNativeUtteranceIdRef.current = null;
    if (nativeBridge) {
      nativeBridge.stop?.();
    } else if (useBrowserFallback && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlaybackState('idle');
  };

  const handleSpeakCurrentPage = () => {
    const textToRead = (currentPage?.text || '').trim();
    if (!textToRead) {
      onNotify('لا يوجد نص في هذه الصفحة للقراءة');
      return;
    }

    setErrorText(null);
    setPlaybackState('starting');
    activeNativeUtteranceIdRef.current = null;
    speakQueueRef.current = splitForTts(textToRead);
    speakNextRef.current();
  };

  speakNextRef.current = () => {
    const chunk = speakQueueRef.current.shift();
    if (!chunk) return;

    if (nativeBridge) {
      const utteranceId = nativeBridge.speak?.(chunk, selectedVoice, rate, pitch);
      activeNativeUtteranceIdRef.current = typeof utteranceId === 'string' ? utteranceId : null;
      return;
    }

    if (inAndroidWv) {
      setPlaybackState('error');
      setErrorText('لا يُسمح باستخدام Web Speech داخل تطبيق أندرويد؛ يلزم تشغيل الجسر الأصلي FawzanNative.');
      return;
    }

    // Desktop/Browser preview fallback ONLY
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(chunk);
      utter.lang = 'ar-SA';
      utter.rate = rate;
      utter.pitch = pitch;
      if (selectedVoice) {
        const match = window.speechSynthesis.getVoices().find((v) => v.name === selectedVoice);
        if (match) utter.voice = match;
      }
      utter.onstart = () => setPlaybackState('playing');
      utter.onend = () => {
        if (speakQueueRef.current.length > 0) speakNextRef.current();
        else setPlaybackState('idle');
      };
      utter.onerror = (e) => {
        // Pressing stop raises "interrupted"/"canceled": that is not a failure
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        speakQueueRef.current = [];
        setPlaybackState('error');
        setErrorText('تعذّر النطق في متصفح الويب؛ جرّب تثبيت صوت عربي أو تشغيل نسخة أندرويد.');
      };
      window.speechSynthesis.speak(utter);
    } else {
      setPlaybackState('error');
      setErrorText(mapTtsErrorCodeToArabic('unavailable'));
    }
  };

  const handleEngineChange = (pkg: string) => {
    setSelectedEngine(pkg);
    setSelectedVoice('');
    setPlaybackState('idle');
    speakQueueRef.current = [];
    nativeBridge?.setEngine?.(pkg);
  };

  const handleOpenInstallArabic = () => {
    if (nativeBridge?.openInstallTtsData) {
      nativeBridge.openInstallTtsData();
    } else {
      onNotify('لتنزيل بيانات الصوت العربي، افتح إعدادات تحويل النص إلى كلام في نظام جهازك.');
    }
  };

  const handleOpenTtsSettings = () => {
    if (nativeBridge?.openTtsSettings) {
      nativeBridge.openTtsSettings();
    } else {
      onNotify('إعدادات محرك الصوت متاحة مباشرة داخل نسخة أندرويد أو إعدادات النظام.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold gold-gradient-text flex items-center gap-2">
            <Volume2 className="w-6 h-6 text-[#FACC15]" />
            <span>القارئ الصوتي للكتب</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
            قراءة صوتية لكتب العلامة صالح الفوزان الموثقة من قاعدة البيانات المحلية مع التحكم بالمحرك والصوت والسرعة والنبرة
          </p>
        </div>

        <button
          onClick={() => {
            handleStop();
            onBackHome();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl emerald-card hover:border-amber-400/50 text-xs font-bold text-amber-300"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع</span>
        </button>
      </div>

      {/* Status & Bridge Info Banner */}
      <div className="emerald-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span
              className={`px-2.5 py-1 rounded-lg border ${
                playbackState === 'playing'
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : playbackState === 'starting'
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : playbackState === 'error'
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                      : 'bg-[#1D040C] border-amber-500/25 text-[#E2C7CD]'
              }`}
            >
              {playbackState === 'playing'
                ? 'يعمل'
                : playbackState === 'starting'
                  ? 'جاري البدء...'
                  : playbackState === 'error'
                    ? 'متوقف بسبب خطأ'
                    : 'جاهز للقراءة'}
            </span>

            <span className="text-[#B88F99] tabular-nums">
              الأصوات العربية المثبّتة: {installedArabicCount}
            </span>
          </div>

          {useBrowserFallback && (
            <p className="text-[11px] text-[#B88F99]">
              معاينة المتصفح: عند تشغيل التطبيق داخل Android APK يتصل تلقائياً بالجسر الأصلي{' '}
              <span dir="ltr" className="text-amber-300 font-bold">window.FawzanNative</span> دون استخدام Web Speech API.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenInstallArabic}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تنزيل بيانات الصوت العربي</span>
          </button>

          <button
            type="button"
            onClick={handleOpenTtsSettings}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1D040C] hover:bg-[#310915] border border-amber-500/30 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>فتح إعدادات تحويل النص إلى كلام</span>
          </button>
        </div>
      </div>

      {/* Explicit Arabic Error Message */}
      {(errorText || bridgeState === 'ready_no_arabic' || bridgeState === 'unavailable') && (
        <div className="rounded-2xl bg-rose-950/50 border border-rose-400/45 p-3.5 flex items-start gap-2.5 text-xs text-rose-100 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
          <span>
            {errorText ||
              mapTtsErrorCodeToArabic(
                bridgeState === 'ready_no_arabic' ? 'missing_arabic' : 'unavailable'
              )}
          </span>
        </div>
      )}

      {/* Book, Volume & Engine Controls */}
      <div className="emerald-card rounded-3xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-amber-300">اختر الكتاب</span>
          <select
            value={selectedBookId}
            onChange={(e) => {
              setSelectedBookId(e.target.value);
              setSelectedVolume(1);
            }}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#1D040C] border border-amber-500/30 text-xs sm:text-sm text-[#FDF6E9] focus:outline-none focus:border-amber-400"
          >
            {readableBooks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-amber-300">المجلد</span>
          <select
            value={selectedVolume}
            onChange={(e) => setSelectedVolume(Number(e.target.value))}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#1D040C] border border-amber-500/30 text-xs sm:text-sm text-[#FDF6E9] focus:outline-none focus:border-amber-400"
          >
            {(activeBook?.volumesList || []).map((v) => (
              <option key={v.volumeNumber} value={v.volumeNumber}>
                {v.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-amber-300">محرك الصوت</span>
          <select
            value={selectedEngine}
            onChange={(e) => handleEngineChange(e.target.value)}
            disabled={engines.length === 0}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#1D040C] border border-amber-500/30 text-xs sm:text-sm text-[#FDF6E9] focus:outline-none focus:border-amber-400 disabled:opacity-60"
          >
            <option value="">المحرك الافتراضي للنظام</option>
            {engines.map((eng) => (
              <option key={eng.packageName} value={eng.packageName}>
                {eng.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-amber-300">الصوت العربي</span>
          <select
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#1D040C] border border-amber-500/30 text-xs sm:text-sm text-[#FDF6E9] focus:outline-none focus:border-amber-400"
          >
            <option value="">تلقائي (أفضل صوت عربي مثبّت)</option>
            {voices.map((v) => (
              <option key={v.name} value={v.name} disabled={!v.installed}>
                {v.shortId} ({voiceStatusLabel(v.status)})
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 lg:col-span-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-300">سرعة القراءة</span>
            <span className="text-[#E2C7CD] tabular-nums">{rate.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.6}
            max={1.8}
            step={0.05}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-full accent-[#FACC15]"
          />
        </label>

        <label className="block space-y-1.5 lg:col-span-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-300">طبقة الصوت (النبرة)</span>
            <span className="text-[#E2C7CD] tabular-nums">{pitch.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.7}
            max={1.3}
            step={0.05}
            value={pitch}
            onChange={(e) => setPitch(Number(e.target.value))}
            className="w-full accent-[#FACC15]"
          />
        </label>
      </div>

      {/* Main Reader & Transport Controls */}
      <div className="emerald-card rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/20 pb-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
            <BookOpen className="w-4 h-4" />
            <span>
              {activeBook?.title} — صفحة {currentPage?.page || pageIdx + 1} من {pages.length || 1}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={pageIdx <= 0}
              onClick={() => {
                handleStop();
                setPageIdx((i) => Math.max(0, i - 1));
              }}
              aria-label="الصفحة السابقة"
              className="w-10 h-10 rounded-xl bg-[#1D040C] border border-amber-500/25 text-amber-300 flex items-center justify-center disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {playbackState === 'playing' || playbackState === 'starting' ? (
              <button
                onClick={handleStop}
                className="h-10 px-5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>إيقاف</span>
              </button>
            ) : (
              <button
                onClick={handleSpeakCurrentPage}
                disabled={loadingBook || !currentPage}
                className="h-10 px-5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-[#160309]" />
                <span>قراءة الصفحة</span>
              </button>
            )}

            <button
              disabled={pageIdx >= pages.length - 1}
              onClick={() => {
                handleStop();
                setPageIdx((i) => Math.min(pages.length - 1, i + 1));
              }}
              aria-label="الصفحة التالية"
              className="w-10 h-10 rounded-xl bg-[#1D040C] border border-amber-500/25 text-amber-300 flex items-center justify-center disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loadingBook ? (
          <div className="py-16 flex flex-col items-center gap-2 text-amber-300 text-sm">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>جاري تحميل صفحات الكتاب من القاعدة المحلية...</span>
          </div>
        ) : (
          <div className="max-h-[420px] overflow-y-auto px-2 py-1">
            {currentPage?.title && (
              <h2 className="font-amiri text-xl font-bold text-amber-300 mb-3">
                {currentPage.title}
              </h2>
            )}
            <p className="font-amiri text-lg sm:text-xl text-[#FDF6E9] whitespace-pre-wrap leading-loose">
              {currentPage?.text}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
