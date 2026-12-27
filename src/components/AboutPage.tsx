import React, { useState } from 'react';
import { LanguageSupportMode } from '../types/alphabet';
import otherAppsData from '../data/otherApps.json';
import {
  Code2,
  ExternalLink,
  Heart,
  Share2,
  Check,
  Sparkles,
  Rocket,
  GraduationCap,
  ShieldCheck,
  Mail,
  Globe,
  Compass
} from 'lucide-react';

interface OtherAppItem {
  id: string;
  title: string;
  subtitle: string;
  subtitleMl?: string;
  description: string;
  descriptionMl?: string;
  url: string;
  badge?: string;
  emoji?: string;
}

const OTHER_APPS: OtherAppItem[] = otherAppsData;

interface AboutPageProps {
  languageMode: LanguageSupportMode;
}

export const AboutPage: React.FC<AboutPageProps> = ({ languageMode }) => {
  const [copied, setCopied] = useState(false);

  const showEn = languageMode === 'both' || languageMode === 'english';
  const showMl = languageMode === 'both' || languageMode === 'malayalam';

  const handleShare = async () => {
    const shareData = {
      title: 'Tamil Alphabet Tutor | தமிழ் எழுத்து பயிற்றுவிப்பாளர்',
      text: 'Learn Tamil letters with Malayalam & English swaram guides and interactive drawing practice!',
      url: 'https://tamil.taise.in/'
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // User dismissed share sheet or clipboard permission denied
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6 animate-fade-in">
      {/* Hero Profile Card */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-700 p-6 sm:p-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center text-3xl sm:text-4xl font-extrabold tamil-font shadow-lg shrink-0">
              அ
            </div>

            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold mb-2">
                <Code2 className="w-3.5 h-3.5" />
                <span>
                  {languageMode === 'malayalam' ? 'ഡെവലപ്പർ പരിചയം' : 'About the Developer'}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                {languageMode === 'malayalam' ? 'Taise.in നിർമ്മിച്ചത്' : 'Built with care by Taise.in'}
              </h2>
              <p className="text-orange-100 text-xs sm:text-sm mt-1">
                {languageMode === 'malayalam'
                  ? '9+ വർഷത്തെ Full-Stack ഡെവലപ്മെന്റ് പരിചയം • ഭാഷാ സ്നേഹി'
                  : '9+ Years Full-Stack Developer • Passionate about languages & scripts'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-4">
          {showEn && (
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              This application was created by <strong className="text-slate-900">Taise.in</strong>. I have a deep passion for learning alphabets and scripts across different languages, and with over <strong>9+ years of experience as a Full-Stack Developer</strong>, I love turning simple learning ideas into clean, fast, and practical web apps.
            </p>
          )}
          {showMl && (
            <p className={`text-sm text-emerald-950/90 leading-relaxed malayalam-font ${showEn ? 'bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-100' : ''}`}>
              വ്യത്യസ്ത ഭാഷകളിലെ അക്ഷരങ്ങളും ലിപികളും പഠിക്കാനുള്ള ഇഷ്ടമാണ് ഈ ആപ്പിന് പിന്നിലെ പ്രചോദനം. <strong>9+ വർഷത്തെ Full-Stack ഡെവലപ്മെന്റ് പരിചയമുള്ള</strong> <strong className="text-emerald-900">Taise.in</strong> ആണ് ഈ തമിഴ് അക്ഷര പരിശീലന ആപ്പ് നിർമ്മിച്ചത്.
            </p>
          )}

          {/* Share & Website CTAs */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold shadow-sm shadow-orange-500/20 transition active:scale-95"
            >
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>
                {copied
                  ? (languageMode === 'malayalam' ? 'ലിങ്ക് കോപ്പി ചെയ്തു!' : 'Link Copied!')
                  : (languageMode === 'malayalam' ? 'പ്രിയപ്പെട്ടവർക്ക് ഷെയർ ചെയ്യൂ' : 'Share with Loved Ones')}
              </span>
            </button>

            <a
              href="https://taise.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-bold transition active:scale-95"
            >
              <Globe className="w-4 h-4 text-slate-600" />
              <span>Visit taise.in</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        </div>
      </section>

      {/* Support / Buy Me a Biriyani Card */}
      <section className="bg-gradient-to-br from-rose-50 via-amber-50/70 to-orange-50 rounded-3xl border border-rose-200/80 shadow-md p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-white/80 px-3 py-1 rounded-full border border-rose-200/70">
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
              <span>
                {languageMode === 'malayalam' ? 'ഡെവലപ്പറെ പിന്തുണയ്ക്കൂ' : 'Support the Developer'}
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {languageMode === 'malayalam'
                ? 'ഈ ആപ്പ് ഇഷ്ടമായോ? ഒരു ബിരിയാണി വാങ്ങിത്തന്ന് പിന്തുണയ്ക്കാം!'
                : 'Enjoying this free tutor? Share the love or buy me a Biriyani!'}
            </h3>

            {showEn && (
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                This tutor is completely free to use. If it helped you or your loved ones learn Tamil, please share it — or support future language-learning apps with a small contribution on Buy Me a Coffee.
              </p>
            )}
            {showMl && (
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed malayalam-font">
                ഈ ആപ്പ് പൂർണ്ണമായും സൗജന്യമാണ്. ഇത് നിങ്ങൾക്ക് ഉപകാരപ്പെട്ടെങ്കിൽ മറ്റുള്ളവരുമായി പങ്കുവയ്ക്കുക, അല്ലെങ്കിൽ കൂടുതൽ ഭാഷാ പഠന ആപ്പുകൾ നിർമ്മിക്കാൻ ചെറിയൊരു പിന്തുണ നൽകാം.
              </p>
            )}
          </div>

          {/* Safe native React button styled identically to the Buy Me a Biriyani widget (no unsafe third-party script injection) */}
          <a
            href="https://buymeacoffee.com/taise"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] hover:shadow-[2px_2px_0px_#0f172a] hover:translate-x-[2px] hover:translate-y-[2px] active:shadow-none active:translate-x-[4px] active:translate-y-[4px] transition-all font-extrabold text-white text-sm sm:text-base shrink-0"
            style={{ backgroundColor: '#FF5F5F' }}
          >
            <span className="text-xl leading-none" aria-hidden="true">🍛</span>
            <span>Buy me a Biriyani</span>
          </a>
        </div>
      </section>

      {/* How This App Was Built & Custom App Services */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-lg p-5 sm:p-7 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {languageMode === 'malayalam'
                ? 'ഈ ആപ്പ് എങ്ങനെ നിർമ്മിച്ചു & കസ്റ്റം ആപ്പ് സേവനങ്ങൾ'
                : 'How This Was Built & Custom App Development'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {languageMode === 'malayalam'
                ? 'Google Gemini & Antigravity AI എഡിറ്റർ ഉപയോഗിച്ചാണ് ഇത് പൂർണ്ണമായും നിർമ്മിച്ചത്.'
                : 'Created end-to-end with Google Gemini & the Antigravity AI Editor'}
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {showEn && (
            <p>
              This entire application was designed and built using <strong>Google Gemini &amp; Antigravity AI Editor</strong> combined with 9+ years of hands-on engineering expertise. If you would like a custom app built for your <strong>organization, startup, or educational institute</strong>, visit <strong>taise.in</strong> to get in touch.
            </p>
          )}
          {showMl && (
            <p className="malayalam-font text-emerald-950/90">
              <strong>Google Gemini &amp; Antigravity AI എഡിറ്ററിന്റെ</strong> സഹായത്തോടെയാണ് ഈ ആപ്പ് പൂർണ്ണമായും നിർമ്മിച്ചത്. നിങ്ങളുടെ സ്ഥാപനത്തിനോ, വിദ്യാഭ്യാസ ഇൻസ്റ്റിറ്റ്യൂട്ടിനോ, അല്ലെങ്കിൽ പുതിയ ആശയത്തിനോ അനുയോജ്യമായ ഒരു ആപ്പ് വേഗത്തിൽ നിർമ്മിക്കണമെങ്കിൽ <strong>taise.in</strong> വഴി ബന്ധപ്പെടൂ.
            </p>
          )}
        </div>

        {/* 3 Key Promises */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <Rocket className="w-5 h-5 text-orange-600" />
            <h4 className="font-bold text-slate-900 text-sm">
              {languageMode === 'malayalam' ? 'വേഗത്തിലുള്ള ഡെലിവറി' : 'Fast Delivery'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {languageMode === 'malayalam'
                ? 'ആധുനിക AI ടൂളുകൾ ഉപയോഗിച്ച് ആശയങ്ങൾ വേഗത്തിൽ ആപ്പുകളാക്കി മാറ്റാം.'
                : 'Modern AI-assisted workflows turn your ideas into working apps rapidly.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h4 className="font-bold text-slate-900 text-sm">
              {languageMode === 'malayalam' ? 'സബ്‌സ്‌ക്രിപ്ഷൻ ആവശ്യമില്ല' : 'No Subscriptions Needed'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {languageMode === 'malayalam'
                ? 'നിങ്ങൾ പ്രത്യേക AI ടൂൾ സബ്‌സ്‌ക്രിപ്ഷനുകൾ എടുക്കേണ്ടതില്ല.'
                : 'You do not need to buy or manage paid AI tool subscriptions yourself.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <GraduationCap className="w-5 h-5 text-blue-600" />
            <h4 className="font-bold text-slate-900 text-sm">
              {languageMode === 'malayalam' ? 'വിദഗ്ദ്ധ പിന്തുണ' : 'Pro Experience & Support'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {languageMode === 'malayalam'
                ? '9+ വർഷത്തെ പ്രൊഫഷണൽ ഡെവലപ്മെന്റ് അനുഭവവും വിശ്വസനീയ പിന്തുണയും.'
                : 'Backed by 9+ years of full-stack engineering experience and ongoing support.'}
            </p>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <a
            href="https://taise.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95"
          >
            <Mail className="w-4 h-4" />
            <span>
              {languageMode === 'malayalam' ? 'taise.in-ൽ ബന്ധപ്പെടുക' : 'Contact via taise.in'}
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-75" />
          </a>
        </div>
      </section>

      {/* Other Apps You May Love (driven by src/data/otherApps.json!) */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-lg p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              {languageMode === 'malayalam'
                ? 'നിങ്ങൾക്ക് ഇഷ്ടപ്പെട്ടേക്കാവുന്ന മറ്റു ആപ്പുകൾ'
                : 'Other Apps You May Love'}
            </h3>
            <p className="text-xs text-slate-500">
              {languageMode === 'malayalam'
                ? 'സൗജന്യമായി ഉപയോഗിക്കാവുന്ന കൂടുതൽ പഠന വെബ് ആപ്പുകൾ'
                : 'More free interactive learning apps from Taise.in'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {OTHER_APPS.map(app => (
            <a
              key={app.id}
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-2xl bg-slate-50 hover:bg-orange-50/70 border border-slate-200 hover:border-orange-300 transition-all flex items-start gap-3.5 active:scale-[0.99]"
            >
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 group-hover:border-orange-200 shadow-sm flex items-center justify-center text-2xl shrink-0">
                {app.emoji || '🚀'}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-slate-900 group-hover:text-orange-700 text-sm leading-snug">
                    {app.title}
                  </h4>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-orange-600 shrink-0 mt-0.5 transition-colors" />
                </div>

                <p className="text-[11px] font-semibold text-emerald-800 mt-0.5 malayalam-font">
                  {languageMode === 'malayalam' && app.subtitleMl ? app.subtitleMl : app.subtitle}
                </p>

                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {languageMode === 'malayalam' && app.descriptionMl
                    ? app.descriptionMl
                    : app.description}
                </p>

                <div className="mt-2.5 flex items-center gap-2">
                  {app.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                      {app.badge}
                    </span>
                  )}
                  <span className="text-[11px] font-bold text-orange-600 group-hover:underline">
                    {languageMode === 'malayalam' ? 'തുറക്കുക →' : 'Open App →'}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Closing Thank You Sign-off */}
      <div className="text-center py-4 text-xs sm:text-sm text-slate-500 space-y-1">
        <p className="font-medium text-slate-600">
          {languageMode === 'malayalam'
            ? 'വായിച്ചതിനും പിന്തുണയ്ക്കും ഹൃദയം നിറഞ്ഞ നന്ദി!'
            : 'Thank you for reading and supporting this project!'}
        </p>
        <p className="font-bold text-slate-800">— Taise</p>
      </div>
    </div>
  );
};
