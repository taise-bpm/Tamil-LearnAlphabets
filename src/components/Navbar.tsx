import React from 'react';
import { LanguageSupportMode, PracticeMode } from '../types/alphabet';
import {
  BookOpen,
  PenTool,
  Grid3X3,
  Trophy,
  Languages,
  CheckCircle2
} from 'lucide-react';

interface NavbarProps {
  languageMode: LanguageSupportMode;
  onLanguageModeChange: (mode: LanguageSupportMode) => void;
  activeMode: PracticeMode;
  onActiveModeChange: (mode: PracticeMode) => void;
  masteredCoreCount: number;
  totalCoreLetters: number;
  masteredCompoundCount: number;
  totalCompoundLetters: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  languageMode,
  onLanguageModeChange,
  activeMode,
  onActiveModeChange,
  masteredCoreCount,
  totalCoreLetters,
  masteredCompoundCount,
  totalCompoundLetters
}) => {
  const showMl = languageMode === 'both' || languageMode === 'malayalam';
  const showEn = languageMode === 'both' || languageMode === 'english';

  const progressPct = totalCoreLetters > 0
    ? Math.min(100, Math.round((masteredCoreCount / totalCoreLetters) * 100))
    : 0;

  const modes: { id: PracticeMode; labelTa: string; labelMl: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'practice', labelTa: 'வரைவோம்', labelMl: 'വരയ്ക്കാം', labelEn: 'Draw & Check', icon: <PenTool className="w-4 h-4" /> },
    { id: 'learn', labelTa: 'பயில்வோம்', labelMl: 'പഠിക്കാം', labelEn: 'Learn', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'grid', labelTa: 'உயிர்மெய்', labelMl: 'അക്ഷരക്കൂട്ടുകൾ', labelEn: `${totalCompoundLetters} Grid`, icon: <Grid3X3 className="w-4 h-4" /> },
    { id: 'quiz', labelTa: 'வினாடிவினா', labelMl: 'ക്വിസ്', labelEn: 'Quiz', icon: <Trophy className="w-4 h-4" /> }
  ];

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand + Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between py-2.5 gap-2.5">
          {/* Logo & App Branding */}
          <div className="flex items-center justify-between md:justify-start gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-500/20 font-bold text-xl tamil-font">
                அ
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
                  <span className="text-orange-600 tamil-font">தமிழ்</span>{' '}
                  {languageMode === 'malayalam' ? 'അക്ഷര പരിശീലനം' : 'Alphabet Tutor'}
                </h1>
                <p className="text-[11px] text-slate-500 leading-tight">
                  {languageMode === 'both' && (
                    <>
                      <span className="malayalam-font font-medium text-emerald-700">മലയാളം</span> &amp; English swaram guide
                    </>
                  )}
                  {languageMode === 'malayalam' && (
                    <span className="malayalam-font font-medium text-emerald-700">
                      മലയാളം സ്വരസഹായി • വരച്ച് പഠിക്കാം
                    </span>
                  )}
                  {languageMode === 'english' && (
                    <span>English phonetics &amp; drawing practice</span>
                  )}
                </p>
              </div>
            </div>

            {/* Mobile Progress Pill */}
            <div className="flex md:hidden items-center gap-1.5 bg-orange-50 border border-orange-200/80 px-2.5 py-1 rounded-xl text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-extrabold text-orange-800">{masteredCoreCount}/{totalCoreLetters}</span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Support Selector */}
            <div
              className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs"
              role="group"
              aria-label="Language support mode"
            >
              <span className="px-1.5 text-slate-400" aria-hidden="true">
                <Languages className="w-3.5 h-3.5" />
              </span>

              <button
                onClick={() => onLanguageModeChange('both')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  languageMode === 'both'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                aria-pressed={languageMode === 'both'}
              >
                Both
              </button>

              <button
                onClick={() => onLanguageModeChange('malayalam')}
                className={`px-2.5 py-1 rounded-lg font-bold transition malayalam-font ${
                  languageMode === 'malayalam'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                aria-pressed={languageMode === 'malayalam'}
              >
                മലയാളം
              </button>

              <button
                onClick={() => onLanguageModeChange('english')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  languageMode === 'english'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                aria-pressed={languageMode === 'english'}
              >
                English
              </button>
            </div>

            {/* Desktop Mastered Progress Meter */}
            <div
              className="hidden md:flex items-center gap-2.5 bg-orange-50/90 border border-orange-200/80 px-3 py-1.5 rounded-xl"
              title={
                masteredCompoundCount > 0
                  ? `${masteredCoreCount} core letters + ${masteredCompoundCount} compound letters mastered`
                  : `${masteredCoreCount} of ${totalCoreLetters} core letters mastered (score 75%+)`
              }
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="min-w-[92px]">
                <div className="flex items-baseline justify-between text-[11px] leading-none mb-1">
                  <span className="font-extrabold text-orange-900">
                    {masteredCoreCount}/{totalCoreLetters}
                  </span>
                  {masteredCompoundCount > 0 && (
                    <span className="text-[10px] font-bold text-emerald-700 ml-1">
                      +{masteredCompoundCount}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-500 ml-1">{progressPct}%</span>
                </div>
                <div className="h-1.5 bg-orange-200/70 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          className="flex gap-1.5 border-t border-slate-100 py-2 overflow-x-auto"
          aria-label="Tutor modes"
        >
          {modes.map(m => {
            const isActive = activeMode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => onActiveModeChange(m.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  isActive
                    ? 'bg-orange-600 text-white shadow-sm shadow-orange-500/20'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900'
                }`}
              >
                {m.icon}
                {languageMode === 'malayalam' && (
                  <span className="malayalam-font">{m.labelMl}</span>
                )}
                {languageMode === 'english' && (
                  <span>{m.labelEn}</span>
                )}
                {languageMode === 'both' && (
                  <>
                    <span className="tamil-font">{m.labelTa}</span>
                    <span className={isActive ? 'text-orange-100' : 'text-slate-400'}>
                      {showEn ? `(${m.labelEn})` : showMl ? `(${m.labelMl})` : ''}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
