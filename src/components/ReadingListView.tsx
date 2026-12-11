import React, { useMemo, useState } from 'react';
import { Bookmark, RefreshCw, ArrowRight } from 'lucide-react';
import {
  ALL_FORMS,
  ALL_MOODS,
  CuratedRecommendation,
  Poem,
  PoemForm,
} from '../types/poetry';
import { fetchPersonalizedMatches } from '../services/poetryService';
import { SceneryStage } from './SceneryStage';

interface ReadingListViewProps {
  poems: Poem[];
  preferredMoods: string[];
  preferredForms: PoemForm[];
  savedPoemIds: string[];
  onUpdatePreferences: (moods: string[], forms: PoemForm[]) => void;
  onToggleSave: (poemId: string) => void;
  onOpenPoem: (poem: Poem) => void;
}

export const ReadingListView: React.FC<ReadingListViewProps> = ({
  poems,
  preferredMoods,
  preferredForms,
  savedPoemIds,
  onUpdatePreferences,
  onToggleSave,
  onOpenPoem,
}) => {
  const [aiMatches, setAiMatches] = useState<CuratedRecommendation[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [matchError, setMatchError] = useState('');

  const toggleMood = (mood: string) => {
    const next = preferredMoods.includes(mood)
      ? preferredMoods.filter((m) => m !== mood)
      : [...preferredMoods, mood].slice(0, 8);
    setAiMatches([]);
    onUpdatePreferences(next, preferredForms);
  };

  const toggleForm = (form: PoemForm) => {
    const next = preferredForms.includes(form)
      ? preferredForms.filter((f) => f !== form)
      : [...preferredForms, form].slice(0, 6);
    setAiMatches([]);
    onUpdatePreferences(preferredMoods, next);
  };

  // Deterministic affinity score as immediate baseline + AI rationale overlay
  const affinityPoems = useMemo(() => {
    return poems
      .map((p) => {
        let score = 0;
        for (const m of p.moods) {
          if (preferredMoods.includes(m)) score += 2;
        }
        if (preferredForms.includes(p.form)) score += 2;
        return { poem: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [poems, preferredMoods, preferredForms]);

  const savedPoems = useMemo(
    () => poems.filter((p) => savedPoemIds.includes(p.id)),
    [poems, savedPoemIds]
  );

  const handleCurateWithAI = async () => {
    setLoadingMatches(true);
    setMatchError('');
    try {
      const recs = await fetchPersonalizedMatches(preferredMoods, preferredForms, poems);
      setAiMatches(recs);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'सूची सँवारने में त्रुटि हुई।');
    } finally {
      setLoadingMatches(false);
    }
  };

  const displayRecommended = useMemo(() => {
    if (aiMatches.length > 0) {
      return aiMatches
        .map((rec) => {
          const found = poems.find((p) => p.id === rec.poemId);
          return found ? { poem: found, reason: rec.reason } : null;
        })
        .filter((x): x is { poem: Poem; reason: string } => x !== null);
    }
    return affinityPoems.map(({ poem }) => ({
      poem,
      reason: `आपकी रुचि (${poem.moods.join(', ')} · ${poem.form}) से सहज मेल खाती हुई रचना।`,
    }));
  }, [aiMatches, affinityPoems, poems]);

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10 space-y-12">
      <header className="pb-6 border-b border-[#DDD3C2]">
        <p className="text-xs font-ui-hi text-[#9A3412] mb-2">व्यक्तिगत पठन सूची</p>
        <h1 className="font-display-hi text-3xl sm:text-4xl text-[#1C1917] text-balance">
          आपके मन और काव्य-रुचि के अनुरूप संकलन
        </h1>
        <p className="text-sm font-ui-hi text-[#57534E] mt-2 max-w-2xl leading-relaxed">
          अपना वर्तमान मनोभाव (रस) और प्रिय काव्य विधा चुनें। शब्दसंध्या आपकी पसंद के अनुसार श्रेष्ठ कविताएँ सँवारेगा।
        </p>
      </header>

      {/* Mood & Style Preference Selector */}
      <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-xs font-ui-hi text-[#57534E] mb-3">पसंदीदा रस और मनोभाव</h2>
            <div className="flex flex-wrap gap-2">
              {ALL_MOODS.map((mood) => {
                const active = preferredMoods.includes(mood);
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => toggleMood(mood)}
                    className={`px-3.5 py-1.5 text-xs font-ui-hi rounded-md border transition-colors whitespace-nowrap ${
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
            <h2 className="text-xs font-ui-hi text-[#57534E] mb-3">प्रिय लेखन व काव्य शैली</h2>
            <div className="flex flex-wrap gap-2">
              {ALL_FORMS.map((form) => {
                const active = preferredForms.includes(form);
                return (
                  <button
                    key={form}
                    type="button"
                    onClick={() => toggleForm(form)}
                    className={`px-3.5 py-1.5 text-xs font-ui-hi rounded-md border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1917] text-[#FBF7F0] border-[#1C1917]'
                        : 'bg-[#FBF7F0] text-[#57534E] border-[#DDD3C2] hover:text-[#1C1917]'
                    }`}
                  >
                    {form}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#DDD3C2] flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-ui-hi text-[#78716C]">
            चयनित रुचियाँ आपकी प्रोफ़ाइल में स्वतः सहेजी जाती हैं।
          </p>
          <button
            type="button"
            onClick={handleCurateWithAI}
            disabled={loadingMatches}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingMatches ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{loadingMatches ? 'अनुशंसा सँवारी जा रही है…' : 'अनुशंसित सूची सँवारें'}</span>
          </button>
        </div>
        {matchError && <p className="text-xs font-ui-hi text-[#9A3412]">{matchError}</p>}
      </div>

      {/* Personalized Recommendations */}
      <div>
        <h2 className="font-display-hi text-2xl text-[#1C1917] mb-5">आज के लिए अनुशंसित रचनाएँ</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayRecommended.map(({ poem, reason }) => (
            <article
              key={poem.id}
              className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden flex flex-col sm:flex-row"
            >
              <button
                type="button"
                onClick={() => onOpenPoem(poem)}
                className="sm:w-44 h-44 sm:h-auto shrink-0 overflow-hidden"
              >
                <SceneryStage
                  sceneryUrl={poem.sceneryUrl}
                  scenerySvg={poem.scenerySvg}
                  preferSvg={Boolean(poem.scenerySvg)}
                  sceneryCaption={poem.sceneryCaption}
                  title={poem.title}
                  variant="card"
                  className="w-full h-full"
                />
              </button>

              <div className="p-5 flex flex-col justify-between flex-1">
                <div>
                  <div className="flex items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-1.5">
                    <span>{poem.poetName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{poem.form}</span>
                  </div>
                  <h3 className="font-display-hi text-xl text-[#1C1917] leading-snug">
                    {poem.title}
                  </h3>
                  <p className="text-xs font-ui-hi text-[#57534E] mt-2 leading-relaxed">{reason}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#DDD3C2] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onOpenPoem(poem)}
                    className="inline-flex items-center gap-1.5 text-xs font-ui-hi font-medium text-[#9A3412] hover:underline"
                  >
                    <span>कविता पढ़ें</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(poem.id)}
                    className="text-xs font-ui-hi text-[#57534E] hover:text-[#1C1917]"
                  >
                    {savedPoemIds.includes(poem.id) ? 'सहेजी गई' : 'सहेजें'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Saved Reading List */}
      <div className="pt-4 border-t border-[#DDD3C2]">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display-hi text-2xl text-[#1C1917]">सहेजी गई कविताएँ</h2>
          <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
            कुल {savedPoems.length} रचनाएँ
          </span>
        </div>

        {savedPoems.length === 0 ? (
          <div className="py-12 px-6 text-center bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl">
            <Bookmark className="w-6 h-6 mx-auto mb-3 text-[#9A3412] opacity-75" aria-hidden="true" />
            <p className="text-sm font-ui-hi text-[#57534E]">
              आपने अभी तक कोई कविता पठन सूची में नहीं सहेजी है। किसी भी कविता के पठन पृष्ठ से “पठन सूची में सहेजें” चुनें।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedPoems.map((poem) => (
              <div
                key={poem.id}
                className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-2">
                    <span>{poem.form}</span>
                    <span aria-hidden="true">·</span>
                    <span>{poem.era}</span>
                  </div>
                  <h3 className="font-display-hi text-xl text-[#1C1917] mb-1">{poem.title}</h3>
                  <p className="text-sm font-prose-hi text-[#9A3412] mb-3">{poem.poetName}</p>
                  <p className="font-prose-hi text-sm text-[#57534E] line-clamp-2 leading-relaxed">
                    {poem.lines.slice(0, 2).join(' / ')}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                  <button
                    type="button"
                    onClick={() => onOpenPoem(poem)}
                    className="text-[#9A3412] font-medium hover:underline"
                  >
                    पठन मंच खोलें
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(poem.id)}
                    className="text-[#78716C] hover:text-[#1C1917]"
                  >
                    सूची से हटाएँ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
