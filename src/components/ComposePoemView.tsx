import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Sparkles, Check, Wand2, Loader2, Languages, RotateCcw } from 'lucide-react';
import {
  ALL_ERAS,
  ALL_FORMS,
  ALL_LANGUAGES,
  ALL_MOODS,
  Poem,
  PoemEra,
  PoemForm,
  PoemLanguage,
  SceneryOption,
} from '../types/poetry';
import {
  composePoemScenery,
  publishNewPoem,
  transliteratePoemToDevanagari,
} from '../services/poetryService';
import { formatReadableAppError } from '../services/localLiteraryFallback';
import { SceneryStage } from './SceneryStage';

interface ComposePoemViewProps {
  user: User | null;
  onSignIn: () => void;
  onPublished: (newPoem: Poem) => void;
}

export const ComposePoemView: React.FC<ComposePoemViewProps> = ({
  user,
  onSignIn,
  onPublished,
}) => {
  const [title, setTitle] = useState('');
  const [poetName, setPoetName] = useState(user?.displayName || '');
  const [era, setEra] = useState<PoemEra>('समकालीन');
  const [form, setForm] = useState<PoemForm>('नज़्म');
  const [language, setLanguage] = useState<PoemLanguage>('हिंदी');
  const [selectedMoods, setSelectedMoods] = useState<string[]>(['शांत']);
  const [linesText, setLinesText] = useState('');

  // AI 4-option verse-matched scenery state (fresh rotation across 24 artworks)
  const [aiOptions, setAiOptions] = useState<SceneryOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<SceneryOption | null>(null);
  const [seenSceneKeys, setSeenSceneKeys] = useState<string[]>([]);
  const [sceneryCycle, setSceneryCycle] = useState(0);
  const [generatingScenery, setGeneratingScenery] = useState(false);
  const [sceneryError, setSceneryError] = useState('');
  const [sceneryStatus, setSceneryStatus] = useState('');

  // Hinglish -> Hindi Devanagari transliteration state
  const [transliterating, setTransliterating] = useState(false);
  const [transliterateNote, setTransliterateNote] = useState('');
  const [romanBackup, setRomanBackup] = useState<{ title: string; linesText: string } | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user?.displayName && !poetName) {
      setPoetName(user.displayName);
    }
  }, [user?.displayName, poetName]);

  const toggleMood = (mood: string) => {
    setSelectedMoods((prev) => {
      if (prev.includes(mood)) {
        return prev.length > 1 ? prev.filter((m) => m !== mood) : prev;
      }
      if (prev.length >= 4) return prev;
      return [...prev, mood];
    });
  };

  const runAiAnalysisForFourOptions = async (): Promise<SceneryOption[]> => {
    const cleanLines = linesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (cleanLines.length === 0) {
      setSceneryError('कृपया पहले कविता की पंक्तियाँ लिखें—AI आपकी पंक्तियों को पढ़कर ४ उपयुक्त दृश्य सुझाएगा।');
      setSceneryStatus('');
      return [];
    }

    setGeneratingScenery(true);
    setSceneryError('');
    setSceneryStatus('');
    setErrorMsg('');
    try {
      const nextCycle = sceneryCycle + 1;
      const result = await composePoemScenery({
        title: title.trim() || 'शीर्षकहीन कविता',
        form,
        moods: selectedMoods,
        lines: cleanLines,
        excludeKeys: seenSceneKeys,
        variationSeed: sceneryCycle,
      });
      const options = Array.isArray(result.options) ? result.options.slice(0, 4) : [];
      const newKeys = options.map((o) => o.key);
      setAiOptions(options);
      setSelectedOption(options[0] ?? null);
      setSceneryCycle(nextCycle);
      setSeenSceneKeys((prev) => {
        const merged = Array.from(new Set([...prev, ...newKeys]));
        return merged.length >= 24 ? newKeys : merged;
      });
      setSceneryStatus(
        `AI ने आपकी पंक्तियों के लिए ४ नए जल-रंग दृश्य विकल्प (सेट ${nextCycle}) तैयार किए हैं। कृपया पसंदीदा दृश्य चुनें या फिर से नए विकल्प देखें।`
      );
      return options;
    } catch (err) {
      setSceneryError(
        formatReadableAppError(
          err,
          'पंक्तियों का विश्लेषण कर दृश्य नहीं बनाए जा सके। कृपया पुनः प्रयास करें।'
        )
      );
      return [];
    } finally {
      setGeneratingScenery(false);
    }
  };

  const handleConvertToHindiScript = async () => {
    if (!title.trim() && !linesText.trim()) {
      setErrorMsg('हिंदी फ़ॉन्ट में बदलने के लिए कृपया पहले कविता का शीर्षक या पंक्तियाँ लिखें।');
      return;
    }

    setTransliterating(true);
    setErrorMsg('');
    setTransliterateNote('');
    const previousDraft = { title, linesText };
    try {
      const result = await transliteratePoemToDevanagari({
        title,
        lines: linesText.split('\n'),
      });
      setRomanBackup(previousDraft);
      setTitle(result.titleHindi);
      setLinesText(result.linesHindi.join('\n'));
      setTransliterateNote(
        'शीर्षक और सभी पंक्तियाँ हिंदी देवनागरी लिपि में बदल दी गई हैं। चाहें तो आप इन्हें थोड़ा सुधार भी सकते हैं।'
      );
    } catch (err) {
      setErrorMsg(
        formatReadableAppError(
          err,
          'हिंदी फ़ॉन्ट में बदलने में समस्या आई। कृपया पुनः प्रयास करें।'
        )
      );
    } finally {
      setTransliterating(false);
    }
  };

  const handleRestoreRomanDraft = () => {
    if (!romanBackup) return;
    setTitle(romanBackup.title);
    setLinesText(romanBackup.linesText);
    setRomanBackup(null);
    setTransliterateNote('');
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }

    const cleanLines = linesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (!title.trim()) {
      setErrorMsg('कृपया कविता का शीर्षक लिखें।');
      return;
    }
    if (cleanLines.length === 0) {
      setErrorMsg('कृपया कविता की कम से कम एक पंक्ति लिखें।');
      return;
    }

    // Require choosing from the 4 AI-suggested painterly scenes
    if (!selectedOption || aiOptions.length === 0) {
      const generated = await runAiAnalysisForFourOptions();
      if (generated.length > 0) {
        setSceneryStatus(
          'AI ने आपकी पंक्तियों के लिए ४ दृश्य सुझाए हैं—कृपया दाईं ओर से अपना पसंदीदा दृश्य चुनकर फिर “कविता प्रकाशित करें” दबाएँ।'
        );
      }
      return;
    }

    setPublishing(true);
    setErrorMsg('');
    try {
      const finalPoetName = poetName.trim() || user.displayName || 'अनाम कवि';
      const newId = await publishNewPoem(
        {
          title: title.trim(),
          poetName: finalPoetName,
          era,
          form,
          language,
          moods: selectedMoods,
          lines: cleanLines,
          sceneryUrl: selectedOption.sceneryUrl,
          sceneryCaption: selectedOption.sceneryCaption,
          sceneryMood: selectedOption.key,
        },
        user.uid
      );

      onPublished({
        id: newId,
        title: title.trim(),
        poetName: finalPoetName,
        era,
        form,
        language,
        moods: selectedMoods,
        lines: cleanLines,
        sceneryUrl: selectedOption.sceneryUrl,
        sceneryCaption: selectedOption.sceneryCaption,
        sceneryMood: selectedOption.key,
        authorUid: user.uid,
        isPublic: true,
        critiqueCount: 0,
        createdAtMs: Date.now(),
      });
    } catch (err) {
      setErrorMsg(
        formatReadableAppError(
          err,
          'कविता प्रकाशित करने में त्रुटि हुई। कृपया पुनः प्रयास करें।'
        )
      );
    } finally {
      setPublishing(false);
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10">
      <header className="mb-8 pb-6 border-b border-[#DDD3C2]">
        <p className="text-xs font-ui-hi text-[#9A3412] mb-2">रचना पटल</p>
        <h1 className="font-display-hi text-3xl sm:text-4xl text-[#1C1917] text-balance">
          अपनी कविता और उसका दृश्य संसार साझा करें
        </h1>
        <p className="text-sm font-ui-hi text-[#57534E] mt-2 max-w-2xl leading-relaxed">
          यहाँ अपनी कविता लिखें। शब्दसंध्या का AI आपकी पंक्तियों के भाव, बिंब और संवेदना का विश्लेषण करके स्वयं ४ जल-रंग दृश्य विकल्प प्रस्तुत करेगा—जिनमें से आप अपनी रचना के लिए सर्वश्रेष्ठ दृश्य चुन सकते हैं।
        </p>
      </header>

      {!user && (
        <div className="mb-8 p-6 rounded-xl bg-[#F0E9DC] border border-[#DDD3C2] flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-ui-hi text-[#1C1917]">
            समुदाय में अपनी कविता प्रकाशित करने के लिए कृपया अपने Google खाते से प्रवेश करें।
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-5 py-2.5 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap"
          >
            प्रवेश करें
          </button>
        </div>
      )}

      <form onSubmit={handlePublish} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Poetry Editor */}
        <div className="lg:col-span-6 space-y-5 bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                कविता का शीर्षक <span className="text-[#9A3412]">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                maxLength={140}
                placeholder="जैसे: संध्या का अंतिम दीप"
                className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                कवि / रचनाकार का नाम
              </label>
              <input
                type="text"
                value={poetName}
                onChange={(e) => setPoetName(e.target.value)}
                maxLength={100}
                placeholder={user?.displayName || 'आपका साहित्यिक नाम'}
                className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">कालखंड</label>
              <select
                value={era}
                onChange={(e) => setEra(e.target.value as PoemEra)}
                className="w-full px-3 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              >
                {ALL_ERAS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">काव्य विधा</label>
              <select
                value={form}
                onChange={(e) => setForm(e.target.value as PoemForm)}
                className="w-full px-3 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              >
                {ALL_FORMS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">भाषा परंपरा</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as PoemLanguage)}
                className="w-full px-3 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              >
                {ALL_LANGUAGES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-ui-hi text-[#57534E] mb-2">
              रस व मनोभाव (अधिकतम ४ चुनें)
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_MOODS.map((mood) => {
                const active = selectedMoods.includes(mood);
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => toggleMood(mood)}
                    className={`px-3 py-1.5 text-xs font-ui-hi rounded-md border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#9A3412] text-[#FBF7F0] border-[#9A3412]'
                        : 'bg-[#FBF7F0] text-[#57534E] border-[#DDD3C2] hover:text-[#1C1917]'
                    }`}
                  >
                    {mood}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
              कविता की पंक्तियाँ (प्रत्येक पंक्ति नई लाइन में लिखें) <span className="text-[#9A3412]">*</span>
            </label>
            <textarea
              rows={9}
              value={linesText}
              onChange={(e) => {
                setLinesText(e.target.value);
                if (errorMsg) setErrorMsg('');
                if (sceneryError) setSceneryError('');
              }}
              placeholder={'नीले अंबर के नीचे जब ठहरती है साँझ,\nतब शब्दों के दीप जलते हैं मौन आँगन में…'}
              className="w-full px-4 py-3 text-base font-prose-hi leading-relaxed bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          {/* Hinglish -> Pure Hindi Devanagari Converter Bar */}
          <div className="rounded-xl bg-[#EFE6D6]/75 border border-[#DDD3C2] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <p className="text-xs font-ui-hi text-[#57534E]">
                अंग्रेज़ी अक्षरों (Hinglish) में लिखा है? एक क्लिक में शीर्षक व पंक्तियाँ हिंदी में बदलें:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleConvertToHindiScript()}
                  disabled={transliterating}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-ui-hi font-medium bg-[#FBF7F0] text-[#9A3412] border border-[#9A3412]/40 rounded-lg hover:bg-[#9A3412] hover:text-[#FBF7F0] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {transliterating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{transliterating ? 'हिंदी में बदल रहा है…' : 'हिंदी फ़ॉन्ट में बदलें'}</span>
                </button>

                {romanBackup && (
                  <button
                    type="button"
                    onClick={handleRestoreRomanDraft}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-ui-hi text-[#57534E] bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg hover:text-[#1C1917] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>मूल अक्षर लाएँ</span>
                  </button>
                )}
              </div>
            </div>
            {transliterateNote && (
              <p className="text-[11px] font-ui-hi text-[#57534E]">{transliterateNote}</p>
            )}
          </div>

          {errorMsg && <p className="text-sm font-ui-hi text-[#9A3412]">{errorMsg}</p>}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void runAiAnalysisForFourOptions()}
              disabled={generatingScenery}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#9A3412] disabled:opacity-50 transition-colors"
            >
              {generatingScenery ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Wand2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {generatingScenery
                  ? 'नए दृश्य तैयार हो रहे हैं…'
                  : aiOptions.length > 0
                  ? '४ नए दृश्य विकल्प दिखाएँ'
                  : 'पंक्तियों से ४ AI दृश्य सुझाएँ'}
              </span>
            </button>

            <button
              type="submit"
              disabled={publishing || generatingScenery}
              className="px-6 py-3 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors"
            >
              {publishing ? 'प्रकाशित हो रहा है…' : 'कविता प्रकाशित करें'}
            </button>
          </div>
        </div>

        {/* Right Column: AI-Curated 4 Painterly Options Only */}
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display-hi text-xl text-[#1C1917]">
                AI द्वारा पंक्ति-अनुरूप ४ दृश्य विकल्प
              </h2>
              {selectedOption && (
                <span className="text-xs font-ui-hi text-[#9A3412] font-medium">
                  चयनित दृश्य
                </span>
              )}
            </div>

            {selectedOption ? (
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#DDD3C2] relative">
                <SceneryStage
                  sceneryUrl={selectedOption.sceneryUrl}
                  sceneryCaption={selectedOption.sceneryCaption}
                  title={selectedOption.title}
                  variant="card"
                  className="w-full h-full"
                />
                <div className="absolute bottom-3 left-4 right-4 text-[#FBF7F0] pointer-events-none">
                  <p className="text-xs font-ui-hi opacity-85 mb-0.5">{selectedOption.title}</p>
                  <p className="font-prose-hi text-sm leading-snug line-clamp-2">
                    {selectedOption.sceneryCaption}
                  </p>
                </div>
              </div>
            ) : (
              <div className="aspect-video w-full rounded-xl border border-dashed border-[#C7B8A1] bg-[#EFE6D6]/55 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <Wand2 className="w-7 h-7 text-[#9A3412]" aria-hidden="true" />
                <p className="font-prose-hi text-base text-[#1C1917] max-w-sm">
                  बाएँ ओर अपनी कविता की पंक्तियाँ लिखकर “पंक्तियों से ४ AI दृश्य सुझाएँ” दबाएँ।
                </p>
                <p className="text-xs font-ui-hi text-[#57534E] max-w-sm leading-relaxed">
                  AI आपकी पंक्तियों के भाव समझकर स्वतः ४ उच्च-गुणवत्ता वाले जल-रंग दृश्य विकल्प तैयार करेगा, जिनमें से आप किसी एक को चुन सकेंगे।
                </p>
              </div>
            )}

            {sceneryError && <p className="text-xs font-ui-hi text-[#9A3412]">{sceneryError}</p>}
            {sceneryStatus && !sceneryError && (
              <p className="text-xs font-ui-hi text-[#57534E] leading-relaxed">{sceneryStatus}</p>
            )}

            {aiOptions.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {aiOptions.map((option, idx) => {
                  const isCurrent = selectedOption?.key === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => {
                        setSelectedOption(option);
                        setErrorMsg('');
                      }}
                      className={`text-left rounded-xl overflow-hidden border transition-all flex flex-col ${
                        isCurrent
                          ? 'bg-[#EFE6D6] border-[#9A3412] ring-1 ring-[#9A3412]'
                          : 'bg-[#FBF7F0] border-[#DDD3C2] hover:border-[#9A3412]/60'
                      }`}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden">
                        <SceneryStage
                          sceneryUrl={option.sceneryUrl}
                          sceneryCaption={option.sceneryCaption}
                          title={option.title}
                          variant="card"
                          className="w-full h-full"
                        />
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#1C1917]/75 text-[#FBF7F0] text-[11px] font-ui-hi">
                          विकल्प {idx + 1}
                        </div>
                        {isCurrent && (
                          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#9A3412] text-[#FBF7F0] flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="p-3 space-y-1">
                        <p className="text-xs font-ui-hi font-semibold text-[#1C1917] line-clamp-1">
                          {option.title}
                        </p>
                        <p className="text-[11px] font-ui-hi text-[#57534E] leading-snug line-clamp-2">
                          {option.reason}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#DDD3C2] text-xs font-ui-hi text-[#78716C] flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#9A3412] shrink-0" aria-hidden="true" />
            <span>प्रकाशित होने पर पाठक आपकी हर पंक्ति पर सजीव समीक्षा कर सकेंगे।</span>
          </div>
        </div>
      </form>
    </section>
  );
};
