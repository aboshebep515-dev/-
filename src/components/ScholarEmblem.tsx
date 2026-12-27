import React from 'react';

interface ScholarEmblemProps {
  size?: 'sm' | 'lg';
}

const FAWZAN_LOGO_URL = '/assets/fawzan-logo.jpg';

export const ScholarEmblem: React.FC<ScholarEmblemProps> = ({ size = 'lg' }) => {
  if (size === 'sm') {
    return (
      <div className="w-9 h-9 rounded-xl bg-[#160309] border border-[#FACC15]/55 flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
        <img
          src={FAWZAN_LOGO_URL}
          alt="شعار تراث الفوزان حفظه الله"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative w-28 h-28 sm:w-32 sm:h-32 mx-auto rounded-2xl bg-[#160309] border-2 border-[#FACC15]/70 shadow-[0_14px_40px_rgba(0,0,0,0.68),0_0_32px_rgba(250,204,21,0.18)] overflow-hidden flex items-center justify-center">
      <img
        src={FAWZAN_LOGO_URL}
        alt="شعار موسوعة تراث الفوزان حفظه الله"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    </div>
  );
};
