import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Search, ArrowRight, Bookmark, BookmarkCheck } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import { CURATED_POEMS } from './data/curatedPoems';
import { CURATED_STORIES } from './data/curatedStories';
import {
  ALL_ERAS,
  ALL_FORMS,
  ALL_MOODS,
  HindiStory,
  Poem,
  PoemEra,
  PoemForm,
  UserPreferenceProfile,
} from './types/poetry';
import {
  deletePoemById,
  deleteStoryById,
  fetchPublicPoems,
  fetchPublicStories,
  isAyushPeedaPoem,
  loadOrCreateUserProfile,
  syncPoemSceneryUpgrade,
  updateUserProfilePreferences,
} from './services/poetryService';
import { CalligraphyLogo } from './components/CalligraphyLogo';
import { SceneryStage } from './components/SceneryStage';
import { PoemReaderView } from './components/PoemReaderView';
import { ComposePoemView } from './components/ComposePoemView';
import { ReadingListView } from './components/ReadingListView';
import { ProfileView } from './components/ProfileView';
import { StoriesSectionView } from './components/StoriesSectionView';
import { StoryReaderView } from './components/StoryReaderView';
import { ComposeStoryView } from './components/ComposeStoryView';

type AppView =
  | 'discover'
  | 'reader'
  | 'stories'
  | 'storyReader'
  | 'composeStory'
  | 'readingList'
  | 'compose'
  | 'profile';

export default function App() {
  const [view, setView] = useState<AppView>('discover');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserPreferenceProfile | null>(null);

  // Local fallback preferences when signed out
  const [guestMoods, setGuestMoods] = useState<string[]>(['शांत', 'विरह']);
  const [guestForms, setGuestForms] = useState<PoemForm[]>(['ग़ज़ल', 'मुक्तछंद']);
  const [guestSavedIds, setGuestSavedIds] = useState<string[]>([]);

  // Poems & Stories state
  const [firestorePoems, setFirestorePoems] = useState<Poem[]>([]);
  const [selectedPoemId, setSelectedPoemId] = useState<string>(CURATED_POEMS[0].id);
  const [firestoreStories, setFirestoreStories] = useState<HindiStory[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<string>(CURATED_STORIES[0].id);
  const [loadingPoems, setLoadingPoems] = useState<boolean>(false);
  const [authMessage, setAuthMessage] = useState<string>('');

  // Discover filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [eraFilter, setEraFilter] = useState<'सभी' | PoemEra>('सभी');
  const [formFilter, setFormFilter] = useState<'सभी' | PoemForm>('सभी');
  const [moodFilter, setMoodFilter] = useState<string>('सभी');

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user profile when authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      return;
    }
    void loadOrCreateUserProfile(user)
      .then((loaded) => setProfile(loaded))
      .catch((err) => {
        console.error(err);
      });
  }, [authReady, user]);

  // Load public poems & stories from Firestore
  const refreshPoems = async () => {
    setLoadingPoems(true);
    try {
      const [remotePoems, remoteStories] = await Promise.all([
        fetchPublicPoems().catch(() => [] as Poem[]),
        fetchPublicStories().catch(() => [] as HindiStory[]),
      ]);
      setFirestorePoems(remotePoems);
      setFirestoreStories(remoteStories);
    } finally {
      setLoadingPoems(false);
    }
  };

  useEffect(() => {
    void refreshPoems();
  }, [user?.uid]);

  useEffect(() => {
    if (!user) return;
    for (const poem of firestorePoems) {
      if (poem.authorUid === user.uid && isAyushPeedaPoem(poem)) {
        void syncPoemSceneryUpgrade(poem);
      }
    }
  }, [user, firestorePoems]);

  // Merge canonical curated poems with Firestore poems without duplicating IDs
  const allPoems = useMemo(() => {
    const byId = new Map<string, Poem>();
    for (const p of CURATED_POEMS) {
      byId.set(p.id, p);
    }
    for (const remote of firestorePoems) {
      const existingCanonical = byId.get(remote.id);
      if (existingCanonical) {
        byId.set(remote.id, {
          ...existingCanonical,
          critiqueCount: remote.critiqueCount,
        });
      } else {
        byId.set(remote.id, remote);
      }
    }
    return Array.from(byId.values());
  }, [firestorePoems]);

  // Merge curated stories with Firestore stories
  const allStories = useMemo(() => {
    const byId = new Map<string, HindiStory>();
    for (const s of CURATED_STORIES) {
      byId.set(s.id, s);
    }
    for (const remote of firestoreStories) {
      if (!byId.has(remote.id)) {
        byId.set(remote.id, remote);
      }
    }
    return Array.from(byId.values());
  }, [firestoreStories]);

  const activePoem = useMemo(
    () => allPoems.find((p) => p.id === selectedPoemId) || allPoems[0],
    [allPoems, selectedPoemId]
  );

  const activeStory = useMemo(
    () => allStories.find((s) => s.id === selectedStoryId) || allStories[0],
    [allStories, selectedStoryId]
  );

  const activeMoods = profile?.preferredMoods ?? guestMoods;
  const activeForms = profile?.preferredForms ?? guestForms;
  const activeSavedIds = profile?.savedPoemIds ?? guestSavedIds;

  const handleSignIn = async () => {
    setAuthMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthMessage('Google प्रवेश पूरा नहीं हो सका। कृपया पॉपअप अनुमति जाँचकर पुनः प्रयास करें।');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(null);
  };

  const handleToggleSave = async (poemId: string) => {
    const next = activeSavedIds.includes(poemId)
      ? activeSavedIds.filter((id) => id !== poemId)
      : [...activeSavedIds, poemId];

    if (user && profile) {
      setProfile({ ...profile, savedPoemIds: next });
      await updateUserProfilePreferences(user.uid, { savedPoemIds: next });
    } else {
      setGuestSavedIds(next);
    }
  };

  const handleUpdatePreferences = async (moods: string[], forms: PoemForm[]) => {
    if (user && profile) {
      setProfile({ ...profile, preferredMoods: moods, preferredForms: forms });
      await updateUserProfilePreferences(user.uid, {
        preferredMoods: moods,
        preferredForms: forms,
      });
    } else {
      setGuestMoods(moods);
      setGuestForms(forms);
    }
  };

  const handleUpdateDisplayName = async (name: string) => {
    if (!user || !profile) return;
    setProfile({ ...profile, displayName: name });
    await updateUserProfilePreferences(user.uid, { displayName: name });
  };

  const handleOpenPoem = (poem: Poem) => {
    setSelectedPoemId(poem.id);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishedPoem = (newPoem: Poem) => {
    setFirestorePoems((prev) => [newPoem, ...prev]);
    setSelectedPoemId(newPoem.id);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePoem = async (poemId: string) => {
    await deletePoemById(poemId);
    setFirestorePoems((prev) => prev.filter((p) => p.id !== poemId));
  };

  const handleOpenStory = (story: HindiStory) => {
    setSelectedStoryId(story.id);
    setView('storyReader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteStory = async (storyId: string) => {
    await deleteStoryById(storyId);
    setFirestoreStories((prev) => prev.filter((s) => s.id !== storyId));
  };

  const filteredPoems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPoems.filter((poem) => {
      if (eraFilter !== 'सभी' && poem.era !== eraFilter) return false;
      if (formFilter !== 'सभी' && poem.form !== formFilter) return false;
      if (moodFilter !== 'सभी' && !poem.moods.includes(moodFilter)) return false;
      if (q) {
        const hay = `${poem.title} ${poem.poetName} ${poem.lines.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allPoems, eraFilter, formFilter, moodFilter, searchQuery]);

  const myPublishedPoems = useMemo(() => {
    if (!user) return [];
    return firestorePoems.filter((p) => p.authorUid === user.uid && !p.isCanonical);
  }, [firestorePoems, user]);

  const myPublishedStories = useMemo(() => {
    if (!user) return [];
    return firestoreStories.filter((s) => s.authorUid === user.uid && !s.isCanonical);
  }, [firestoreStories, user]);

  const featuredPoem = allPoems[0];

  return (
    <div className="min-h-screen flex flex-col text-[#1C1917]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FBF7F0]/95 backdrop-blur-md border-b border-[#DDD3C2]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Calligraphy Wordmark */}
          <button
            type="button"
            onClick={() => setView('discover')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3412] rounded-md shrink-0"
          >
            <CalligraphyLogo size="sm" />
          </button>

          {/* Zone 2: 5 Single-line Navigation Links */}
          <nav
            aria-label="मुख्य नेविगेशन"
            className="hidden md:flex items-center gap-7 text-sm font-ui-hi font-medium text-[#57534E]"
          >
            <button
              type="button"
              onClick={() => setView('discover')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'discover' || view === 'reader'
                  ? 'text-[#1C1917] border-b border-[#9A3412]'
                  : ''
              }`}
            >
              काव्य संग्रह
            </button>
            <button
              type="button"
              onClick={() => setView('stories')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'stories' || view === 'storyReader' || view === 'composeStory'
                  ? 'text-[#1C1917] border-b border-[#9A3412]'
                  : ''
              }`}
            >
              कहानियाँ
            </button>
            <button
              type="button"
              onClick={() => setView('readingList')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'readingList' ? 'text-[#1C1917] border-b border-[#9A3412]' : ''
              }`}
            >
              पठन सूची
            </button>
            <button
              type="button"
              onClick={() => setView('compose')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'compose' ? 'text-[#1C1917] border-b border-[#9A3412]' : ''
              }`}
            >
              साझा करें
            </button>
            <button
              type="button"
              onClick={() => setView('profile')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'profile' ? 'text-[#1C1917] border-b border-[#9A3412]' : ''
              }`}
            >
              प्रोफ़ाइल
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setView('compose')}
                className="px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
              >
                कविता लिखें
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0"
              >
                प्रवेश करें
              </button>
            )}
          </div>
        </div>

        {/* Compact Mobile Navigation Strip */}
        <nav
          aria-label="मोबाइल नेविगेशन"
          className="md:hidden flex items-center justify-around border-t border-[#DDD3C2] px-2 py-2 text-xs font-ui-hi text-[#57534E]"
        >
          <button
            type="button"
            onClick={() => setView('discover')}
            className={view === 'discover' || view === 'reader' ? 'text-[#9A3412] font-semibold' : ''}
          >
            संग्रह
          </button>
          <button
            type="button"
            onClick={() => setView('stories')}
            className={
              view === 'stories' || view === 'storyReader' || view === 'composeStory'
                ? 'text-[#9A3412] font-semibold'
                : ''
            }
          >
            कहानियाँ
          </button>
          <button
            type="button"
            onClick={() => setView('readingList')}
            className={view === 'readingList' ? 'text-[#9A3412] font-semibold' : ''}
          >
            पठन सूची
          </button>
          <button
            type="button"
            onClick={() => setView('compose')}
            className={view === 'compose' ? 'text-[#9A3412] font-semibold' : ''}
          >
            साझा करें
          </button>
          <button
            type="button"
            onClick={() => setView('profile')}
            className={view === 'profile' ? 'text-[#9A3412] font-semibold' : ''}
          >
            प्रोफ़ाइल
          </button>
        </nav>
      </header>

      {authMessage && (
        <div className="bg-[#EFE6D6] border-b border-[#DDD3C2] px-6 py-2.5 text-center text-xs font-ui-hi text-[#9A3412]">
          {authMessage}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {view === 'discover' && (
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-12">
            {/* Editorial Split Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-10 border-b border-[#DDD3C2]">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                <p className="text-xs font-ui-hi text-[#9A3412]">
                  शास्त्रीय एवं समकालीन हिंदी-उर्दू काव्य संकलन
                </p>
                <h1 className="font-display-hi text-4xl sm:text-5xl text-[#1C1917] leading-[1.2] text-balance">
                  जहाँ हर कविता अपने दृश्य में साँस लेती है
                </h1>
                <p className="font-prose-hi text-lg text-[#57534E] leading-relaxed max-w-xl">
                  ग़ालिब, कबीर, महादेवी और फ़ैज़ से लेकर आज की नई कलमों तक—हर रचना को उसके भाव-अनुरूप दृश्य के भीतर पढ़ें, अर्थ समझें और पंक्ति-दर-पंक्ति सजीव संवाद करें।
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleOpenPoem(featuredPoem)}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap"
                  >
                    <span>प्रमुख रचना पढ़ें</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('readingList')}
                    className="px-5 py-3 text-sm font-ui-hi font-medium text-[#1C1917] border border-[#DDD3C2] bg-[#F5EFE4] hover:bg-[#EFE6D6] rounded-lg transition-colors whitespace-nowrap"
                  >
                    मेरी पठन सूची सँवारें
                  </button>
                </div>
              </div>

              {/* Matching Height Hero Visual Frame */}
              <div className="lg:col-span-6">
                <button
                  type="button"
                  onClick={() => handleOpenPoem(featuredPoem)}
                  className="group relative w-full h-full min-h-[290px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-[#DDD3C2] text-left block"
                >
                  <SceneryStage
                    sceneryUrl={featuredPoem.sceneryUrl}
                    sceneryCaption={featuredPoem.sceneryCaption}
                    title={featuredPoem.title}
                    variant="card"
                    className="w-full h-full group-hover:scale-[1.02] transition-transform duration-700"
                  />
                  <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-[#FBF7F0]">
                    <p className="text-xs font-ui-hi opacity-85 mb-1.5">
                      संध्या की चुनी हुई रचना · {featuredPoem.poetName}
                    </p>
                    <p className="font-display-hi text-2xl sm:text-3xl leading-snug mb-2">
                      {featuredPoem.title}
                    </p>
                    <p className="font-prose-hi text-sm sm:text-base opacity-90 line-clamp-2">
                      “{featuredPoem.lines.slice(0, 2).join(' ')}”
                    </p>
                  </div>
                </button>
              </div>
            </section>

            {/* Discovery Filter & Search Toolbar */}
            <section aria-label="कविता खोज और फ़िल्टर" className="space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="कवि, शीर्षक या पंक्ति खोजें…"
                    className="w-full pl-10 pr-4 py-2.5 text-sm font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                {/* Era & Form Segmented Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg">
                    {(['सभी', ...ALL_ERAS] as const).map((era) => (
                      <button
                        key={era}
                        type="button"
                        onClick={() => setEraFilter(era)}
                        className={`px-3 py-1.5 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                          eraFilter === era
                            ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {era}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg overflow-x-auto">
                    {(['सभी', ...ALL_FORMS] as const).map((form) => (
                      <button
                        key={form}
                        type="button"
                        onClick={() => setFormFilter(form)}
                        className={`px-3 py-1.5 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                          formFilter === form
                            ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {form}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Mood Selector Row */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-ui-hi text-[#78716C] mr-1">मनोभाव (रस):</span>
                {(['सभी', ...ALL_MOODS] as const).map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => setMoodFilter(mood)}
                    className={`px-3 py-1 text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap ${
                      moodFilter === mood
                        ? 'bg-[#9A3412] text-[#FBF7F0]'
                        : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]'
                    }`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
            </section>

            {/* Poetry Cards Grid */}
            <section aria-label="कविता सूची">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display-hi text-2xl text-[#1C1917]">काव्य वीथिका</h2>
                <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                  {loadingPoems ? 'संकलन लोड हो रहा है…' : `${filteredPoems.length} रचनाएँ`}
                </span>
              </div>

              {filteredPoems.length === 0 ? (
                <div className="py-16 text-center bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl">
                  <p className="font-prose-hi text-lg text-[#57534E] mb-3">
                    चयनित फ़िल्टर के अनुसार कोई कविता नहीं मिली।
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setEraFilter('सभी');
                      setFormFilter('सभी');
                      setMoodFilter('सभी');
                    }}
                    className="px-4 py-2 text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg"
                  >
                    सभी फ़िल्टर हटाएँ
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {filteredPoems.map((poem) => {
                    const isSaved = activeSavedIds.includes(poem.id);
                    return (
                      <article
                        key={poem.id}
                        className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#C7B8A1]"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() => handleOpenPoem(poem)}
                            className="relative aspect-[16/10] w-full overflow-hidden block text-left"
                          >
                            <SceneryStage
                              sceneryUrl={poem.sceneryUrl}
                              sceneryCaption={poem.sceneryCaption}
                              title={poem.title}
                              variant="card"
                              className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                            />
                            <div className="absolute bottom-3 left-4 right-4 text-[#FBF7F0]">
                              <p className="text-xs font-ui-hi opacity-90 line-clamp-1">
                                {poem.sceneryCaption}
                              </p>
                            </div>
                          </button>

                          <div className="p-6">
                            {/* Zero-pill clean unboxed metadata */}
                            <div className="flex items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-2">
                              <span>{poem.era}</span>
                              <span aria-hidden="true">·</span>
                              <span>{poem.form}</span>
                              <span aria-hidden="true">·</span>
                              <span>{poem.language}</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleOpenPoem(poem)}
                              className="text-left block w-full"
                            >
                              <h3 className="font-display-hi text-2xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                                {poem.title}
                              </h3>
                            </button>

                            <p className="font-prose-hi text-sm text-[#9A3412] mt-1 mb-4">
                              {poem.poetName}
                            </p>

                            <p className="font-prose-hi text-base text-[#57534E] leading-relaxed line-clamp-2">
                              {poem.lines.slice(0, 2).join('\n')}
                            </p>
                          </div>
                        </div>

                        <div className="px-6 py-4 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                          <button
                            type="button"
                            onClick={() => handleOpenPoem(poem)}
                            className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#9A3412] transition-colors"
                          >
                            <span>पढ़ें व समीक्षा करें</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <div className="flex items-center gap-3 text-[#78716C]">
                            <span className="tabular-nums">{poem.moods.slice(0, 2).join(' · ')}</span>
                            <button
                              type="button"
                              onClick={() => void handleToggleSave(poem.id)}
                              title={isSaved ? 'पठन सूची से हटाएँ' : 'पठन सूची में सहेजें'}
                              className="p-1 hover:text-[#9A3412] transition-colors"
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                              ) : (
                                <Bookmark className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {view === 'reader' && activePoem && (
          <PoemReaderView
            poem={activePoem}
            user={user}
            isSaved={activeSavedIds.includes(activePoem.id)}
            onToggleSave={(id) => void handleToggleSave(id)}
            onBack={() => setView('discover')}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {view === 'stories' && (
          <StoriesSectionView
            stories={allStories}
            onOpenStory={(story) => {
              setSelectedStoryId(story.id);
              setView('storyReader');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartComposeStory={() => {
              setView('composeStory');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'storyReader' && activeStory && (
          <StoryReaderView
            story={activeStory}
            user={user}
            onBack={() => setView('stories')}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {view === 'composeStory' && (
          <ComposeStoryView
            user={user}
            onSignIn={() => void handleSignIn()}
            onBack={() => setView('stories')}
            onPublished={(newStory) => {
              setFirestoreStories((prev) => [newStory, ...prev]);
              setSelectedStoryId(newStory.id);
              setView('storyReader');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'readingList' && (
          <ReadingListView
            poems={allPoems}
            preferredMoods={activeMoods}
            preferredForms={activeForms}
            savedPoemIds={activeSavedIds}
            onUpdatePreferences={(m, f) => void handleUpdatePreferences(m, f)}
            onToggleSave={(id) => void handleToggleSave(id)}
            onOpenPoem={handleOpenPoem}
          />
        )}

        {view === 'compose' && (
          <ComposePoemView
            user={user}
            onSignIn={() => void handleSignIn()}
            onPublished={handlePublishedPoem}
          />
        )}

        {view === 'profile' && (
          <ProfileView
            user={user}
            profile={profile}
            myPoems={myPublishedPoems}
            myStories={myPublishedStories}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onUpdateDisplayName={handleUpdateDisplayName}
            onOpenPoem={handleOpenPoem}
            onDeletePoem={handleDeletePoem}
            onOpenStory={handleOpenStory}
            onDeleteStory={handleDeleteStory}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      {view !== 'reader' && (
        <footer className="border-t border-[#DDD3C2] bg-[#F5EFE4] mt-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs font-ui-hi text-[#78716C]">
            <span>शब्दसंध्या — हिंदी एवं उर्दू काव्य, कथाएँ और सजीव विमर्श</span>
            <div className="flex items-center gap-6">
              <button type="button" onClick={() => setView('discover')} className="hover:text-[#1C1917]">
                काव्य संग्रह
              </button>
              <button type="button" onClick={() => setView('stories')} className="hover:text-[#1C1917]">
                कहानियाँ
              </button>
              <button type="button" onClick={() => setView('readingList')} className="hover:text-[#1C1917]">
                पठन सूची
              </button>
              <button type="button" onClick={() => setView('compose')} className="hover:text-[#1C1917]">
                रचना साझा करें
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
