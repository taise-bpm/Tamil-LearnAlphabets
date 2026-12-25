import React, { useRef, useState, useEffect, useCallback } from 'react';
import { TamilLetter, DrawingResult, LanguageSupportMode } from '../types/alphabet';
import { evaluateDrawing } from '../utils/strokeEvaluator';
import { audioTutor } from '../utils/audio';
import confetti from 'canvas-confetti';
import {
  RotateCcw,
  Sparkles,
  Volume2,
  Undo2,
  Award,
  CheckCircle2,
  Play,
  ChevronLeft,
  ChevronRight,
  Layers,
  EyeOff
} from 'lucide-react';

interface DrawingCanvasProps {
  letter: TamilLetter;
  languageMode: LanguageSupportMode;
  onMastered?: (letterId: string, score: number) => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
  savedScore?: number;
}

const GUIDE_LEVELS: { value: number; labelEn: string; labelMl: string }[] = [
  { value: 0, labelEn: 'Off', labelMl: 'ഓഫ്' },
  { value: 0.25, labelEn: 'Light', labelMl: 'ലഘു' },
  { value: 0.5, labelEn: 'Strong', labelMl: 'തെളിഞ്ഞത്' }
];

const BRUSH_COLORS = [
  { name: 'Saffron', hex: '#ea580c' },
  { name: 'Peacock Green', hex: '#059669' },
  { name: 'Royal Blue', hex: '#2563eb' },
  { name: 'Maroon', hex: '#991b1b' },
  { name: 'Slate', hex: '#334155' }
];

const BRUSH_SIZES = [
  { size: 8, labelEn: 'Fine', labelMl: 'നേരിയത്' },
  { size: 14, labelEn: 'Medium', labelMl: 'സാധാരണം' },
  { size: 22, labelEn: 'Thick', labelMl: 'കട്ടിയുള്ളത്' }
];

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  letter,
  languageMode,
  onMastered,
  onPrev,
  onNext,
  positionLabel,
  savedScore
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const animTimerRef = useRef<number | null>(null);

  const [strokeHistory, setStrokeHistory] = useState<ImageData[]>([]);
  const [hasStrokes, setHasStrokes] = useState(false);
  const [brushColor, setBrushColor] = useState('#ea580c');
  const [brushWidth, setBrushWidth] = useState(14);
  const [guideOpacity, setGuideOpacity] = useState<number>(0.25);
  const [result, setResult] = useState<DrawingResult | null>(null);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);

  const showEn = languageMode === 'both' || languageMode === 'english';
  const showMl = languageMode === 'both' || languageMode === 'malayalam';

  // Dynamically calculate optimal font size so multi-part letters (like ஶொ, கொ, க்ஷ) never overflow
  const letterFontSize = (() => {
    const text = letter.letter;
    if (/[ொோௌ]/.test(text) || text.length >= 3) {
      return 135;
    }
    if (text.includes('க்ஷ') || text.includes('ஸ்ரீ')) {
      return 165;
    }
    if (/[ெேைாிீுூ]/.test(text) || text.length === 2) {
      return 185;
    }
    return 245;
  })();

  const stopAnimation = useCallback(() => {
    if (animTimerRef.current !== null) {
      window.clearInterval(animTimerRef.current);
      animTimerRef.current = null;
    }
    setShowAnimation(false);
    setAnimProgress(0);
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeHistory([]);
    setHasStrokes(false);
    setResult(null);
    setShowOverlay(false);
    stopAnimation();
  }, [stopAnimation]);

  // Reset canvas whenever letter changes
  useEffect(() => {
    clearCanvas();
    return () => stopAnimation();
  }, [letter.id, clearCanvas, stopAnimation]);

  const saveSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setStrokeHistory(prev => [...prev.slice(-19), imgData]);
  }, []);

  const handleUndo = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setStrokeHistory(prev => {
      if (prev.length === 0) return prev;
      const next = prev.slice(0, -1);
      const restored = prev[prev.length - 1];
      ctx.putImageData(restored, 0, 0);
      setHasStrokes(next.length > 0);
      return next;
    });
    setResult(null);
    setShowOverlay(false);
  }, []);

  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    saveSnapshot();
    const { x, y } = getCoordinates(e);

    // Clear previous diff overlay as soon as the user resumes drawing
    if (showOverlay) setShowOverlay(false);
    if (result) setResult(null);

    // Render an immediate dot so single taps (essential for pulli dots & ஃ) work reliably
    ctx.fillStyle = brushColor;
    ctx.beginPath();
    ctx.arc(x, y, brushWidth / 2, 0, Math.PI * 2);
    ctx.fill();

    // Prepare continuous stroke path
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushWidth;

    isDrawingRef.current = true;
    setHasStrokes(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.closePath();
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    isDrawingRef.current = false;
  };

  const handleCheckDrawing = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || isEvaluating) return;

    setIsEvaluating(true);
    window.setTimeout(() => {
      const evaluation = evaluateDrawing(canvas, letter.letter, letterFontSize);
      setResult(evaluation);
      setShowOverlay(!!evaluation.overlayDataUrl);
      setIsEvaluating(false);

      if (evaluation.accuracy >= 75) {
        audioTutor.playSuccessChime();
        confetti({
          particleCount: 65,
          spread: 60,
          origin: { y: 0.65 }
        });
        if (onMastered) {
          onMastered(letter.id, evaluation.accuracy);
        }
      }
    }, 120);
  }, [isEvaluating, letter.id, letter.letter, letterFontSize, onMastered]);

  const triggerStrokeDemo = () => {
    stopAnimation();
    setShowAnimation(true);
    setAnimProgress(0);
    let p = 0;
    animTimerRef.current = window.setInterval(() => {
      p += 0.04;
      if (p >= 1) {
        setAnimProgress(1);
        if (animTimerRef.current !== null) {
          window.clearInterval(animTimerRef.current);
          animTimerRef.current = null;
        }
        window.setTimeout(() => {
          setShowAnimation(false);
          setAnimProgress(0);
        }, 700);
      } else {
        setAnimProgress(p);
      }
    }, 36);
  };

  // Keyboard shortcuts: Ctrl/Cmd+Z for Undo, Enter for Check
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Enter' && hasStrokes) {
        e.preventDefault();
        handleCheckDrawing();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleCheckDrawing, hasStrokes]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden flex flex-col">
      {/* Compact Canvas Header */}
      <div className="bg-gradient-to-r from-orange-50/90 via-amber-50/60 to-white px-4 py-3 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-orange-600 text-white flex items-center justify-center font-bold shadow-sm shadow-orange-500/20 tamil-font shrink-0 overflow-hidden px-1">
            <span className={letter.letter.length >= 2 || /[ொோௌ]/.test(letter.letter) ? 'text-lg leading-none' : 'text-2xl leading-none'}>
              {letter.letter}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                {languageMode === 'malayalam' ? 'എഴുതി പരിശീലിക്കാം' : 'Trace & Draw'}
              </h3>
              {savedScore !== undefined && savedScore >= 75 && (
                <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{savedScore}%</span>
                </span>
              )}
              {positionLabel && (
                <span className="text-[11px] font-medium text-slate-400">
                  {positionLabel}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {showMl && (
                <span className="malayalam-font font-semibold text-emerald-700 mr-2">
                  {letter.malayalam}
                </span>
              )}
              {showEn && (
                <span className="font-mono font-medium text-blue-700">
                  /{letter.english}/
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Pronunciation Triggers */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => audioTutor.speakTamil(letter.letter)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 hover:bg-orange-200 text-orange-800 rounded-xl text-xs font-semibold transition active:scale-95"
            aria-label={`Play Tamil pronunciation for ${letter.letter}`}
          >
            <Volume2 className="w-3.5 h-3.5 text-orange-600" />
            <span className="tamil-font font-bold">{letter.letter}</span>
          </button>

          {showMl && (
            <button
              onClick={() => audioTutor.speakMalayalam(letter.malayalam)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold transition active:scale-95"
              aria-label={`Play Malayalam pronunciation for ${letter.malayalam}`}
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="malayalam-font font-bold">{letter.malayalam}</span>
            </button>
          )}
        </div>
      </div>

      {/* Guide Controls Sub-bar */}
      <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        {/* Guide Opacity Segmented Control */}
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-semibold">
            {languageMode === 'malayalam' ? 'മാതൃക:' : 'Guide:'}
          </span>
          <div className="inline-flex bg-slate-200/70 p-0.5 rounded-lg">
            {GUIDE_LEVELS.map(level => (
              <button
                key={level.value}
                onClick={() => setGuideOpacity(level.value)}
                className={`px-2 py-0.5 rounded-md font-semibold transition ${
                  guideOpacity === level.value
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {languageMode === 'malayalam' ? level.labelMl : level.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Right Quick Actions: Demo & Comparison Overlay Toggle */}
        <div className="flex items-center gap-2">
          {result?.overlayDataUrl && (
            <button
              onClick={() => setShowOverlay(prev => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition border ${
                showOverlay
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
              title="Toggle green/red accuracy comparison overlay"
            >
              {showOverlay ? <Layers className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showOverlay ? (languageMode === 'malayalam' ? 'താരതമ്യം: ഓൺ' : 'Overlay: On') : (languageMode === 'malayalam' ? 'താരതമ്യം: ഓഫ്' : 'Overlay: Off')}</span>
            </button>
          )}

          <button
            onClick={triggerStrokeDemo}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-orange-50 text-slate-700 border border-slate-200 font-semibold transition active:scale-95"
          >
            <Play className="w-3.5 h-3.5 text-orange-600" />
            <span>{languageMode === 'malayalam' ? 'കാണിക്കുക' : 'Preview'}</span>
          </button>
        </div>
      </div>

      {/* Main Drawing Area */}
      <div className="relative bg-slate-50/70 canvas-grid-pattern flex items-center justify-center p-3 sm:p-5 select-none touch-none overflow-hidden">
        <div className="relative w-full max-w-[500px] aspect-[5/4] flex items-center justify-center">
          {/* Baseline & center guide crosshairs */}
          <div className="absolute inset-0 pointer-events-none rounded-2xl overflow-hidden">
            <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-slate-300/60" />
            <div className="absolute top-0 bottom-0 left-1/2 border-l border-dashed border-slate-300/60" />
          </div>

          {/* Ghost / Tracing Background Guide */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-200"
            style={{ opacity: showOverlay ? Math.max(guideOpacity, 0.22) : guideOpacity }}
          >
            <span
              className="tamil-font font-bold text-slate-900 select-none leading-none"
              style={{
                fontSize: `clamp(72px, ${Math.round(letterFontSize * 0.2)}vw, ${letterFontSize}px)`,
                userSelect: 'none'
              }}
            >
              {letter.letter}
            </span>
          </div>

          {/* Animated preview overlay */}
          {showAnimation && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <span
                className="tamil-font font-bold text-orange-500/80 select-none leading-none"
                style={{
                  fontSize: `clamp(72px, ${Math.round(letterFontSize * 0.2)}vw, ${letterFontSize}px)`,
                  clipPath: `inset(0 ${(1 - animProgress) * 100}% 0 0)`
                }}
              >
                {letter.letter}
              </span>
            </div>
          )}

          {/* Evaluation Diff Overlay (green = matched, rose = outside guide) */}
          {showOverlay && result?.overlayDataUrl && (
            <img
              src={result.overlayDataUrl}
              alt="Stroke accuracy overlay"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20 animate-fade-in"
            />
          )}

          {/* Interactive HTML5 Canvas */}
          <canvas
            ref={canvasRef}
            width={500}
            height={400}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className={`relative z-10 w-full h-full cursor-crosshair rounded-2xl border-2 border-dashed border-slate-300 hover:border-orange-400 transition-colors bg-transparent ${
              showOverlay ? 'opacity-20' : 'opacity-100'
            }`}
          />

          {/* Overlay legend */}
          {showOverlay && result?.overlayDataUrl && (
            <div className="absolute bottom-2 left-2 z-30 flex items-center gap-2 bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg border border-slate-200 shadow-sm text-[10px] font-semibold">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {languageMode === 'malayalam' ? 'കൃത്യം' : 'On guide'}
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {languageMode === 'malayalam' ? 'പുറത്ത്' : 'Off guide'}
              </span>
            </div>
          )}

          {/* Subtle empty-canvas hint */}
          {!hasStrokes && !showAnimation && (
            <div className="absolute bottom-2.5 inset-x-0 flex justify-center pointer-events-none z-20">
              <span className="text-[11px] font-medium text-slate-400 bg-white/80 px-2.5 py-0.5 rounded-full">
                {languageMode === 'malayalam'
                  ? 'വിരലോ മൗസോ ഉപയോഗിച്ച് വരയ്ക്കുക (കുത്തിടാൻ ടാപ്പ് ചെയ്യാം)'
                  : 'Draw with mouse, touch, or stylus • Tap for dots'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Accuracy Evaluation Result Card (placed right under canvas for instant feedback) */}
      {result && (
        <div
          className={`px-4 py-3.5 border-t animate-fade-in ${
            result.accuracy >= 75
              ? 'bg-emerald-50/90 border-emerald-200'
              : result.accuracy >= 50
              ? 'bg-amber-50/90 border-amber-200'
              : 'bg-rose-50/90 border-rose-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center font-bold shadow-sm shrink-0 ${
                  result.accuracy >= 75
                    ? 'bg-emerald-600 text-white'
                    : result.accuracy >= 50
                    ? 'bg-amber-500 text-white'
                    : 'bg-rose-500 text-white'
                }`}
              >
                <span className="text-xl leading-none">{result.accuracy}%</span>
                <span className="text-[9px] uppercase tracking-wider opacity-90">
                  {languageMode === 'malayalam' ? 'മാർക്ക്' : 'Score'}
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-slate-800 text-sm sm:text-base">
                    {result.accuracy >= 75
                      ? languageMode === 'malayalam' ? 'അതിഗംഭീരം!' : 'Excellent Drawing!'
                      : result.accuracy >= 50
                      ? languageMode === 'malayalam' ? 'നല്ല ശ്രമം!' : 'Good Progress!'
                      : languageMode === 'malayalam' ? 'വീണ്ടും ശ്രമിക്കാം!' : 'Keep Practicing!'}
                  </h4>
                  {result.accuracy >= 80 && (
                    <Award className="w-4 h-4 text-amber-500" />
                  )}
                </div>

                {showMl && (
                  <p className="text-xs font-semibold text-emerald-900 malayalam-font mt-0.5">
                    {result.feedbackMl}
                  </p>
                )}
                {showEn && (
                  <p className="text-xs text-slate-600 mt-0.5">
                    {result.feedbackEn}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/80 px-3.5 py-2 rounded-xl border border-slate-200/70 text-xs shrink-0 self-start sm:self-center">
              <div className="text-center">
                <span className="block font-bold text-slate-800 text-sm">{result.coverageRatio}%</span>
                <span className="text-slate-500 text-[10px]">
                  {languageMode === 'malayalam' ? 'കവറേജ്' : 'Coverage'}
                </span>
              </div>
              <div className="w-px h-7 bg-slate-200" />
              <div className="text-center">
                <span className="block font-bold text-slate-800 text-sm">
                  {Math.max(0, 100 - result.overflowRatio)}%
                </span>
                <span className="text-slate-500 text-[10px]">
                  {languageMode === 'malayalam' ? 'കൃത്യത' : 'Precision'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stroke Tip */}
      <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-600 flex items-start gap-2">
        <span className="font-bold text-orange-600 shrink-0">
          {languageMode === 'malayalam' ? 'സൂചന:' : 'Tip:'}
        </span>
        <div className="space-y-0.5">
          {showEn && <p className="text-slate-700">{letter.strokeInstructions.en}</p>}
          {showMl && <p className="text-emerald-800 malayalam-font">{letter.strokeInstructions.ml}</p>}
        </div>
      </div>

      {/* Brush Settings & Actions Bar */}
      <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          {/* Colors */}
          <div className="flex items-center gap-1.5">
            {BRUSH_COLORS.map(c => (
              <button
                key={c.hex}
                onClick={() => setBrushColor(c.hex)}
                style={{ backgroundColor: c.hex }}
                className={`w-6 h-6 rounded-full transition-transform ${
                  brushColor === c.hex
                    ? 'ring-2 ring-offset-2 ring-orange-500 scale-110'
                    : 'hover:scale-105 opacity-75'
                }`}
                aria-label={`Select ${c.name} ink`}
                title={c.name}
              />
            ))}
          </div>

          {/* Width */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
            {BRUSH_SIZES.map(b => (
              <button
                key={b.size}
                onClick={() => setBrushWidth(b.size)}
                className={`px-2 py-1 text-[11px] rounded-md font-semibold transition ${
                  brushWidth === b.size
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {languageMode === 'malayalam' ? b.labelMl : b.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={handleUndo}
            disabled={strokeHistory.length === 0}
            className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition"
            title="Undo last stroke (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{languageMode === 'malayalam' ? 'തിരികെ' : 'Undo'}</span>
          </button>

          <button
            onClick={clearCanvas}
            disabled={!hasStrokes && !result}
            className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition active:scale-95"
            title="Clear canvas"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{languageMode === 'malayalam' ? 'മായ്ക്കുക' : 'Clear'}</span>
          </button>

          <button
            onClick={handleCheckDrawing}
            disabled={isEvaluating || !hasStrokes}
            className="flex items-center gap-1.5 px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-md shadow-orange-500/20 active:scale-95 transition"
          >
            <Sparkles className={`w-4 h-4 text-amber-200 ${isEvaluating ? 'animate-spin' : ''}`} />
            <span>
              {isEvaluating
                ? (languageMode === 'malayalam' ? 'പരിശോധിക്കുന്നു...' : 'Checking...')
                : (languageMode === 'malayalam' ? 'പരിശോധിക്കാം' : 'Check Drawing')}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Prev / Next Navigation Footer */}
      {(onPrev || onNext) && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between gap-2">
          <button
            onClick={onPrev}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs transition active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{languageMode === 'malayalam' ? 'മുമ്പത്തെ' : 'Previous'}</span>
          </button>

          <div className="text-[11px] text-slate-400 hidden sm:flex items-center gap-2">
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono">←</kbd>
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono">→</kbd>
            <span>{languageMode === 'malayalam' ? 'മാറ്റുക' : 'Navigate'}</span>
          </div>

          <button
            onClick={onNext}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs transition shadow-sm active:scale-95"
          >
            <span>{languageMode === 'malayalam' ? 'അടുത്തത്' : 'Next Letter'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
