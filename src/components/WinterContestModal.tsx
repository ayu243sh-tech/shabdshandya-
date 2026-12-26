import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Award,
  Calendar,
  CheckCircle2,
  Heart,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { ALL_FORMS, PoemForm } from '../types/poetry';
import {
  ContestEntry,
  submitContestEntry,
  subscribeToContestEntries,
  subscribeToUserContestVotes,
  toggleContestVote,
} from '../services/contestService';
import { ensureFirestoreConnection } from '../lib/firebase';
import { DEMO_CONTEST_ENTRIES, DemoContestEntry } from '../data/winterContestDemoEntries';
import contestHeroArt from '../assets/images/christmas_newyear_contest_hero_1797847074499.jpg';

const DEMO_VOTES_STORAGE_KEY = 'shabdsandhya_contest_demo_votes_v1';

type CombinedEntry = (ContestEntry & {
  city?: string;
  themeTag?: string;
  isDemoShowcase?: boolean;
}) | DemoContestEntry;

interface WinterContestModalProps {
  open: boolean;
  initialTab?: 'submit' | 'entries';
  user: User | null;
  defaultAuthorName?: string;
  onClose: () => void;
  onSignIn: () => void;
}

function getDaysRemaining(): number {
  const deadline = new Date('2027-01-10T23:59:59+05:30').getTime();
  const diff = deadline - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function loadDemoVotedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DEMO_VOTES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export const WinterContestModal: React.FC<WinterContestModalProps> = ({
  open,
  initialTab = 'entries',
  user,
  defaultAuthorName = '',
  onClose,
  onSignIn,
}) => {
  const [tab, setTab] = useState<'submit' | 'entries'>(initialTab);
  const [formFilter, setFormFilter] = useState<'सभी' | PoemForm>('सभी');
  const [liveEntries, setLiveEntries] = useState<ContestEntry[]>([]);
  const [liveVotedIds, setLiveVotedIds] = useState<Set<string>>(new Set());
  const [demoVotedIds, setDemoVotedIds] = useState<Set<string>>(() => loadDemoVotedIds());
  const [loadingEntries, setLoadingEntries] = useState<boolean>(true);

  const [title, setTitle] = useState<string>('');
  const [authorName, setAuthorName] = useState<string>(defaultAuthorName || user?.displayName || '');
  const [form, setForm] = useState<PoemForm>('ग़ज़ल');
  const [body, setBody] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [submittedOk, setSubmittedOk] = useState<boolean>(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setSubmitError('');
      setSubmittedOk(false);
      if (defaultAuthorName) setAuthorName(defaultAuthorName);
    }
  }, [open, initialTab, defaultAuthorName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let unsub: (() => void) | null = null;
    setLoadingEntries(true);
    void ensureFirestoreConnection().then((canReach) => {
      if (cancelled) return;
      if (!canReach) {
        setLiveEntries([]);
        setLoadingEntries(false);
        return;
      }
      unsub = subscribeToContestEntries(
        (list) => {
          setLiveEntries(list);
          setLoadingEntries(false);
        },
        () => {
          setLiveEntries([]);
          setLoadingEntries(false);
        }
      );
    });
    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !user) {
      setLiveVotedIds(new Set());
      return;
    }
    let cancelled = false;
    let unsub: (() => void) | null = null;
    void ensureFirestoreConnection().then((canReach) => {
      if (cancelled || !canReach) return;
      unsub = subscribeToUserContestVotes(user.uid, (set) => setLiveVotedIds(set));
    });
    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [open, user]);

  // Combine real Firestore submissions with the 23 UP contest entries & sort by votes
  const allEntries = useMemo<CombinedEntry[]>(() => {
    const decoratedDemo: CombinedEntry[] = DEMO_CONTEST_ENTRIES.map((d) => ({
      ...d,
      voteCount: d.voteCount + (demoVotedIds.has(d.id) ? 1 : 0),
    }));
    const merged: CombinedEntry[] = [...liveEntries, ...decoratedDemo];
    merged.sort((a, b) => b.voteCount - a.voteCount || b.createdAtMs - a.createdAtMs);
    return merged;
  }, [liveEntries, demoVotedIds]);

  const filteredEntries = useMemo(() => {
    if (formFilter === 'सभी') return allEntries;
    return allEntries.filter((e) => e.form === formFilter);
  }, [allEntries, formFilter]);

  if (!open) return null;

  const daysLeft = getDaysRemaining();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const lines = body
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (title.trim().length < 2) {
      setSubmitError('कृपया रचना का शीर्षक लिखें।');
      return;
    }
    if (lines.length < 2) {
      setSubmitError('कृपया कम से कम २ पंक्तियाँ लिखें।');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      await submitContestEntry(
        {
          title,
          authorName: authorName || user.displayName || 'कवि',
          form,
          lines,
        },
        user
      );
      setTitle('');
      setBody('');
      setSubmittedOk(true);
      setTab('entries');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'प्रविष्टि सहेजने में समस्या आई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (entry: CombinedEntry) => {
    if (entry.isDemoShowcase) {
      setDemoVotedIds((prev) => {
        const next = new Set(prev);
        if (next.has(entry.id)) {
          next.delete(entry.id);
        } else {
          next.add(entry.id);
        }
        try {
          localStorage.setItem(DEMO_VOTES_STORAGE_KEY, JSON.stringify(Array.from(next)));
        } catch {
          // ignore storage errors
        }
        return next;
      });
      return;
    }

    if (!user) {
      onSignIn();
      return;
    }
    if (votingId) return;
    setVotingId(entry.id);
    try {
      await toggleContestVote(entry, user, liveVotedIds.has(entry.id));
    } catch {
      // ignore transient vote failure
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="नववर्ष २०२७ काव्य-संध्या प्रतियोगिता"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0A1024]/78 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#FBF8F1] border border-[#C9A042]/65 rounded-2xl shadow-2xl overflow-hidden my-auto"
      >
        {/* Painted New Year Gala Header */}
        <div className="relative h-36 sm:h-44 overflow-hidden shrink-0">
          <img
            src={contestHeroArt}
            alt="नववर्ष २०२७ काव्य प्रतियोगिता"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0D142C]/94 via-[#121B36]/55 to-transparent"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="absolute top-3.5 right-3.5 p-2 rounded-full bg-[#0D142C]/80 hover:bg-[#121B36] text-[#FBF5E6] border border-[#C9A042]/50 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-[#FBF8F1]">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-ui-hi text-[#F0D58C] mb-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>नववर्ष २०२७ विशेष आयोजन · {daysLeft > 0 ? `${daysLeft} दिन शेष` : 'अंतिम चरण'}</span>
            </p>
            <h2 className="font-display-hi text-2xl sm:text-3xl leading-snug">
              नववर्ष काव्य-संध्या प्रतियोगिता २०२७
            </h2>
          </div>
        </div>

        {/* Contest Info Strip */}
        <div className="bg-[#121B36] text-[#F6ECD2] px-5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-ui-hi border-b border-[#C9A042]/45 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#E8C872]" aria-hidden="true" />
            <span>प्रविष्टि: 1 – 10 जनवरी 2027</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#E8C872]" aria-hidden="true" />
            <span>परिणाम: 11 जनवरी 2027 · शीर्ष ३ को काव्य-रत्न सम्मान</span>
          </span>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-[#DDD5C4] bg-[#F3EEE3] px-5 sm:px-6 pt-3 gap-6 text-sm font-ui-hi font-medium shrink-0">
          <button
            type="button"
            onClick={() => setTab('entries')}
            className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap ${
              tab === 'entries'
                ? 'border-[#A97B1E] text-[#121B36]'
                : 'border-transparent text-[#4B5162] hover:text-[#121B36]'
            }`}
          >
            सभी प्रतिभागियों की कविताएँ ({allEntries.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('submit')}
            className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap ${
              tab === 'submit'
                ? 'border-[#A97B1E] text-[#121B36]'
                : 'border-transparent text-[#4B5162] hover:text-[#121B36]'
            }`}
          >
            अपनी रचना भेजें
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {tab === 'submit' && (
            <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl mx-auto">
              <div className="p-4 rounded-xl bg-[#F3EEE3] border border-[#C9A042]/40 text-xs sm:text-sm font-ui-hi text-[#323746] leading-relaxed">
                <strong className="text-[#121B36]">विषय:</strong> “नया साल और नई उम्मीद”, “पुराने वर्ष की यादें”, “साल २०२७ के संकल्प”, या “शुभकामना गीत” — अपनी मौलिक कविता, ग़ज़ल, नज़्म, दोहा या गीत साझा करें।
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-ui-hi font-medium text-[#121B36] mb-1.5">
                    रचना का शीर्षक
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="उदा. जनवरी की पहली धूप"
                    maxLength={140}
                    className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#F5F0E6] border border-[#D4CBB8] rounded-lg focus:outline-none focus:border-[#121B36]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-ui-hi font-medium text-[#121B36] mb-1.5">
                    आपका नाम / उपनाम
                  </label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="अपना कवि-नाम लिखें"
                    maxLength={80}
                    className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#F5F0E6] border border-[#D4CBB8] rounded-lg focus:outline-none focus:border-[#121B36]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-ui-hi font-medium text-[#121B36] mb-1.5">
                  विधा चुनें
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_FORMS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setForm(f)}
                      className={`px-3.5 py-1.5 text-xs font-ui-hi rounded-lg border transition-colors ${
                        form === f
                          ? 'bg-[#121B36] text-[#FBF8F1] border-[#121B36]'
                          : 'bg-[#F5F0E6] text-[#4B5162] border-[#DDD5C4] hover:border-[#121B36]/50'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-ui-hi font-medium text-[#121B36] mb-1.5">
                  आपकी पंक्तियाँ (अधिकतम २४ पंक्तियाँ)
                </label>
                <textarea
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={'हर पंक्ति नई लाइन में लिखें…\nनए बरस की पहली सुबह सुनहरी धूप लाई है,\nहर टूटी उम्मीद ने फिर नई उड़ान पाई है।'}
                  className="w-full px-3.5 py-2.5 text-sm sm:text-base font-prose-hi leading-relaxed bg-[#F5F0E6] border border-[#D4CBB8] rounded-lg focus:outline-none focus:border-[#121B36] resize-y"
                />
              </div>

              {submitError && (
                <p className="text-xs font-ui-hi text-[#A97B1E] font-medium">{submitError}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-[11px] font-ui-hi text-[#70778A]">
                  प्रविष्टि सार्वजनिक रूप से प्रतियोगिता पटल पर प्रकाशित होगी।
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#121B36] hover:bg-[#1C2A52] text-[#FBF5E6] border border-[#C9A042]/50 text-sm font-ui-hi font-medium rounded-lg disabled:opacity-50 transition-colors"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{submitting ? 'भेजा जा रहा है…' : 'प्रतियोगिता में भेजें'}</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'entries' && (
            <div className="space-y-5">
              {submittedOk && (
                <div className="p-4 rounded-xl bg-[#EAEFF8] border border-[#121B36]/25 flex items-center gap-2.5 text-sm font-ui-hi text-[#121B36]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>बधाई हो! आपकी रचना प्रतियोगिता में सफलतापूर्वक शामिल हो गई है।</span>
                </div>
              )}

              {/* Compact Category Filter */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['सभी', ...ALL_FORMS] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFormFilter(f)}
                      className={`px-3 py-1 text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap ${
                        formFilter === f
                          ? 'bg-[#121B36] text-[#FBF8F1]'
                          : 'bg-[#F3EEE3] text-[#4B5162] hover:text-[#121B36]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <span className="text-xs font-ui-hi text-[#70778A] tabular-nums">
                  {loadingEntries ? 'अपडेट हो रहा है…' : `${filteredEntries.length} रचनाएँ प्रदर्शित`}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEntries.map((entry, idx) => {
                  const isVoted = entry.isDemoShowcase
                    ? demoVotedIds.has(entry.id)
                    : liveVotedIds.has(entry.id);
                  const isTopThree = formFilter === 'सभी' && idx < 3;

                  return (
                    <article
                      key={entry.id}
                      className={`p-5 rounded-xl border transition-colors flex flex-col justify-between gap-3.5 ${
                        isTopThree
                          ? 'bg-[#F8F1E1] border-[#C9A042]/80 shadow-[0_6px_18px_-12px_rgba(18,27,54,0.28)]'
                          : 'bg-[#F5F0E6] border-[#DDD5C4] hover:border-[#C9A042]/70'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-ui-hi text-[#A97B1E] font-medium">
                              #{idx + 1} · {entry.form}
                              {entry.themeTag ? ` · ${entry.themeTag}` : ''}
                            </p>
                            <h3 className="font-display-hi text-xl text-[#121B36] leading-snug mt-0.5">
                              {entry.title}
                            </h3>
                            <p className="font-ui-hi text-xs text-[#4B5162] mt-1 inline-flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-[#151821]">{entry.authorName}</span>
                              {entry.city && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-0.5 text-[#70778A]">
                                    <MapPin className="w-3 h-3" aria-hidden="true" />
                                    {entry.city}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={votingId === entry.id}
                            onClick={() => void handleVote(entry)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-ui-hi font-medium transition-colors shrink-0 ${
                              isVoted
                                ? 'bg-[#121B36] text-[#F0D58C] border-[#C9A042]'
                                : 'bg-[#FBF8F1] text-[#121B36] border-[#D4CBB8] hover:border-[#C9A042] hover:text-[#A97B1E]'
                            }`}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${isVoted ? 'fill-[#E8C872] text-[#E8C872]' : ''}`}
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">{entry.voteCount}</span>
                          </button>
                        </div>

                        <div className="font-prose-hi text-sm leading-[1.82] text-[#262A35] whitespace-pre-line border-l-2 border-[#C9A042]/70 pl-3.5">
                          {entry.lines.join('\n')}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#DDD5C4]/70 flex items-center justify-between text-[11px] font-ui-hi text-[#70778A]">
                        <span>{isVoted ? 'आपका वोट दर्ज हो गया' : 'पसंद आए तो वोट (दाद) दें'}</span>
                        <span className="tabular-nums text-[#A97B1E] font-medium">
                          {entry.voteCount} वोट
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

