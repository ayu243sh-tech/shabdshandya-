import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Award, Heart, PenLine, Share2, Sparkles, Trash2 } from 'lucide-react';
import {
  ALL_FORMS,
  MushairaEntry,
  MushairaVote,
  PoemForm,
} from '../types/poetry';
import { getActiveMushairaPrompt } from '../data/mushairaPrompts';
import { GROUP_COVER_IMAGES } from '../data/curatedGroups';
import {
  createNotification,
  deleteMushairaEntry,
  fetchMushairaEntries,
  fetchMushairaVotes,
  submitMushairaEntry,
  toggleMushairaVote,
} from '../services/mushairaAndNotificationsService';
import { transliteratePoemToDevanagari } from '../services/poetryService';
import { SceneryStage } from './SceneryStage';
import { ShareTarget } from './ShareModal';

interface WeeklyMushairaTabProps {
  user: User | null;
  displayName: string;
  onSignIn: () => void;
  onOpenPoetProfile: (uid: string, fallbackName?: string) => void;
  onOpenShareTarget: (target: ShareTarget) => void;
}

export const WeeklyMushairaTab: React.FC<WeeklyMushairaTabProps> = ({
  user,
  displayName,
  onSignIn,
  onOpenPoetProfile,
  onOpenShareTarget,
}) => {
  const prompt = useMemo(() => getActiveMushairaPrompt(), []);
  const [entries, setEntries] = useState<MushairaEntry[]>([]);
  const [votes, setVotes] = useState<MushairaVote[]>([]);
  const [loading, setLoading] = useState(true);

  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [form, setForm] = useState<PoemForm>(prompt.suggestedForms[0] || 'ग़ज़ल');
  const [linesText, setLinesText] = useState('');
  const [sceneryUrl, setSceneryUrl] = useState(prompt.coverImageUrl);
  const [submitting, setSubmitting] = useState(false);
  const [transliterating, setTransliterating] = useState(false);
  const [formError, setFormError] = useState('');

  const loadMushairaData = async () => {
    setLoading(true);
    try {
      const [fetchedEntries, fetchedVotes] = await Promise.all([
        fetchMushairaEntries(prompt.weekKey).catch(() => [] as MushairaEntry[]),
        fetchMushairaVotes(prompt.weekKey).catch(() => [] as MushairaVote[]),
      ]);
      setEntries(fetchedEntries);
      setVotes(fetchedVotes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMushairaData();
  }, [prompt.weekKey]);

  const votedEntryIds = useMemo(() => {
    const set = new Set<string>();
    if (!user) return set;
    for (const v of votes) {
      if (v.userUid === user.uid) set.add(v.entryId);
    }
    return set;
  }, [votes, user]);

  const handleTransliterate = async () => {
    if (!title.trim() && !linesText.trim()) return;
    setTransliterating(true);
    setFormError('');
    try {
      const rawLines = linesText.split('\n');
      const converted = await transliteratePoemToDevanagari({ title, lines: rawLines });
      if (converted.titleHindi) setTitle(converted.titleHindi);
      if (converted.linesHindi.length > 0) setLinesText(converted.linesHindi.join('\n'));
    } catch {
      setFormError('देवनागरी रूपांतरण में समस्या आई।');
    } finally {
      setTransliterating(false);
    }
  };

  const handleSubmitEntry = async (e: React.FormEvent) => {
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
      setFormError('कृपया अपनी रचना का शीर्षक लिखें।');
      return;
    }
    if (cleanLines.length < 1) {
      setFormError('कृपया कम से कम १ पंक्ति लिखें।');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const created = await submitMushairaEntry(
        {
          weekKey: prompt.weekKey,
          title: title.trim(),
          lines: cleanLines,
          form,
          sceneryUrl,
          authorName: displayName,
        },
        user
      );
      setEntries((prev) => [created, ...prev]);
      setTitle('');
      setLinesText('');
      setShowComposer(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'प्रविष्टि सहेजने में त्रुटि हुई।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (entry: MushairaEntry) => {
    if (!user) {
      onSignIn();
      return;
    }
    const currentlyVoted = votedEntryIds.has(entry.id);
    const voteId = `${entry.id}__${user.uid}`;

    // Optimistic update
    setVotes((prev) =>
      currentlyVoted
        ? prev.filter((v) => v.id !== voteId)
        : [
            ...prev,
            {
              id: voteId,
              entryId: entry.id,
              weekKey: entry.weekKey,
              userUid: user.uid,
              isPublic: true,
            },
          ]
    );
    setEntries((prev) =>
      prev.map((e) =>
        e.id === entry.id
          ? { ...e, voteCount: Math.max(0, e.voteCount + (currentlyVoted ? -1 : 1)) }
          : e
      )
    );

    try {
      const nowVoted = await toggleMushairaVote(entry, user, currentlyVoted);
      if (nowVoted && !currentlyVoted) {
        void createNotification({
          recipientUid: entry.authorUid,
          sender: user,
          senderName: displayName,
          type: 'mushaira_vote',
          targetType: 'mushaira',
          targetId: entry.id,
          targetTitle: entry.title,
          message: 'ने साप्ताहिक मुशायरे में आपकी रचना को वाह कहा।',
        });
      }
    } catch {
      void loadMushairaData();
    }
  };

  const handleDelete = async (entryId: string) => {
    await deleteMushairaEntry(entryId);
    setEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  const sceneryChoices = useMemo(
    () => [
      { url: prompt.coverImageUrl, label: 'सप्ताह का प्रमुख दृश्य' },
      ...GROUP_COVER_IMAGES.slice(0, 3),
    ],
    [prompt.coverImageUrl]
  );

  return (
    <div className="space-y-8">
      {/* Editorial Weekly Theme Banner */}
      <section className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-video lg:aspect-auto min-h-[220px]">
          <SceneryStage
            sceneryUrl={prompt.coverImageUrl}
            sceneryCaption={prompt.title}
            title={prompt.title}
            variant="card"
            className="w-full h-full"
          />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#9A3412]">
              <span>साप्ताहिक मुशायरा प्रतियोगिता</span>
              <span aria-hidden="true" className="text-[#78716C]">·</span>
              <span className="text-[#78716C]">{prompt.suggestedForms.join(' / ')}</span>
              <span aria-hidden="true" className="text-[#78716C]">·</span>
              <span className="text-[#78716C] tabular-nums">{entries.length} प्रविष्टियाँ</span>
            </div>

            <h2 className="font-display-hi text-3xl text-[#1C1917] leading-snug">
              विषय: {prompt.title}
            </h2>

            <p className="font-prose-hi text-lg text-[#9A3412] italic">
              {prompt.misra}
            </p>

            <p className="font-ui-hi text-sm text-[#57534E] leading-relaxed">
              {prompt.guidance}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#DDD3C2]">
            <button
              type="button"
              onClick={() => setShowComposer((v) => !v)}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors"
            >
              <PenLine className="w-4 h-4" aria-hidden="true" />
              <span>{showComposer ? 'लेखन पैनल बंद करें' : 'मुशायरे में रचना प्रस्तुत करें'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Inline Entry Composer */}
      {showComposer && (
        <form
          onSubmit={handleSubmitEntry}
          className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-5 max-w-3xl mx-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD3C2] pb-3">
            <h3 className="font-display-hi text-2xl text-[#1C1917]">
              मुशायरा प्रस्तुति — “{prompt.title}”
            </h3>
            <button
              type="button"
              disabled={transliterating}
              onClick={() => void handleTransliterate()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-ui-hi font-medium bg-[#FBF7F0] border border-[#DDD3C2] text-[#1C1917] rounded-lg hover:border-[#9A3412] hover:text-[#9A3412] disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
              <span>{transliterating ? 'लिप्यंतरण जारी…' : 'हिंदी फ़ॉन्ट में बदलें'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                रचना का शीर्षक
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={140}
                placeholder="जैसे: संध्या के झरोखे से एक ख़त"
                className="w-full px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </div>
            <div>
              <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                काव्य विधा
              </label>
              <select
                value={form}
                onChange={(e) => setForm(e.target.value as PoemForm)}
                className="w-full px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              >
                {ALL_FORMS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
              आपकी पंक्तियाँ (अधिकतम २४ पंक्तियाँ)
            </label>
            <textarea
              rows={5}
              value={linesText}
              onChange={(e) => setLinesText(e.target.value)}
              placeholder="विषय पर आधारित अपना कलाम, शेर या कविता यहाँ लिखें…"
              className="w-full px-3.5 py-2.5 text-base font-prose-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] leading-relaxed"
            />
          </div>

          <div>
            <p className="text-xs font-ui-hi text-[#57534E] mb-2">दृश्य पृष्ठभूमि चुनें</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {sceneryChoices.map((choice) => (
                <button
                  key={choice.url}
                  type="button"
                  onClick={() => setSceneryUrl(choice.url)}
                  className={`rounded-lg overflow-hidden border text-left transition-all ${
                    sceneryUrl === choice.url
                      ? 'border-[#9A3412] ring-2 ring-[#9A3412]'
                      : 'border-[#DDD3C2] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="aspect-video w-full overflow-hidden">
                    <img src={choice.url} alt={choice.label} className="w-full h-full object-cover" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {formError && <p className="text-xs font-ui-hi text-[#9A3412]">{formError}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 min-h-[44px] text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50"
            >
              {user
                ? submitting
                  ? 'मुशायरे में जोड़ा जा रहा है…'
                  : 'मुशायरे में प्रस्तुत करें'
                : 'प्रस्तुत करने के लिए प्रवेश करें'}
            </button>
          </div>
        </form>
      )}

      {/* Entries Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm font-ui-hi text-[#78716C]">
          मुशायरे की प्रविष्टियाँ सहेजी जा रही हैं…
        </div>
      ) : entries.length === 0 ? (
        <div className="py-14 text-center bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl space-y-2">
          <p className="font-display-hi text-2xl text-[#1C1917]">
            इस सप्ताह की महफ़िल अभी प्रतीक्षा में है
          </p>
          <p className="font-prose-hi text-base text-[#57534E]">
            “{prompt.title}” पर अपनी पहली रचना प्रस्तुत कर साप्ताहिक मुशायरे का आरंभ करें।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {entries.map((entry, idx) => {
            const isVoted = votedEntryIds.has(entry.id);
            const isLeader = idx === 0 && entry.voteCount > 0;
            return (
              <article
                key={entry.id}
                className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/7] w-full overflow-hidden">
                    <SceneryStage
                      sceneryUrl={entry.sceneryUrl || prompt.coverImageUrl}
                      sceneryCaption={entry.title}
                      title={entry.title}
                      variant="card"
                      className="w-full h-full"
                    />
                  </div>

                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs font-ui-hi">
                      <div className="flex items-center gap-2 text-[#78716C]">
                        <span className="text-[#9A3412] font-medium">{entry.form}</span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onOpenPoetProfile(entry.authorUid, entry.authorName)}
                          className="text-[#1C1917] font-medium hover:text-[#9A3412]"
                        >
                          {entry.authorName}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {isLeader && (
                          <span className="inline-flex items-center gap-1 text-[#9A3412] font-medium">
                            <Award className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>शीर्ष सराहना</span>
                          </span>
                        )}
                        {user?.uid === entry.authorUid && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(entry.id)}
                            title="प्रविष्टि हटाएँ"
                            className="text-[#78716C] hover:text-[#9A3412] p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="font-display-hi text-2xl text-[#1C1917] leading-snug">
                      {entry.title}
                    </h3>

                    <div className="font-prose-hi text-base text-[#292524] leading-[1.85] whitespace-pre-line">
                      {entry.lines.join('\n')}
                    </div>
                  </div>
                </div>

                <div className="px-6 py-3.5 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                  <button
                    type="button"
                    onClick={() => void handleVote(entry)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border transition-colors ${
                      isVoted
                        ? 'bg-[#9A3412] text-[#FBF7F0] border-[#9A3412]'
                        : 'bg-[#FBF7F0] text-[#1C1917] border-[#DDD3C2] hover:border-[#9A3412]'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${isVoted ? 'fill-[#FBF7F0]' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">
                      वाह / मत दें {entry.voteCount > 0 ? `(${entry.voteCount})` : ''}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenShareTarget({
                        type: 'poem',
                        id: entry.id,
                        title: entry.title,
                        author: entry.authorName,
                        excerpt: entry.lines.slice(0, 2).join(' / '),
                        imageUrl: entry.sceneryUrl || prompt.coverImageUrl,
                        lines: entry.lines,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-[#57534E] hover:text-[#9A3412]"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>पोस्टर बनाएँ</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
