import React, { useState, useEffect, useCallback } from 'react';
import { TamilLetter, LanguageSupportMode } from '../types/alphabet';
import { ALL_LETTERS, UYIR_LETTERS, MEI_LETTERS, GRANTHA_LETTERS } from '../data/tamilAlphabet';
import { audioTutor } from '../utils/audio';
import confetti from 'canvas-confetti';
import {
  Volume2,
  CheckCircle2,
  XCircle,
  Award,
  RotateCcw,
  ArrowRight,
  PenTool,
  HelpCircle
} from 'lucide-react';

type QuizScope = 'all' | 'uyir' | 'mei' | 'grantha';

interface QuizQuestion {
  id: number;
  type: 'ml-to-ta' | 'ta-to-ml' | 'sound-to-ta' | 'word-to-ta';
  promptTitle: string;
  promptSubtitle?: string;
  targetLetter: TamilLetter;
  options: TamilLetter[];
}

interface AlphabetQuizProps {
  languageMode: LanguageSupportMode;
  onPracticeLetter?: (letter: TamilLetter) => void;
}

export const AlphabetQuiz: React.FC<AlphabetQuizProps> = ({ languageMode, onPracticeLetter }) => {
  const [scope, setScope] = useState<QuizScope>('all');
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [lastTargetId, setLastTargetId] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selectedOption, setSelectedOption] = useState<TamilLetter | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [showSoundHint, setShowSoundHint] = useState(false);

  const showMl = languageMode === 'both' || languageMode === 'malayalam';
  const showEn = languageMode === 'both' || languageMode === 'english';

  const getPool = useCallback((s: QuizScope): TamilLetter[] => {
    switch (s) {
      case 'uyir':
        return UYIR_LETTERS;
      case 'mei':
        return MEI_LETTERS;
      case 'grantha':
        return GRANTHA_LETTERS;
      default:
        return ALL_LETTERS;
    }
  }, []);

  const generateQuestion = useCallback((activeScope: QuizScope, previousId: string | null): QuizQuestion => {
    const pool = getPool(activeScope);
    const eligibleTargets = pool.length > 1
      ? pool.filter(l => l.id !== previousId)
      : pool;
    const target = eligibleTargets[Math.floor(Math.random() * eligibleTargets.length)];

    // Pick 3 unique distractors (avoid identical Malayalam sound duplicates when possible)
    const distractorSource = pool.length >= 4 ? pool : ALL_LETTERS;
    const distractors: TamilLetter[] = [];
    let guard = 0;
    while (distractors.length < 3 && guard < 100) {
      guard++;
      const candidate = distractorSource[Math.floor(Math.random() * distractorSource.length)];
      const alreadyUsed = candidate.id === target.id || distractors.some(d => d.id === candidate.id);
      const sameMlSound = candidate.malayalam === target.malayalam || distractors.some(d => d.malayalam === candidate.malayalam);
      if (!alreadyUsed && (!sameMlSound || guard > 40)) {
        distractors.push(candidate);
      }
    }

    const options = [target, ...distractors].sort(() => Math.random() - 0.5);

    // Build question types strictly respecting selected languageMode
    const types: QuizQuestion['type'][] = ['sound-to-ta', 'word-to-ta'];
    if (showMl) {
      types.push('ml-to-ta', 'ta-to-ml');
    }

    const chosenType = types[Math.floor(Math.random() * types.length)];

    let promptTitle = '';
    let promptSubtitle: string | undefined;

    switch (chosenType) {
      case 'ml-to-ta':
        promptTitle = languageMode === 'malayalam'
          ? `'${target.malayalam}' എന്ന മലയാള അക്ഷരത്തിന് തുല്യമായ തമിഴ് അക്ഷരം ഏതാണ്?`
          : `Which Tamil letter matches Malayalam '${target.malayalam}'?`;
        promptSubtitle = languageMode === 'both'
          ? `'${target.malayalam}' എന്നതിന് തുല്യമായ തമിഴ് അക്ഷരം ഏതാണ്?`
          : undefined;
        break;
      case 'ta-to-ml':
        promptTitle = languageMode === 'malayalam'
          ? 'ഈ തമിഴ് അക്ഷരത്തിന്റെ മലയാള സ്വരം തിരഞ്ഞെടുക്കൂ:'
          : 'Pick the Malayalam equivalent for this Tamil letter:';
        promptSubtitle = languageMode === 'both'
          ? 'അനുയോജ്യമായ മലയാള സ്വരം തിരഞ്ഞെടുക്കൂ'
          : undefined;
        break;
      case 'sound-to-ta':
        promptTitle = languageMode === 'malayalam'
          ? 'ശബ്ദം കേട്ട് ശരിയായ തമിഴ് അക്ഷരം തിരഞ്ഞെടുക്കൂ:'
          : 'Listen and pick the matching Tamil letter:';
        promptSubtitle = languageMode === 'both'
          ? 'ശബ്ദം കേട്ട് ശരിയായ അക്ഷരം തിരഞ്ഞെടുക്കൂ'
          : undefined;
        break;
      case 'word-to-ta':
        promptTitle = languageMode === 'malayalam'
          ? `"${target.example.wordTa}" (${target.example.meaningMl}) എന്ന വാക്ക് ഏത് അക്ഷരത്തിലാണ് തുടങ്ങുന്നത്?`
          : `Which letter starts the word "${target.example.wordTa}" (${target.example.meaningEn})?`;
        promptSubtitle = showMl
          ? `${target.example.emoji} ${target.example.wordMl} (${target.example.meaningMl})`
          : `${target.example.emoji} ${target.example.wordEn}`;
        break;
    }

    return {
      id: Date.now(),
      type: chosenType,
      promptTitle,
      promptSubtitle,
      targetLetter: target,
      options
    };
  }, [getPool, languageMode, showMl]);

  useEffect(() => {
    const q = generateQuestion(scope, null);
    setCurrentQuestion(q);
    setLastTargetId(q.targetLetter.id);
    setSelectedOption(null);
    setIsAnswered(false);
    setShowSoundHint(false);
  }, [languageMode, scope, generateQuestion]);

  const handleSelectOption = useCallback((opt: TamilLetter) => {
    if (isAnswered || !currentQuestion) return;

    setSelectedOption(opt);
    setIsAnswered(true);
    setTotalAnswered(prev => prev + 1);

    const isCorrect = opt.id === currentQuestion.targetLetter.id;
    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
      setStreak(prev => prev + 1);
      audioTutor.playSuccessChime();
      confetti({
        particleCount: 45,
        spread: 50,
        origin: { y: 0.7 }
      });
    } else {
      setStreak(0);
    }
  }, [isAnswered, currentQuestion]);

  const handleNext = useCallback(() => {
    if (!currentQuestion) return;
    const nextQ = generateQuestion(scope, lastTargetId);
    setSelectedOption(null);
    setIsAnswered(false);
    setShowSoundHint(false);
    setQuestionIndex(prev => prev + 1);
    setCurrentQuestion(nextQ);
    setLastTargetId(nextQ.targetLetter.id);
  }, [currentQuestion, generateQuestion, scope, lastTargetId]);

  const resetQuiz = () => {
    const q = generateQuestion(scope, null);
    setCorrectCount(0);
    setStreak(0);
    setTotalAnswered(0);
    setQuestionIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setShowSoundHint(false);
    setCurrentQuestion(q);
    setLastTargetId(q.targetLetter.id);
  };

  // Keyboard shortcuts: 1-4 to pick options, Enter/ArrowRight for next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentQuestion) return;

      if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = currentQuestion.options[Number(e.key) - 1];
        if (opt) handleSelectOption(opt);
      } else if (isAnswered && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestion, isAnswered, handleSelectOption, handleNext]);

  if (!currentQuestion) return null;

  const accuracyPct = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;

  const scopes: { id: QuizScope; labelEn: string; labelMl: string }[] = [
    { id: 'all', labelEn: 'All (38)', labelMl: 'എല്ലാം (38)' },
    { id: 'uyir', labelEn: 'Vowels (12)', labelMl: 'സ്വരങ്ങൾ (12)' },
    { id: 'mei', labelEn: 'Consonants (18)', labelMl: 'വ്യഞ്ജനങ്ങൾ (18)' },
    { id: 'grantha', labelEn: 'Grantha (7)', labelMl: 'ഗ്രന്ഥം (7)' }
  ];

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden p-4 sm:p-6 max-w-3xl mx-auto">
      {/* Top Bar: Title + Compact Stats */}
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-800 text-sm sm:text-base truncate">
              {languageMode === 'malayalam' ? 'അക്ഷര ക്വിസ്' : 'Alphabet Quiz'}
            </h3>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              {languageMode === 'malayalam'
                ? 'നിങ്ങളുടെ തമിഴ് അറിവ് പരീക്ഷിക്കാം'
                : 'Test recognition without spoiling answers'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          <div className="text-right">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">
              {languageMode === 'malayalam' ? 'സ്കോർ' : 'Score'}
            </span>
            <span className="text-base sm:text-lg font-extrabold text-orange-600 leading-tight">{correctCount * 10}</span>
          </div>
          <div className="text-right">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">
              {languageMode === 'malayalam' ? 'കൃത്യത' : 'Acc.'}
            </span>
            <span className="text-base sm:text-lg font-extrabold text-slate-700 leading-tight">
              {totalAnswered > 0 ? `${accuracyPct}%` : '—'}
            </span>
          </div>
          {streak > 1 && (
            <div className="bg-amber-50 px-2 py-1 rounded-xl border border-amber-200 text-center">
              <span className="text-[10px] text-amber-700 font-bold block leading-tight">🔥 {streak}</span>
            </div>
          )}
          <button
            onClick={resetQuiz}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition"
            title="Restart quiz"
            aria-label="Restart quiz"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scope Filter Chips (single horizontally scrollable rail on mobile) */}
      <div className="flex items-center gap-1.5 mt-3.5 overflow-x-auto no-scrollbar pb-0.5">
        {scopes.map(s => (
          <button
            key={s.id}
            onClick={() => setScope(s.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition border whitespace-nowrap ${
              scope === s.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {languageMode === 'malayalam' ? s.labelMl : s.labelEn}
          </button>
        ))}
      </div>

      {/* Question Card */}
      <div className="mt-5 text-center">
        <span className="inline-block px-3 py-0.5 bg-orange-50 text-orange-700 rounded-full text-[11px] font-bold mb-2">
          {languageMode === 'malayalam' ? `ചോദ്യം #${questionIndex + 1}` : `Question #${questionIndex + 1}`}
        </span>
        <h2 className="text-lg sm:text-xl font-bold text-slate-800">
          {currentQuestion.promptTitle}
        </h2>
        {currentQuestion.promptSubtitle && (
          <p className={`text-sm font-medium mt-1 ${showMl ? 'text-emerald-800 malayalam-font' : 'text-slate-500'}`}>
            {currentQuestion.promptSubtitle}
          </p>
        )}

        {/* Prompt Visual */}
        <div className="my-5 flex justify-center">
          {currentQuestion.type === 'ml-to-ta' && (
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-5xl sm:text-6xl font-bold malayalam-font shadow-lg shadow-emerald-500/20">
              {currentQuestion.targetLetter.malayalam}
            </div>
          )}

          {currentQuestion.type === 'ta-to-ml' && (
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-orange-500 to-amber-600 text-white flex items-center justify-center text-5xl sm:text-6xl font-bold tamil-font shadow-lg shadow-orange-500/20">
              {currentQuestion.targetLetter.letter}
            </div>
          )}

          {currentQuestion.type === 'sound-to-ta' && (
            <div className="flex flex-col items-center gap-2.5">
              <button
                onClick={() => audioTutor.speakTamil(currentQuestion.targetLetter.letter)}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-orange-600 hover:bg-orange-700 text-white flex flex-col items-center justify-center shadow-lg shadow-orange-500/25 transition active:scale-95 group"
                aria-label="Play target letter pronunciation"
              >
                <Volume2 className="w-9 h-9 group-hover:scale-110 transition-transform" />
                <span className="text-[11px] font-bold mt-1">
                  {languageMode === 'malayalam' ? 'കേൾക്കാം' : 'Play Sound'}
                </span>
              </button>

              {!isAnswered && !showSoundHint ? (
                <button
                  onClick={() => setShowSoundHint(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-orange-600 transition"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{languageMode === 'malayalam' ? 'സൂചന കാണിക്കുക' : 'Show phonetic hint'}</span>
                </button>
              ) : (
                <span className="text-xs font-mono bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-0.5 rounded-full">
                  /{currentQuestion.targetLetter.english}/
                  {showMl && (
                    <span className="malayalam-font ml-1.5 font-sans font-semibold text-emerald-800">
                      ({currentQuestion.targetLetter.malayalam})
                    </span>
                  )}
                </span>
              )}
            </div>
          )}

          {currentQuestion.type === 'word-to-ta' && (
            <div className="p-4 bg-orange-50 rounded-2xl border border-orange-200 flex items-center gap-4">
              <span className="text-4xl sm:text-5xl">{currentQuestion.targetLetter.example.emoji}</span>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-slate-800 tamil-font">
                    {currentQuestion.targetLetter.example.wordTa}
                  </span>
                  <button
                    onClick={() => audioTutor.speakTamil(currentQuestion.targetLetter.example.wordTa)}
                    className="p-1.5 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-800 transition"
                    aria-label="Hear example word"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {showEn && <span>{currentQuestion.targetLetter.example.wordEn} ({currentQuestion.targetLetter.example.meaningEn})</span>}
                  {showEn && showMl && <span className="mx-1">•</span>}
                  {showMl && <span className="malayalam-font text-emerald-800 font-semibold">{currentQuestion.targetLetter.example.wordMl}</span>}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Answer Options (hints hidden until answered!) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 mt-4">
        {currentQuestion.options.map((opt, idx) => {
          const isCorrect = opt.id === currentQuestion.targetLetter.id;
          const isSelected = selectedOption?.id === opt.id;

          let btnStyle = 'bg-slate-50 border-slate-200 hover:border-orange-400 hover:bg-orange-50 text-slate-800';
          if (isAnswered) {
            if (isCorrect) {
              btnStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900 ring-2 ring-emerald-500 shadow-sm';
            } else if (isSelected) {
              btnStyle = 'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-500';
            } else {
              btnStyle = 'bg-slate-50 border-slate-200 opacity-55';
            }
          }

          return (
            <button
              key={opt.id}
              disabled={isAnswered}
              onClick={() => handleSelectOption(opt)}
              className={`p-4 sm:p-5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center relative active:scale-95 min-h-[104px] ${btnStyle}`}
            >
              {/* Keyboard badge (desktop only) */}
              <span className="hidden sm:inline absolute top-2 left-2.5 text-[10px] font-mono text-slate-400">
                {idx + 1}
              </span>

              {currentQuestion.type === 'ta-to-ml' ? (
                <>
                  <span className="text-4xl font-bold malayalam-font">{opt.malayalam}</span>
                  {/* Only reveal phonetic hint AFTER answering */}
                  {isAnswered && (
                    <span className="text-xs font-mono mt-1.5 opacity-80 animate-fade-in">
                      <span className="tamil-font font-bold">{opt.letter}</span>
                      {showEn && <span className="ml-1.5">/{opt.english}/</span>}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="text-4xl font-bold tamil-font">{opt.letter}</span>
                  {/* Only reveal Malayalam & English reading AFTER answering */}
                  {isAnswered && (
                    <div className="flex items-center gap-1.5 text-xs mt-1.5 opacity-85 animate-fade-in">
                      {showMl && <span className="malayalam-font font-semibold">{opt.malayalam}</span>}
                      {showMl && showEn && <span>•</span>}
                      {showEn && <span className="font-mono">/{opt.english}/</span>}
                    </div>
                  )}
                </>
              )}

              {isAnswered && isCorrect && (
                <div className="absolute top-2 right-2 text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              )}
              {isAnswered && isSelected && !isCorrect && (
                <div className="absolute top-2 right-2 text-rose-500">
                  <XCircle className="w-5 h-5" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {isAnswered && (
        <div
          className={`mt-5 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in ${
            selectedOption?.id === currentQuestion.targetLetter.id
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-rose-50 border-rose-200'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-800 text-sm">
                {selectedOption?.id === currentQuestion.targetLetter.id
                  ? languageMode === 'malayalam' ? '🎉 ശരിയായ ഉത്തരം!' : '🎉 Correct!'
                  : languageMode === 'malayalam' ? '💡 ശരിയുത്തരം:' : '💡 Correct answer:'}
              </span>
              <span className="text-lg font-bold text-orange-700 tamil-font">
                {currentQuestion.targetLetter.letter}
              </span>
              {showMl && (
                <span className="text-base font-bold text-emerald-800 malayalam-font">
                  ({currentQuestion.targetLetter.malayalam})
                </span>
              )}
              {showEn && (
                <span className="text-xs font-mono text-blue-800 bg-white/80 px-1.5 py-0.5 rounded">
                  /{currentQuestion.targetLetter.english}/
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1">
              {showEn && currentQuestion.targetLetter.soundDescriptionEn}
              {!showEn && <span className="malayalam-font">{currentQuestion.targetLetter.soundDescriptionMl}</span>}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onPracticeLetter && (
              <button
                onClick={() => onPracticeLetter(currentQuestion.targetLetter)}
                className="px-3.5 py-2 bg-white hover:bg-orange-50 text-orange-700 border border-orange-200 rounded-xl font-bold text-xs flex items-center gap-1.5 transition active:scale-95"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>{languageMode === 'malayalam' ? 'വരയ്ക്കാം' : 'Practice'}</span>
              </button>
            )}
            <button
              onClick={handleNext}
              className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center gap-1.5 transition active:scale-95"
            >
              <span>{languageMode === 'malayalam' ? 'അടുത്ത ചോദ്യം' : 'Next'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
