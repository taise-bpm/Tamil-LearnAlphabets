import React from 'react';
import { TamilLetter, LanguageSupportMode } from '../types/alphabet';
import { audioTutor } from '../utils/audio';
import {
  Volume2,
  BookOpen,
  Sparkles,
  Languages,
  ChevronLeft,
  ChevronRight,
  PenTool
} from 'lucide-react';

interface LetterCardProps {
  letter: TamilLetter;
  languageMode: LanguageSupportMode;
  onPrev?: () => void;
  onNext?: () => void;
  onStartDrawing?: () => void;
  compact?: boolean;
}

export const LetterCard: React.FC<LetterCardProps> = ({
  letter,
  languageMode,
  onPrev,
  onNext,
  onStartDrawing,
  compact = false
}) => {
  const showMl = languageMode === 'both' || languageMode === 'malayalam';
  const showEn = languageMode === 'both' || languageMode === 'english';

  const heroFontClass =
    /[ொோௌ]/.test(letter.letter) || letter.letter.length >= 3
      ? 'text-3xl sm:text-4xl'
      : letter.letter.includes('க்ஷ') || letter.letter.length === 2
      ? 'text-4xl sm:text-5xl'
      : 'text-6xl sm:text-7xl';

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden flex flex-col">
      {/* Header Banner (full hero in Learn mode, streamlined bar in Practice compact mode) */}
      {!compact ? (
        <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-700 p-5 sm:p-6 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur rounded-full text-xs font-semibold min-w-0">
              <Languages className="w-3.5 h-3.5 shrink-0" />
              <span className="tamil-font truncate">{letter.categoryTitle.ta}</span>
              {showMl && (
                <>
                  <span className="opacity-60">•</span>
                  <span className="malayalam-font truncate">{letter.categoryTitle.ml}</span>
                </>
              )}
              {languageMode === 'english' && (
                <>
                  <span className="opacity-60">•</span>
                  <span className="truncate">{letter.categoryTitle.en}</span>
                </>
              )}
            </div>

            {(onPrev || onNext) && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={onPrev}
                  className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition active:scale-90"
                  aria-label="Previous letter"
                  title="Previous letter"
                >
                  <ChevronLeft className="w-5 h-5 text-white" />
                </button>
                <button
                  onClick={onNext}
                  className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition active:scale-90"
                  aria-label="Next letter"
                  title="Next letter"
                >
                  <ChevronRight className="w-5 h-5 text-white" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-5 min-w-0 flex-1">
              <div className="relative group shrink-0">
                <div className="w-28 sm:w-32 h-28 sm:h-32 rounded-3xl bg-white text-orange-600 flex items-center justify-center font-extrabold shadow-xl tamil-font border-4 border-orange-100 p-2 text-center select-none overflow-hidden">
                  <span className={`${heroFontClass} leading-none`}>{letter.letter}</span>
                </div>
                <button
                  onClick={() => audioTutor.speakTamil(letter.letter)}
                  className="absolute -bottom-2 -right-2 p-2.5 bg-orange-800 hover:bg-orange-900 text-white rounded-2xl shadow-lg transition active:scale-95 z-10"
                  aria-label={`Pronounce ${letter.letter} in Tamil`}
                  title="Pronounce in Tamil"
                >
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <span className="text-orange-100 text-[11px] font-bold uppercase tracking-wider block">
                  {languageMode === 'malayalam' ? 'തമിഴ് അക്ഷരം' : 'Tamil Letter'}
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-0.5 tamil-font truncate">
                  {letter.letter}
                </h2>
                <p className="text-orange-100 text-xs sm:text-sm mt-1">
                  {languageMode === 'malayalam' ? letter.categoryTitle.ml : letter.categoryTitle.en}
                </p>
              </div>
            </div>

            {onStartDrawing && (
              <button
                onClick={onStartDrawing}
                className="w-full sm:w-auto justify-center px-5 py-3 rounded-2xl bg-white text-orange-700 hover:bg-orange-50 font-bold text-sm shadow-lg flex items-center gap-2 transition active:scale-95 shrink-0"
              >
                <PenTool className="w-4 h-4 text-orange-600" />
                <span>{languageMode === 'malayalam' ? 'വരച്ച് പരിശീലിക്കാം' : 'Practice Drawing'}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {languageMode === 'malayalam' ? 'ഉച്ചാരണവും ഉദാഹരണവും' : 'Pronunciation & Example'}
            </span>
          </h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200/60 truncate max-w-[160px]">
            {languageMode === 'malayalam' ? letter.categoryTitle.ml : letter.categoryTitle.en}
          </span>
        </div>
      )}

      {/* Comparative Swaram Section */}
      <div className={`${compact ? 'p-4' : 'p-5 sm:p-6'} bg-slate-50/40 border-b border-slate-200/80`}>
        {!compact && (
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {languageMode === 'malayalam' ? 'സ്വരം & ഉച്ചാരണം' : 'Equivalent Sound & Swaram'}
            </span>
          </h3>
        )}

        <div className={`grid grid-cols-1 ${languageMode === 'both' && !compact ? 'md:grid-cols-2' : ''} gap-3`}>
          {showMl && (
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50/40 rounded-2xl p-3.5 sm:p-4 border border-emerald-200/80 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-200/70 text-emerald-900 rounded-full mb-1.5">
                    {languageMode === 'malayalam' ? 'മലയാളം സ്വരം' : 'Malayalam Swaram'}
                  </span>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className={`${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'} font-extrabold text-emerald-900 malayalam-font`}>
                      {letter.malayalam}
                    </span>
                    {letter.malayalamName && (
                      <span className="text-[11px] font-semibold text-emerald-800 malayalam-font bg-emerald-100/80 px-2 py-0.5 rounded-md">
                        {letter.malayalamName}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => audioTutor.speakMalayalam(letter.malayalam)}
                  className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition active:scale-95 shrink-0"
                  aria-label={`Speak Malayalam ${letter.malayalam}`}
                  title="Speak Malayalam swaram"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2 text-xs text-emerald-900/90 leading-relaxed malayalam-font font-medium">
                {letter.soundDescriptionMl}
              </p>
            </div>
          )}

          {showEn && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50/40 rounded-2xl p-3.5 sm:p-4 border border-blue-200/80 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-blue-200/70 text-blue-900 rounded-full mb-1.5">
                    English Phonetics
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className={`${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'} font-extrabold text-blue-900 font-mono`}>
                      /{letter.english}/
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => audioTutor.speakTamil(letter.letter)}
                  className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition active:scale-95 shrink-0"
                  aria-label={`Speak Tamil ${letter.letter}`}
                  title="Speak letter sound"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2 text-xs text-blue-900/90 leading-relaxed font-medium">
                {letter.soundDescriptionEn}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Example Word */}
      <div className={`${compact ? 'p-4' : 'p-5 sm:p-6'} bg-white ${letter.strokeSteps?.length ? 'border-b border-slate-100' : ''}`}>
        <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-orange-500" />
          <span>{languageMode === 'malayalam' ? 'ഉദാഹരണ വാക്ക്' : 'Example Word'}</span>
        </h3>

        <div className="flex items-center gap-3.5 p-3 bg-orange-50/60 rounded-2xl border border-orange-200/60">
          <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center text-2xl border border-orange-100 shrink-0">
            {letter.example.emoji}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-slate-900 tamil-font truncate">
                {letter.example.wordTa}
              </span>
              <button
                onClick={() => audioTutor.speakTamil(letter.example.wordTa)}
                className="p-1.5 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-800 transition active:scale-90 shrink-0"
                aria-label={`Listen to ${letter.example.wordTa}`}
                title="Listen to Tamil word"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-0.5 mt-0.5 text-xs">
              {showMl && (
                <span className="font-semibold text-emerald-800 malayalam-font">
                  {letter.example.wordMl} ({letter.example.meaningMl})
                </span>
              )}
              {showEn && (
                <span className="font-medium text-slate-600">
                  {letter.example.wordEn} — {letter.example.meaningEn}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stroke Steps */}
      {letter.strokeSteps && letter.strokeSteps.length > 0 && (
        <div className={`${compact ? 'p-4' : 'p-5 sm:p-6'} bg-slate-50/40`}>
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
            {languageMode === 'malayalam' ? 'എഴുതേണ്ട ക്രമം' : 'Writing Steps'}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {letter.strokeSteps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-white rounded-xl border border-slate-200 text-[11px] font-medium text-slate-700"
              >
                <span className="w-4 h-4 rounded-full bg-orange-100 text-orange-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
