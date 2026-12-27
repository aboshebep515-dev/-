import React from 'react';
import { BookItem } from '../types/heritage';

interface BookCoverCardProps {
  book: BookItem;
  size?: 'sm' | 'md' | 'lg';
}

export const BookCoverCard: React.FC<BookCoverCardProps> = ({ book, size = 'md' }) => {
  const dimensions =
    size === 'sm'
      ? 'w-20 h-28 p-2'
      : size === 'lg'
        ? 'w-36 sm:w-44 h-52 sm:h-60 p-3.5'
        : 'w-24 sm:w-28 h-36 sm:h-40 p-2.5';

  const titleSize =
    size === 'sm'
      ? 'text-[11px] leading-snug'
      : size === 'lg'
        ? 'text-base sm:text-lg leading-snug'
        : 'text-xs sm:text-sm leading-snug';

  return (
    <div
      className={`relative shrink-0 ${dimensions} rounded-lg bg-gradient-to-br from-[#4A0E20] via-[#2C0612] to-[#170208] border border-[#FACC15]/55 shadow-lg overflow-hidden flex flex-col justify-between select-none`}
    >
      {/* Classic Arabic Book Spine Accent */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-2 bg-gradient-to-l from-[#120106] via-[#5E142A] to-transparent border-l border-[#FACC15]/25"
      />

      {/* Inner Gold Frame SVG */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 160"
        className="absolute inset-1.5 w-[calc(100%-0.75rem)] h-[calc(100%-0.75rem)] pointer-events-none"
        preserveAspectRatio="none"
      >
        <rect
          x="2"
          y="2"
          width="116"
          height="156"
          rx="4"
          fill="none"
          stroke="#FACC15"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <rect
          x="6"
          y="6"
          width="108"
          height="148"
          rx="2"
          fill="none"
          stroke="#FACC15"
          strokeOpacity="0.22"
          strokeWidth="0.7"
        />
      </svg>

      {/* Top Ornate Medallion Header */}
      <div className="relative z-10 text-center pt-1 pr-1.5">
        <span className="block text-[9px] font-bold tracking-wide text-[#FACC15]/90 truncate">
          {book.category}
        </span>
      </div>

      {/* Book Title Centerpiece */}
      <div className="relative z-10 my-auto px-1.5 pr-2.5 text-center">
        <div className="w-8 h-[1px] bg-[#FACC15]/40 mx-auto mb-1.5" />
        <p className={`font-amiri font-bold text-[#FDF6E9] line-clamp-3 ${titleSize}`}>
          {book.title}
        </p>
        <div className="w-8 h-[1px] bg-[#FACC15]/40 mx-auto mt-1.5" />
      </div>

      {/* Author Stamp */}
      <div className="relative z-10 text-center pb-0.5 pr-1.5">
        <span className="block text-[8px] sm:text-[9px] text-[#E2C7CD] truncate">
          العلامة صالح الفوزان
        </span>
      </div>
    </div>
  );
};
