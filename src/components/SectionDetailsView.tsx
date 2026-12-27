import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Copy,
  FileText,
  MessageSquareQuote,
  Scale,
  ScrollText,
  UserCheck
} from 'lucide-react';
import {
  ArticleItem,
  FatwaItem,
  MutunItem,
  RulingItem,
  SectionId
} from '../types/heritage';
import {
  BIOGRAPHY_SECTIONS,
  FAWZAN_ARTICLES,
  FAWZAN_FATWAS,
  FAWZAN_MUTUN,
  FAWZAN_RULINGS
} from '../data/sections';

interface SectionDetailsViewProps {
  sectionId: Exclude<SectionId, 'tree' | 'library' | 'audios'>;
  savedIds: string[];
  onToggleSaveFatwa: (fatwa: FatwaItem) => void;
  onCopyText: (text: string) => void;
  onBackHome: () => void;
}

export const SectionDetailsView: React.FC<SectionDetailsViewProps> = ({
  sectionId,
  savedIds,
  onToggleSaveFatwa,
  onCopyText,
  onBackHome
}) => {
  const [selectedArticle, setSelectedArticle] = useState<ArticleItem | null>(FAWZAN_ARTICLES[0]);
  const [fatwaFilter, setFatwaFilter] = useState<string>('الكل');

  const headerMap: Record<
    Exclude<SectionId, 'tree' | 'library' | 'audios'>,
    { title: string; subtitle: string; icon: React.ReactNode }
  > = {
    biography: {
      title: 'سيرة بقية السلف العلامة صالح الفوزان',
      subtitle: 'لمحات من نشأته المباركة، مشايخه، وعطائه العلمي الممتد',
      icon: <UserCheck className="w-6 h-6 text-[#160309]" />
    },
    fatwas: {
      title: 'فتاوى العلامة صالح الفوزان',
      subtitle: 'مختارات موثقة من المنتقى وبرنامج نور على الدرب',
      icon: <MessageSquareQuote className="w-6 h-6 text-[#160309]" />
    },
    mutun: {
      title: 'شروح المتون العلمية',
      subtitle: 'مؤلفات وشروح الشيخ على أمهات متون العقيدة والفقه والحديث',
      icon: <ScrollText className="w-6 h-6 text-[#160309]" />
    },
    rulings: {
      title: 'مسائل وأحكام وتأصيلات شرعية',
      subtitle: 'قواعد وتأصيلات محررة بالدليل من كتب العلامة الفوزان',
      icon: <Scale className="w-6 h-6 text-[#160309]" />
    },
    articles: {
      title: 'المقالات والردود والرسائل المنهجية',
      subtitle: 'دراسات ورسائل في الاعتصام بالسنة والرد العلمي المؤصل',
      icon: <FileText className="w-6 h-6 text-[#160309]" />
    }
  };

  const currentHeader = headerMap[sectionId];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FACC15] flex items-center justify-center shrink-0">
            {currentHeader.icon}
          </div>
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
              {currentHeader.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">{currentHeader.subtitle}</p>
          </div>
        </div>

        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:bg-[#380B19] shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع</span>
        </button>
      </div>

      {/* Biography */}
      {sectionId === 'biography' && (
        <div className="space-y-3.5">
          {BIOGRAPHY_SECTIONS.map((bio, index) => (
            <div
              key={bio.title}
              className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h2 className="font-amiri text-xl font-bold text-[#FACC15]">
                  {index + 1}. {bio.title}
                </h2>
                <span className="text-xs text-[#FEF08A] font-semibold">{bio.period}</span>
              </div>
              <p className="text-sm text-[#FDF6E9]/90 leading-relaxed">{bio.content}</p>
            </div>
          ))}
        </div>
      )}

      {/* Fatwas */}
      {sectionId === 'fatwas' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {['الكل', 'العقيدة والتوحيد', 'الفقه والعبادات', 'المعاملات', 'المنهج والسنة', 'الأسرة والمجتمع'].map(
              (cat) => (
                <button
                  key={cat}
                  onClick={() => setFatwaFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                    fatwaFilter === cat
                      ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                      : 'bg-[#270710] text-[#E2C7CD] border-[#FACC15]/25'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="space-y-3.5">
            {FAWZAN_FATWAS.filter(
              (f) => fatwaFilter === 'الكل' || f.category === fatwaFilter
            ).map((fatwa) => {
              const isSaved = savedIds.includes(`fatwa-${fatwa.id}`);
              return (
                <article
                  key={fatwa.id}
                  className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 sm:p-5"
                >
                  <span className="text-xs font-bold text-[#FACC15]">{fatwa.category}</span>
                  <h2 className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1">
                    السؤال: {fatwa.question}
                  </h2>
                  <p className="text-sm text-[#E2C7CD] leading-relaxed mt-3 bg-[#160309] p-3.5 rounded-xl border border-[#FACC15]/15">
                    <strong className="text-[#FACC15] ml-1">الجواب:</strong>
                    {fatwa.answer}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#D6B4BC]">
                    <span>المصدر: {fatwa.source}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          onCopyText(
                            `السؤال: ${fatwa.question}\nالجواب: ${fatwa.answer}\nالمصدر: ${fatwa.source}`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-[#FDF6E9] hover:border-[#FACC15] inline-flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>نسخ</span>
                      </button>
                      <button
                        onClick={() => onToggleSaveFatwa(fatwa)}
                        className={`px-3 py-1.5 rounded-lg border inline-flex items-center gap-1 ${
                          isSaved
                            ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                            : 'bg-[#160309] border-[#FACC15]/25 text-[#FDF6E9]'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#FACC15]' : ''}`} />
                        <span>{isSaved ? 'محفوظة' : 'حفظ'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Mutun */}
      {sectionId === 'mutun' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {FAWZAN_MUTUN.map((item: MutunItem) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 sm:p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#FACC15] font-bold">
                  <span>{item.category}</span>
                  <span className="tabular-nums text-[#D6B4BC]">{item.chaptersCount} باباً/فصلاً</span>
                </div>
                <h2 className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1.5">
                  {item.sharhTitle}
                </h2>
                <p className="text-xs text-[#FEF08A] mt-1">
                  المتن: {item.matnTitle} — {item.originalAuthor}
                </p>
                <p className="text-xs sm:text-sm text-[#E2C7CD] mt-2.5 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="mt-3 pt-3 border-t border-[#FACC15]/15 text-xs text-[#FDF6E9]/85 bg-[#160309] p-3 rounded-xl">
                <strong className="text-[#FACC15] block mb-1">نموذج من الشرح:</strong>
                {item.sampleNote}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rulings */}
      {sectionId === 'rulings' && (
        <div className="space-y-3.5">
          {FAWZAN_RULINGS.map((r: RulingItem) => (
            <div
              key={r.id}
              className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 sm:p-5"
            >
              <span className="text-xs font-bold text-[#FACC15]">{r.category}</span>
              <h2 className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1">{r.topic}</h2>
              <p className="text-sm text-[#E2C7CD] leading-relaxed mt-2">{r.ruling}</p>
              <div className="mt-3 p-3 rounded-xl bg-[#160309] border border-[#FACC15]/15 text-xs text-[#FEF08A]">
                <strong>الاستدلال:</strong> {r.evidence}
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs text-[#D6B4BC]">
                <span>المصدر: {r.source}</span>
                <button
                  onClick={() => onCopyText(`${r.topic}\n${r.ruling}\n${r.evidence}\n(${r.source})`)}
                  className="text-[#FACC15] hover:underline inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ التأصيل</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Articles */}
      {sectionId === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="space-y-2.5">
            {FAWZAN_ARTICLES.map((art) => (
              <button
                key={art.id}
                onClick={() => setSelectedArticle(art)}
                className={`w-full text-right p-3.5 rounded-2xl border transition-colors ${
                  selectedArticle?.id === art.id
                    ? 'bg-[#360A18] border-[#FACC15]'
                    : 'bg-[#23060F] border-[#FACC15]/20 hover:border-[#FACC15]/50'
                }`}
              >
                <span className="text-[11px] font-bold text-[#FACC15]">{art.category}</span>
                <h3 className="font-amiri text-lg font-bold text-[#FDF6E9] mt-1">{art.title}</h3>
                <p className="text-xs text-[#D6B4BC] mt-1 line-clamp-2">{art.summary}</p>
              </button>
            ))}
          </div>

          {selectedArticle && (
            <div className="lg:col-span-2 rounded-2xl bg-[#23060F] border border-[#FACC15]/30 p-5">
              <span className="text-xs font-bold text-[#FACC15]">{selectedArticle.category}</span>
              <h2 className="font-amiri text-2xl font-bold text-[#FDF6E9] mt-1">
                {selectedArticle.title}
              </h2>
              <p className="mt-4 font-amiri text-lg text-[#FDF6E9]/95 leading-loose">
                {selectedArticle.content}
              </p>
              <div className="mt-5 pt-3 border-t border-[#FACC15]/15 flex items-center justify-between text-xs text-[#D6B4BC]">
                <span>المصدر: {selectedArticle.source}</span>
                <button
                  onClick={() =>
                    onCopyText(
                      `${selectedArticle.title}\n\n${selectedArticle.content}\n\nالمصدر: ${selectedArticle.source}`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#FACC15] text-[#160309] font-bold inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ المقال</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
