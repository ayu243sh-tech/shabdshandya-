import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowLeft, Plus, Trash2, Wand2, Loader2 } from 'lucide-react';
import {
  ALL_MOODS,
  ALL_STORY_GENRES,
  HindiStory,
  SceneryOption,
  StoryGenre,
  StoryScene,
  StoryStatus,
} from '../types/poetry';
import { SCENERY_PRESETS } from '../data/curatedPoems';
import { composePoemScenery, publishNewStory } from '../services/poetryService';
import { formatReadableAppError } from '../services/localLiteraryFallback';
import { SceneryStage } from './SceneryStage';

interface ComposeStoryViewProps {
  user: User | null;
  onSignIn: () => void;
  onBack: () => void;
  onPublished: (story: HindiStory) => void;
}

export const ComposeStoryView: React.FC<ComposeStoryViewProps> = ({
  user,
  onSignIn,
  onBack,
  onPublished,
}) => {
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState(user?.displayName || '');
  const [genre, setGenre] = useState<StoryGenre>('प्रेम कथा');
  const [statusText, setStatusText] = useState<StoryStatus>('पूर्ण कथा');
  const [summary, setSummary] = useState('');
  const [moods, setMoods] = useState<string[]>(['विरह', 'शांत']);

  const [scenes, setScenes] = useState<StoryScene[]>([
    {
      sceneNumber: 1,
      sceneTitle: 'पहला दृश्य',
      sceneSetting: 'दृश्य १ · आरंभिक वातावरण',
      sceneImageUrl: SCENERY_PRESETS[0].url,
      narrative: '',
    },
  ]);

  const [composingSceneIdx, setComposingSceneIdx] = useState<number | null>(null);
  const [sceneErrors, setSceneErrors] = useState<Record<number, string>>({});
  const [sceneOptionsByIdx, setSceneOptionsByIdx] = useState<Record<number, SceneryOption[]>>({});
  const [seenKeysByIdx, setSeenKeysByIdx] = useState<Record<number, string[]>>({});
  const [cycleByIdx, setCycleByIdx] = useState<Record<number, number>>({});
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName);
    }
  }, [user?.displayName, authorName]);

  const toggleMood = (m: string) => {
    setMoods((prev) => {
      if (prev.includes(m)) return prev.length > 1 ? prev.filter((x) => x !== m) : prev;
      if (prev.length >= 4) return prev;
      return [...prev, m];
    });
  };

  const addScene = () => {
    if (scenes.length >= 8) return;
    const nextNum = scenes.length + 1;
    const preset = SCENERY_PRESETS[(nextNum - 1) % SCENERY_PRESETS.length];
    setScenes((prev) => [
      ...prev,
      {
        sceneNumber: nextNum,
        sceneTitle: `दृश्य ${nextNum}`,
        sceneSetting: `दृश्य ${nextNum} · कहानी का नया मोड़`,
        sceneImageUrl: preset.url,
        narrative: '',
      },
    ]);
  };

  const removeScene = (idx: number) => {
    if (scenes.length <= 1) return;
    setScenes((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((sc, i) => ({ ...sc, sceneNumber: i + 1 }))
    );
  };

  const updateScene = (idx: number, patch: Partial<StoryScene>) => {
    setScenes((prev) => prev.map((sc, i) => (i === idx ? { ...sc, ...patch } : sc)));
  };

  const handleComposeSceneArt = async (idx: number) => {
    const sc = scenes[idx];
    const lines = sc.narrative
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 12);
    if (lines.length === 0 && sc.sceneSetting.trim()) {
      lines.push(sc.sceneSetting.trim());
    }
    if (lines.length === 0 && sc.sceneTitle.trim()) {
      lines.push(sc.sceneTitle.trim());
    }

    if (lines.length === 0) {
      setSceneErrors((prev) => ({
        ...prev,
        [idx]: 'चित्र चुनने के लिए कृपया इस दृश्य की कहानी या वातावरण लिखें।',
      }));
      return;
    }

    setComposingSceneIdx(idx);
    setSceneErrors((prev) => ({ ...prev, [idx]: '' }));
    setErrorMsg('');
    try {
      const currentSeen = seenKeysByIdx[idx] || [];
      const currentCycle = cycleByIdx[idx] || 0;
      const result = await composePoemScenery({
        title: `${title || 'कहानी'} — ${sc.sceneTitle}`,
        form: 'नज़्म',
        moods,
        lines,
        excludeKeys: currentSeen,
        variationSeed: currentCycle,
      });
      const opts = Array.isArray(result.options) ? result.options.slice(0, 4) : [];
      const newKeys = opts.map((o) => o.key);
      setSceneOptionsByIdx((prev) => ({ ...prev, [idx]: opts }));
      setCycleByIdx((prev) => ({ ...prev, [idx]: currentCycle + 1 }));
      setSeenKeysByIdx((prev) => {
        const merged = Array.from(new Set([...(prev[idx] || []), ...newKeys]));
        return { ...prev, [idx]: merged.length >= 24 ? newKeys : merged };
      });
      updateScene(idx, {
        sceneImageUrl: result.sceneryUrl,
        sceneSetting: result.sceneryCaption,
      });
    } catch (err) {
      setSceneErrors((prev) => ({
        ...prev,
        [idx]: formatReadableAppError(err, 'दृश्य चित्र तैयार नहीं हो सका।'),
      }));
    } finally {
      setComposingSceneIdx(null);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (!title.trim() || !summary.trim()) {
      setErrorMsg('कृपया कहानी का शीर्षक और संक्षिप्त परिचय लिखें।');
      return;
    }
    const validScenes = scenes.filter((s) => s.narrative.trim().length > 0);
    if (validScenes.length === 0) {
      setErrorMsg('कृपया कम से कम एक दृश्य में कहानी लिखें।');
      return;
    }

    setPublishing(true);
    setErrorMsg('');
    try {
      const finalAuthor = authorName.trim() || user.displayName || 'कथाकार';
      const normalizedScenes = validScenes.map((s, i) => ({
        ...s,
        sceneNumber: i + 1,
      }));
      const newId = await publishNewStory(
        {
          title: title.trim(),
          authorName: finalAuthor,
          genre,
          statusText,
          summary: summary.trim(),
          moods,
          scenes: normalizedScenes,
        },
        user.uid
      );

      onPublished({
        id: newId,
        title: title.trim(),
        authorName: finalAuthor,
        genre,
        statusText,
        summary: summary.trim(),
        coverImageUrl: normalizedScenes[0].sceneImageUrl,
        moods,
        scenes: normalizedScenes,
        authorUid: user.uid,
        isPublic: true,
        createdAtMs: Date.now(),
      });
    } catch (err) {
      setErrorMsg(formatReadableAppError(err, 'कहानी प्रकाशित करने में त्रुटि हुई।'));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <section className="max-w-[1160px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F5EFE4] hover:bg-[#EFE6D6] text-[#1C1917] border border-[#DDD3C2] text-sm font-ui-hi font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>कथा संग्रह पर लौटें</span>
        </button>
      </div>

      <header className="pb-6 border-b border-[#DDD3C2]">
        <p className="text-xs font-ui-hi text-[#9A3412] mb-1">सचित्र कथा लेखन</p>
        <h1 className="font-display-hi text-3xl sm:text-4xl text-[#1C1917]">
          दृश्यों के साथ अपनी हिंदी कहानी लिखें
        </h1>
      </header>

      {!user && (
        <div className="p-6 rounded-xl bg-[#EFE6D6] border border-[#DDD3C2] flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-ui-hi text-[#1C1917]">
            अपनी चित्रित कहानी प्रकाशित करने के लिए कृपया Google खाते से प्रवेश करें।
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-5 py-2 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12]"
          >
            प्रवेश करें
          </button>
        </div>
      )}

      <form onSubmit={handlePublish} className="space-y-8">
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">कहानी का शीर्षक</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={140}
                placeholder="जैसे: ढाई अक्षर प्यार के"
                className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">लेखक का नाम</label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                maxLength={100}
                placeholder={user?.displayName || 'आपका नाम'}
                className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">कथा विधा</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as StoryGenre)}
                className="w-full px-3 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              >
                {ALL_STORY_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">स्थिति</label>
              <select
                value={statusText}
                onChange={(e) => setStatusText(e.target.value as StoryStatus)}
                className="w-full px-3 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              >
                <option value="पूर्ण कथा">पूर्ण कथा</option>
                <option value="क्रमशः (जारी है…)">क्रमशः (जारी है…)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">संक्षिप्त परिचय</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={400}
              placeholder="कहानी के मूल विषय का संक्षिप्त परिचय…"
              className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          <div>
            <label className="block text-xs font-ui-hi text-[#57534E] mb-2">भाव / मूड</label>
            <div className="flex flex-wrap gap-2">
              {ALL_MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMood(m)}
                  className={`px-3 py-1 text-xs font-ui-hi rounded-md border ${
                    moods.includes(m)
                      ? 'bg-[#9A3412] text-[#FBF7F0] border-[#9A3412]'
                      : 'bg-[#FBF7F0] text-[#57534E] border-[#DDD3C2]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scenes List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display-hi text-2xl text-[#1C1917]">कहानी के दृश्य और भाग</h2>
            {scenes.length < 8 && (
              <button
                type="button"
                onClick={addScene}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#292524]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>नया दृश्य जोड़ें</span>
              </button>
            )}
          </div>

          {scenes.map((sc, idx) => (
            <div
              key={idx}
              className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-ui-hi font-semibold text-[#9A3412]">
                    दृश्य {idx + 1}
                  </span>
                  {scenes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeScene(idx)}
                      className="text-xs font-ui-hi text-[#78716C] hover:text-[#9A3412] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>दृश्य हटाएँ</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={sc.sceneTitle}
                    onChange={(e) => updateScene(idx, { sceneTitle: e.target.value })}
                    maxLength={140}
                    placeholder="दृश्य का शीर्षक"
                    className="px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                  <input
                    type="text"
                    value={sc.sceneSetting}
                    onChange={(e) => updateScene(idx, { sceneSetting: e.target.value })}
                    maxLength={180}
                    placeholder="स्थान और समय (जैसे: स्कूल का बरामदा)"
                    className="px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                <textarea
                  rows={6}
                  value={sc.narrative}
                  onChange={(e) => updateScene(idx, { narrative: e.target.value })}
                  maxLength={3000}
                  placeholder="इस दृश्य की कहानी लिखें…"
                  className="w-full px-4 py-3 text-base font-prose-hi leading-relaxed bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
                />
              </div>

              <div className="lg:col-span-5 space-y-3">
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#DDD3C2]">
                  <SceneryStage
                    sceneryUrl={sc.sceneImageUrl}
                    sceneryCaption={sc.sceneSetting}
                    title={sc.sceneTitle}
                    variant="preview"
                    className="w-full h-full"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void handleComposeSceneArt(idx)}
                    disabled={composingSceneIdx === idx}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-md hover:bg-[#9A3412] disabled:opacity-50 whitespace-nowrap transition-colors"
                  >
                    {composingSceneIdx === idx ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{composingSceneIdx === idx ? 'विश्लेषण जारी…' : 'AI से ४ दृश्य विकल्प सुझाएँ'}</span>
                  </button>
                </div>

                {sceneOptionsByIdx[idx] && sceneOptionsByIdx[idx].length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {sceneOptionsByIdx[idx].map((opt) => {
                      const active = sc.sceneImageUrl === opt.sceneryUrl;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            updateScene(idx, {
                              sceneImageUrl: opt.sceneryUrl,
                              sceneSetting: opt.sceneryCaption,
                            })
                          }
                          className={`text-left rounded-lg overflow-hidden border ${
                            active
                              ? 'border-[#9A3412] ring-1 ring-[#9A3412] bg-[#EFE6D6]'
                              : 'border-[#DDD3C2] bg-[#FBF7F0]'
                          }`}
                        >
                          <div className="aspect-video w-full overflow-hidden">
                            <SceneryStage
                              sceneryUrl={opt.sceneryUrl}
                              sceneryCaption={opt.sceneryCaption}
                              title={opt.title}
                              variant="card"
                              className="w-full h-full"
                            />
                          </div>
                          <p className="p-1.5 text-[11px] font-ui-hi text-[#1C1917] line-clamp-1">
                            {opt.title}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {sceneErrors[idx] && (
                  <p className="text-xs font-ui-hi text-[#9A3412]">{sceneErrors[idx]}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {errorMsg && <p className="text-sm font-ui-hi text-[#9A3412]">{errorMsg}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={publishing}
            className="px-6 py-3 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors"
          >
            {publishing ? 'प्रकाशित हो रहा है…' : 'चित्रित कहानी प्रकाशित करें'}
          </button>
        </div>
      </form>
    </section>
  );
};
