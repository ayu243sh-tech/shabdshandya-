import React from 'react';
import { User } from 'firebase/auth';
import { BookOpen, UserCheck, UserPlus, X } from 'lucide-react';
import { HindiStory, Poem, PoetPublicProfile } from '../types/poetry';

interface PoetProfileModalProps {
  poet: PoetPublicProfile | null;
  poems: Poem[];
  stories: HindiStory[];
  currentUser: User | null;
  isFollowing: boolean;
  onClose: () => void;
  onToggleFollow: (poet: PoetPublicProfile) => Promise<void>;
  onOpenPoem: (poem: Poem) => void;
  onOpenStory: (story: HindiStory) => void;
}

export const PoetProfileModal: React.FC<PoetProfileModalProps> = ({
  poet,
  poems,
  stories,
  currentUser,
  isFollowing,
  onClose,
  onToggleFollow,
  onOpenPoem,
  onOpenStory,
}) => {
  if (!poet) return null;

  const authoredPoems = poems.filter((p) => p.authorUid === poet.uid);
  const authoredStories = stories.filter((s) => s.authorUid === poet.uid);
  const isSelf = currentUser?.uid === poet.uid;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${poet.displayName} का परिचय`}
    >
      <div className="w-full max-w-xl bg-[#FBF7F0] border border-[#DDD3C2] rounded-2xl shadow-xl overflow-hidden max-h-[86vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#DDD3C2] flex items-center justify-between">
          <div>
            <p className="text-xs font-ui-hi text-[#9A3412]">साहित्यकार परिचय</p>
            <h2 className="font-display-hi text-2xl text-[#1C1917]">{poet.displayName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
            aria-label="बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Bio & Follow Row */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#DDD3C2]">
            <div className="space-y-2 flex-1 min-w-[220px]">
              <p className="text-sm font-prose-hi text-[#57534E] leading-relaxed">
                {poet.bio || 'हिंदी-उर्दू काव्य और साहित्य के संवेदनशील पाठक व रचनाकार।'}
              </p>
              <p className="text-xs font-ui-hi text-[#78716C]">
                प्रिय विधा: <span className="text-[#1C1917] font-medium">{poet.favoriteForm}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="tabular-nums">{poet.followersCount} जुड़े पाठक</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="tabular-nums">{poet.followingCount} अनुसरण</span>
              </p>
            </div>

            {!isSelf && (
              <button
                type="button"
                onClick={() => void onToggleFollow(poet)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-ui-hi font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  isFollowing
                    ? 'bg-[#EFE6D6] text-[#1C1917] border border-[#DDD3C2]'
                    : 'bg-[#9A3412] text-[#FBF7F0] hover:bg-[#7C2D12]'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>जुड़े हुए</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>जुड़ें</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Published Poems */}
          <div>
            <h3 className="text-xs font-ui-hi font-medium text-[#9A3412] mb-3 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>प्रकाशित कविताएँ ({authoredPoems.length})</span>
            </h3>
            {authoredPoems.length === 0 ? (
              <p className="text-xs font-ui-hi text-[#78716C] py-3">
                अभी कोई प्रकाशित कविता उपलब्ध नहीं है।
              </p>
            ) : (
              <div className="space-y-2.5">
                {authoredPoems.map((poem) => (
                  <button
                    key={poem.id}
                    type="button"
                    onClick={() => {
                      onOpenPoem(poem);
                      onClose();
                    }}
                    className="w-full text-left p-3.5 rounded-xl bg-[#F5EFE4] border border-[#DDD3C2] hover:border-[#9A3412] transition-colors"
                  >
                    <p className="font-display-hi text-lg text-[#1C1917]">{poem.title}</p>
                    <p className="text-xs font-ui-hi text-[#78716C] mt-0.5">
                      {poem.form} · {poem.moods.join(', ')}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Published Stories */}
          {authoredStories.length > 0 && (
            <div>
              <h3 className="text-xs font-ui-hi font-medium text-[#9A3412] mb-3">
                प्रकाशित कहानियाँ ({authoredStories.length})
              </h3>
              <div className="space-y-2.5">
                {authoredStories.map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => {
                      onOpenStory(story);
                      onClose();
                    }}
                    className="w-full text-left p-3.5 rounded-xl bg-[#F5EFE4] border border-[#DDD3C2] hover:border-[#9A3412] transition-colors"
                  >
                    <p className="font-display-hi text-lg text-[#1C1917]">{story.title}</p>
                    <p className="text-xs font-ui-hi text-[#78716C] mt-0.5">
                      {story.genre} · {story.scenes.length} दृश्य
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
