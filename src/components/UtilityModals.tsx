import React from 'react';
import { ArrowRight, Bookmark, Smartphone, Trash2 } from 'lucide-react';
import { FavoriteItem } from '../types/heritage';

export { BookReaderModal } from './BookReaderModal';
export type { BookReaderModalProps } from './BookReaderModal';

interface UtilityModalProps {
  activeModal: 'favorites' | 'install' | null;
  favorites: FavoriteItem[];
  onClose: () => void;
  onRemoveFavorite: (id: string) => void;
}

export const UtilityModal: React.FC<UtilityModalProps> = ({
  activeModal,
  favorites,
  onClose,
  onRemoveFavorite
}) => {
  if (!activeModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-lg max-h-[85vh] rounded-3xl bg-[#22050E] border border-[#FACC15]/40 flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#FACC15]/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#FACC15]">
            {activeModal === 'favorites' && <Bookmark className="w-5 h-5" />}
            {activeModal === 'install' && <Smartphone className="w-5 h-5" />}
            <h3 className="font-amiri text-xl font-bold">
              {activeModal === 'favorites' && `المفضلة المحفوظة (${favorites.length})`}
              {activeModal === 'install' && 'تثبيت التطبيق على جهازك'}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="رجوع خطوة واحدة"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#160309] hover:bg-[#380B19] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 text-sm text-[#E2C7CD] leading-relaxed">
          {activeModal === 'favorites' && (
            <>
              {favorites.length === 0 ? (
                <p className="py-8 text-center text-[#D6B4BC]">
                  لم تحفظ أي فائدة أو كتاب أو فتوى بعد. اضغط على زر «حفظ» لحفظ المواد هنا.
                </p>
              ) : (
                favorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="p-3.5 rounded-2xl bg-[#160309] border border-[#FACC15]/20 flex items-start justify-between gap-3"
                  >
                    <div>
                      <span className="text-[11px] font-bold text-[#FACC15]">
                        {fav.type === 'benefit'
                          ? 'درة وفائدة'
                          : fav.type === 'book'
                            ? 'كتاب'
                            : fav.type === 'fatwa'
                              ? 'فتوى'
                              : 'سلسلة صوتية'}
                      </span>
                      <h4 className="font-amiri text-base font-bold text-[#FDF6E9] mt-0.5">
                        {fav.title}
                      </h4>
                      <p className="text-xs text-[#D6B4BC] mt-1">{fav.subtitle}</p>
                    </div>
                    <button
                      onClick={() => onRemoveFavorite(fav.id)}
                      aria-label="إزالة من المفضلة"
                      className="p-2 rounded-lg bg-[#250610] text-[#FACC15] hover:bg-[#3A0A19] shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </>
          )}

          {activeModal === 'install' && (
            <div className="space-y-3">
              <p className="text-[#FDF6E9]">
                يمكنك تثبيت تطبيق <strong className="text-[#FACC15]">تراث الفوزان</strong> على شاشة هاتفك الرئيسية للوصول السريع والاستخدام بلا إنترنت:
              </p>
              <ul className="space-y-2 text-xs sm:text-sm list-disc pr-5">
                <li>
                  <strong>على أندرويد (Chrome):</strong> افتح قائمة المتصفح (⋮) واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
                </li>
                <li>
                  <strong>على آيفون (Safari):</strong> اضغط على أيقونة المشاركة في الأسفل ثم اختر «إضافة إلى الصفحة الرئيسية».
                </li>
                <li>
                  <strong>على الحاسوب:</strong> اضغط على أيقونة التثبيت في شريط العنوان أعلى المتصفح.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
