import React, { useRef, useEffect, useState } from 'react';
import { TamilLetter, LanguageSupportMode } from '../types/alphabet';
import { ALL_LETTERS, ALL_UYIR_MEI_LETTERS } from '../data/tamilAlphabet';
import { LetterSelector } from './LetterSelector';
import { CheckCircle2, LayoutGrid, X } from 'lucide-react';

interface MobileLetterStripProps {
  selectedLetter: TamilLetter;
  onSelectLetter: (letter: TamilLetter) => void;
  scores: Record<string, number>;
  languageMode: LanguageSupportMode;
}

export const MobileLetterStrip: React.FC<MobileLetterStripProps> = ({
  selectedLetter,
  onSelectLetter,
  scores,
  languageMode
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  const list = selectedLetter.category === 'uyir-mei' ? ALL_UYIR_MEI_LETTERS : ALL_LETTERS;

  // Keep the selected letter scrolled into view inside the horizontal rail
  useEffect(() => {
    activeBtnRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest'
    });
  }, [selectedLetter.id]);

  // Allow Escape to close sheet
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  return (
    <>
      <div className="lg:hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-2 flex items-center gap-2">
        {/* Scrollable Quick Letter Strip */}
        <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 px-0.5">
          {list.map(l => {
            const isSelected = l.id === selectedLetter.id || l.letter === selectedLetter.letter;
            const isMastered = (scores[l.id] ?? 0) >= 75;
            return (
              <button
                key={l.id}
                ref={isSelected ? activeBtnRef : null}
                onClick={() => onSelectLetter(l)}
                className={`relative shrink-0 min-w-[42px] h-[42px] px-2 rounded-xl border flex items-center justify-center font-bold tamil-font transition active:scale-95 ${
                  isSelected
                    ? 'bg-orange-600 text-white border-orange-700 shadow-sm'
                    : isMastered
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-slate-50 text-slate-800 border-slate-200'
                }`}
                aria-label={`Select letter ${l.letter}`}
                aria-pressed={isSelected}
              >
                <span className={l.letter.length >= 2 || /[ொோௌ]/.test(l.letter) ? 'text-xs' : 'text-lg'}>
                  {l.letter}
                </span>
                {isMastered && !isSelected && (
                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 absolute top-0.5 right-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Open Full Selector Bottom Sheet */}
        <button
          onClick={() => setDrawerOpen(true)}
          className="shrink-0 h-[42px] px-3 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition"
          aria-label="Browse all letters"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>{languageMode === 'malayalam' ? 'എല്ലാം' : 'All'}</span>
        </button>
      </div>

      {/* Bottom Sheet Drawer with Full LetterSelector */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Browse Tamil letters"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] bg-slate-50 rounded-t-3xl shadow-2xl overflow-y-auto p-3 pb-safe animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            {/* Drag handle + header */}
            <div className="flex flex-col items-center mb-2">
              <span className="w-10 h-1 rounded-full bg-slate-300 mb-2.5" />
              <div className="w-full flex items-center justify-between px-1">
                <h3 className="text-sm font-bold text-slate-800">
                  {languageMode === 'malayalam' ? 'അക്ഷരം തിരഞ്ഞെടുക്കൂ' : 'Choose a Letter'}
                </h3>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 transition"
                  aria-label="Close letter browser"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="pb-4">
              <LetterSelector
                selectedLetter={selectedLetter}
                onSelectLetter={(l) => {
                  onSelectLetter(l);
                  setDrawerOpen(false);
                }}
                scores={scores}
                languageMode={languageMode}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
