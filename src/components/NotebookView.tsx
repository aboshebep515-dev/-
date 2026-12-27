import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Edit3,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react';
import { NoteCategory, NoteItem } from '../types/heritage';

interface NotebookViewProps {
  notes: NoteItem[];
  onAddNote: (note: Omit<NoteItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateNote: (id: string, patch: Partial<Omit<NoteItem, 'id' | 'createdAt'>>) => void;
  onDeleteNote: (id: string) => void;
  onCopyText: (text: string) => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

const normalizeArabicSearch = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\\u064B-\\u065F\\u0670\\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');

const NOTE_CATEGORIES: NoteCategory[] = [
  'الكل',
  'فائدة علمية',
  'تلخيص درس',
  'مسألة فقهية',
  'ملاحظة عامة'
];

const WRITABLE_CATEGORIES: Exclude<NoteCategory, 'الكل'>[] = [
  'فائدة علمية',
  'تلخيص درس',
  'مسألة فقهية',
  'ملاحظة عامة'
];

export const NotebookView: React.FC<NotebookViewProps> = ({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onCopyText,
  onNotify,
  onBackHome
}) => {
  const [selectedCategory, setSelectedCategory] = useState<NoteCategory>('الكل');
  const [searchText, setSearchText] = useState('');
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Exclude<NoteCategory, 'الكل'>>('فائدة علمية');
  const [content, setContent] = useState('');
  const [pinned, setPinned] = useState(false);

  const resetForm = () => {
    setTitle('');
    setCategory('فائدة علمية');
    setContent('');
    setPinned(false);
    setEditingNoteId(null);
    setIsComposerOpen(false);
  };

  const openEditForm = (note: NoteItem) => {
    setEditingNoteId(note.id);
    setTitle(note.title);
    setCategory(note.category);
    setContent(note.content);
    setPinned(note.pinned);
    setIsComposerOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle && !cleanContent) {
      onNotify('اكتب عنواناً أو نصاً للملاحظة أولاً');
      return;
    }

    if (editingNoteId) {
      onUpdateNote(editingNoteId, {
        title: cleanTitle || 'ملاحظة بدون عنوان',
        category,
        content: cleanContent,
        pinned
      });
      onNotify('تم تحديث الملاحظة');
    } else {
      onAddNote({
        title: cleanTitle || 'ملاحظة علمية',
        category,
        content: cleanContent,
        pinned
      });
      onNotify('تم حفظ الملاحظة في الدفتر');
    }
    resetForm();
  };

  const filteredNotes = useMemo(() => {
    const q = normalizeArabicSearch(searchText.trim());
    return [...notes]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      })
      .filter((n) => {
        const catMatch = selectedCategory === 'الكل' || n.category === selectedCategory;
        const textMatch =
          !q ||
          normalizeArabicSearch(n.title).includes(q) ||
          normalizeArabicSearch(n.content).includes(q) ||
          normalizeArabicSearch(n.category).includes(q);
        return catMatch && textMatch;
      });
  }, [notes, selectedCategory, searchText]);

  const handleExportAllNotes = () => {
    if (notes.length === 0) {
      onNotify('لا توجد ملاحظات لتصديرها بعد');
      return;
    }
    const textBody = [
      'دفتر ملاحظات طالب العلم — موسوعة تراث بقية السلف العلامة صالح الفوزان',
      '='.repeat(62),
      `إجمالي الملاحظات: ${notes.length}`,
      '',
      ...notes.map((n, idx) =>
        [
          `${idx + 1}. ${n.title} [${n.category}]${n.pinned ? ' ★ مثبتة' : ''}`,
          `تاريخ التحديث: ${new Date(n.updatedAt).toLocaleDateString('ar-EG')}`,
          n.content,
          '-'.repeat(45)
        ].join('\n')
      )
    ].join('\n');

    const blob = new Blob(['\uFEFF' + textBody], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'دفتر-ملاحظات-تراث-الفوزان.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Keep the object URL alive briefly so Android/Chrome can begin the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('تم تجهيز ملف الملاحظات للتنزيل');
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
            <NotebookPen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
              دفتر الملاحظات ({notes.length})
            </h1>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
              دوّن فوائدك وتلخيصاتك من كتب وشروح العلامة صالح الفوزان — محفوظة تلقائياً بلا إنترنت
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExportAllNotes}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/30 text-xs font-bold text-[#FACC15] hover:bg-[#380B19]"
          >
            <Download className="w-4 h-4" />
            <span>تصدير الكل</span>
          </button>

          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:bg-[#380B19]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>
        </div>
      </div>

      {/* New Note Action Button */}
      {!isComposerOpen && (
        <button
          onClick={() => setIsComposerOpen(true)}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>إضافة ملاحظة أو فائدة جديدة</span>
        </button>
      )}

      {/* Composer / Editor Form */}
      {isComposerOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/45 p-4 sm:p-5 space-y-4 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-amiri text-xl font-bold text-[#FACC15]">
              {editingNoteId ? 'تعديل الملاحظة' : 'تدوين ملاحظة جديدة'}
            </h2>
            <button
              type="button"
              onClick={resetForm}
              className="p-1.5 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-[#D6B4BC] hover:text-[#FACC15]"
              aria-label="إغلاق المحرر"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#FACC15] mb-1.5">عنوان الملاحظة</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: ضابط الجمع بين الصلاتين من الملخص الفقهي..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/25 focus:border-[#FACC15] text-sm text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#FACC15] mb-1.5">التصنيف</label>
              <div className="flex flex-wrap gap-2">
                {WRITABLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      category === cat
                        ? 'bg-[#FACC15] text-[#160309] border-[#FACC15]'
                        : 'bg-[#160309] text-[#E2C7CD] border-[#FACC15]/25'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#FACC15] mb-1.5">نص الملاحظة</label>
              <textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="اكتب هنا خلاصة الدرس، الفائدة العلمية، أو المسألة الفقهية..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#160309] border border-[#FACC15]/25 focus:border-[#FACC15] text-sm text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none resize-y"
              />
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-[#FDF6E9]">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="w-4 h-4 accent-[#FACC15] rounded"
              />
              <span>تثبيت الملاحظة أعلى الدفتر</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#FACC15]/15">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 rounded-xl bg-[#160309] border border-[#FACC15]/25 text-xs font-bold text-[#D6B4BC]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{editingNoteId ? 'حفظ التعديلات' : 'حفظ الملاحظة'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Search + Category Filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#250610] border border-[#FACC15]/30 focus-within:border-[#FACC15]">
          <Search className="w-4 h-4 text-[#FACC15] shrink-0" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="ابحث داخل ملاحظاتك المدونة..."
            className="w-full bg-transparent text-sm text-[#FDF6E9] placeholder:text-[#B88F99] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {NOTE_CATEGORIES.map((cat) => (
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
      </div>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-3xl bg-[#23060F] border border-[#FACC15]/25 p-8 text-center space-y-3">
          <NotebookPen className="w-10 h-10 text-[#FACC15]/60 mx-auto" />
          <p className="text-sm text-[#D6B4BC]">
            {notes.length === 0
              ? 'دفترك فارغ حالياً. ابدأ بتدوين أول فائدة علمية ليتم حفظها على جهازك بلا إنترنت.'
              : 'لا توجد ملاحظات مطابقة لعبارة البحث في هذا التصنيف.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className={`rounded-2xl bg-[#23060F] border p-4 flex flex-col justify-between gap-3 transition-colors ${
                note.pinned ? 'border-[#FACC15]/60 shadow-md' : 'border-[#FACC15]/20'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#FACC15]">{note.category}</span>
                  <span className="text-[#D6B4BC] tabular-nums">
                    {new Date(note.updatedAt).toLocaleDateString('ar-EG')}
                  </span>
                </div>

                <h3 className="font-amiri text-xl font-bold text-[#FDF6E9] mt-1.5 flex items-center gap-1.5">
                  {note.pinned && <Pin className="w-4 h-4 text-[#FACC15] shrink-0" />}
                  <span>{note.title}</span>
                </h3>

                {note.content && (
                  <p className="mt-2 text-xs sm:text-sm text-[#E2C7CD] whitespace-pre-line leading-relaxed">
                    {note.content}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#FACC15]/15 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditForm(note)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-xs font-semibold text-[#FDF6E9] hover:border-[#FACC15] inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span>تعديل</span>
                  </button>

                  <button
                    onClick={() => onCopyText(`${note.title}\n\n${note.content}`)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-xs font-semibold text-[#FDF6E9] hover:border-[#FACC15] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span>نسخ</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                    aria-label={note.pinned ? 'إلغاء التثبيت' : 'تثبيت الملاحظة'}
                    className={`p-2 rounded-lg border transition-colors ${
                      note.pinned
                        ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                        : 'bg-[#160309] border-[#FACC15]/25 text-[#D6B4BC] hover:text-[#FACC15]'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => {
                      onDeleteNote(note.id);
                      onNotify('تم حذف الملاحظة');
                    }}
                    aria-label="حذف الملاحظة"
                    className="p-2 rounded-lg bg-[#160309] border border-[#FACC15]/25 text-[#D6B4BC] hover:text-red-400 hover:border-red-400/50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
