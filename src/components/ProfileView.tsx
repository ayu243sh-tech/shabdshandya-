import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { LogOut, Trash2 } from 'lucide-react';
import { HindiStory, Poem, UserPreferenceProfile } from '../types/poetry';

interface ProfileViewProps {
  user: User | null;
  profile: UserPreferenceProfile | null;
  myPoems: Poem[];
  myStories: HindiStory[];
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onOpenPoem: (poem: Poem) => void;
  onDeletePoem: (poemId: string) => Promise<void>;
  onOpenStory: (story: HindiStory) => void;
  onDeleteStory: (storyId: string) => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  profile,
  myPoems,
  myStories,
  onSignIn,
  onSignOut,
  onUpdateDisplayName,
  onOpenPoem,
  onDeletePoem,
  onOpenStory,
  onDeleteStory,
}) => {
  const [penName, setPenName] = useState(profile?.displayName || user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setPenName(profile?.displayName || user?.displayName || '');
  }, [profile?.displayName, user?.displayName]);

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-10">
          <h1 className="font-display-hi text-3xl text-[#1C1917] mb-3">साहित्यकार प्रोफ़ाइल</h1>
          <p className="text-sm font-ui-hi text-[#57534E] leading-relaxed mb-6">
            अपनी मौलिक कविताएँ प्रकाशित करने, पठन सूची सहेजने और पंक्ति-दर-पंक्ति सजीव समीक्षा में भाग लेने के लिए Google खाते से प्रवेश करें।
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors"
          >
            Google से प्रवेश करें
          </button>
        </div>
      </section>
    );
  }

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!penName.trim()) return;
    setSavingName(true);
    setSavedFeedback('');
    setActionError('');
    try {
      await onUpdateDisplayName(penName.trim());
      setSavedFeedback('साहित्यिक नाम अद्यतन हुआ।');
    } catch {
      setActionError('नाम सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setSavingName(false);
    }
  };

  const handleRemovePoem = async (poemId: string) => {
    setActionError('');
    try {
      await onDeletePoem(poemId);
    } catch {
      setActionError('कविता हटाने में समस्या आई।');
    }
  };

  const handleRemoveStory = async (storyId: string) => {
    setActionError('');
    try {
      await onDeleteStory(storyId);
    } catch {
      setActionError('कहानी हटाने में समस्या आई।');
    }
  };

  return (
    <section className="max-w-[1000px] mx-auto px-4 sm:px-8 py-10 space-y-10">
      <header className="pb-6 border-b border-[#DDD3C2] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-ui-hi text-[#9A3412] mb-1">साहित्यकार प्रोफ़ाइल</p>
          <h1 className="font-display-hi text-3xl text-[#1C1917]">
            {profile?.displayName || user.displayName || 'साहित्यकार'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-ui-hi font-medium border border-[#DDD3C2] bg-[#F5EFE4] text-[#57534E] hover:text-[#1C1917] rounded-lg transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>प्रस्थान करें</span>
        </button>
      </header>

      {/* Summary Metrics (clean editorial rule, tabular numerals) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">प्रकाशन संख्या</p>
          <p className="font-display-hi text-3xl text-[#1C1917] tabular-nums">{myPoems.length}</p>
        </div>
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">पठन सूची में सहेजी गई</p>
          <p className="font-display-hi text-3xl text-[#1C1917] tabular-nums">
            {profile?.savedPoemIds.length || 0}
          </p>
        </div>
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">प्रिय रस</p>
          <p className="font-prose-hi text-lg text-[#1C1917] truncate">
            {profile?.preferredMoods.slice(0, 3).join(' · ') || 'शांत · विरह'}
          </p>
        </div>
      </div>

      {/* Pen Name Settings */}
      <form
        onSubmit={handleSaveName}
        className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-6 flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
            आपका साहित्यिक / उपनाम (तख़ल्लुस)
          </label>
          <input
            type="text"
            value={penName}
            onChange={(e) => setPenName(e.target.value)}
            maxLength={80}
            className="w-full px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
          />
        </div>
        <button
          type="submit"
          disabled={savingName}
          className="px-5 py-2 text-sm font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#292524] disabled:opacity-50 transition-colors"
        >
          {savingName ? 'सहेजा जा रहा है…' : 'नाम सहेजें'}
        </button>
        {savedFeedback && <span className="text-xs font-ui-hi text-[#9A3412]">{savedFeedback}</span>}
      </form>

      {actionError && <p className="text-xs font-ui-hi text-[#9A3412]">{actionError}</p>}

      {/* Published Poems */}
      <div>
        <h2 className="font-display-hi text-2xl text-[#1C1917] mb-4">आपकी प्रकाशित कविताएँ</h2>
        {myPoems.length === 0 ? (
          <p className="text-sm font-ui-hi text-[#78716C] py-8 border border-[#DDD3C2] rounded-xl text-center bg-[#F5EFE4]">
            आपने अभी तक कोई कविता प्रकाशित नहीं की है।
          </p>
        ) : (
          <div className="divide-y divide-[#DDD3C2] border border-[#DDD3C2] rounded-xl bg-[#F5EFE4]">
            {myPoems.map((poem) => (
              <div
                key={poem.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenPoem(poem)}
                    className="font-display-hi text-xl text-[#1C1917] hover:text-[#9A3412] text-left transition-colors"
                  >
                    {poem.title}
                  </button>
                  <p className="text-xs font-ui-hi text-[#78716C] mt-1">
                    {poem.form} · {poem.language} · {poem.moods.join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenPoem(poem)}
                    className="text-xs font-ui-hi font-medium text-[#9A3412] hover:underline"
                  >
                    पढ़ें व संवाद देखें
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemovePoem(poem.id)}
                    title="कविता हटाएँ"
                    className="text-[#78716C] hover:text-[#9A3412] p-1"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Published Stories */}
      <div>
        <h2 className="font-display-hi text-2xl text-[#1C1917] mb-4">आपकी प्रकाशित कहानियाँ</h2>
        {myStories.length === 0 ? (
          <p className="text-sm font-ui-hi text-[#78716C] py-8 border border-[#DDD3C2] rounded-xl text-center bg-[#F5EFE4]">
            आपने अभी तक कोई सचित्र कहानी प्रकाशित नहीं की है।
          </p>
        ) : (
          <div className="divide-y divide-[#DDD3C2] border border-[#DDD3C2] rounded-xl bg-[#F5EFE4]">
            {myStories.map((story) => (
              <div
                key={story.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenStory(story)}
                    className="font-display-hi text-xl text-[#1C1917] hover:text-[#9A3412] text-left transition-colors"
                  >
                    {story.title}
                  </button>
                  <p className="text-xs font-ui-hi text-[#78716C] mt-1">
                    {story.genre} · {story.scenes.length} दृश्य · {story.statusText}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenStory(story)}
                    className="text-xs font-ui-hi font-medium text-[#9A3412] hover:underline"
                  >
                    कहानी पढ़ें
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemoveStory(story.id)}
                    title="कहानी हटाएँ"
                    className="text-[#78716C] hover:text-[#9A3412] p-1"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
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
