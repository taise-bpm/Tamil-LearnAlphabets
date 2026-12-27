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
  EyeOff,
  X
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
  { value: 0.5, labelEn: 'Strong', labelMl: 'കട്ട' }
];

const BRUSH_COLORS = [
  { name: 'Saffron', hex: '#ea580c' },
  { name: 'Peacock Green', hex: '#059669' },
  { name: 'Royal Blue', hex: '#2563eb' },
  { name: 'Maroon', hex: '#991b1b' },
  { name: 'Slate', hex: '#334155' }
];

const BRUSH_SIZES = [
  { size: 8, dot: 6, labelEn: 'Fine', labelMl: 'നേരിയത്' },
  { size: 14, dot: 10, labelEn: 'Medium', labelMl: 'സാധാരണം' },
  { size: 22, dot: 14, labelEn: 'Thick', labelMl: 'കട്ടിയുള്ളത്' }
];

const CANVAS_W = 500;
const CANVAS_H = 400;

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
  const guideCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const animTimerRef = useRef<number | null>(null);

  const [strokeHistory, setStrokeHistory] = useState<ImageData[]>([]);
  const [hasStrokes, setHasStrokes] = useState(false);
  const [brushColor, setBrushColor] = useState('#ea580c');
  const [brushWidth, setBrushWidth] = useState(14);
  const [guideOpacity, setGuideOpacity] = useState<number>(0.25);
  const [result, setResult] = useState<DrawingResult | null>(null);
  const [toastDismissed, setToastDismissed] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);

  const showEn = languageMode === 'both' || languageMode === 'english';
  const showMl = languageMode === 'both' || languageMode === 'malayalam';

  // Dynamically calculate optimal font size so multi-part letters (like ஶொ, கொ, க்ஷ) fit comfortably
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

  // Draw the guide letter on a synchronized 500x400 canvas using the EXACT same
  // font metrics and centering as strokeEvaluator.ts — guarantees 1:1 accuracy on all screen sizes!
  const renderGlyphToCanvas = useCallback(
    (target: HTMLCanvasElement | null, color: string) => {
      if (!target) return;
      const ctx = target.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.font = `bold ${letterFontSize}px "Noto Sans Tamil", "Mukta Malar", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(letter.letter, target.width / 2, target.height / 2);
    },
    [letter.letter, letterFontSize]
  );

  useEffect(() => {
    renderGlyphToCanvas(guideCanvasRef.current, '#0f172a');
    renderGlyphToCanvas(previewCanvasRef.current, '#f97316');

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          renderGlyphToCanvas(guideCanvasRef.current, '#0f172a');
          renderGlyphToCanvas(previewCanvasRef.current, '#f97316');
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [renderGlyphToCanvas]);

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

    if (showOverlay) setShowOverlay(false);
    if (result) setResult(null);

    // Draw an immediate filled dot so single taps (essential for pulli dots & ஃ) register
    ctx.fillStyle = brushColor;
    ctx.beginPath();
    ctx.arc(x, y, brushWidth / 2, 0, Math.PI * 2);
    ctx.fill();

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
      setToastDismissed(false);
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
    renderGlyphToCanvas(previewCanvasRef.current, '#f97316');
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

  // Keyboard shortcuts (desktop)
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
      <div className="bg-gradient-to-r from-orange-50/90 via-amber-50/60 to-white px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-slate-200/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-orange-600 text-white flex items-center justify-center font-bold shadow-sm shadow-orange-500/20 tamil-font shrink-0 overflow-hidden px-1">
            <span className={letter.letter.length >= 2 || /[ொோௌ]/.test(letter.letter) ? 'text-base sm:text-lg leading-none' : 'text-xl sm:text-2xl leading-none'}>
              {letter.letter}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-bold text-slate-800 text-sm sm:text-base leading-tight">
                {languageMode === 'malayalam' ? 'എഴുതി പഠിക്കാം' : 'Trace & Draw'}
              </h3>
              {savedScore !== undefined && savedScore >= 75 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{savedScore}%</span>
                </span>
              )}
              {positionLabel && (
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-400">
                  {positionLabel}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {showMl && (
                <span className="malayalam-font font-semibold text-emerald-700 mr-1.5">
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

        {/* Pronunciation Triggers (comfortable touch targets) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => audioTutor.speakTamil(letter.letter)}
            className="flex items-center gap-1 px-2.5 sm:px-3 min-h-[40px] bg-orange-100 hover:bg-orange-200 text-orange-800 rounded-xl text-xs font-semibold transition active:scale-95"
            aria-label={`Play Tamil pronunciation for ${letter.letter}`}
            title="Tamil audio"
          >
            <Volume2 className="w-4 h-4 text-orange-600 shrink-0" />
            <span className="tamil-font font-bold hidden sm:inline">{letter.letter}</span>
          </button>

          {showMl && (
            <button
              onClick={() => audioTutor.speakMalayalam(letter.malayalam)}
              className="flex items-center gap-1 px-2.5 sm:px-3 min-h-[40px] bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold transition active:scale-95"
              aria-label={`Play Malayalam pronunciation for ${letter.malayalam}`}
              title="Malayalam audio"
            >
              <Volume2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="malayalam-font font-bold hidden sm:inline">{letter.malayalam}</span>
              <span className="sm:hidden text-[10px] font-bold">ML</span>
            </button>
          )}
        </div>
      </div>

      {/* Guide Controls Sub-bar */}
      <div className="px-3.5 sm:px-4 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-semibold hidden sm:inline">
            {languageMode === 'malayalam' ? 'മാതൃക:' : 'Guide:'}
          </span>
          <div className="inline-flex bg-slate-200/70 p-0.5 rounded-lg">
            {GUIDE_LEVELS.map(level => (
              <button
                key={level.value}
                onClick={() => setGuideOpacity(level.value)}
                className={`px-2.5 py-1 rounded-md font-semibold transition min-h-[30px] ${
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

        <div className="flex items-center gap-1.5">
          {result?.overlayDataUrl && (
            <button
              onClick={() => setShowOverlay(prev => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg font-semibold transition border ${
                showOverlay
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
              title="Toggle green/red accuracy comparison overlay"
            >
              {showOverlay ? <Layers className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {showOverlay
                  ? (languageMode === 'malayalam' ? 'താരതമ്യം: ഓൺ' : 'Overlay: On')
                  : (languageMode === 'malayalam' ? 'താരതമ്യം: ഓഫ്' : 'Overlay: Off')}
              </span>
              <span className="sm:hidden">
                {showOverlay ? 'On' : 'Off'}
              </span>
            </button>
          )}

          <button
            onClick={triggerStrokeDemo}
            className="flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg bg-white hover:bg-orange-50 text-slate-700 border border-slate-200 font-semibold transition active:scale-95"
            aria-label="Preview letter shape"
          >
            <Play className="w-3.5 h-3.5 text-orange-600" />
            <span>{languageMode === 'malayalam' ? 'കാണുക' : 'Preview'}</span>
          </button>
        </div>
      </div>

      {/* Main Drawing Area — pixel-exact synced 500×400 guide + drawing layers */}
      <div className="relative bg-slate-50/70 canvas-grid-pattern flex items-center justify-center p-2.5 sm:p-5 select-none touch-none overscroll-contain overflow-hidden">
        <div className="relative w-full max-w-[500px] aspect-[5/4]">
          {/* Crosshairs */}
          <div className="absolute inset-0 pointer-events-none rounded-2xl overflow-hidden">
            <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-slate-300/60" />
            <div className="absolute top-0 bottom-0 left-1/2 border-l border-dashed border-slate-300/60" />
          </div>

          {/* Synchronized Background Guide Canvas (exact 1:1 match with strokeEvaluator.ts!) */}
          <canvas
            ref={guideCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-200"
            style={{ opacity: showOverlay ? Math.max(guideOpacity, 0.22) : guideOpacity }}
          />

          {/* Synchronized Animated Preview Canvas */}
          <canvas
            ref={previewCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full pointer-events-none z-10 transition-opacity ${
              showAnimation ? 'opacity-80' : 'opacity-0'
            }`}
            style={{
              clipPath: `inset(0 ${(1 - animProgress) * 100}% 0 0)`
            }}
          />

          {/* Evaluation Diff Overlay */}
          {showOverlay && result?.overlayDataUrl && (
            <img
              src={result.overlayDataUrl}
              alt="Stroke accuracy overlay"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20 animate-fade-in"
            />
          )}

          {/* Interactive Drawing Canvas */}
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className={`relative z-10 w-full h-full cursor-crosshair rounded-2xl border-2 border-dashed border-slate-300 hover:border-orange-400 transition-colors bg-transparent touch-none ${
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

          {/* Empty-canvas hint */}
          {!hasStrokes && !showAnimation && (
            <div className="absolute bottom-2 inset-x-0 flex justify-center pointer-events-none z-20 px-2">
              <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 bg-white/85 px-2.5 py-0.5 rounded-full text-center">
                {languageMode === 'malayalam'
                  ? 'വിരലോ മൗസോ ഉപയോഗിച്ച് വരയ്ക്കാം'
                  : 'Draw here • Tap for dots'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Top Toast (sm:hidden) — zero layout jump, instant feedback above the fold */}
      {result && !toastDismissed && (
        <div
          className="sm:hidden fixed top-[calc(0.6rem+env(safe-area-inset-top,0px))] inset-x-3 z-50 pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <div
            className={`pointer-events-auto rounded-2xl border shadow-2xl shadow-slate-900/15 backdrop-blur-md p-3 animate-slide-down ${
              result.accuracy >= 75
                ? 'bg-emerald-50/95 border-emerald-300 ring-1 ring-emerald-200'
                : result.accuracy >= 50
                ? 'bg-amber-50/95 border-amber-300 ring-1 ring-amber-200'
                : 'bg-rose-50/95 border-rose-300 ring-1 ring-rose-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <div
                className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-bold shadow-sm shrink-0 ${
                  result.accuracy >= 75
                    ? 'bg-emerald-600 text-white'
                    : result.accuracy >= 50
                    ? 'bg-amber-500 text-white'
                    : 'bg-rose-500 text-white'
                }`}
              >
                <span className="text-base leading-none">{result.accuracy}%</span>
                <span className="text-[8px] uppercase tracking-wider opacity-90 mt-0.5">
                  {languageMode === 'malayalam' ? 'മാർക്ക്' : 'Score'}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <h4 className="font-bold text-slate-800 text-sm leading-tight truncate">
                    {result.accuracy >= 75
                      ? languageMode === 'malayalam' ? 'അതിഗംഭീരം!' : 'Excellent Drawing!'
                      : result.accuracy >= 50
                      ? languageMode === 'malayalam' ? 'നല്ല ശ്രമം!' : 'Good Progress!'
                      : languageMode === 'malayalam' ? 'വീണ്ടും ശ്രമിക്കാം!' : 'Keep Practicing!'}
                  </h4>
                  {result.accuracy >= 80 && <Award className="w-4 h-4 text-amber-500 shrink-0" />}
                </div>
                {showMl && (
                  <p className="text-[11px] font-semibold text-emerald-900 malayalam-font mt-0.5 leading-snug">
                    {result.feedbackMl}
                  </p>
                )}
                {showEn && (
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                    {result.feedbackEn}
                  </p>
                )}

                <div className="flex items-center gap-3 mt-1.5 text-[10px] font-semibold text-slate-600">
                  <span>
                    <strong className="text-slate-800">{result.coverageRatio}%</strong>{' '}
                    {languageMode === 'malayalam' ? 'കവറേജ്' : 'Coverage'}
                  </span>
                  <span className="text-slate-300">|</span>
                  <span>
                    <strong className="text-slate-800">{Math.max(0, 100 - result.overflowRatio)}%</strong>{' '}
                    {languageMode === 'malayalam' ? 'കൃത്യത' : 'Precision'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setToastDismissed(true)}
                className="min-w-[32px] min-h-[32px] -mt-1 -mr-1 flex items-center justify-center rounded-xl text-slate-500 hover:bg-white/70 active:scale-95 transition shrink-0"
                aria-label="Dismiss result"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Inline Accuracy Evaluation Result Card (hidden on mobile where top toast is shown) */}
      {result && (
        <div
          className={`hidden sm:block px-4 py-3 border-t animate-fade-in ${
            result.accuracy >= 75
              ? 'bg-emerald-50/90 border-emerald-200'
              : result.accuracy >= 50
              ? 'bg-amber-50/90 border-amber-200'
              : 'bg-rose-50/90 border-rose-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center font-bold shadow-sm shrink-0 ${
                  result.accuracy >= 75
                    ? 'bg-emerald-600 text-white'
                    : result.accuracy >= 50
                    ? 'bg-amber-500 text-white'
                    : 'bg-rose-500 text-white'
                }`}
              >
                <span className="text-lg sm:text-xl leading-none">{result.accuracy}%</span>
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
                  {result.accuracy >= 80 && <Award className="w-4 h-4 text-amber-500 shrink-0" />}
                </div>
                {showMl && (
                  <p className="text-xs font-semibold text-emerald-900 malayalam-font mt-0.5">
                    {result.feedbackMl}
                  </p>
                )}
                {showEn && (
                  <p className="text-xs text-slate-600 mt-0.5">{result.feedbackEn}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-around sm:justify-start gap-3 bg-white/80 px-3 py-1.5 rounded-xl border border-slate-200/70 text-xs shrink-0">
              <div className="text-center">
                <span className="block font-bold text-slate-800 text-sm">{result.coverageRatio}%</span>
                <span className="text-slate-500 text-[10px]">
                  {languageMode === 'malayalam' ? 'കവറേജ്' : 'Coverage'}
                </span>
              </div>
              <div className="w-px h-6 bg-slate-200" />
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

      {/* Compact Mobile-First Toolbar + Full-Width Primary CTA on Phones */}
      <div className="px-3.5 sm:px-4 py-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Row 1 (always single line on 320px+): Ink colors + dot width selector + Undo/Clear */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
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

            {/* Visual dot stroke widths (saves huge horizontal width on phones!) */}
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg" role="group" aria-label="Brush width">
              {BRUSH_SIZES.map(b => (
                <button
                  key={b.size}
                  onClick={() => setBrushWidth(b.size)}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition ${
                    brushWidth === b.size ? 'bg-white shadow-sm' : 'hover:bg-white/60'
                  }`}
                  aria-label={languageMode === 'malayalam' ? b.labelMl : b.labelEn}
                  aria-pressed={brushWidth === b.size}
                  title={languageMode === 'malayalam' ? b.labelMl : b.labelEn}
                >
                  <span
                    className="rounded-full bg-slate-800 block"
                    style={{ width: `${b.dot}px`, height: `${b.dot}px` }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Undo & Clear (40px+ touch targets) */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleUndo}
              disabled={strokeHistory.length === 0}
              className="flex items-center justify-center gap-1 min-w-[40px] min-h-[40px] px-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition"
              title="Undo last stroke (Ctrl+Z)"
              aria-label="Undo last stroke"
            >
              <Undo2 className="w-4 h-4" />
              <span className="hidden lg:inline">{languageMode === 'malayalam' ? 'തിരികെ' : 'Undo'}</span>
            </button>

            <button
              onClick={clearCanvas}
              disabled={!hasStrokes && !result}
              className="flex items-center justify-center gap-1 min-w-[40px] min-h-[40px] px-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition active:scale-95"
              title="Clear canvas"
              aria-label="Clear canvas"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden lg:inline">{languageMode === 'malayalam' ? 'മായ്ക്കുക' : 'Clear'}</span>
            </button>
          </div>
        </div>

        {/* Row 2 on mobile (inline right on desktop): Primary Check Drawing button */}
        <button
          onClick={handleCheckDrawing}
          disabled={isEvaluating || !hasStrokes}
          className="w-full sm:w-auto justify-center flex items-center gap-1.5 px-5 min-h-[44px] text-sm font-bold text-white bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-md shadow-orange-500/20 active:scale-[0.98] transition shrink-0"
        >
          <Sparkles className={`w-4 h-4 text-amber-200 ${isEvaluating ? 'animate-spin' : ''}`} />
          <span>
            {isEvaluating
              ? (languageMode === 'malayalam' ? 'പരിശോധിക്കുന്നു...' : 'Checking...')
              : (languageMode === 'malayalam' ? 'പരിശോധിക്കാം' : 'Check Drawing')}
          </span>
        </button>
      </div>

      {/* Stroke Tip (concise) */}
      <div className="px-3.5 sm:px-4 py-2 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-600 flex items-start gap-1.5">
        <span className="font-bold text-orange-600 shrink-0">
          {languageMode === 'malayalam' ? 'സൂചന:' : 'Tip:'}
        </span>
        <div className="space-y-0.5 leading-snug">
          {showEn && <p className="text-slate-700">{letter.strokeInstructions.en}</p>}
          {showMl && <p className="text-emerald-800 malayalam-font">{letter.strokeInstructions.ml}</p>}
        </div>
      </div>

      {/* Prev / Next Navigation Footer */}
      {(onPrev || onNext) && (
        <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/80 flex items-center justify-between gap-2">
          <button
            onClick={onPrev}
            className="flex items-center justify-center gap-1 px-3.5 min-h-[40px] rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs transition active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{languageMode === 'malayalam' ? 'മുമ്പത്തെ' : 'Previous'}</span>
          </button>

          <div className="text-[11px] text-slate-400 hidden sm:flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono">←</kbd>
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono">→</kbd>
            <span>{languageMode === 'malayalam' ? 'മാറ്റുക' : 'Navigate'}</span>
          </div>

          <button
            onClick={onNext}
            className="flex items-center justify-center gap-1 px-4 min-h-[40px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs transition shadow-sm active:scale-95"
          >
            <span>{languageMode === 'malayalam' ? 'അടുത്തത്' : 'Next Letter'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
