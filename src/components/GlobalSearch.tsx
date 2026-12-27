import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, FileText, Headphones, MessageSquareQuote, Mic, MicOff, Scale, ScrollText, Search, Sparkles, X } from 'lucide-react';
import {
  ArticleItem,
  AudioSeries,
  BenefitItem,
  BookItem,
  FatwaItem,
  MutunItem,
  RulingItem,
  SectionId
} from '../types/heritage';

interface GlobalSearchProps {
  query: string;
  onQueryChange: (q: string) => void;
  books: BookItem[];
  audios: AudioSeries[];
  benefits: BenefitItem[];
  fatwas: FatwaItem[];
  mutun: MutunItem[];
  rulings: RulingItem[];
  articles: ArticleItem[];
  onOpenSection: (section: SectionId) => void;
  onOpenBook: (book: BookItem) => void;
  onOpenAudio: (series: AudioSeries) => void;
}

interface SearchResult {
  id: string;
  typeLabel: string;
  sectionId: SectionId;
  title: string;
  snippet: string;
  bookRef?: BookItem;
  audioRef?: AudioSeries;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  query,
  onQueryChange,
  books,
  audios,
  benefits,
  fatwas,
  mutun,
  rulings,
  articles,
  onOpenSection,
  onOpenBook,
  onOpenAudio
}) => {
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const normalizeArabic = (value: string) =>
    value
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim();

  const normalizedQuery = normalizeArabic(query);

  const results = useMemo<SearchResult[]>(() => {
    if (!normalizedQuery) return [];
    const matches = (value?: string) =>
      value ? normalizeArabic(value).includes(normalizedQuery) : false;
    const list: SearchResult[] = [];

    books.forEach((b) => {
      if (
        matches(b.title) ||
        matches(b.description) ||
        matches(b.category) ||
        b.keyTopics.some((t) => matches(t))
      ) {
        list.push({
          id: `res-${b.id}`,
          typeLabel: 'كتاب',
          sectionId: 'library',
          title: b.title,
          snippet: `${b.category} · ${b.volumes} — ${b.description}`,
          bookRef: b
        });
      }
    });

    audios.forEach((a) => {
      if (
        matches(a.title) ||
        matches(a.description) ||
        a.lessons.some((l) => matches(l.title))
      ) {
        list.push({
          id: `res-${a.id}`,
          typeLabel: 'صوتيات',
          sectionId: 'audios',
          title: a.title,
          snippet: `${a.lessonsCount} درساً صوتياً · ${a.description}`,
          audioRef: a
        });
      }
    });

    benefits.forEach((ben) => {
      if (
        matches(ben.quote) ||
        matches(ben.explanation) ||
        matches(ben.searchTopic) ||
        matches(ben.source)
      ) {
        list.push({
          id: `res-ben-${ben.id}`,
          typeLabel: 'درة وفائدة',
          sectionId: 'tree',
          title: `${ben.searchTopic} — ${ben.source}`,
          snippet: ben.quote
        });
      }
    });

    fatwas.forEach((f) => {
      if (matches(f.question) || matches(f.answer)) {
        list.push({
          id: `res-${f.id}`,
          typeLabel: 'فتوى',
          sectionId: 'fatwas',
          title: f.question,
          snippet: f.answer
        });
      }
    });

    mutun.forEach((m) => {
      if (
        matches(m.matnTitle) ||
        matches(m.sharhTitle) ||
        matches(m.description)
      ) {
        list.push({
          id: `res-${m.id}`,
          typeLabel: 'شرح متن',
          sectionId: 'mutun',
          title: m.sharhTitle,
          snippet: `${m.matnTitle} · ${m.description}`
        });
      }
    });

    rulings.forEach((r) => {
      if (matches(r.topic) || matches(r.ruling)) {
        list.push({
          id: `res-${r.id}`,
          typeLabel: 'مسألة وحكم',
          sectionId: 'rulings',
          title: r.topic,
          snippet: r.ruling
        });
      }
    });

    articles.forEach((art) => {
      if (matches(art.title) || matches(art.content)) {
        list.push({
          id: `res-${art.id}`,
          typeLabel: 'مقال ورد',
          sectionId: 'articles',
          title: art.title,
          snippet: art.summary
        });
      }
    });

    return list.slice(0, 24);
  }, [normalizedQuery, books, audios, benefits, fatwas, mutun, rulings, articles]);

  const handleVoiceSearch = async () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setVoiceNote(null);
      return;
    }

    setVoiceNote(null);
    const SpeechRecognition =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognition || typeof SpeechRecognition !== 'function') {
      setVoiceNote('البحث الصوتي يتطلب متصفح Chrome أو Edge؛ يمكنك الكتابة مباشرة في الحقل.');
      inputRef.current?.focus();
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        setVoiceNote('يرجى السماح بصلاحية الميكروفون في المتصفح لتفعيل البحث الصوتي.');
        return;
      }
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition = new (SpeechRecognition as any)();
      recognitionRef.current = recognition;
      recognition.lang = 'ar-SA';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      setIsListening(true);
      setVoiceNote('جاري الاستماع... انطق كلمة البحث الآن');

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          finalTranscript += event.results[i][0]?.transcript || '';
        }
        if (finalTranscript.trim()) {
          onQueryChange(finalTranscript.trim());
        }
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (err: any) => {
        setIsListening(false);
        if (err?.error === 'not-allowed') {
          setVoiceNote('تم رفض إذن الميكروفون. فعّله من إعدادات المتصفح.');
        } else if (err?.error === 'no-speech') {
          setVoiceNote('لم يتم التقاط صوت واضح، اضغط على الميكروفون وتحدث بوضوح.');
        } else {
          setVoiceNote('تعذر الاتصال بخدمة التعرف الصوتي، يمكنك الكتابة مباشرة.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setVoiceNote((prev) => (prev === 'جاري الاستماع... انطق كلمة البحث الآن' ? null : prev));
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNote('تعذر تشغيل الميكروفون في هذا المتصفح.');
    }
  };

  const renderTypeIcon = (typeLabel: string) => {
    switch (typeLabel) {
      case 'كتاب':
        return <BookOpen className="w-4 h-4 text-[#FACC15]" />;
      case 'صوتيات':
        return <Headphones className="w-4 h-4 text-[#FACC15]" />;
      case 'فتوى':
        return <MessageSquareQuote className="w-4 h-4 text-[#FACC15]" />;
      case 'شرح متن':
        return <ScrollText className="w-4 h-4 text-[#FACC15]" />;
      case 'مسألة وحكم':
        return <Scale className="w-4 h-4 text-[#FACC15]" />;
      case 'مقال ورد':
        return <FileText className="w-4 h-4 text-[#FACC15]" />;
      default:
        return <Sparkles className="w-4 h-4 text-[#FACC15]" />;
    }
  };

  return (
    <section id="global-search-section" className="text-center py-6">
      <h2 className="font-amiri text-3xl sm:text-4xl font-bold text-[#FACC15] leading-tight">
        محرك البحث الشامل في تراث الفوزان
      </h2>
      <p className="mt-2.5 text-xs sm:text-sm text-[#D6B4BC] max-w-xl mx-auto leading-relaxed">
        ابحث في عناوين الكتب ووصفها ومحاورها، وشروح المتون والفتاوى والصوتيات والمقالات. وللبحث في نص الصفحات استخدم البحث داخل الكتاب بعد استيراد نصه.
      </p>

      {/* Search Bar Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          inputRef.current?.blur();
        }}
        className="mt-5 flex items-center gap-2 p-2 rounded-2xl bg-[#270710] border border-[#FACC15]/35 focus-within:border-[#FACC15] shadow-lg"
      >
        <div className="pr-2 text-[#FACC15] shrink-0">
          <Search className="w-5 h-5" />
        </div>

        <button
          type="button"
          onClick={handleVoiceSearch}
          aria-label={isListening ? 'إيقاف البحث الصوتي' : 'تفعيل البحث الصوتي'}
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors border ${
            isListening
              ? 'bg-[#FACC15] text-[#160309] border-[#FEF08A] animate-pulse'
              : 'bg-[#160309] text-[#FACC15] border-[#FACC15]/35 hover:border-[#FACC15]'
          }`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="اكتب أو انقر للميكروفون..."
          className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none px-1"
        />

        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="مسح البحث"
            className="p-1.5 text-[#D6B4BC] hover:text-[#FACC15]"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="submit"
          className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
        >
          بحث الآن
        </button>
      </form>

      {voiceNote && <p className="mt-2 text-xs font-semibold text-[#FEF08A]">{voiceNote}</p>}

      {/* Quick Suggested Queries */}
      {!normalizedQuery && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {['التوحيد', 'الواسطية', 'الملخص الفقهي', 'الخشوع', 'زاد المستقنع'].map((term) => (
            <button
              key={term}
              onClick={() => onQueryChange(term)}
              className="px-3 py-1 rounded-xl bg-[#270710]/80 hover:bg-[#3A0A18] border border-[#FACC15]/20 text-xs text-[#E2C7CD] hover:text-[#FACC15] transition-colors"
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* Search Results */}
      {normalizedQuery && (
        <div className="mt-5 text-right rounded-2xl bg-[#22050E] border border-[#FACC15]/25 p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#FACC15]/15">
            <span className="text-sm font-bold text-[#FACC15]">
              نتائج البحث ({results.length})
            </span>
            <button
              onClick={() => onQueryChange('')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#160309] border border-[#FACC15]/35 text-xs font-bold text-[#FACC15] hover:bg-[#380B19]"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>رجوع</span>
            </button>
          </div>

          {results.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#D6B4BC]">
              لم يُعثر على نتائج مطابقة لعبارة «{query}». جرّب كلمات مثل: التوحيد، الصلاة، الطحاوية، الفتن.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5 max-h-[380px] overflow-y-auto">
              {results.map((res) => (
                <button
                  key={res.id}
                  onClick={() => {
                    if (res.bookRef) {
                      onOpenBook(res.bookRef);
                    } else if (res.audioRef) {
                      onOpenAudio(res.audioRef);
                    } else {
                      onOpenSection(res.sectionId);
                    }
                  }}
                  className="w-full text-right p-3 rounded-xl bg-[#160309] hover:bg-[#2F0814] border border-[#FACC15]/15 hover:border-[#FACC15]/50 transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#FACC15] mb-1">
                    {renderTypeIcon(res.typeLabel)}
                    <span>{res.typeLabel}</span>
                  </div>
                  <h4 className="font-amiri text-base font-bold text-[#FDF6E9]">{res.title}</h4>
                  <p className="text-xs text-[#D6B4BC] line-clamp-2 mt-1">{res.snippet}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
