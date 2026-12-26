import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { HindiStory, StoryNote } from '../types/poetry';
import {
  addStoryNote,
  deleteStoryNote,
  subscribeToStoryNotes,
} from '../services/poetryService';
import { ensureFirestoreConnection } from '../lib/firebase';
import { useVoiceRecitation } from '../hooks/useVoiceRecitation';
import { SceneryStage } from './SceneryStage';
import { VoiceRecitationBar } from './VoiceRecitationBar';

interface StoryReaderViewProps {
  story: HindiStory;
  user: User | null;
  onShareStory?: (story: HindiStory) => void;
  onOpenPoetProfile?: (uid: string, fallbackName?: string) => void;
  onBack: () => void;
  onSignIn: () => void;
}

type BookMode = 'bookFlow' | 'sceneFocus';

export const StoryReaderView: React.FC<StoryReaderViewProps> = ({
  story,
  user,
  onShareStory,
  onOpenPoetProfile,
  onBack,
  onSignIn,
}) => {
  const [bookMode, setBookMode] = useState<BookMode>('bookFlow');
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);

  // Live reader notes
  const [notes, setNotes] = useState<StoryNote[]>([]);
  const [selectedNoteScene, setSelectedNoteScene] = useState<number>(-1);
  const [noteBody, setNoteBody] = useState<string>('');
  const [submittingNote, setSubmittingNote] = useState<boolean>(false);
  const [noteError, setNoteError] = useState<string>('');

  useEffect(() => {
    setActiveSceneIndex(0);
    setSelectedNoteScene(-1);
  }, [story.id]);

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | null = null;
    void ensureFirestoreConnection().then((canReach) => {
      if (cancelled || !canReach) {
        if (!cancelled) setNotes([]);
        return;
      }
      unsub = subscribeToStoryNotes(
        story.id,
        (items) => setNotes(items),
        () => setNotes([])
      );
    });
    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [story.id]);

  const handlePostNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const trimmed = noteBody.trim();
    if (trimmed.length < 2) {
      setNoteError('कृपया कम से कम २ अक्षरों की प्रतिक्रिया लिखें।');
      return;
    }

    setSubmittingNote(true);
    setNoteError('');
    try {
      await addStoryNote(story, selectedNoteScene, trimmed, user);
      setNoteBody('');
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : 'टिप्पणी सहेजने में त्रुटि हुई।');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await deleteStoryNote(story.id, noteId);
    } catch {
      setNoteError('टिप्पणी हटाने में समस्या आई।');
    }
  };

  const currentScene = story.scenes[activeSceneIndex] || story.scenes[0];
  const activeNarrativeLines = (currentScene?.narrative || story.summary)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const storyRecitation = useVoiceRecitation({
    cacheKey: `story-${story.id}-scene-${activeSceneIndex}`,
    lines: activeNarrativeLines,
    title: currentScene?.sceneTitle || story.title,
    author: story.authorName,
    kind: 'story',
  });

  return (
    <article className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-10">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F5EFE4] hover:bg-[#EFE6D6] text-[#1C1917] border border-[#DDD3C2] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>सभी कहानियों पर लौटें</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {onShareStory && (
            <button
              type="button"
              onClick={() => onShareStory(story)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5EFE4] hover:bg-[#EFE6D6] text-[#1C1917] border border-[#DDD3C2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>साझा करें</span>
            </button>
          )}

          {/* Segmented Reading Mode Toggle */}
          <div className="flex items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg">
            <button
              type="button"
              onClick={() => setBookMode('bookFlow')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                bookMode === 'bookFlow'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>संपूर्ण सचित्र पुस्तक</span>
            </button>
            <button
              type="button"
              onClick={() => setBookMode('sceneFocus')}
              className={`px-3.5 py-1.5 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                bookMode === 'sceneFocus'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              दृश्य-दर-दृश्य पठन
            </button>
          </div>
        </div>
      </div>

      {/* Story Monograph Header */}
      <header className="pb-8 border-b border-[#DDD3C2] max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-3">
          <span>{story.genre}</span>
          <span aria-hidden="true">·</span>
          <span>{story.moods.join(' / ')}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{story.scenes.length} दृश्य</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#9A3412]">{story.statusText}</span>
        </div>

        <h1 className="font-display-hi text-4xl sm:text-5xl text-[#1C1917] leading-tight text-balance">
          {story.title}
        </h1>
        {onOpenPoetProfile && story.authorUid && story.authorUid !== 'canonical-archive' ? (
          <button
            type="button"
            onClick={() => onOpenPoetProfile(story.authorUid, story.authorName)}
            className="font-prose-hi text-lg text-[#9A3412] hover:underline mt-2 text-left"
          >
            {story.authorName}
          </button>
        ) : (
          <p className="font-prose-hi text-lg text-[#9A3412] mt-2">{story.authorName}</p>
        )}
        <p className="font-prose-hi text-base text-[#57534E] mt-4 leading-relaxed">
          {story.summary}
        </p>

        <div className="mt-6">
          <VoiceRecitationBar
            label={`अध्याय ${currentScene?.sceneNumber ?? 1} सुनें`}
            status={storyRecitation.status}
            engine={storyRecitation.engine}
            rate={storyRecitation.rate}
            voicePreset={storyRecitation.voicePreset}
            progress={storyRecitation.progress}
            errorMessage={storyRecitation.errorMessage}
            onTogglePlayPause={storyRecitation.togglePlayPause}
            onStop={storyRecitation.stop}
            onChangeRate={storyRecitation.setRate}
            onChangeVoice={storyRecitation.changeVoice}
            compact
          />
        </div>
      </header>

      {/* Book Mode 1: Complete Illustrated Book Flow */}
      {bookMode === 'bookFlow' && (
        <div className="space-y-16">
          {story.scenes.map((scene, idx) => (
            <section
              key={scene.sceneNumber}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pb-14 border-b border-[#DDD3C2] last:border-b-0"
            >
              {/* Illustrated Scene Frame (Alternating Left/Right like an editorial storybook) */}
              <div
                className={`lg:col-span-6 ${
                  idx % 2 === 1 ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <figure className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-3 shadow-sm">
                  <div className="aspect-video w-full rounded-xl overflow-hidden">
                    <SceneryStage
                      sceneryUrl={scene.sceneImageUrl}
                      scenerySvg={scene.sceneSvg}
                      sceneryCaption={scene.sceneSetting || scene.sceneTitle}
                      title={scene.sceneTitle}
                      variant="preview"
                      preferSvg={Boolean(!scene.sceneImageUrl && scene.sceneSvg)}
                      className="w-full h-full"
                    />
                  </div>
                  <figcaption className="px-2 pt-3 pb-1 flex items-center justify-between gap-3 text-xs font-ui-hi text-[#78716C]">
                    <span>{scene.sceneSetting}</span>
                    <span className="tabular-nums shrink-0">
                      चित्र {scene.sceneNumber} / {story.scenes.length}
                    </span>
                  </figcaption>
                </figure>
              </div>

              {/* Story Narrative Column */}
              <div
                className={`lg:col-span-6 ${
                  idx % 2 === 1 ? 'lg:order-1' : 'lg:order-2'
                } max-w-2xl`}
              >
                <p className="text-xs font-ui-hi text-[#9A3412] mb-1.5">
                  अध्याय {scene.sceneNumber}
                </p>
                <h2 className="font-display-hi text-2xl sm:text-3xl text-[#1C1917] mb-5 leading-snug">
                  {scene.sceneTitle}
                </h2>
                <div className="space-y-4 font-prose-hi text-lg text-[#1C1917] leading-[1.9] whitespace-pre-line">
                  {scene.narrative}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Book Mode 2: Scene-by-Scene Focused Reader */}
      {bookMode === 'sceneFocus' && currentScene && (
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-5 sm:p-10 space-y-8">
          {/* Scene Navigation Pills */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DDD3C2]">
            <div className="flex flex-wrap items-center gap-1.5">
              {story.scenes.map((sc, i) => (
                <button
                  key={sc.sceneNumber}
                  type="button"
                  onClick={() => setActiveSceneIndex(i)}
                  className={`px-3 py-1.5 text-xs font-ui-hi rounded-md transition-colors tabular-nums ${
                    activeSceneIndex === i
                      ? 'bg-[#9A3412] text-[#FBF7F0]'
                      : 'bg-[#FBF7F0] text-[#57534E] border border-[#DDD3C2] hover:text-[#1C1917]'
                  }`}
                >
                  दृश्य {sc.sceneNumber}
                </button>
              ))}
            </div>

            <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
              पृष्ठ {activeSceneIndex + 1} / {story.scenes.length}
            </span>
          </div>

          <figure className="max-w-3xl mx-auto">
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#DDD3C2]">
              <SceneryStage
                sceneryUrl={currentScene.sceneImageUrl}
                scenerySvg={currentScene.sceneSvg}
                sceneryCaption={currentScene.sceneSetting || currentScene.sceneTitle}
                title={currentScene.sceneTitle}
                variant="preview"
                preferSvg={Boolean(!currentScene.sceneImageUrl && currentScene.sceneSvg)}
                className="w-full h-full"
              />
            </div>
            <figcaption className="text-xs font-ui-hi text-[#78716C] italic mt-2.5 text-center">
              {currentScene.sceneSetting}
            </figcaption>
          </figure>

          <div className="max-w-2xl mx-auto">
            <h2 className="font-display-hi text-3xl text-[#1C1917] mb-5 text-center">
              {currentScene.sceneTitle}
            </h2>
            <div className="font-prose-hi text-lg sm:text-xl text-[#1C1917] leading-[1.9] whitespace-pre-line">
              {currentScene.narrative}
            </div>
          </div>

          <div className="max-w-2xl mx-auto pt-6 border-t border-[#DDD3C2] flex items-center justify-between">
            <button
              type="button"
              disabled={activeSceneIndex === 0}
              onClick={() => setActiveSceneIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-ui-hi font-medium bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg disabled:opacity-40 hover:bg-[#EFE6D6]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>पिछला दृश्य</span>
            </button>

            <button
              type="button"
              disabled={activeSceneIndex >= story.scenes.length - 1}
              onClick={() => setActiveSceneIndex((i) => Math.min(story.scenes.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg disabled:opacity-40 hover:bg-[#7C2D12]"
            >
              <span>अगला दृश्य</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Epilogue / Continuation Banner */}
      <div className="bg-[#EFE6D6] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 text-center max-w-3xl mx-auto">
        <p className="font-display-hi text-2xl text-[#1C1917] mb-2">{story.statusText}</p>
        <p className="font-prose-hi text-base text-[#57534E]">
          {story.statusText.includes('क्रमशः')
            ? 'क्या आशीष और रिया की राहें आगे फिर मिलेंगी, या समय कोई नया अध्याय लिखेगा? नीचे पाठक संवाद में अपने विचार साझा करें।'
            : 'आशा है इस कथा के दृश्यों ने आपके मन को छुआ होगा। अपने विचार नीचे साझा करें।'}
        </p>
      </div>

      {/* Live Reader Discussion & Reflections */}
      <section className="max-w-3xl mx-auto bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[#DDD3C2] pb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            <h2 className="font-display-hi text-2xl text-[#1C1917]">पाठक संवाद व प्रतिक्रिया</h2>
          </div>
          <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
            {notes.length} प्रतिक्रियाएँ
          </span>
        </div>

        {/* Notes Feed */}
        {notes.length === 0 ? (
          <p className="text-sm font-ui-hi text-[#78716C] py-6 text-center">
            इस कहानी पर अभी कोई टिप्पणी नहीं है। अपने मन की बात लिखने वाले पहले पाठक बनें।
          </p>
        ) : (
          <div className="divide-y divide-[#DDD3C2]">
            {notes.map((n) => (
              <div key={n.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 text-xs font-ui-hi text-[#78716C] mb-1">
                  <div>
                    <span className="font-medium text-[#1C1917]">{n.authorName}</span>
                    {n.sceneIndex >= 0 && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-[#9A3412]">दृश्य {n.sceneIndex + 1}</span>
                      </>
                    )}
                  </div>
                  {user?.uid === n.authorUid && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteNote(n.id)}
                      className="text-[#78716C] hover:text-[#9A3412] p-1"
                      title="हटाएँ"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p className="text-sm font-ui-hi text-[#1C1917] leading-relaxed whitespace-pre-wrap">
                  {n.body}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Note Form */}
        {user ? (
          <form onSubmit={handlePostNote} className="pt-4 border-t border-[#DDD3C2] space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-ui-hi text-[#57534E]">संदर्भ:</label>
              <select
                value={selectedNoteScene}
                onChange={(e) => setSelectedNoteScene(Number(e.target.value))}
                className="px-3 py-1.5 text-xs font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-md focus:outline-none focus:border-[#9A3412]"
              >
                <option value={-1}>संपूर्ण कहानी</option>
                {story.scenes.map((sc, idx) => (
                  <option key={sc.sceneNumber} value={idx}>
                    दृश्य {sc.sceneNumber}: {sc.sceneTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <textarea
                rows={2}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                maxLength={800}
                placeholder="कहानी के किसी दृश्य या इसके आगे के मोड़ पर अपने विचार लिखें…"
                className="flex-1 px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] resize-none"
              />
              <button
                type="submit"
                disabled={submittingNote}
                className="px-4 py-2 bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors inline-flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {noteError && <p className="text-xs font-ui-hi text-[#9A3412]">{noteError}</p>}
          </form>
        ) : (
          <div className="pt-4 border-t border-[#DDD3C2] text-center">
            <p className="text-xs font-ui-hi text-[#57534E] mb-3">
              कहानी पर अपनी प्रतिक्रिया साझा करने के लिए Google से प्रवेश करें।
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12]"
            >
              प्रवेश करें
            </button>
          </div>
        )}
      </section>
    </article>
  );
};
