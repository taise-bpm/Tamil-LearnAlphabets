import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { TamilLetter, LanguageSupportMode, PracticeMode } from './types/alphabet';
import { UYIR_LETTERS, ALL_LETTERS, ALL_UYIR_MEI_LETTERS } from './data/tamilAlphabet';
import { trackModeView } from './utils/analytics';
import { Navbar } from './components/Navbar';
import { DrawingCanvas } from './components/DrawingCanvas';
import { LetterCard } from './components/LetterCard';
import { LetterSelector } from './components/LetterSelector';
import { MobileLetterStrip } from './components/MobileLetterStrip';
import { UyirMeiMatrix } from './components/UyirMeiMatrix';
import { AlphabetQuiz } from './components/AlphabetQuiz';
import { AboutPage } from './components/AboutPage';
import { PenTool } from 'lucide-react';

const CORE_IDS = new Set(ALL_LETTERS.map(l => l.id));

export function App() {
  const [selectedLetter, setSelectedLetter] = useState<TamilLetter>(UYIR_LETTERS[0]);
  const [languageMode, setLanguageMode] = useState<LanguageSupportMode>(() => {
    const saved = localStorage.getItem('tamil_tutor_lang_mode');
    return (saved === 'both' || saved === 'malayalam' || saved === 'english') ? saved : 'both';
  });
  const [activeMode, setActiveMode] = useState<PracticeMode>('practice');
  const isFirstModeRender = useRef(true);
  const [scores, setScores] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('tamil_tutor_scores');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem('tamil_tutor_lang_mode', languageMode);
  }, [languageMode]);

  useEffect(() => {
    localStorage.setItem('tamil_tutor_scores', JSON.stringify(scores));
  }, [scores]);

  // Track tab/mode switches as virtual page views (skips initial mount to avoid double-counting)
  useEffect(() => {
    if (isFirstModeRender.current) {
      isFirstModeRender.current = false;
      return;
    }
    trackModeView(activeMode);
  }, [activeMode]);

  const handleMastered = useCallback((letterId: string, score: number) => {
    setScores(prev => ({
      ...prev,
      [letterId]: Math.max(prev[letterId] || 0, score)
    }));
  }, []);

  // Accurate progress counts (prevents compound letters from inflating core count past 38/38!)
  const { masteredCoreCount, masteredCompoundCount } = useMemo(() => {
    let core = 0;
    let compound = 0;
    for (const [id, score] of Object.entries(scores)) {
      if (score >= 75) {
        if (CORE_IDS.has(id)) {
          core++;
        } else if (id.startsWith('um-')) {
          compound++;
        }
      }
    }
    return { masteredCoreCount: core, masteredCompoundCount: compound };
  }, [scores]);

  const currentList = selectedLetter.category === 'uyir-mei' ? ALL_UYIR_MEI_LETTERS : ALL_LETTERS;
  const currentIndex = Math.max(
    0,
    currentList.findIndex(l => l.id === selectedLetter.id || l.letter === selectedLetter.letter)
  );
  const positionLabel = `${currentIndex + 1} / ${currentList.length}`;

  const handlePrevLetter = useCallback(() => {
    const list = selectedLetter.category === 'uyir-mei' ? ALL_UYIR_MEI_LETTERS : ALL_LETTERS;
    const idx = list.findIndex(l => l.id === selectedLetter.id || l.letter === selectedLetter.letter);
    const safeIdx = idx >= 0 ? idx : 0;
    setSelectedLetter(list[(safeIdx - 1 + list.length) % list.length]);
  }, [selectedLetter]);

  const handleNextLetter = useCallback(() => {
    const list = selectedLetter.category === 'uyir-mei' ? ALL_UYIR_MEI_LETTERS : ALL_LETTERS;
    const idx = list.findIndex(l => l.id === selectedLetter.id || l.letter === selectedLetter.letter);
    const safeIdx = idx >= 0 ? idx : 0;
    setSelectedLetter(list[(safeIdx + 1) % list.length]);
  }, [selectedLetter]);

  // Global ArrowLeft / ArrowRight navigation in Practice and Learn modes
  useEffect(() => {
    if (activeMode !== 'practice' && activeMode !== 'learn') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        handlePrevLetter();
      } else if (e.key === 'ArrowRight') {
        handleNextLetter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMode, handlePrevLetter, handleNextLetter]);

  const handlePracticeFromAnywhere = useCallback((letter: TamilLetter) => {
    setSelectedLetter(letter);
    setActiveMode('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0">
      <Navbar
        languageMode={languageMode}
        onLanguageModeChange={setLanguageMode}
        activeMode={activeMode}
        onActiveModeChange={setActiveMode}
        masteredCoreCount={masteredCoreCount}
        totalCoreLetters={ALL_LETTERS.length}
        masteredCompoundCount={masteredCompoundCount}
        totalCompoundLetters={ALL_UYIR_MEI_LETTERS.length}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6">
        {activeMode === 'practice' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Mobile Quick Letter Strip + Sheet Drawer (above canvas!) */}
            <div className="lg:hidden">
              <MobileLetterStrip
                selectedLetter={selectedLetter}
                onSelectLetter={setSelectedLetter}
                scores={scores}
                languageMode={languageMode}
              />
            </div>

            {/* Primary Focus: Interactive Drawing Canvas */}
            <div className="lg:col-span-7 xl:col-span-8">
              <DrawingCanvas
                key={selectedLetter.id}
                letter={selectedLetter}
                languageMode={languageMode}
                onMastered={handleMastered}
                onPrev={handlePrevLetter}
                onNext={handleNextLetter}
                positionLabel={positionLabel}
                savedScore={scores[selectedLetter.id]}
              />
            </div>

            {/* Desktop Sidebar: Full Selector + Compact Swaram Card (on mobile, only compact card appears below canvas!) */}
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5">
              <div className="hidden lg:block">
                <LetterSelector
                  selectedLetter={selectedLetter}
                  onSelectLetter={setSelectedLetter}
                  scores={scores}
                  languageMode={languageMode}
                />
              </div>

              <LetterCard
                letter={selectedLetter}
                languageMode={languageMode}
                compact
              />
            </div>
          </div>
        )}

        {activeMode === 'learn' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Mobile Quick Letter Strip + Sheet Drawer */}
            <div className="lg:hidden">
              <MobileLetterStrip
                selectedLetter={selectedLetter}
                onSelectLetter={setSelectedLetter}
                scores={scores}
                languageMode={languageMode}
              />
            </div>

            <div className="lg:col-span-7 xl:col-span-8">
              <LetterCard
                letter={selectedLetter}
                languageMode={languageMode}
                onPrev={handlePrevLetter}
                onNext={handleNextLetter}
                onStartDrawing={() => setActiveMode('practice')}
              />
            </div>

            <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5">
              <div className="hidden lg:block">
                <LetterSelector
                  selectedLetter={selectedLetter}
                  onSelectLetter={setSelectedLetter}
                  scores={scores}
                  languageMode={languageMode}
                />
              </div>

              <div className="hidden lg:block p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl border border-orange-200/80 shadow-sm text-center">
                <PenTool className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                <h4 className="font-bold text-slate-800 text-sm">
                  {languageMode === 'malayalam'
                    ? 'ഈ അക്ഷരം വരച്ചു ശീലിക്കണോ?'
                    : `Ready to draw "${selectedLetter.letter}"?`}
                </h4>
                <p className="text-xs text-slate-600 mt-1 mb-3.5">
                  {languageMode === 'malayalam'
                    ? 'ക്യാൻവാസിൽ വരച്ച് കൃത്യത ഉടൻ പരിശോധിക്കാം.'
                    : 'Trace on the canvas and get an instant accuracy overlay.'}
                </p>
                <button
                  onClick={() => setActiveMode('practice')}
                  className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-sm transition active:scale-95"
                >
                  {languageMode === 'malayalam' ? 'വരച്ച് പരിശീലിക്കാം' : 'Start Drawing Practice'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeMode === 'grid' && (
          <UyirMeiMatrix
            languageMode={languageMode}
            scores={scores}
            onPracticeLetter={handlePracticeFromAnywhere}
          />
        )}

        {activeMode === 'quiz' && (
          <AlphabetQuiz
            languageMode={languageMode}
            onPracticeLetter={handlePracticeFromAnywhere}
          />
        )}

        {activeMode === 'about' && (
          <AboutPage languageMode={languageMode} />
        )}
      </main>

      <footer className="hidden md:block mt-8 bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="flex items-center gap-1.5">
            <span className="font-bold text-orange-600 tamil-font">தமிழ்</span>
            <span className="font-semibold text-slate-700">Alphabet Tutor</span>
            {languageMode !== 'english' && (
              <>
                <span>•</span>
                <span className="malayalam-font font-medium text-emerald-800">മലയാളം</span>
              </>
            )}
            {languageMode !== 'malayalam' && (
              <>
                <span>•</span>
                <span>English</span>
              </>
            )}
          </p>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <button
              onClick={() => {
                setActiveMode('about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-semibold text-orange-600 hover:text-orange-700 hover:underline transition"
            >
              {languageMode === 'malayalam' ? 'ഡെവലപ്പർ & പിന്തുണ (Taise.in)' : 'About & Support (Taise.in)'}
            </button>
            <span className="text-slate-300">•</span>
            <a
              href="https://buymeacoffee.com/taise"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-rose-600 hover:text-rose-700 hover:underline transition"
            >
              Buy me a Biriyani 🍛
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
