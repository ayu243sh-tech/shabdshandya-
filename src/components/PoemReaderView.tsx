import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Maximize2,
  Minimize2,
  MessageSquare,
  BookOpen,
  Image as ImageIcon,
  Trash2,
  Send,
  RefreshCw,
  Wand2,
  Loader2,
  Heart,
  Share2,
} from 'lucide-react';
import {
  CRITIQUE_ASPECTS,
  Critique,
  CritiqueAspect,
  Poem,
  PoeticAnalysis,
  SceneryOption,
} from '../types/poetry';
import {
  addVerseCritique,
  analyzePoemWithAI,
  composePoemScenery,
  deleteVerseCritique,
  subscribeToCritiques,
} from '../services/poetryService';
import { ensureFirestoreConnection } from '../lib/firebase';
import { usePoemRoomPresence } from '../hooks/usePoemRoomPresence';
import { useVoiceRecitation } from '../hooks/useVoiceRecitation';
import { SceneryStage } from './SceneryStage';
import { VoiceRecitationBar } from './VoiceRecitationBar';
import { formatCommentTime, getSeededCommentsForPoem } from '../data/indianPoemComments';

interface PoemReaderViewProps {
  poem: Poem;
  user: User | null;
  isSaved: boolean;
  isLiked?: boolean;
  likeCount?: number;
  onToggleSave: (poemId: string) => void;
  onToggleLike?: (poemId: string) => void;
  onSharePoem?: (poem: Poem) => void;
  onOpenPoetProfile?: (uid: string, fallbackName?: string) => void;
  onBack: () => void;
  onSignIn: () => void;
}

type StudioTab = 'critique' | 'analysis' | 'scenery';

export const PoemReaderView: React.FC<PoemReaderViewProps> = ({
  poem,
  user,
  isSaved,
  isLiked = false,
  likeCount = 0,
  onToggleSave,
  onToggleLike,
  onSharePoem,
  onOpenPoetProfile,
  onBack,
  onSignIn,
}) => {
  const [selectedLineIndex, setSelectedLineIndex] = useState<number>(-1);
  const [activeTab, setActiveTab] = useState<StudioTab>('critique');
  const [immersionMode, setImmersionMode] = useState<boolean>(false);

  // Real-time critiques state
  const [critiques, setCritiques] = useState<Critique[]>([]);
  const [filterBySelectedLine, setFilterBySelectedLine] = useState<boolean>(false);
  const [critiqueAspect, setCritiqueAspect] = useState<CritiqueAspect>('भाव');
  const [critiqueBody, setCritiqueBody] = useState<string>('');
  const [submittingCritique, setSubmittingCritique] = useState<boolean>(false);
  const [critiqueError, setCritiqueError] = useState<string>('');

  // Poetic analysis state
  const [analysis, setAnalysis] = useState<PoeticAnalysis | null>(poem.defaultAnalysis ?? null);
  const [loadingAnalysis, setLoadingAnalysis] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string>('');

  // Live reader AI 4-option painterly scenery exploration
  const [activeSceneUrl, setActiveSceneUrl] = useState<string>(poem.sceneryUrl);
  const [activeSceneCaption, setActiveSceneCaption] = useState<string>(poem.sceneryCaption);
  const [aiSceneOptions, setAiSceneOptions] = useState<SceneryOption[]>([]);
  const [seenReaderSceneKeys, setSeenReaderSceneKeys] = useState<string[]>([]);
  const [readerSceneCycle, setReaderSceneCycle] = useState<number>(0);
  const [composingLiveScenery, setComposingLiveScenery] = useState<boolean>(false);
  const [liveSceneryError, setLiveSceneryError] = useState<string>('');

  // Live WebSocket presence (unique per browser session for guests)
  const [guestSessionId] = useState<string>(
    () => `guest-${Math.random().toString(36).slice(2, 10)}`
  );
  const presenceUserId = user?.uid || guestSessionId;
  const presenceName = user?.displayName || 'पाठक';
  const { readers, sendFocus, sendTyping } = usePoemRoomPresence(
    poem.id,
    presenceUserId,
    presenceName
  );

  const recitation = useVoiceRecitation({
    cacheKey: `poem-${poem.id}`,
    lines: poem.lines,
    title: poem.title,
    author: poem.poetName,
    kind: 'poem',
  });

  useEffect(() => {
    setAnalysis(poem.defaultAnalysis ?? null);
    setAnalysisError('');
    setSelectedLineIndex(-1);
    setActiveSceneUrl(poem.sceneryUrl);
    setActiveSceneCaption(poem.sceneryCaption);
    setAiSceneOptions([]);
    setSeenReaderSceneKeys([]);
    setReaderSceneCycle(0);
    setLiveSceneryError('');
  }, [poem]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    void ensureFirestoreConnection().then((canReach) => {
      if (cancelled || !canReach) {
        if (!cancelled) setCritiques([]);
        return;
      }
      unsubscribe = subscribeToCritiques(
        poem.id,
        (items) => setCritiques(items),
        () => {
          // Canonical poem has not been synced to Firestore yet; critiques list stays empty until first critique
          setCritiques([]);
        }
      );
    });
    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [poem.id]);

  const handleSelectLine = (idx: number) => {
    const nextIdx = selectedLineIndex === idx ? -1 : idx;
    setSelectedLineIndex(nextIdx);
    setFilterBySelectedLine(nextIdx >= 0);
    setActiveTab('critique');
    sendFocus(nextIdx);
  };

  const handleLoadAnalysis = async () => {
    setLoadingAnalysis(true);
    setAnalysisError('');
    try {
      const result = await analyzePoemWithAI(poem);
      setAnalysis(result);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'विश्लेषण उपलब्ध नहीं हो सका।');
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleExploreVerseScenes = async () => {
    setComposingLiveScenery(true);
    setLiveSceneryError('');
    try {
      const result = await composePoemScenery({
        title: poem.title,
        form: poem.form,
        moods: poem.moods,
        lines: poem.lines,
        excludeKeys: seenReaderSceneKeys,
        variationSeed: readerSceneCycle,
      });
      const options = Array.isArray(result.options) ? result.options.slice(0, 4) : [];
      const newKeys = options.map((o) => o.key);
      setAiSceneOptions(options);
      setReaderSceneCycle((c) => c + 1);
      setSeenReaderSceneKeys((prev) => {
        const merged = Array.from(new Set([...prev, ...newKeys]));
        return merged.length >= 24 ? newKeys : merged;
      });
      if (options[0]) {
        setActiveSceneUrl(options[0].sceneryUrl);
        setActiveSceneCaption(options[0].sceneryCaption);
      }
    } catch (err) {
      setLiveSceneryError(err instanceof Error ? err.message : 'वैकल्पिक दृश्य उपलब्ध नहीं हो सके।');
    } finally {
      setComposingLiveScenery(false);
    }
  };

  const handleSubmitCritique = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const trimmed = critiqueBody.trim();
    if (trimmed.length < 2) {
      setCritiqueError('कृपया कम से कम २ अक्षरों की टिप्पणी लिखें।');
      return;
    }

    setSubmittingCritique(true);
    setCritiqueError('');
    try {
      const excerpt =
        selectedLineIndex >= 0 && poem.lines[selectedLineIndex]
          ? poem.lines[selectedLineIndex]
          : poem.title;
      await addVerseCritique(poem, selectedLineIndex, excerpt, critiqueAspect, trimmed, user);
      setCritiqueBody('');
      sendTyping(false, selectedLineIndex);
    } catch (err) {
      setCritiqueError(
        err instanceof Error ? err.message : 'समीक्षा सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setSubmittingCritique(false);
    }
  };

  const handleDeleteCritique = async (critiqueId: string) => {
    try {
      await deleteVerseCritique(poem.id, critiqueId);
    } catch {
      setCritiqueError('समीक्षा हटाने में समस्या आई।');
    }
  };

  const seededComments = useMemo(() => getSeededCommentsForPoem(poem), [poem]);

  const combinedCritiques = useMemo(() => {
    return [...critiques, ...seededComments];
  }, [critiques, seededComments]);

  const visibleCritiques = useMemo(() => {
    if (!filterBySelectedLine || selectedLineIndex < 0) return combinedCritiques;
    return combinedCritiques.filter((c) => c.lineIndex === selectedLineIndex);
  }, [combinedCritiques, filterBySelectedLine, selectedLineIndex]);

  const critiqueCountsByLine = useMemo(() => {
    const map = new Map<number, number>();
    for (const c of combinedCritiques) {
      map.set(c.lineIndex, (map.get(c.lineIndex) || 0) + 1);
    }
    return map;
  }, [combinedCritiques]);

  const typingReaders = readers.filter((r) => r.isTyping && r.userId !== presenceUserId);

  return (
    <section className="relative min-h-[calc(100vh-4.5rem)] w-full overflow-hidden">
      {/* Immersive Matching Scenery Layer */}
      <div className="fixed inset-0 top-[68px] z-0 pointer-events-none">
        <SceneryStage
          sceneryUrl={activeSceneUrl}
          scenerySvg={activeSceneUrl === poem.sceneryUrl ? poem.scenerySvg : undefined}
          preferSvg={Boolean(poem.scenerySvg && activeSceneUrl === poem.sceneryUrl)}
          sceneryCaption={activeSceneCaption}
          title={poem.title}
          variant="immersive"
          className="w-full h-full"
        />
      </div>

      {/* Foreground Reading & Critique Stage */}
      <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-8 py-6 sm:py-10">
        {/* Subtle Stage Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border border-[#DDD3C2] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>संग्रह पर लौटें</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {onToggleLike && (
              <button
                type="button"
                onClick={() => onToggleLike(poem.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isLiked
                    ? 'bg-[#9A3412] text-[#FBF7F0] border-[#9A3412]'
                    : 'bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border-[#DDD3C2]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#FBF7F0]' : ''}`} aria-hidden="true" />
                <span className="tabular-nums">वाह {likeCount > 0 ? `(${likeCount})` : ''}</span>
              </button>
            )}

            {onSharePoem && (
              <button
                type="button"
                onClick={() => onSharePoem(poem)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border border-[#DDD3C2] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>साझा करें</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleSave(poem.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 ${
                isSaved
                  ? 'bg-[#9A3412] text-[#FBF7F0] border-[#9A3412]'
                  : 'bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border-[#DDD3C2]'
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Bookmark className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isSaved ? 'सूची में सहेजी गई' : 'पठन सूची में सहेजें'}</span>
            </button>

            <button
              type="button"
              onClick={() => setImmersionMode((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border border-[#DDD3C2] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {immersionMode ? (
                <>
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                  <span>संवाद पैनल खोलें</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                  <span>निर्मल पठन</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main Asymmetric Reading Layout */}
        <div
          className={`grid gap-8 items-start ${
            immersionMode ? 'grid-cols-1 max-w-3xl mx-auto' : 'grid-cols-1 lg:grid-cols-12'
          }`}
        >
          {/* Left: Handmade Paper Manuscript */}
          <article
            className={`${
              immersionMode ? 'w-full' : 'lg:col-span-7'
            } bg-[#FBF7F0]/94 backdrop-blur-md border border-[#DDD3C2] rounded-2xl p-6 sm:p-10 shadow-sm`}
          >
            <header className="pb-6 mb-8 border-b border-[#DDD3C2]">
              {poem.moods.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-3">
                  <span>{poem.moods.join(' / ')}</span>
                </div>
              )}

              <h1 className="font-display-hi text-3xl sm:text-4xl text-[#1C1917] leading-snug text-balance">
                {poem.title}
              </h1>
              {onOpenPoetProfile && poem.authorUid && poem.authorUid !== 'canonical-archive' ? (
                <button
                  type="button"
                  onClick={() => onOpenPoetProfile(poem.authorUid, poem.poetName)}
                  className="font-prose-hi text-lg text-[#9A3412] hover:underline mt-2 text-left"
                >
                  {poem.poetName}
                </button>
              ) : (
                <p className="font-prose-hi text-lg text-[#9A3412] mt-2">{poem.poetName}</p>
              )}
            </header>

            {poem.lines.length > 0 && (
              <div className="mb-6">
                <VoiceRecitationBar
                  label="कविता सुनें"
                  status={recitation.status}
                  engine={recitation.engine}
                  rate={recitation.rate}
                  voicePreset={recitation.voicePreset}
                  progress={recitation.progress}
                  errorMessage={recitation.errorMessage}
                  onTogglePlayPause={recitation.togglePlayPause}
                  onStop={recitation.stop}
                  onChangeRate={recitation.setRate}
                  onChangeVoice={recitation.changeVoice}
                />
              </div>
            )}

            {/* Clickable Verses */}
            {poem.lines.length === 0 ? (
              <div className="py-12 sm:py-16 px-6 sm:px-10 rounded-xl border border-dashed border-[#D6C7B2] bg-[#F5EFE4]/60 text-center space-y-3">
                {poem.blankReason ? (
                  <>
                    <p className="text-xs font-ui-hi text-[#9A3412]">
                      कोरा पृष्ठ · जानबूझकर अनलिखा छोड़ा गया पन्ना
                    </p>
                    <p className="font-prose-hi text-base sm:text-lg text-[#57534E] italic leading-relaxed max-w-2xl mx-auto">
                      {poem.blankReason}
                    </p>
                  </>
                ) : (
                  <p className="font-prose-hi text-lg text-[#78716C] italic">
                    कोरा पृष्ठ — पंक्तियाँ अभी रिक्त हैं।
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {poem.lines.map((line, index) => {
                  const isSelected = selectedLineIndex === index;
                  const isSpokenLine = recitation.activeLineIndex === index;
                  const lineCritiqueCount = critiqueCountsByLine.get(index) || 0;
                  const focusedPeers = readers.filter(
                    (r) => r.lineIndex === index && r.userId !== presenceUserId
                  );
                  const hindiMeaning = poem.hindiLines?.[index];

                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSelectLine(index)}
                      className={`w-full text-left group flex items-start gap-4 px-3.5 py-2.5 rounded-lg transition-colors ease-editorial ${
                        isSpokenLine
                          ? 'bg-[#9A3412]/12 ring-1 ring-[#9A3412]/40 text-[#1C1917]'
                          : isSelected
                            ? 'bg-[#EFE6D6] text-[#1C1917]'
                            : 'hover:bg-[#F3ECE0]/80 text-[#1C1917]'
                      }`}
                    >
                      <span
                        className={`text-xs font-ui-hi tabular-nums w-6 pt-1.5 shrink-0 select-none ${
                          isSelected ? 'text-[#9A3412] font-semibold' : 'text-[#A8A29E]'
                        }`}
                      >
                        {index + 1}
                      </span>

                      <div className="flex-1 flex flex-col gap-1.5">
                        <span className="font-prose-hi text-lg sm:text-xl leading-[1.9]">
                          {line}
                        </span>
                        {hindiMeaning && (
                          <div className="px-3.5 py-2 rounded-lg bg-[#FAF0E6] border border-[#EBD8C5] font-prose-hi text-sm sm:text-[15px] text-[#57534E] leading-relaxed">
                            {hindiMeaning}
                          </div>
                        )}
                      </div>

                      {(lineCritiqueCount > 0 || focusedPeers.length > 0) && (
                        <span className="text-xs font-ui-hi text-[#78716C] tabular-nums pt-1.5 shrink-0 whitespace-nowrap">
                          {lineCritiqueCount > 0 && `${lineCritiqueCount} समीक्षा`}
                          {lineCritiqueCount > 0 && focusedPeers.length > 0 && ' · '}
                          {focusedPeers.length > 0 && `${focusedPeers.length} पाठक`}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <footer className="mt-8 pt-5 border-t border-[#DDD3C2] flex flex-wrap items-center justify-between gap-4 text-xs font-ui-hi text-[#78716C]">
              <span>किसी भी पंक्ति पर क्लिक कर उस पर सजीव समीक्षा लिखें या पढ़ें</span>
            </footer>

            {/* Reader Comments Directly Below Every Poem */}
            <section
              aria-label="पाठकों की टिप्पणियाँ"
              className="mt-8 pt-6 border-t border-[#C89B3C]/45 space-y-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display-hi text-xl sm:text-2xl text-[#121B36] inline-flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[#A97B1E]" aria-hidden="true" />
                  <span>पाठकों की टिप्पणियाँ</span>
                </h2>
                <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                  {combinedCritiques.length} प्रतिक्रियाएँ
                </span>
              </div>

              <div className="space-y-4">
                {combinedCritiques.map((c) => {
                  const isSeeded = c.id.startsWith('seed-');
                  return (
                    <div
                      key={`below-${c.id}`}
                      className="p-4 rounded-xl bg-[#F5EFE4]/90 border border-[#DDD3C2] hover:border-[#C89B3C]/55 transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-ui-hi">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-[#121B36] truncate">
                            {c.authorName}
                          </span>
                          <span className="text-[#A8A29E]" aria-hidden="true">·</span>
                          <span className="text-[#A97B1E] font-medium">{c.aspect}</span>
                          {c.createdAtMs && (
                            <>
                              <span className="text-[#A8A29E]" aria-hidden="true">·</span>
                              <span className="text-[#78716C] tabular-nums">
                                {formatCommentTime(c.createdAtMs)}
                              </span>
                            </>
                          )}
                        </div>
                        {!isSeeded && user?.uid === c.authorUid && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCritique(c.id)}
                            title="समीक्षा हटाएँ"
                            className="text-[#78716C] hover:text-[#A97B1E] p-1 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      {c.lineIndex >= 0 && c.lineExcerpt && (
                        <p className="text-xs font-prose-hi text-[#57534E] italic truncate">
                          “{c.lineExcerpt}”
                        </p>
                      )}

                      <p className="text-sm font-ui-hi text-[#1C1917] leading-relaxed whitespace-pre-wrap">
                        {c.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </article>

          {/* Right: Real-Time Critique, Analysis & Scenery Drawer */}
          {!immersionMode && (
            <aside className="lg:col-span-5 bg-[#FBF7F0]/95 backdrop-blur-md border border-[#DDD3C2] rounded-2xl p-6 shadow-sm flex flex-col max-h-[82vh]">
              {/* Segmented Drawer Navigation */}
              <div className="flex items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg mb-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('critique')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                    activeTab === 'critique'
                      ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>सजीव समीक्षा</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('analysis')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                    activeTab === 'analysis'
                      ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>काव्य विश्लेषण</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('scenery')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                    activeTab === 'scenery'
                      ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>दृश्य कथा</span>
                </button>
              </div>

              {/* Tab 1: Real-Time Verse Critique */}
              {activeTab === 'critique' && (
                <div className="flex flex-col flex-1 min-h-0">
                  {/* Quiet Presence & Line Filter Line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#DDD3C2] text-xs font-ui-hi text-[#57534E]">
                    <span className="tabular-nums">
                      {readers.length > 0
                        ? `${readers.length} पाठक इस मंच पर जुड़े हैं`
                        : 'सजीव काव्य संवाद कक्ष'}
                    </span>

                    {selectedLineIndex >= 0 && (
                      <button
                        type="button"
                        onClick={() => setFilterBySelectedLine((f) => !f)}
                        className="text-[#9A3412] hover:underline whitespace-nowrap"
                      >
                        {filterBySelectedLine
                          ? `सभी टिप्पणियाँ देखें (${combinedCritiques.length})`
                          : `केवल पंक्ति ${selectedLineIndex + 1} देखें`}
                      </button>
                    )}
                  </div>

                  {/* Selected Verse Banner */}
                  {selectedLineIndex >= 0 && poem.lines[selectedLineIndex] && (
                    <div className="mb-4 p-3.5 rounded-lg bg-[#EFE6D6]/80 border border-[#DDD3C2]">
                      <div className="flex items-center justify-between text-xs font-ui-hi text-[#A97B1E] mb-1">
                        <span>चयनित पंक्ति {selectedLineIndex + 1}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLineIndex(-1);
                            setFilterBySelectedLine(false);
                            sendFocus(-1);
                          }}
                          className="text-[#57534E] hover:text-[#1C1917]"
                        >
                          हटाएँ
                        </button>
                      </div>
                      <p className="font-prose-hi text-base text-[#1C1917]">
                        “{poem.lines[selectedLineIndex]}”
                      </p>
                    </div>
                  )}

                  {/* Live Typing Indicator */}
                  {typingReaders.length > 0 && (
                    <p className="text-xs font-ui-hi text-[#A97B1E] mb-3">
                      {typingReaders.map((r) => r.displayName).join(', ')} समीक्षा लिख रहे हैं…
                    </p>
                  )}

                  {/* Critiques Feed */}
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
                    {visibleCritiques.length === 0 ? (
                      <div className="py-10 text-center text-sm font-ui-hi text-[#78716C]">
                        <p>
                          {selectedLineIndex >= 0
                            ? `पंक्ति ${selectedLineIndex + 1} पर अभी कोई समीक्षा नहीं है।`
                            : 'इस कविता पर पहली सजीव समीक्षा लिखकर संवाद आरंभ करें।'}
                        </p>
                      </div>
                    ) : (
                      visibleCritiques.map((c) => {
                        const isSeeded = c.id.startsWith('seed-');
                        return (
                          <div
                            key={c.id}
                            className="pb-4 border-b border-[#DDD3C2] last:border-b-0"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-ui-hi text-[#78716C] mb-1.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-medium text-[#121B36] truncate">
                                  {c.authorName}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#A97B1E]">{c.aspect}</span>
                                {c.lineIndex >= 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">पंक्ति {c.lineIndex + 1}</span>
                                  </>
                                )}
                              </div>

                              {!isSeeded && user?.uid === c.authorUid && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCritique(c.id)}
                                  title="समीक्षा हटाएँ"
                                  className="text-[#78716C] hover:text-[#A97B1E] p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>

                            {c.lineIndex >= 0 && selectedLineIndex < 0 && c.lineExcerpt && (
                              <p className="text-xs font-prose-hi text-[#57534E] italic mb-1.5 truncate">
                                “{c.lineExcerpt}”
                              </p>
                            )}

                            <p className="text-sm font-ui-hi text-[#1C1917] leading-relaxed whitespace-pre-wrap">
                              {c.body}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Critique Input Box */}
                  {user ? (
                    <form onSubmit={handleSubmitCritique} className="pt-3 border-t border-[#DDD3C2]">
                      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                        {CRITIQUE_ASPECTS.map((asp) => (
                          <button
                            key={asp}
                            type="button"
                            onClick={() => setCritiqueAspect(asp)}
                            className={`px-2.5 py-1 text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap ${
                              critiqueAspect === asp
                                ? 'bg-[#9A3412] text-[#FBF7F0]'
                                : 'bg-[#EFE6D6] text-[#57534E] hover:text-[#1C1917]'
                            }`}
                          >
                            {asp}
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <textarea
                          rows={2}
                          value={critiqueBody}
                          onChange={(e) => {
                            setCritiqueBody(e.target.value);
                            sendTyping(e.target.value.trim().length > 0, selectedLineIndex);
                          }}
                          placeholder={
                            selectedLineIndex >= 0
                              ? `पंक्ति ${selectedLineIndex + 1} पर अपना भाव या शिल्प-विमर्श लिखें…`
                              : 'पूरी रचना पर अपनी साहित्यिक समीक्षा लिखें…'
                          }
                          maxLength={1000}
                          className="flex-1 px-3 py-2 text-sm font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] resize-none text-[#1C1917]"
                        />
                        <button
                          type="submit"
                          disabled={submittingCritique}
                          className="px-4 py-2 bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors inline-flex items-center justify-center shrink-0"
                          title="समीक्षा भेजें"
                        >
                          <Send className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                      {critiqueError && (
                        <p className="text-xs font-ui-hi text-[#9A3412] mt-2">{critiqueError}</p>
                      )}
                    </form>
                  ) : (
                    <div className="pt-4 border-t border-[#DDD3C2] text-center">
                      <p className="text-xs font-ui-hi text-[#57534E] mb-3">
                        सजीव पंक्ति-समीक्षा में भाग लेने के लिए अपने Google खाते से प्रवेश करें।
                      </p>
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="px-4 py-2 text-xs font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors"
                      >
                        प्रवेश करें और समीक्षा लिखें
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Poetic Analysis & Farhang */}
              {activeTab === 'analysis' && (
                <div className="flex-1 overflow-y-auto space-y-6 pr-1">
                  {!analysis && !loadingAnalysis && (
                    <div className="py-10 text-center">
                      <p className="text-sm font-ui-hi text-[#57534E] mb-4 leading-relaxed">
                        इस रचना का भावार्थ, रस, अलंकार, छंद और कठिन शब्दों का अर्थ (फ़रहंग) प्राप्त करें।
                      </p>
                      <button
                        type="button"
                        onClick={handleLoadAnalysis}
                        className="px-5 py-2.5 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors"
                      >
                        काव्य विश्लेषण तैयार करें
                      </button>
                      {analysisError && (
                        <p className="text-xs font-ui-hi text-[#9A3412] mt-3">{analysisError}</p>
                      )}
                    </div>
                  )}

                  {loadingAnalysis && (
                    <div className="py-12 text-center text-sm font-ui-hi text-[#57534E]">
                      काव्य की पंक्तियों का रस, छंद और अर्थ विश्लेषित किया जा रहा है…
                    </div>
                  )}

                  {analysis && !loadingAnalysis && (
                    <>
                      <div>
                        <h3 className="text-xs font-ui-hi text-[#9A3412] mb-1.5">मूल भावार्थ</h3>
                        <p className="text-sm font-ui-hi text-[#1C1917] leading-relaxed">
                          {analysis.bhavarth}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#DDD3C2] grid grid-cols-1 gap-4">
                        <div>
                          <h3 className="text-xs font-ui-hi text-[#9A3412] mb-1">प्रमुख रस व भाव</h3>
                          <p className="text-sm font-ui-hi text-[#1C1917]">{analysis.ras}</p>
                        </div>
                        <div>
                          <h3 className="text-xs font-ui-hi text-[#9A3412] mb-1">छंद, बहर व शिल्प</h3>
                          <p className="text-sm font-ui-hi text-[#1C1917] leading-relaxed">
                            {analysis.chhandCraft}
                          </p>
                        </div>
                      </div>

                      {analysis.alankar && analysis.alankar.length > 0 && (
                        <div className="pt-4 border-t border-[#DDD3C2]">
                          <h3 className="text-xs font-ui-hi text-[#9A3412] mb-2.5">
                            अलंकार एवं बिंब विधान
                          </h3>
                          <div className="space-y-3">
                            {analysis.alankar.map((item, idx) => (
                              <div key={idx}>
                                <p className="text-sm font-ui-hi font-semibold text-[#1C1917]">
                                  {item.name}
                                </p>
                                <p className="text-xs font-ui-hi text-[#57534E] leading-relaxed mt-0.5">
                                  {item.explanation}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {analysis.farhang && analysis.farhang.length > 0 && (
                        <div className="pt-4 border-t border-[#DDD3C2]">
                          <h3 className="text-xs font-ui-hi text-[#9A3412] mb-2.5">
                            फ़रहंग (शब्दार्थ कोश)
                          </h3>
                          <dl className="divide-y divide-[#DDD3C2]">
                            {analysis.farhang.map((entry, idx) => (
                              <div key={idx} className="py-2 flex items-baseline justify-between gap-4">
                                <dt className="font-prose-hi text-sm font-medium text-[#1C1917]">
                                  {entry.word}
                                </dt>
                                <dd className="text-xs font-ui-hi text-[#57534E] text-right">
                                  {entry.meaning}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={handleLoadAnalysis}
                          className="inline-flex items-center gap-1.5 text-xs font-ui-hi text-[#78716C] hover:text-[#9A3412]"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>नवीन विश्लेषण प्राप्त करें</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Tab 3: Scenery Story & 4 AI Painterly Verse Interpretations */}
              {activeTab === 'scenery' && (
                <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                  <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#DDD3C2]">
                    <SceneryStage
                      sceneryUrl={activeSceneUrl}
                      scenerySvg={activeSceneUrl === poem.sceneryUrl ? poem.scenerySvg : undefined}
                      preferSvg={Boolean(poem.scenerySvg && activeSceneUrl === poem.sceneryUrl)}
                      sceneryCaption={activeSceneCaption}
                      title={poem.title}
                      variant="preview"
                      className="w-full h-full"
                    />
                  </div>

                  <p className="font-prose-hi text-base text-[#1C1917] leading-relaxed">
                    {activeSceneCaption}
                  </p>

                  {activeSceneUrl !== poem.sceneryUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSceneUrl(poem.sceneryUrl);
                        setActiveSceneCaption(poem.sceneryCaption);
                      }}
                      className="text-xs font-ui-hi text-[#9A3412] hover:underline"
                    >
                      मूल चयनित दृश्य पर लौटें
                    </button>
                  )}

                  <div className="pt-3 border-t border-[#DDD3C2] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-ui-hi text-[#57534E]">
                        पंक्तियों के भाव के अनुसार ४ दृश्य व्याख्याएँ
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleExploreVerseScenes()}
                        disabled={composingLiveScenery}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#9A3412] disabled:opacity-50 whitespace-nowrap transition-colors"
                      >
                        {composingLiveScenery ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{composingLiveScenery ? 'विश्लेषण जारी…' : '४ AI दृश्य देखें'}</span>
                      </button>
                    </div>

                    {liveSceneryError && (
                      <p className="text-xs font-ui-hi text-[#9A3412]">{liveSceneryError}</p>
                    )}

                    {aiSceneOptions.length > 0 && (
                      <div className="grid grid-cols-2 gap-2.5">
                        {aiSceneOptions.map((option) => {
                          const isCurrent = activeSceneUrl === option.sceneryUrl;
                          return (
                            <button
                              key={option.key}
                              type="button"
                              onClick={() => {
                                setActiveSceneUrl(option.sceneryUrl);
                                setActiveSceneCaption(option.sceneryCaption);
                              }}
                              className={`text-left rounded-lg overflow-hidden border transition-all ${
                                isCurrent
                                  ? 'border-[#9A3412] ring-1 ring-[#9A3412] bg-[#EFE6D6]'
                                  : 'border-[#DDD3C2] bg-[#F5EFE4] hover:border-[#9A3412]/60'
                              }`}
                            >
                              <div className="aspect-video w-full overflow-hidden">
                                <SceneryStage
                                  sceneryUrl={option.sceneryUrl}
                                  sceneryCaption={option.sceneryCaption}
                                  title={option.title}
                                  variant="card"
                                  className="w-full h-full"
                                />
                              </div>
                              <p className="p-2 text-[11px] font-ui-hi font-medium text-[#1C1917] line-clamp-1">
                                {option.title}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <p className="text-xs font-ui-hi text-[#78716C] leading-relaxed">
                    पूर्ण दृश्य का आनंद लेने के लिए ऊपर “निर्मल पठन” दबाएँ।
                  </p>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>
    </section>
  );
};
