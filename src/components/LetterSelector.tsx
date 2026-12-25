import React from 'react';
import { TamilLetter, LetterCategory, LanguageSupportMode } from '../types/alphabet';
import { UYIR_LETTERS, AYUTHA_LETTER, MEI_LETTERS, GRANTHA_LETTERS, ALL_LETTERS } from '../data/tamilAlphabet';
import { CheckCircle2, Sparkles } from 'lucide-react';

interface LetterSelectorProps {
  selectedLetter: TamilLetter;
  onSelectLetter: (letter: TamilLetter) => void;
  scores: Record<string, number>;
  languageMode: LanguageSupportMode;
}

export const LetterSelector: React.FC<LetterSelectorProps> = ({
  selectedLetter,
  onSelectLetter,
  scores,
  languageMode
}) => {
  const [activeTab, setActiveTab] = React.useState<LetterCategory>(
    selectedLetter.category !== 'uyir-mei' ? selectedLetter.category : 'uyir'
  );

  // Sync tab when user navigates via Next/Prev or Quiz
  React.useEffect(() => {
    if (selectedLetter.category && selectedLetter.category !== 'uyir-mei') {
      setActiveTab(selectedLetter.category);
    }
  }, [selectedLetter.category]);

  const tabData: {
    id: Exclude<LetterCategory, 'uyir-mei'>;
    labelTa: string;
    labelMl: string;
    labelEn: string;
    letters: TamilLetter[];
  }[] = [
    { id: 'uyir', labelTa: 'உயிர்', labelMl: 'സ്വരങ്ങൾ', labelEn: 'Vowels', letters: UYIR_LETTERS },
    { id: 'mei', labelTa: 'மெய்', labelMl: 'വ്യഞ്ജനങ്ങൾ', labelEn: 'Consonants', letters: MEI_LETTERS },
    { id: 'grantha', labelTa: 'கிரந்தம்', labelMl: 'ഗ്രന്ഥം', labelEn: 'Grantha', letters: GRANTHA_LETTERS },
    { id: 'ayutham', labelTa: 'ஆய்தம்', labelMl: 'ആയ്തം', labelEn: 'Special', letters: [AYUTHA_LETTER] }
  ];

  const currentTab = tabData.find(t => t.id === activeTab) || tabData[0];

  const nextUnmastered = ALL_LETTERS.find(l => (scores[l.id] ?? 0) < 75 && l.id !== selectedLetter.id);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-4">
      {/* Header with quick jump to next unmastered letter */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          {languageMode === 'malayalam' ? 'അക്ഷരങ്ങൾ' : 'Browse Letters'}
        </span>
        {nextUnmastered && (
          <button
            onClick={() => onSelectLetter(nextUnmastered)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200/80 px-2.5 py-1 rounded-full transition active:scale-95"
            title={`Jump to unmastered letter ${nextUnmastered.letter}`}
          >
            <Sparkles className="w-3 h-3" />
            <span>{languageMode === 'malayalam' ? 'അടുത്തത്:' : 'Next new:'}</span>
            <span className="tamil-font font-extrabold">{nextUnmastered.letter}</span>
          </button>
        )}
      </div>

      {/* Active Compound Letter Indicator when practicing from Uyir-Mei Grid */}
      {selectedLetter.category === 'uyir-mei' && (
        <div className="mb-3 p-2.5 bg-orange-50 border border-orange-200 rounded-2xl flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold tamil-font text-sm shrink-0">
              {selectedLetter.letter}
            </span>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold text-orange-950 truncate">
                {languageMode === 'malayalam' ? 'കൂട്ടക്ഷരം' : 'Compound Letter'}
              </span>
              <span className="block text-[10px] text-orange-700 truncate">
                {languageMode === 'malayalam'
                  ? selectedLetter.malayalam
                  : languageMode === 'english'
                  ? `/${selectedLetter.english}/`
                  : `${selectedLetter.malayalam} • /${selectedLetter.english}/`}
              </span>
            </div>
          </div>
          <span className="text-[10px] text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full font-bold shrink-0">
            உயிர்மெய்
          </span>
        </div>
      )}

      {/* Clean 2x2 Category Tabs with per-group mastery counters */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl mb-3.5" role="tablist">
        {tabData.map(tab => {
          const mastered = tab.letters.filter(l => (scores[l.id] ?? 0) >= 75).length;
          const total = tab.letters.length;
          const pct = Math.round((mastered / total) * 100);
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-2 rounded-xl text-left transition ${
                isActive
                  ? 'bg-white text-orange-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                <span className="truncate">
                  {languageMode === 'malayalam' ? (
                    <span className="malayalam-font">{tab.labelMl}</span>
                  ) : languageMode === 'english' ? (
                    <span>{tab.labelEn}</span>
                  ) : (
                    <>
                      <span className="tamil-font">{tab.labelTa}</span>{' '}
                      <span className="font-normal text-[10px] opacity-70">{tab.labelEn}</span>
                    </>
                  )}
                </span>
                <span className={`text-[10px] font-bold shrink-0 ${mastered === total ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {mastered}/{total}
                </span>
              </div>
              <div className="h-1 bg-slate-200/80 rounded-full overflow-hidden mt-1.5">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${mastered === total ? 'bg-emerald-500' : 'bg-orange-400'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Letter Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
        {currentTab.letters.map(l => {
          const isSelected = selectedLetter.id === l.id;
          const score = scores[l.id];
          const isMastered = score !== undefined && score >= 75;

          return (
            <button
              key={l.id}
              onClick={() => onSelectLetter(l)}
              aria-pressed={isSelected}
              className={`relative p-2 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 ${
                isSelected
                  ? 'bg-orange-600 text-white border-orange-700 shadow-md shadow-orange-500/25 scale-[1.03] z-10'
                  : isMastered
                  ? 'bg-emerald-50/60 hover:bg-emerald-50 text-slate-800 border-emerald-200'
                  : 'bg-slate-50 hover:bg-orange-50 text-slate-800 border-slate-200 hover:border-orange-300'
              }`}
            >
              <span className={`text-xl font-bold tamil-font leading-tight ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                {l.letter}
              </span>
              <span className={`text-[9px] mt-0.5 leading-none truncate max-w-full ${isSelected ? 'text-orange-100' : 'text-slate-500'}`}>
                {languageMode === 'malayalam' && (
                  <span className="malayalam-font font-semibold">{l.malayalam}</span>
                )}
                {languageMode === 'english' && (
                  <span className="font-mono">{l.english.split('/')[0].trim()}</span>
                )}
                {languageMode === 'both' && (
                  <>
                    <span className="malayalam-font font-semibold">{l.malayalam}</span>
                    <span className="mx-0.5 opacity-60">·</span>
                    <span className="font-mono">{l.english.split('/')[0].trim()}</span>
                  </>
                )}
              </span>

              {isMastered && (
                <div className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
                  <CheckCircle2 className="w-3 h-3" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
