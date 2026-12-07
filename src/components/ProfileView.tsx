import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Bell, LogOut, Pencil, Trash2 } from 'lucide-react';
import {
  ALL_FORMS,
  HindiStory,
  Poem,
  PoemForm,
  PoetPublicProfile,
  UserPreferenceProfile,
} from '../types/poetry';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  user: User | null;
  profile: UserPreferenceProfile | null;
  poetProfile: PoetPublicProfile | null;
  myPoems: Poem[];
  myStories: HindiStory[];
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onUpdatePublicBio: (bio: string, favoriteForm: PoemForm) => Promise<void>;
  onOpenPoem: (poem: Poem) => void;
  onEditPoem: (poem: Poem) => void;
  onDeletePoem: (poemId: string) => Promise<void>;
  onOpenStory: (story: HindiStory) => void;
  onDeleteStory: (storyId: string) => Promise<void>;
  onOpenReadingList?: () => void;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  profile,
  poetProfile,
  myPoems,
  myStories,
  onSignIn,
  onSignOut,
  onUpdateDisplayName,
  onUpdatePublicBio,
  onOpenPoem,
  onEditPoem,
  onDeletePoem,
  onOpenStory,
  onDeleteStory,
  onOpenReadingList,
  unreadNotifications = 0,
  onOpenNotifications,
}) => {
  const [penName, setPenName] = useState(profile?.displayName || user?.displayName || '');
  const [bio, setBio] = useState(poetProfile?.bio || '');
  const [favoriteForm, setFavoriteForm] = useState<PoemForm>(poetProfile?.favoriteForm || 'ग़ज़ल');
  const [savingName, setSavingName] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setPenName(profile?.displayName || user?.displayName || '');
  }, [profile?.displayName, user?.displayName]);

  useEffect(() => {
    if (poetProfile) {
      setBio(poetProfile.bio);
      setFavoriteForm(poetProfile.favoriteForm);
    }
  }, [poetProfile]);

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
      await Promise.all([
        onUpdateDisplayName(penName.trim()),
        onUpdatePublicBio(bio.trim(), favoriteForm),
      ]);
      setSavedFeedback('साहित्यिक प्रोफ़ाइल सफलतापूर्वक अद्यतन हुई।');
    } catch {
      setActionError('प्रोफ़ाइल सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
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

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-ui-hi font-medium border border-[#DDD3C2] bg-[#F5EFE4] text-[#1C1917] hover:border-[#9A3412] rounded-lg transition-colors"
            >
              <Bell className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
              <span className="tabular-nums">
                सूचनाएँ {unreadNotifications > 0 ? `(${unreadNotifications})` : ''}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-ui-hi font-medium border border-[#DDD3C2] bg-[#F5EFE4] text-[#57534E] hover:text-[#1C1917] rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>प्रस्थान करें</span>
          </button>
        </div>
      </header>

      <PWAInstallButton variant="card" />

      {/* Summary Metrics (clean editorial rule, tabular numerals) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">प्रकाशन संख्या</p>
          <p className="font-display-hi text-3xl text-[#1C1917] tabular-nums">
            {myPoems.length + myStories.length}
          </p>
        </div>
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">जुड़े पाठक</p>
          <p className="font-display-hi text-3xl text-[#1C1917] tabular-nums">
            {poetProfile?.followersCount || 0}
          </p>
        </div>
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">अनुसरण</p>
          <p className="font-display-hi text-3xl text-[#1C1917] tabular-nums">
            {poetProfile?.followingCount || 0}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenReadingList?.()}
          className="bg-[#F5EFE4] border border-[#DDD3C2] hover:border-[#9A3412] rounded-xl p-5 text-left transition-colors"
        >
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">पठन सूची →</p>
          <p className="font-display-hi text-3xl text-[#1C1917] tabular-nums">
            {profile?.savedPoemIds.length || 0}
          </p>
        </button>
      </div>

      {/* Pen Name & Public Bio Settings */}
      <form
        onSubmit={handleSaveName}
        className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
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

          <div>
            <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
              प्रिय साहित्यिक विधा
            </label>
            <select
              value={favoriteForm}
              onChange={(e) => setFavoriteForm(e.target.value as PoemForm)}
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
            सार्वजनिक साहित्यिक परिचय (अधिकतम २४० अक्षर)
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={240}
            placeholder="अपनी लेखन शैली, प्रिय विषयों और साहित्यिक यात्रा के बारे में लिखें…"
            className="w-full px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] resize-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={savingName}
            className="px-5 py-2 text-sm font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#292524] disabled:opacity-50 transition-colors"
          >
            {savingName ? 'सहेजा जा रहा है…' : 'प्रोफ़ाइल सहेजें'}
          </button>
          {savedFeedback && <span className="text-xs font-ui-hi text-[#9A3412]">{savedFeedback}</span>}
        </div>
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
            {myPoems.map((poem) => {
              const isOwner = Boolean(user && poem.authorUid === user.uid && !poem.isCanonical);
              return (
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

                  <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenPoem(poem)}
                      className="text-xs font-ui-hi font-medium text-[#9A3412] hover:underline whitespace-nowrap"
                    >
                      पढ़ें व संवाद देखें
                    </button>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditPoem(poem)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-ui-hi font-medium bg-[#FBF7F0] text-[#1C1917] border border-[#DDD3C2] rounded-lg hover:border-[#9A3412] hover:text-[#9A3412] transition-colors whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>संपादित करें</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemovePoem(poem.id)}
                          title="कविता हटाएँ"
                          className="text-[#78716C] hover:text-[#9A3412] p-1"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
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
