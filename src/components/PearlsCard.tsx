import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Search,
  Share2,
  Sparkles
} from 'lucide-react';
import { BenefitCategory, BenefitItem } from '../types/heritage';

interface PearlsCardProps {
  benefits: BenefitItem[];
  savedIds: string[];
  onToggleSave: (item: BenefitItem) => void;
  onCopyText: (text: string) => void;
  onShareItem: (title: string, text: string) => void;
  onSearchTopic: (topic: string) => void;
}

const CATEGORIES: BenefitCategory[] = [
  'الكل',
  'المنهج والسنة',
  'العقيدة والتوحيد',
  'الفقه والعبادات',
  'الآداب والأخلاق'
];

export const PearlsCard: React.FC<PearlsCardProps> = ({
  benefits,
  savedIds,
  onToggleSave,
  onCopyText,
  onShareItem,
  onSearchTopic
}) => {
  const [selectedCategory, setSelectedCategory] = useState<BenefitCategory>('الكل');
  const [currentIndex, setCurrentIndex] = useState<number>(21);
  const [showExplanation, setShowExplanation] = useState<boolean>(true);

  const filteredBenefits = useMemo(() => {
    if (selectedCategory === 'الكل') return benefits;
    return benefits.filter((b) => b.category === selectedCategory);
  }, [benefits, selectedCategory]);

  const safeIndex = Math.min(currentIndex, Math.max(filteredBenefits.length - 1, 0));
  const currentBenefit = filteredBenefits[safeIndex] || benefits[0];

  const handleCategoryChange = (cat: BenefitCategory) => {
    setSelectedCategory(cat);
    setCurrentIndex(0);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % filteredBenefits.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + filteredBenefits.length) % filteredBenefits.length);
  };

  const isSaved = savedIds.includes(`benefit-${currentBenefit.id}`);

  return (
    <section
      aria-labelledby="pearls-heading"
      className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/30 p-4 sm:p-6 shadow-xl"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#3D0B1A] border border-[#FACC15]/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-[#FACC15]" />
          </div>
          <div>
            <h2 id="pearls-heading" className="font-amiri text-xl sm:text-2xl font-bold text-[#FACC15] leading-snug">
              درر وفوائد العلامة صالح الفوزان
            </h2>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-0.5">
              موسوعة الفوائد المصنّفة ({benefits.length} فائدة مع الشرح والتخريج)
            </p>
          </div>
        </div>

        <span className="shrink-0 px-2.5 py-1 rounded-xl bg-[#160309] border border-[#FACC15]/30 text-[11px] font-semibold text-[#FEF08A] text-center leading-tight max-w-[100px]">
          {currentBenefit.category}
        </span>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors border ${
                active
                  ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                  : 'bg-[#160309]/80 text-[#E2C7CD] border-[#FACC15]/25 hover:border-[#FACC15]/60'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Quote Container */}
      <div className="mt-4 rounded-2xl bg-[#160309]/90 border border-[#FACC15]/20 p-4 sm:p-5">
        <div className="flex items-start gap-2.5">
          <span className="font-amiri text-3xl text-[#FACC15]/60 leading-none select-none shrink-0">
            “
          </span>
          <p className="font-amiri text-lg sm:text-xl text-[#FDF6E9] leading-relaxed">
            {currentBenefit.quote}
          </p>
        </div>

        {/* Collapsible Explanation Box */}
        <div className="mt-4 rounded-xl bg-[#270710]/90 border border-[#FACC15]/20 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FACC15]">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>الفائدة والبيان المنهجي</span>
            </div>
            <button
              onClick={() => setShowExplanation((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-[11px] font-semibold text-[#FEF08A] hover:border-[#FACC15] transition-colors"
            >
              {showExplanation ? 'إخفاء' : 'إظهار'}
            </button>
          </div>
          {showExplanation && (
            <p className="mt-2.5 text-xs sm:text-sm text-[#E2C7CD] leading-relaxed">
              {currentBenefit.explanation}
            </p>
          )}
        </div>

        {/* Source & Topic Search Trigger */}
        <div className="mt-4 pt-3 border-t border-[#FACC15]/15 flex flex-col gap-2.5">
          <div className="flex items-baseline gap-2 text-xs sm:text-sm">
            <span className="font-bold text-[#FACC15] shrink-0">المصدر:</span>
            <span className="text-[#FDF6E9]/90">{currentBenefit.source}</span>
          </div>

          <div>
            <button
              onClick={() => onSearchTopic(currentBenefit.searchTopic)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-[#FACC15]/25 text-xs text-[#E2C7CD] hover:text-[#FACC15] transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>ابحث عن: {currentBenefit.searchTopic}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pagination Controls */}
      <div className="mt-4 flex items-center justify-center gap-5">
        <button
          onClick={handlePrev}
          aria-label="الفائدة السابقة"
          className="w-10 h-10 rounded-full bg-[#160309] hover:bg-[#380B19] border border-[#FACC15]/30 flex items-center justify-center text-[#FACC15] transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <span className="text-sm font-bold text-[#E2C7CD] tabular-nums tracking-wider">
          {safeIndex + 1} / {filteredBenefits.length}
        </span>

        <button
          onClick={handleNext}
          aria-label="الفائدة التالية"
          className="w-10 h-10 rounded-full bg-[#160309] hover:bg-[#380B19] border border-[#FACC15]/30 flex items-center justify-center text-[#FACC15] transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Action Buttons Row */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <button
          onClick={() =>
            onCopyText(
              `«${currentBenefit.quote}»\n\nالفائدة: ${currentBenefit.explanation}\nالمصدر: ${currentBenefit.source} — العلامة صالح الفوزان`
            )
          }
          className="min-h-[44px] py-2 px-3 rounded-xl bg-[#160309] hover:bg-[#340917] border border-[#FACC15]/25 text-[#FDF6E9] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Copy className="w-4 h-4 text-[#FACC15]" />
          <span>نسخ</span>
        </button>

        <button
          onClick={() => onToggleSave(currentBenefit)}
          className={`min-h-[44px] py-2 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            isSaved
              ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
              : 'bg-[#160309] hover:bg-[#340917] border-[#FACC15]/25 text-[#FDF6E9]'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#FACC15] text-[#FACC15]' : 'text-[#FACC15]'}`} />
          <span>{isSaved ? 'محفوظة' : 'حفظ'}</span>
        </button>

        <button
          onClick={() =>
            onShareItem(
              `درر العلامة صالح الفوزان (${currentBenefit.category})`,
              `«${currentBenefit.quote}»\nالمصدر: ${currentBenefit.source}`
            )
          }
          className="min-h-[44px] py-2 px-3 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Share2 className="w-4 h-4" />
          <span>مشاركة</span>
        </button>
      </div>
    </section>
  );
};
