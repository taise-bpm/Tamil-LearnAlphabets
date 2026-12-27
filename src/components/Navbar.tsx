import React from 'react';
import { LanguageSupportMode, PracticeMode } from '../types/alphabet';
import {
  BookOpen,
  PenTool,
  Grid3X3,
  Trophy,
  Languages,
  CheckCircle2,
  Info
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

const LANG_ORDER: LanguageSupportMode[] = ['both', 'malayalam', 'english'];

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

  const modes: {
    id: PracticeMode;
    labelTa: string;
    labelMl: string;
    labelEn: string;
    shortEn: string;
    shortMl: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'practice',
      labelTa: 'வரைவோம்',
      labelMl: 'വരയ്ക്കാം',
      labelEn: 'Draw & Check',
      shortEn: 'Draw',
      shortMl: 'വരയ്ക്കാം',
      icon: <PenTool className="w-4 h-4" />
    },
    {
      id: 'learn',
      labelTa: 'பயில்வோம்',
      labelMl: 'പഠിക്കാം',
      labelEn: 'Learn',
      shortEn: 'Learn',
      shortMl: 'പഠിക്കാം',
      icon: <BookOpen className="w-4 h-4" />
    },
    {
      id: 'grid',
      labelTa: 'உயிர்மெய்',
      labelMl: 'അക്ഷരക്കൂട്ടുകൾ',
      labelEn: `${totalCompoundLetters} Grid`,
      shortEn: 'Grid',
      shortMl: 'ഗ്രിഡ്',
      icon: <Grid3X3 className="w-4 h-4" />
    },
    {
      id: 'quiz',
      labelTa: 'வினாடிவினா',
      labelMl: 'ക്വിസ്',
      labelEn: 'Quiz',
      shortEn: 'Quiz',
      shortMl: 'ക്വിസ്',
      icon: <Trophy className="w-4 h-4" />
    }
  ];

  const cycleLanguageMode = () => {
    const idx = LANG_ORDER.indexOf(languageMode);
    onLanguageModeChange(LANG_ORDER[(idx + 1) % LANG_ORDER.length]);
  };

  const compactLangLabel =
    languageMode === 'both' ? 'Both' : languageMode === 'malayalam' ? 'മലയാളം' : 'EN';

  const compactLangStyle =
    languageMode === 'malayalam'
      ? 'bg-emerald-600 text-white border-emerald-700 malayalam-font'
      : languageMode === 'english'
      ? 'bg-blue-600 text-white border-blue-700'
      : 'bg-slate-100 text-orange-700 border-slate-200';

  return (
    <>
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Compact Single Row on Mobile, Balanced Row on Desktop */}
          <div className="flex items-center justify-between py-2 sm:py-2.5 gap-2">
            {/* Logo & Title */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-500/20 font-bold text-lg sm:text-xl tamil-font shrink-0">
                அ
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-extrabold text-slate-900 tracking-tight leading-tight truncate">
                  <span className="text-orange-600 tamil-font">தமிழ்</span>{' '}
                  <span className="hidden sm:inline">
                    {languageMode === 'malayalam' ? 'അക്ഷര പരിശീലനം' : 'Alphabet Tutor'}
                  </span>
                  <span className="sm:hidden">Tutor</span>
                </h1>
                <p className="hidden sm:block text-[11px] text-slate-500 leading-tight">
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

            {/* Mobile Controls: Compact Progress + Tap-to-Cycle Language Button */}
            <div className="flex md:hidden items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1 bg-orange-50 border border-orange-200/80 px-2 py-1.5 rounded-xl text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="font-extrabold text-orange-800">{masteredCoreCount}/{totalCoreLetters}</span>
              </div>

              <button
                onClick={cycleLanguageMode}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition active:scale-95 min-h-[34px] ${compactLangStyle}`}
                aria-label={`Language mode: ${languageMode}. Tap to switch.`}
                title="Tap to switch language support"
              >
                <Languages className="w-3.5 h-3.5 shrink-0" />
                <span>{compactLangLabel}</span>
              </button>

              <button
                onClick={() => onActiveModeChange('about')}
                aria-label="About developer"
                aria-current={activeMode === 'about' ? 'page' : undefined}
                title="About developer"
                className={`w-[34px] h-[34px] rounded-xl border flex items-center justify-center transition active:scale-95 ${
                  activeMode === 'about'
                    ? 'bg-orange-600 text-white border-orange-700'
                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <Info className="w-4 h-4" />
              </button>
            </div>

            {/* Desktop Controls: Full Language Switcher + Progress Bar */}
            <div className="hidden md:flex items-center gap-2.5">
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

              <div
                className="flex items-center gap-2.5 bg-orange-50/90 border border-orange-200/80 px-3 py-1.5 rounded-xl"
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

          {/* Desktop Navigation Tabs (hidden on mobile where bottom nav takes over) */}
          <nav
            className="hidden md:flex items-center justify-between gap-2 border-t border-slate-100 py-2"
            aria-label="Tutor modes"
          >
            <div className="flex gap-1.5">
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
            </div>

            <button
              onClick={() => onActiveModeChange('about')}
              aria-current={activeMode === 'about' ? 'page' : undefined}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeMode === 'about'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/70'
              }`}
            >
              <Info className="w-4 h-4" />
              <span>
                {languageMode === 'malayalam' ? 'ഡെവലപ്പർ' : 'About'}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (thumb-friendly, frees ~120px above the fold) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-safe"
        aria-label="Mobile tutor navigation"
      >
        <div className="grid grid-cols-4 px-1">
          {modes.map(m => {
            const isActive = activeMode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => onActiveModeChange(m.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 min-h-[58px] transition-colors active:scale-95 ${
                  isActive ? 'text-orange-600' : 'text-slate-500'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 w-10 h-0.5 bg-orange-600 rounded-full" />
                )}
                <div className={`p-1 rounded-xl transition-colors ${isActive ? 'bg-orange-50' : ''}`}>
                  {m.icon}
                </div>
                <span className={`text-[10px] font-bold leading-tight truncate max-w-full px-1 ${languageMode === 'malayalam' ? 'malayalam-font' : ''}`}>
                  {languageMode === 'malayalam' ? m.shortMl : m.shortEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
