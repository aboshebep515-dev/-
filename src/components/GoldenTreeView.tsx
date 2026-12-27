import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Download,
  Feather,
  Folder,
  HelpCircle,
  Layers,
  Scale,
  ScrollText,
  Shield
} from 'lucide-react';
import { BookItem } from '../types/heritage';
import { downloadBookDocument } from '../utils/download';

interface GoldenTreeViewProps {
  books: BookItem[];
  soundEnabled: boolean;
  onOpenBook: (book: BookItem) => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

type TreeNodeId =
  | 'aqeedah'
  | 'fiqh'
  | 'manhaj'
  | 'fatwas'
  | 'shurooh'
  | 'mutun'
  | 'other';

interface TreeNodeConfig {
  id: TreeNodeId;
  label: string;
  side: 'left' | 'right' | 'bottom';
  row?: 1 | 2 | 3;
  icon: React.ReactNode;
  matchBook: (b: BookItem) => boolean;
}

const TREE_NODES: TreeNodeConfig[] = [
  {
    id: 'fiqh',
    label: 'الفقه',
    side: 'right',
    row: 1,
    icon: <Scale className="w-5 h-5" />,
    matchBook: (b) => b.category === 'الفقه وأحكامه'
  },
  {
    id: 'manhaj',
    label: 'السنة والمنهج',
    side: 'left',
    row: 1,
    icon: <ScrollText className="w-5 h-5" />,
    matchBook: (b) => b.category === 'المنهج والردود'
  },
  {
    id: 'fatwas',
    label: 'فتاوى',
    side: 'right',
    row: 2,
    icon: <HelpCircle className="w-5 h-5" />,
    matchBook: (b) =>
      b.category === 'الفتاوى والرسائل' ||
      b.id === 'book-14' ||
      b.id === 'book-18'
  },
  {
    id: 'aqeedah',
    label: 'العقيدة',
    side: 'left',
    row: 2,
    icon: <Shield className="w-5 h-5" />,
    matchBook: (b) => b.category === 'العقيدة والتوحيد'
  },
  {
    id: 'mutun',
    label: 'متون ومختصرات',
    side: 'right',
    row: 3,
    icon: <Feather className="w-5 h-5" />,
    matchBook: (b) =>
      ['book-04', 'book-10', 'book-29', 'book-39', 'book-45', 'book-46', 'book-59'].includes(b.id)
  },
  {
    id: 'shurooh',
    label: 'شروح وتعليقات',
    side: 'left',
    row: 3,
    icon: <Layers className="w-5 h-5" />,
    matchBook: (b) =>
      b.category === 'شروح المتون' && !['book-59'].includes(b.id)
  },
  {
    id: 'other',
    label: 'كتب أخرى',
    side: 'bottom',
    icon: <Folder className="w-5 h-5" />,
    matchBook: (b) =>
      b.category === 'الخطب والمواعظ' || b.category === 'التفسير وعلوم القرآن'
  }
];

export const GoldenTreeView: React.FC<GoldenTreeViewProps> = ({
  books,
  soundEnabled,
  onOpenBook,
  onNotify,
  onBackHome
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<TreeNodeId>('fiqh');
  const [showTree, setShowTree] = useState(true);

  const nodeBooksMap = useMemo(() => {
    const map: Record<TreeNodeId, BookItem[]> = {
      aqeedah: [],
      fiqh: [],
      manhaj: [],
      fatwas: [],
      shurooh: [],
      mutun: [],
      other: []
    };
    TREE_NODES.forEach((node) => {
      map[node.id] = books.filter(node.matchBook);
    });
    return map;
  }, [books]);

  const activeNode = TREE_NODES.find((n) => n.id === selectedNodeId) || TREE_NODES[0];
  const activeBooks = nodeBooksMap[activeNode.id] || [];

  const handleSelectNode = (id: TreeNodeId) => {
    setSelectedNodeId(id);
    setShowTree(false);
  };

  const renderNodeButton = (node: TreeNodeConfig) => {
    const count = nodeBooksMap[node.id]?.length ?? 0;
    const isActive = node.id === selectedNodeId;
    return (
      <button
        key={node.id}
        onClick={() => handleSelectNode(node.id)}
        className={`group relative w-[108px] h-[108px] sm:w-[126px] sm:h-[126px] rounded-full flex flex-col items-center justify-center text-center p-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
          isActive
            ? 'bg-gradient-to-b from-[#3E0D1D] to-[#1D040C] border-[3px] border-[#FEF08A] shadow-[0_0_28px_rgba(250,204,21,0.65)] scale-105'
            : 'bg-gradient-to-b from-[#280711] to-[#140308] border-[2.5px] border-[#FACC15]/85 hover:border-[#FEF08A] shadow-[0_0_18px_rgba(250,204,21,0.3)] hover:scale-[1.03]'
        }`}
      >
        <div className="text-[#FACC15] mb-1">{node.icon}</div>
        <span className="font-cairo text-xs sm:text-sm font-extrabold text-[#FDF6E9] leading-tight">
          {node.label}
        </span>
        <span className="text-[11px] sm:text-xs font-bold text-[#FACC15] tabular-nums mt-0.5">
          ({count} كتب)
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Back Button */}
      <div className="flex justify-end">
        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:bg-[#380B19]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع</span>
        </button>
      </div>

      {showTree && (
        <>
        {/* Header Banner matching screenshot */}
        <div className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1B040B] border border-[#FACC15]/35 px-4 py-5 text-center shadow-lg">
          <div className="flex items-center justify-center gap-2.5">
            <span className="text-[#FACC15] text-xl select-none" aria-hidden="true">
              ⚜
            </span>
            <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#FACC15]">
              الشجرة الذهبية
            </h1>
            <span className="text-[#FACC15] text-xl select-none" aria-hidden="true">
              ⚜
            </span>
          </div>
          <p className="mt-2 text-sm sm:text-base text-[#E2C7CD] max-w-lg mx-auto leading-relaxed">
            استكشف تراث بقية السلف العلامة صالح الفوزان حفظه الله من خلال الشجرة الذهبية
          </p>
        </div>
  
        {/* Visual Glowing Golden Tree Frame */}
        <div className="relative rounded-3xl bg-[#120207] border border-[#FACC15]/35 px-3 sm:px-8 pt-6 pb-8 shadow-2xl overflow-hidden">
          {/* Glowing SVG Trunk, Branches & Roots */}
          <svg
            viewBox="0 0 400 540"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <linearGradient id="trunkGold" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9A5B06" />
                <stop offset="30%" stopColor="#FACC15" />
                <stop offset="50%" stopColor="#FEF08A" />
                <stop offset="70%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#9A5B06" />
              </linearGradient>
              <linearGradient id="branchGold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
  
            {/* Spreading Glowing Roots at Bottom */}
            <g filter="url(#goldGlow)" opacity="0.9">
              <path d="M200,455 L110,538 L134,538 L200,470 Z" fill="url(#branchGold)" />
              <path d="M200,458 L152,538 L170,538 L200,472 Z" fill="url(#branchGold)" />
              <path d="M200,458 L248,538 L230,538 L200,472 Z" fill="url(#branchGold)" />
              <path d="M200,455 L290,538 L266,538 L200,470 Z" fill="url(#branchGold)" />
            </g>
  
            {/* Main Central Golden Trunk */}
            <rect
              x="189"
              y="105"
              width="22"
              height="375"
              rx="6"
              fill="url(#trunkGold)"
              filter="url(#goldGlow)"
            />
  
            {/* Alternating Horizontal/Angled Branches */}
            <g filter="url(#goldGlow)">
              {/* Row 1 Right & Left */}
              <path d="M210,188 L300,174 L300,188 L210,202 Z" fill="url(#branchGold)" />
              <path d="M190,192 L100,178 L100,192 L190,206 Z" fill="url(#branchGold)" />
  
              {/* Row 2 Right & Left */}
              <path d="M210,268 L305,258 L305,272 L210,282 Z" fill="url(#branchGold)" />
              <path d="M190,274 L95,264 L95,278 L190,288 Z" fill="url(#branchGold)" />
  
              {/* Row 3 Right & Left */}
              <path d="M210,348 L300,340 L300,354 L210,362 Z" fill="url(#branchGold)" />
              <path d="M190,354 L100,346 L100,360 L190,368 Z" fill="url(#branchGold)" />
            </g>
  
            {/* Small decorative golden leaves along trunk */}
            <ellipse cx="177" cy="222" rx="7" ry="4" transform="rotate(-25 177 222)" fill="#FEF08A" opacity="0.8" />
            <ellipse cx="223" cy="242" rx="7" ry="4" transform="rotate(25 223 242)" fill="#FEF08A" opacity="0.8" />
            <ellipse cx="177" cy="316" rx="7" ry="4" transform="rotate(-25 177 316)" fill="#FEF08A" opacity="0.8" />
            <ellipse cx="223" cy="332" rx="7" ry="4" transform="rotate(25 223 332)" fill="#FEF08A" opacity="0.8" />
          </svg>
  
          {/* Interactive Tree Nodes Layout */}
          <div className="relative z-10 max-w-md mx-auto flex flex-col items-center">
            {/* Top Main Root Medallion */}
            <div className="w-[152px] h-[152px] sm:w-[172px] sm:h-[172px] rounded-full bg-gradient-to-b from-[#2B0712] to-[#140308] border-[4px] border-[#FACC15] shadow-[0_0_32px_rgba(250,204,21,0.55)] flex flex-col items-center justify-center text-center p-3">
              <span className="font-amiri text-xl sm:text-2xl font-bold text-[#FACC15] leading-tight">
                تراث الفوزان
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#FDF6E9] mt-1 leading-snug">
                الجذر العلمي الرئيسي
              </span>
            </div>
  
            {/* 3 Paired Rows (Right + Left in RTL) */}
            <div className="w-full space-y-3 sm:space-y-4 mt-3">
              {[1, 2, 3].map((rowNum) => {
                const rightNode = TREE_NODES.find((n) => n.side === 'right' && n.row === rowNum);
                const leftNode = TREE_NODES.find((n) => n.side === 'left' && n.row === rowNum);
                return (
                  <div
                    key={rowNum}
                    className="flex items-center justify-between gap-8 sm:gap-16 px-1 sm:px-4"
                  >
                    {rightNode && renderNodeButton(rightNode)}
                    {leftNode && renderNodeButton(leftNode)}
                  </div>
                );
              })}
            </div>
  
            {/* Bottom Center Node */}
            <div className="mt-2">
              {renderNodeButton(TREE_NODES.find((n) => n.side === 'bottom')!)}
            </div>
          </div>
        </>
      )}

      {/* Selected Branch Books Explorer */}
      <div
        id="tree-selected-books"
        className="rounded-3xl bg-[#23060F] border border-[#FACC15]/30 p-4 sm:p-5 space-y-4"
      >
        {!showTree && (
          <button
            type="button"
            onClick={() => setShowTree(true)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15]"
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى الشجرة
          </button>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#FACC15]/15">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
              {activeNode.icon}
            </div>
            <div>
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#FACC15]">
                فرع: {activeNode.label}
              </h2>
              <p className="text-xs text-[#D6B4BC] tabular-nums">
                عدد المؤلفات في هذا الفرع: {activeBooks.length} كتاباً
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeBooks.map((book) => (
            <div
              key={book.id}
              className="p-3.5 rounded-2xl bg-[#160309] border border-[#FACC15]/20 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#FACC15] font-bold">
                  <span>{book.category}</span>
                  <span className="tabular-nums text-[#D6B4BC]">
                    {book.volumes} · {book.pages} ص
                  </span>
                </div>
                <h3 className="font-amiri text-lg font-bold text-[#FDF6E9] mt-1">
                  {book.title}
                </h3>
                <p className="text-xs text-[#D6B4BC] mt-1 line-clamp-2">{book.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenBook(book)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>قراءة</span>
                </button>
                <button
                  onClick={async () => {
                    const res = await downloadBookDocument(book);
                    onNotify(`جاري تنزيل: ${res.fileName}`);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#270710] hover:bg-[#380A19] border border-[#FACC15]/30 text-[#FACC15] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
