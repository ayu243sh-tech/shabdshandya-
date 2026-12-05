import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Sparkles, Check, Wand2 } from 'lucide-react';
import {
  ALL_ERAS,
  ALL_FORMS,
  ALL_LANGUAGES,
  ALL_MOODS,
  Poem,
  PoemEra,
  PoemForm,
  PoemLanguage,
} from '../types/poetry';
import { SCENERY_PRESETS } from '../data/curatedPoems';
import { composePoemScenery, publishNewPoem } from '../services/poetryService';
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
  const [customDirection, setCustomDirection] = useState('');

  // Scenery selection state
  const [selectedPresetKey, setSelectedPresetKey] = useState<string>(SCENERY_PRESETS[0].key);
  const [sceneryUrl, setSceneryUrl] = useState<string>(SCENERY_PRESETS[0].url);
  const [sceneryCaption, setSceneryCaption] = useState<string>(SCENERY_PRESETS[0].caption);
  const [scenerySvg, setScenerySvg] = useState<string | undefined>(undefined);
  const [preferSvg, setPreferSvg] = useState<boolean>(false);

  const [generatingScenery, setGeneratingScenery] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleMood = (mood: string) => {
    setSelectedMoods((prev) => {
      if (prev.includes(mood)) {
        return prev.length > 1 ? prev.filter((m) => m !== mood) : prev;
      }
      if (prev.length >= 4) return prev;
      return [...prev, mood];
    });
  };

  const handleSelectPreset = (key: string) => {
    const preset = SCENERY_PRESETS.find((p) => p.key === key);
    if (!preset) return;
    setSelectedPresetKey(preset.key);
    setSceneryUrl(preset.url);
    setSceneryCaption(preset.caption);
    setPreferSvg(false);
  };

  const handleComposeAIScenery = async () => {
    const lines = linesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setErrorMsg('दृश्य रचने से पहले कम से कम एक काव्य पंक्ति लिखें।');
      return;
    }

    setGeneratingScenery(true);
    setErrorMsg('');
    try {
      const result = await composePoemScenery({
        title: title.trim() || 'शीर्षकहीन कविता',
        form,
        moods: selectedMoods,
        lines,
        customDirection: customDirection.trim(),
      });
      setSelectedPresetKey(result.sceneryMood);
      setSceneryUrl(result.sceneryUrl);
      setSceneryCaption(result.sceneryCaption);
      setScenerySvg(result.scenerySvg);
      setPreferSvg(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'दृश्य रचना तैयार नहीं हो सकी। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setGeneratingScenery(false);
    }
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
          sceneryUrl,
          sceneryCaption,
          sceneryMood: selectedPresetKey,
          scenerySvg: preferSvg ? scenerySvg : undefined,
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
        sceneryUrl,
        sceneryCaption,
        sceneryMood: selectedPresetKey,
        scenerySvg: preferSvg ? scenerySvg : undefined,
        authorUid: user.uid,
        isPublic: true,
        critiqueCount: 0,
        createdAtMs: Date.now(),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'कविता प्रकाशित करने में त्रुटि हुई। कृपया पुनः प्रयास करें।'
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
          यहाँ अपनी मौलिक रचना या कोई प्रिय शास्त्रीय कविता साझा करें। शब्दसंध्या आपकी पंक्तियों के भाव के अनुरूप पृष्ठभूमि दृश्य की परिकल्पना करेगा।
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
        <div className="lg:col-span-7 space-y-5 bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                कविता का शीर्षक
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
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
              कविता की पंक्तियाँ (प्रत्येक पंक्ति नई लाइन में लिखें)
            </label>
            <textarea
              rows={9}
              value={linesText}
              onChange={(e) => setLinesText(e.target.value)}
              placeholder={'नीले अंबर के नीचे जब ठहरती है साँझ,\nतब शब्दों के दीप जलते हैं मौन आँगन में…'}
              className="w-full px-4 py-3 text-base font-prose-hi leading-relaxed bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          {errorMsg && <p className="text-sm font-ui-hi text-[#9A3412]">{errorMsg}</p>}

          <div className="pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={publishing}
              className="px-6 py-3 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors"
            >
              {publishing ? 'प्रकाशित हो रहा है…' : 'कविता प्रकाशित करें'}
            </button>
          </div>
        </div>

        {/* Right Column: Scenery Preview & AI Scene Composer */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display-hi text-xl text-[#1C1917]">पृष्ठभूमि दृश्य परिकल्पना</h2>
              {scenerySvg && (
                <button
                  type="button"
                  onClick={() => setPreferSvg((v) => !v)}
                  className="text-xs font-ui-hi text-[#9A3412] hover:underline"
                >
                  {preferSvg ? 'जल-रंग चित्र दिखाएँ' : 'AI स्याही-दृश्य दिखाएँ'}
                </button>
              )}
            </div>

            <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#DDD3C2] relative">
              <SceneryStage
                sceneryUrl={sceneryUrl}
                scenerySvg={scenerySvg}
                sceneryCaption={sceneryCaption}
                title={title || 'कविता का दृश्य'}
                variant="card"
                preferSvg={preferSvg}
                className="w-full h-full"
              />
              <div className="absolute bottom-3 left-3 right-3 text-[#FBF7F0] pointer-events-none">
                <p className="font-prose-hi text-sm leading-snug line-clamp-2">{sceneryCaption}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                दृश्य के लिए विशेष कल्पना (वैकल्पिक)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customDirection}
                  onChange={(e) => setCustomDirection(e.target.value)}
                  maxLength={160}
                  placeholder="जैसे: बारिश की शाम और पुराना रेल स्टेशन"
                  className="flex-1 px-3 py-2 text-xs font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
                />
                <button
                  type="button"
                  onClick={handleComposeAIScenery}
                  disabled={generatingScenery}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#292524] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{generatingScenery ? 'रच रहे हैं…' : 'कविता से दृश्य रचें'}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-2">
                या संपादकीय जल-रंग दृश्यों में से चुनें
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {SCENERY_PRESETS.map((preset) => {
                  const isCurrent = !preferSvg && selectedPresetKey === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleSelectPreset(preset.key)}
                      className={`text-left p-2.5 rounded-lg border text-xs font-ui-hi transition-colors flex items-center justify-between gap-2 ${
                        isCurrent
                          ? 'bg-[#EFE6D6] border-[#9A3412] text-[#1C1917]'
                          : 'bg-[#FBF7F0] border-[#DDD3C2] text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      <span className="truncate">{preset.label}</span>
                      {isCurrent && <Check className="w-3.5 h-3.5 text-[#9A3412] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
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
