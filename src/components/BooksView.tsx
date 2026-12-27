import React from 'react';
import { Volume2 } from 'lucide-react';
import { BookItem } from '../types/heritage';
import { LibraryView } from './LibraryView';

interface BooksViewProps {
  books: BookItem[];
  savedIds: string[];
  importedBookIds: Set<string>;
  importedPdfBookIds: Set<string>;
  importedBookPagesMap?: Record<string, number>;
  importedVolumeKeys?: Set<string>;
  importedPdfVolumeKeys?: Set<string>;
  importedVolumePagesMap?: Record<string, number>;
  onOpenBook: (book: BookItem, volumeNumber?: number) => void;
  onToggleSaveBook: (book: BookItem) => void;
  onOpenDatabase: () => void;
  onOpenTtsReader?: () => void;
  onDatabaseChanged?: () => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

export const BooksView: React.FC<BooksViewProps> = ({
  onOpenTtsReader,
  ...rest
}) => {
  return (
    <div className="space-y-4">
      {onOpenTtsReader && (
        <div className="emerald-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 border-amber-400/30">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#FDF6E9]">
            <Volume2 className="w-5 h-5 text-[#FACC15] shrink-0" />
            <span>استمع إلى الكتب النصية الموثقة بصوت عربي واضح عبر القارئ الصوتي.</span>
          </div>
          <button
            type="button"
            onClick={onOpenTtsReader}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-gradient-to-l from-[#FACC15] to-[#EAB308] text-[#160309] text-xs font-extrabold whitespace-nowrap"
          >
            فتح القارئ الصوتي
          </button>
        </div>
      )}
      <LibraryView {...rest} />
    </div>
  );
};
