import React, { useState, useMemo, useEffect } from 'react';
import { UYIR_MEI_MATRIX, ALL_UYIR_MEI_LETTERS, VOWEL_SIGNS } from '../data/tamilAlphabet';
import { LanguageSupportMode, TamilLetter } from '../types/alphabet';
import { audioTutor } from '../utils/audio';
import { Volume2, PenTool, X, Search, CheckCircle2 } from 'lucide-react';

interface UyirMeiMatrixProps {
  languageMode: LanguageSupportMode;
  scores: Record<string, number>;
  onPracticeLetter: (letter: TamilLetter) => void;
}

type MatrixFilter = 'all' | 'tamil' | 'grantha';

export const UyirMeiMatrix: React.FC<UyirMeiMatrixProps> = ({
  languageMode,
  scores,
  onPracticeLetter
}) => {
  const [groupFilter, setGroupFilter] = useState<MatrixFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeConsonant, setActiveConsonant] = useState<string>(UYIR_MEI_MATRIX[0].consonant);
  const [selectedCell, setSelectedCell] = useState<{
    letter: string;
    vowelLetter: string;
    consonant: string;
    malayalam: string;
    english: string;
  } | null>(null);

  const showMl = languageMode === 'both' || languageMode === 'malayalam';
  const showEn = languageMode === 'both' || languageMode === 'english';

  const tamilCount = UYIR_MEI_MATRIX.filter(r => r.group === 'tamil').length * VOWEL_SIGNS.length;
  const granthaCount = UYIR_MEI_MATRIX.filter(r => r.group === 'grantha').length * VOWEL_SIGNS.length;
  const totalCount = tamilCount + granthaCount;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return UYIR_MEI_MATRIX.filter(row => {
      if (groupFilter !== 'all' && row.group !== groupFilter) return false;
      if (!q) return true;
      return (
        row.consonant.includes(q) ||
        row.consonantMl.includes(q) ||
        row.consonantEn.toLowerCase().includes(q) ||
        row.combinations.some(
          c =>
            c.letter.includes(q) ||
            c.malayalam.includes(q) ||
            c.english.toLowerCase().includes(q)
        )
      );
    });
  }, [groupFilter, searchQuery]);

  // Keep mobile active consonant valid when filters/search change
  const mobileRow =
    filteredRows.find(r => r.consonant === activeConsonant) || filteredRows[0] || null;

  const handleSendToPractice = () => {
    if (!selectedCell) return;
    const existing = ALL_UYIR_MEI_LETTERS.find(l => l.letter === selectedCell.letter);
    if (existing) {
      onPracticeLetter(existing);
    }
  };

  useEffect(() => {
    if (!selectedCell) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCell(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCell]);

  const handleSelectCombination = (
    consonant: string,
    comb: { letter: string; vowelLetter: string; malayalam: string; english: string }
  ) => {
    setSelectedCell({
      letter: comb.letter,
      vowelLetter: comb.vowelLetter,
      consonant,
      malayalam: comb.malayalam,
      english: comb.english
    });
    audioTutor.speakTamil(comb.letter);
  };

  return (
    <div className={selectedCell ? 'pb-40 md:pb-24' : ''}>
      <div className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden p-4 sm:p-6">
        {/* Header & Accurate Counts */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-4 sm:pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 sm:py-1 rounded-xl bg-orange-100 text-orange-700 font-extrabold text-xs sm:text-sm shrink-0">
                {totalCount}
              </span>
              <h3 className="text-base sm:text-xl font-bold text-slate-800 truncate">
                {languageMode === 'malayalam'
                  ? 'ഉയിർമെയ് അക്ഷരക്കൂട്ടുകൾ'
                  : languageMode === 'english'
                  ? 'Compound Letters Matrix'
                  : 'உயிர்மெய் எழுத்துக்கள்'}
              </h3>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
              {languageMode === 'malayalam'
                ? `${tamilCount} തമിഴ് + ${granthaCount} ഗ്രന്ഥം • ടാപ്പ് ചെയ്ത് കേൾക്കാം, വരയ്ക്കാം.`
                : `${tamilCount} Tamil + ${granthaCount} Grantha = ${totalCount}. Tap any letter to hear & draw.`}
            </p>
          </div>

          {/* Filter Chips & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs overflow-x-auto no-scrollbar">
              {([
                { id: 'all', label: languageMode === 'malayalam' ? `എല്ലാം (${totalCount})` : `All (${totalCount})` },
                { id: 'tamil', label: languageMode === 'malayalam' ? `തമിഴ് (${tamilCount})` : `Tamil (${tamilCount})` },
                { id: 'grantha', label: languageMode === 'malayalam' ? `ഗ്രന്ഥം (${granthaCount})` : `Grantha (${granthaCount})` }
              ] as { id: MatrixFilter; label: string }[]).map(f => (
                <button
                  key={f.id}
                  onClick={() => setGroupFilter(f.id)}
                  className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                    groupFilter === f.id
                      ? 'bg-white text-orange-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={languageMode === 'malayalam' ? 'തിരയുക (ക, ka)...' : 'Search (க, ka, ksh)...'}
                className="pl-8 pr-3 py-2 sm:py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 w-full sm:w-48"
              />
            </div>
          </div>
        </div>

        {/* MOBILE VIEW (< sm): Zero-Horizontal-Scroll Consonant Picker + 3×4 Vowel Cards */}
        <div className="sm:hidden mt-4">
          {filteredRows.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm">
              {languageMode === 'malayalam'
                ? 'തിരഞ്ഞ അക്ഷരം കണ്ടെത്താനായില്ല.'
                : 'No matching letters found.'}
            </div>
          ) : (
            <>
              {/* Consonant Picker Strip */}
              <div className="mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  {languageMode === 'malayalam' ? 'വ്യഞ്ജനം തിരഞ്ഞെടുക്കൂ' : 'Select Consonant'}
                </span>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                  {filteredRows.map(row => {
                    const isActive = mobileRow?.consonant === row.consonant;
                    const rowMastered = row.combinations.filter(
                      c => (scores[`um-${c.letter}`] ?? 0) >= 75
                    ).length;

                    return (
                      <button
                        key={row.consonant}
                        onClick={() => setActiveConsonant(row.consonant)}
                        className={`relative shrink-0 min-w-[52px] px-2.5 py-2 rounded-2xl border flex flex-col items-center justify-center transition active:scale-95 ${
                          isActive
                            ? 'bg-orange-600 text-white border-orange-700 shadow-sm shadow-orange-500/25'
                            : 'bg-slate-50 text-slate-800 border-slate-200'
                        }`}
                      >
                        <span className="tamil-font text-lg font-bold leading-none">{row.consonant}</span>
                        <span className={`text-[9px] mt-1 leading-none ${isActive ? 'text-orange-100' : 'text-slate-400'}`}>
                          {languageMode === 'malayalam' ? row.consonantMl : row.consonantEn}
                        </span>
                        {row.group === 'grantha' && (
                          <span
                            className={`absolute -top-1 -right-1 text-[8px] font-bold px-1 rounded-full ${
                              isActive ? 'bg-white text-purple-700' : 'bg-purple-100 text-purple-700'
                            }`}
                          >
                            G
                          </span>
                        )}
                        {rowMastered > 0 && !isActive && (
                          <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 12 Compound Cards in a Thumb-Friendly 3×4 Grid */}
              {mobileRow && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 tamil-font">
                      {mobileRow.consonant} + {languageMode === 'malayalam' ? 'സ്വരങ്ങൾ (12)' : 'Vowels (12)'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {mobileRow.consonantMl} · /{mobileRow.consonantEn}/
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {mobileRow.combinations.map(comb => {
                      const isSelected = selectedCell?.letter === comb.letter;
                      const isMastered = (scores[`um-${comb.letter}`] ?? 0) >= 75;

                      return (
                        <button
                          key={comb.letter}
                          onClick={() => handleSelectCombination(mobileRow.consonant, comb)}
                          className={`relative py-3.5 px-2 rounded-2xl border flex flex-col items-center justify-center transition active:scale-95 min-h-[82px] ${
                            isSelected
                              ? 'bg-orange-600 text-white border-orange-700 shadow-md shadow-orange-500/20'
                              : isMastered
                              ? 'bg-emerald-50 text-emerald-950 border-emerald-200'
                              : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-orange-50'
                          }`}
                        >
                          <span className="text-[9px] font-medium absolute top-1.5 left-2 opacity-60 tamil-font">
                            {comb.vowelLetter}
                          </span>
                          <span className={`tamil-font font-bold leading-none ${
                            /[ொோௌ]/.test(comb.letter) || comb.letter.length >= 3 ? 'text-xl' : 'text-2xl'
                          }`}>
                            {comb.letter}
                          </span>
                          <span className={`text-[10px] mt-1.5 leading-none ${isSelected ? 'text-orange-100' : 'text-slate-500'}`}>
                            {showMl && <span className="malayalam-font font-semibold">{comb.malayalam}</span>}
                            {showMl && showEn && <span className="mx-0.5 opacity-60">·</span>}
                            {showEn && <span className="font-mono">{comb.english}</span>}
                          </span>
                          {isMastered && (
                            <CheckCircle2
                              className={`w-3.5 h-3.5 absolute top-1.5 right-1.5 ${
                                isSelected ? 'text-white' : 'text-emerald-600'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* TABLET & DESKTOP VIEW (sm+): Full Matrix Table */}
        <div className="hidden sm:block overflow-x-auto mt-4 pb-2">
          {filteredRows.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              {languageMode === 'malayalam'
                ? 'തിരഞ്ഞ അക്ഷരം കണ്ടെത്താനായില്ല.'
                : 'No matching letters found.'}
            </div>
          ) : (
            <table className="w-full text-center border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-orange-50 text-orange-950 text-xs font-bold border-b border-orange-200">
                  <th className="p-2.5 sticky left-0 bg-orange-100 z-10 text-left font-extrabold w-24">
                    {languageMode === 'malayalam' ? 'വ്യഞ്ജനം \\ സ്വരം' : 'மெய் \\ உயிர்'}
                  </th>
                  {VOWEL_SIGNS.map(v => (
                    <th key={v.taVowel} className="p-2 min-w-[52px]">
                      <div className="tamil-font text-base font-bold text-orange-800">{v.taVowel}</div>
                      <div className="text-[10px] text-orange-600 font-normal leading-tight">
                        {showMl && <span className="malayalam-font">{v.mlVowel}</span>}
                        {showMl && showEn && <span className="mx-0.5 opacity-60">·</span>}
                        {showEn && <span className="font-mono">{v.enVowel}</span>}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRows.map((row, idx) => (
                  <tr key={row.consonant} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                    <td className="p-2 font-bold text-left sticky left-0 bg-slate-100 z-10 border-r border-slate-200">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="tamil-font text-base text-slate-800">{row.consonant}</span>
                          <span className="text-[10px] text-slate-500">
                            {languageMode === 'malayalam' ? row.consonantMl : row.consonantEn}
                          </span>
                        </div>
                        {row.group === 'grantha' && (
                          <span className="text-[8px] font-bold uppercase px-1 py-0.5 rounded bg-purple-100 text-purple-700">
                            G
                          </span>
                        )}
                      </div>
                    </td>

                    {row.combinations.map(comb => {
                      const isSelected = selectedCell?.letter === comb.letter;
                      const isMastered = (scores[`um-${comb.letter}`] ?? 0) >= 75;

                      return (
                        <td key={comb.letter} className="p-1">
                          <button
                            onClick={() => handleSelectCombination(row.consonant, comb)}
                            className={`relative w-full py-1.5 px-1 rounded-xl text-sm font-bold transition-all tamil-font flex flex-col items-center justify-center ${
                              isSelected
                                ? 'bg-orange-600 text-white shadow-md scale-105 z-10'
                                : isMastered
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200/80'
                                : 'hover:bg-orange-100 text-slate-700 hover:text-orange-900'
                            }`}
                          >
                            <span>{comb.letter}</span>
                            <span
                              className={`text-[9px] font-normal leading-tight ${
                                isSelected ? 'text-orange-100' : 'text-slate-400'
                              }`}
                            >
                              {languageMode === 'malayalam' ? (
                                <span className="malayalam-font">{comb.malayalam}</span>
                              ) : (
                                <span className="font-mono">{comb.english}</span>
                              )}
                            </span>
                            {isMastered && !isSelected && (
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 absolute top-0.5 right-0.5" />
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Bottom Sticky Toast Bar — sits cleanly ABOVE the mobile bottom nav bar! */}
      {selectedCell && (
        <div
          className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] md:bottom-4 inset-x-3 sm:inset-x-6 z-40 flex justify-center pointer-events-none"
          role="region"
          aria-live="polite"
          aria-label="Selected compound letter details"
        >
          <div className="pointer-events-auto w-full max-w-4xl p-2.5 sm:p-3.5 bg-white/95 backdrop-blur-md rounded-2xl border border-orange-200 shadow-2xl shadow-slate-900/15 ring-1 ring-orange-100 flex items-center justify-between gap-2.5 sm:gap-3 animate-slide-up">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white flex items-center justify-center font-bold tamil-font shadow-md shadow-orange-500/20 shrink-0 overflow-hidden px-1">
                <span className={/[ொோௌ]/.test(selectedCell.letter) || selectedCell.letter.length >= 3 ? 'text-lg sm:text-xl leading-none' : 'text-2xl sm:text-3xl leading-none'}>
                  {selectedCell.letter}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm sm:text-lg font-bold text-slate-800 tamil-font truncate">
                    {selectedCell.consonant} + {selectedCell.vowelLetter}
                  </span>
                  <button
                    onClick={() => audioTutor.speakTamil(selectedCell.letter)}
                    className="p-1.5 rounded-lg bg-orange-100 text-orange-800 hover:bg-orange-200 transition active:scale-95"
                    aria-label={`Speak ${selectedCell.letter}`}
                    title="Speak Tamil letter"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] sm:text-xs">
                  {showMl && (
                    <span className="bg-emerald-100 text-emerald-900 font-semibold px-1.5 sm:px-2 py-0.5 rounded-md malayalam-font inline-flex items-center gap-1">
                      <span>{selectedCell.malayalam}</span>
                      <button
                        onClick={() => audioTutor.speakMalayalam(selectedCell.malayalam)}
                        className="hover:text-emerald-700"
                        aria-label={`Speak Malayalam ${selectedCell.malayalam}`}
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {showEn && (
                    <span className="bg-blue-100 text-blue-900 font-mono font-semibold px-1.5 sm:px-2 py-0.5 rounded-md">
                      /{selectedCell.english}/
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleSendToPractice}
                className="px-3 sm:px-4 min-h-[42px] bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-orange-500/20 flex items-center gap-1.5 transition active:scale-95"
              >
                <PenTool className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {languageMode === 'malayalam' ? 'വരച്ച് പരിശീലിക്കാം' : 'Practice Drawing'}
                </span>
                <span className="sm:hidden">
                  {languageMode === 'malayalam' ? 'വരയ്ക്കാം' : 'Draw'}
                </span>
              </button>
              <button
                onClick={() => setSelectedCell(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition"
                aria-label="Close selection"
                title="Close (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
