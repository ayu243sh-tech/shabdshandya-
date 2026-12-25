import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  Search,
  ArrowRight,
  Award,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Heart,
  Lock,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { auth, ensureFirestoreConnection, googleProvider } from './lib/firebase';
import { CURATED_POEMS } from './data/curatedPoems';
import { CURATED_STORIES } from './data/curatedStories';
import { SCHOOL_SERIES_CHAPTERS } from './data/schoolSeriesPoems';
import { SANGAM_SERIES_CHAPTERS } from './data/sangamSeriesPoems';
import { GHAT_SERIES_CHAPTERS } from './data/ghatSeriesPoems';
import {
  getTodayMainPagePoems,
  isProtectedPoem,
} from './utils/archiveAccess';
import {
  ALL_MOODS,
  AppNotification,
  HindiStory,
  Poem,
  PoemForm,
  PoemLike,
  PoetPublicProfile,
  UserConnection,
  UserPreferenceProfile,
} from './types/poetry';
import {
  deletePoemById,
  deleteStoryById,
  fetchPublicPoems,
  fetchPublicStories,
  isAllowedPoetPoem,
  isAyushPeedaPoem,
  loadOrCreateUserProfile,
  syncPoemSceneryUpgrade,
  updateUserProfilePreferences,
} from './services/poetryService';
import {
  fetchConnections,
  fetchPoemLikes,
  fetchPublicPoets,
  syncPublicPoetProfile,
  toggleFollowPoet,
  togglePoemLike,
} from './services/socialService';
import {
  createNotification,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from './services/mushairaAndNotificationsService';
import { recordSiteVisit } from './services/visitTrackingService';
import { CalligraphyLogo } from './components/CalligraphyLogo';
import { SceneryStage } from './components/SceneryStage';
import { PoemReaderView } from './components/PoemReaderView';
import { ComposePoemView } from './components/ComposePoemView';
import { ReadingListView } from './components/ReadingListView';
import { ProfileView } from './components/ProfileView';
import { StoriesSectionView } from './components/StoriesSectionView';
import { StoryReaderView } from './components/StoryReaderView';
import { ComposeStoryView } from './components/ComposeStoryView';
import { ShareModal, ShareTarget } from './components/ShareModal';
import { PoetProfileModal } from './components/PoetProfileModal';
import { NotificationsPanel } from './components/NotificationsPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { FounderArchiveFolder } from './components/FounderArchiveFolder';
import { GaonSeriesFolder } from './components/GaonSeriesFolder';
import { SeriesArchiveFolder } from './components/SeriesArchiveFolder';
import { FolderDetailView, FolderId } from './components/FolderDetailView';
import { PrivateArchiveModal, UnlockPromptReason } from './components/PrivateArchiveModal';
import { LoginGateModal } from './components/LoginGateModal';
import { DatedNotesSection } from './components/DatedNotesSection';
import { BooksSectionView } from './components/BooksSectionView';
import {
  FestiveHeaderRibbon,
  FestiveSnowfall,
  HollyCornerMark,
} from './components/FestiveDecor';
import { WinterContestModal } from './components/WinterContestModal';
import { ConstellationSkyView } from './components/ConstellationSkyView';
import { DEMO_CONTEST_ENTRIES } from './data/winterContestDemoEntries';
import contestHeroArt from './assets/images/christmas_newyear_contest_hero_1797847074499.jpg';

type AppView =
  | 'discover'
  | 'books'
  | 'sky'
  | 'folderDetail'
  | 'reader'
  | 'stories'
  | 'storyReader'
  | 'composeStory'
  | 'readingList'
  | 'compose'
  | 'profile';

type PendingUnlockAction =
  | { type: 'folder'; folderId: FolderId }
  | { type: 'stories' }
  | { type: 'composeStory' }
  | { type: 'poem'; poem: Poem; fromFolderId?: FolderId }
  | { type: 'story'; story: HindiStory; fromFolderId?: FolderId };

const DEFAULT_PUBLIC_POEM_ID = 'ek-ladka-mohabbat-ek-ladke-ki';

export default function App() {
  const [view, setView] = useState<AppView>('discover');
  const [autoOpenBook, setAutoOpenBook] = useState<boolean>(false);
  const [contestModalOpen, setContestModalOpen] = useState<boolean>(false);
  const [contestInitialTab, setContestInitialTab] = useState<'submit' | 'entries'>('submit');
  const [activeFolderId, setActiveFolderId] = useState<FolderId>('founder');
  const [returnFolderId, setReturnFolderId] = useState<FolderId | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserPreferenceProfile | null>(null);
  const [poetProfile, setPoetProfile] = useState<PoetPublicProfile | null>(null);

  // Server-verified in-memory passcode unlock state for Maurya Sahab's folder, Kahaniyan, & Ayush subfolder
  const [vaultToken, setVaultToken] = useState<string | null>(null);
  const [ayushToken, setAyushToken] = useState<string | null>(null);
  const isVaultUnlocked = Boolean(vaultToken);
  const isAyushUnlocked = Boolean(ayushToken);
  const [unlockPromptReason, setUnlockPromptReason] = useState<UnlockPromptReason | null>(null);
  const [pendingUnlockAction, setPendingUnlockAction] = useState<PendingUnlockAction | null>(null);
  const handledDeepLinkRef = useRef(false);

  // Local fallback preferences when signed out
  const [guestMoods, setGuestMoods] = useState<string[]>(['शांत', 'विरह']);
  const [guestForms, setGuestForms] = useState<PoemForm[]>(['ग़ज़ल', 'मुक्तछंद']);
  const [guestSavedIds, setGuestSavedIds] = useState<string[]>([]);

  // Poems & Stories state
  const [firestorePoems, setFirestorePoems] = useState<Poem[]>([]);
  const [selectedPoemId, setSelectedPoemId] = useState<string>(DEFAULT_PUBLIC_POEM_ID);
  const [editingPoem, setEditingPoem] = useState<Poem | null>(null);
  const [firestoreStories, setFirestoreStories] = useState<HindiStory[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<string>(CURATED_STORIES[0].id);
  const [loadingPoems, setLoadingPoems] = useState<boolean>(false);
  const [authMessage, setAuthMessage] = useState<string>('');
  const [signingIn, setSigningIn] = useState<boolean>(false);

  // Social State
  const [poets, setPoets] = useState<PoetPublicProfile[]>([]);
  const [connections, setConnections] = useState<UserConnection[]>([]);
  const [poemLikes, setPoemLikes] = useState<PoemLike[]>([]);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [activePoetModal, setActivePoetModal] = useState<PoetPublicProfile | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);

  // Discover filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [moodFilter, setMoodFilter] = useState<string>('सभी');

  const openContest = (tab: 'submit' | 'entries' = 'submit') => {
    setContestInitialTab(tab);
    setContestModalOpen(true);
  };

  // Auth listener + redirect result handling
  useEffect(() => {
    void getRedirectResult(auth).catch((err: unknown) => {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setAuthMessage(
          `इस डोमेन (${host}) से Google लॉगिन के लिए इसे Firebase Console → Authentication → Settings → Authorized domains में जोड़ें।`
        );
      } else if (code && code !== 'auth/no-current-user') {
        setAuthMessage('Google प्रवेश पूरा नहीं हो सका। कृपया पुनः प्रयास करें।');
      }
    });

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user private + public literary profile when authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setPoetProfile(null);
      return;
    }
    void loadOrCreateUserProfile(user)
      .then(async (loaded) => {
        setProfile(loaded);
        try {
          const publicDoc = await syncPublicPoetProfile(user, {
            displayName: loaded.displayName,
          });
          setPoetProfile(publicDoc);
          setPoets((prev) => {
            const exists = prev.some((p) => p.uid === publicDoc.uid);
            return exists
              ? prev.map((p) => (p.uid === publicDoc.uid ? publicDoc : p))
              : [publicDoc, ...prev];
          });
        } catch (err) {
          console.error(err);
        }
      })
      .catch((err) => {
        console.error(err);
      });
  }, [authReady, user]);

  // Real-time user-scoped notifications listener
  useEffect(() => {
    if (!authReady || !user) {
      setNotifications([]);
      return;
    }
    return subscribeToNotifications(user.uid, setNotifications);
  }, [authReady, user]);

  // Load public poems, stories, and poet social data
  const refreshSocialData = async (uidOverride?: string) => {
    const activeUid = uidOverride ?? auth.currentUser?.uid ?? user?.uid;
    const [remotePoets, remoteConnections, remoteLikes] = await Promise.all([
      fetchPublicPoets().catch(() => [] as PoetPublicProfile[]),
      fetchConnections(activeUid).catch(() => [] as UserConnection[]),
      fetchPoemLikes().catch(() => [] as PoemLike[]),
    ]);
    setPoets(remotePoets);
    setConnections(remoteConnections);
    setPoemLikes(remoteLikes);
  };

  const refreshPoems = async (forceProbe = false) => {
    const canReachBackend = await ensureFirestoreConnection(forceProbe);
    if (!canReachBackend) {
      return;
    }

    setLoadingPoems(true);
    try {
      const [remotePoems, remoteStories] = await Promise.all([
        fetchPublicPoems().catch(() => [] as Poem[]),
        fetchPublicStories().catch(() => [] as HindiStory[]),
        refreshSocialData(),
      ]);
      setFirestorePoems(remotePoems);
      setFirestoreStories(remoteStories);
    } finally {
      setLoadingPoems(false);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    void refreshPoems();

    const handleOnline = () => {
      void refreshPoems(true);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authReady, user?.uid]);

  // Silent website visit logging (runs once per page load once auth settles)
  useEffect(() => {
    if (!authReady) return;
    void recordSiteVisit(user);
  }, [authReady]);

  useEffect(() => {
    if (!user) return;
    for (const poem of firestorePoems) {
      if (poem.authorUid === user.uid && isAyushPeedaPoem(poem)) {
        void syncPoemSceneryUpgrade(poem);
      }
    }
  }, [user, firestorePoems]);

  // Merge canonical curated poems with Firestore poems (strictly Maurya Sahab & Mirza Ghalib)
  const allPoems = useMemo(() => {
    const byId = new Map<string, Poem>();
    for (const p of CURATED_POEMS) {
      if (isAllowedPoetPoem(p)) {
        byId.set(p.id, p);
      }
    }
    for (const remote of firestorePoems) {
      if (!isAllowedPoetPoem(remote)) continue;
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

  const mainPagePoems = useMemo(() => {
    return getTodayMainPagePoems(allPoems);
  }, [allPoems]);

  const accessiblePoems = useMemo(
    () => (isVaultUnlocked ? allPoems : allPoems.filter((p) => !isProtectedPoem(p))),
    [allPoems, isVaultUnlocked]
  );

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

  const accessibleStories = useMemo(
    () => (isVaultUnlocked ? allStories : []),
    [allStories, isVaultUnlocked]
  );

  // Deep-link URL handling (?poem=... / ?story=...) with passcode protection
  useEffect(() => {
    if (handledDeepLinkRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const poemParam = params.get('poem');
    const storyParam = params.get('story');

    if (poemParam) {
      const targetPoem = allPoems.find((p) => p.id === poemParam);
      if (targetPoem) {
        handledDeepLinkRef.current = true;
        if (isProtectedPoem(targetPoem) && !isVaultUnlocked) {
          setPendingUnlockAction({ type: 'poem', poem: targetPoem });
          setUnlockPromptReason('poem');
        } else {
          setSelectedPoemId(poemParam);
          setView('reader');
        }
      }
    } else if (storyParam) {
      const targetStory = allStories.find((s) => s.id === storyParam);
      if (targetStory) {
        handledDeepLinkRef.current = true;
        if (!isVaultUnlocked) {
          setPendingUnlockAction({ type: 'story', story: targetStory });
          setUnlockPromptReason('story');
        } else {
          setSelectedStoryId(storyParam);
          setView('storyReader');
        }
      }
    } else {
      handledDeepLinkRef.current = true;
    }
  }, [allPoems, allStories, isVaultUnlocked]);

  const activePoem = useMemo(() => {
    const found = allPoems.find((p) => p.id === selectedPoemId);
    if (found && (isVaultUnlocked || !isProtectedPoem(found))) {
      return found;
    }
    return mainPagePoems[0] || accessiblePoems[0] || allPoems[0];
  }, [allPoems, selectedPoemId, isVaultUnlocked, mainPagePoems, accessiblePoems]);

  const activeStory = useMemo(
    () => allStories.find((s) => s.id === selectedStoryId) || allStories[0],
    [allStories, selectedStoryId]
  );

  const activeMoods = profile?.preferredMoods ?? guestMoods;
  const activeForms = profile?.preferredForms ?? guestForms;
  const activeSavedIds = profile?.savedPoemIds ?? guestSavedIds;
  const activeDisplayName = profile?.displayName || user?.displayName || 'साहित्यकार';

  // Likes & Follow derived lookup maps
  const likeCountByPoemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const like of poemLikes) {
      map.set(like.poemId, (map.get(like.poemId) || 0) + 1);
    }
    return map;
  }, [poemLikes]);

  const likedPoemIds = useMemo(() => {
    const set = new Set<string>();
    if (!user) return set;
    for (const like of poemLikes) {
      if (like.userUid === user.uid) set.add(like.poemId);
    }
    return set;
  }, [poemLikes, user]);

  const followingUids = useMemo(() => {
    const set = new Set<string>();
    if (!user) return set;
    for (const c of connections) {
      if (c.followerUid === user.uid) set.add(c.targetUid);
    }
    return set;
  }, [connections, user]);

  const handleSignIn = async () => {
    setAuthMessage('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          setAuthMessage('पॉपअप अवरुद्ध होने के कारण रीडायरेक्ट प्रवेश भी प्रारंभ नहीं हो सका। कृपया ब्राउज़र अनुमति जाँचें।');
        }
      } else if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setAuthMessage(
          `इस डोमेन (${host}) से लॉगिन अभी अनुमत नहीं है। कृपया Firebase Console → Authentication → Settings → Authorized domains में "${host}" जोड़ें।`
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthMessage('Google प्रवेश विंडो बंद कर दी गई। लॉगिन के लिए पुनः “Google से लॉग-इन करें” दबाएँ।');
      } else {
        setAuthMessage(
          `Google प्रवेश पूरा नहीं हो सका${code ? ` (${code})` : ''}। कृपया पॉपअप अनुमति जाँचकर पुनः प्रयास करें।`
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(null);
    setPoetProfile(null);
    setVaultToken(null);
    setAyushToken(null);
    setReturnFolderId(null);
    setView('discover');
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

  const handleToggleLikePoem = async (poemId: string) => {
    if (!user) {
      await handleSignIn();
      return;
    }
    const currentlyLiked = likedPoemIds.has(poemId);
    const likeId = `${poemId}__${user.uid}`;

    // Optimistic update
    setPoemLikes((prev) =>
      currentlyLiked
        ? prev.filter((l) => l.id !== likeId)
        : [
            ...prev,
            {
              id: likeId,
              poemId,
              userUid: user.uid,
              userName: activeDisplayName,
              createdAtMs: Date.now(),
            },
          ]
    );

    try {
      const nowLiked = await togglePoemLike(poemId, user, activeDisplayName, currentlyLiked);
      if (nowLiked && !currentlyLiked) {
        const targetPoem = allPoems.find((p) => p.id === poemId);
        if (targetPoem) {
          void createNotification({
            recipientUid: targetPoem.authorUid,
            sender: user,
            senderName: activeDisplayName,
            type: 'like',
            targetType: 'poem',
            targetId: targetPoem.id,
            targetTitle: targetPoem.title,
            message: 'ने आपकी कविता पर ‘वाह’ कहा।',
          });
        }
      }
    } catch {
      void refreshSocialData();
    }
  };

  const handleToggleFollow = async (targetPoet: PoetPublicProfile) => {
    if (!user) {
      await handleSignIn();
      return;
    }
    if (targetPoet.uid === user.uid || targetPoet.uid === 'canonical-archive') return;

    const currentlyFollowing = followingUids.has(targetPoet.uid);
    const connId = `${user.uid}__${targetPoet.uid}`;

    // Optimistic update
    setConnections((prev) =>
      currentlyFollowing
        ? prev.filter((c) => c.id !== connId)
        : [
            ...prev,
            {
              id: connId,
              followerUid: user.uid,
              targetUid: targetPoet.uid,
              followerName: activeDisplayName,
              targetName: targetPoet.displayName,
              createdAtMs: Date.now(),
            },
          ]
    );
    setPoets((prev) =>
      prev.map((p) => {
        if (p.uid === targetPoet.uid) {
          return {
            ...p,
            followersCount: Math.max(0, p.followersCount + (currentlyFollowing ? -1 : 1)),
          };
        }
        if (p.uid === user.uid) {
          return {
            ...p,
            followingCount: Math.max(0, p.followingCount + (currentlyFollowing ? -1 : 1)),
          };
        }
        return p;
      })
    );

    try {
      const nowFollowing = await toggleFollowPoet(
        user,
        activeDisplayName,
        targetPoet.uid,
        targetPoet.displayName,
        currentlyFollowing
      );
      if (nowFollowing && !currentlyFollowing) {
        void createNotification({
          recipientUid: targetPoet.uid,
          sender: user,
          senderName: activeDisplayName,
          type: 'follow',
          targetType: 'poet',
          targetId: user.uid,
          targetTitle: '',
          message: 'अब शब्दसंध्या पर आपकी रचनाओं का अनुसरण कर रहे हैं।',
        });
      }
    } finally {
      void refreshSocialData();
    }
  };

  const handleOpenPoetProfile = (uid: string, fallbackName = 'साहित्यकार') => {
    if (!uid || uid === 'canonical-archive') return;
    const found = poets.find((p) => p.uid === uid);
    if (found) {
      setActivePoetModal(found);
      return;
    }
    const samplePoem = allPoems.find((p) => p.authorUid === uid);
    setActivePoetModal({
      uid,
      displayName: samplePoem?.poetName || fallbackName,
      bio: 'शब्दसंध्या समुदाय के सक्रिय साहित्यकार व पाठक।',
      favoriteForm: samplePoem?.form || 'ग़ज़ल',
      followersCount: 0,
      followingCount: 0,
    });
  };

  const handleOpenShareForPoem = (poem: Poem) => {
    setShareTarget({
      type: 'poem',
      id: poem.id,
      title: poem.title,
      author: poem.poetName,
      excerpt: poem.lines.slice(0, 2).join(' / '),
      imageUrl: poem.sceneryUrl,
      lines: poem.lines,
    });
  };

  const handleOpenShareForStory = (story: HindiStory) => {
    setShareTarget({
      type: 'story',
      id: story.id,
      title: story.title,
      author: story.authorName,
      excerpt: story.summary,
      imageUrl: story.coverImageUrl,
    });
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
    await Promise.all([
      updateUserProfilePreferences(user.uid, { displayName: name }),
      syncPublicPoetProfile(user, { displayName: name }),
    ]);
  };

  const handleUpdatePublicBio = async (bio: string, favoriteForm: PoemForm) => {
    if (!user) return;
    const updated = await syncPublicPoetProfile(user, {
      displayName: activeDisplayName,
      bio,
      favoriteForm,
    });
    setPoetProfile(updated);
    setPoets((prev) => prev.map((p) => (p.uid === updated.uid ? updated : p)));
  };

  const requestUnlock = (reason: UnlockPromptReason, action: PendingUnlockAction) => {
    setPendingUnlockAction(action);
    setUnlockPromptReason(reason);
  };

  const handleVaultUnlocked = (token: string) => {
    const promptReason = unlockPromptReason;
    if (promptReason === 'ayush') {
      setAyushToken(token);
    } else {
      setVaultToken(token);
    }
    setUnlockPromptReason(null);
    const action = pendingUnlockAction;
    setPendingUnlockAction(null);

    if (!action) return;
    if (action.type === 'folder') {
      setActiveFolderId(action.folderId);
      setView('folderDetail');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action.type === 'stories') {
      setView('stories');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action.type === 'composeStory') {
      setView('composeStory');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action.type === 'poem') {
      setReturnFolderId(action.fromFolderId ?? null);
      setSelectedPoemId(action.poem.id);
      setView('reader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action.type === 'story') {
      setReturnFolderId(action.fromFolderId ?? null);
      setSelectedStoryId(action.story.id);
      setView('storyReader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLockVault = () => {
    setVaultToken(null);
    setAyushToken(null);
    setPendingUnlockAction(null);
    setUnlockPromptReason(null);
    if (
      view === 'stories' ||
      view === 'storyReader' ||
      view === 'composeStory' ||
      (view === 'folderDetail' &&
        (activeFolderId === 'founder' ||
          activeFolderId === 'samishtha' ||
          activeFolderId === 'ayush')) ||
      (view === 'reader' && activePoem && isProtectedPoem(activePoem))
    ) {
      setReturnFolderId(null);
      setView('discover');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLockAyush = () => {
    setAyushToken(null);
    if (view === 'folderDetail' && activeFolderId === 'ayush') {
      setActiveFolderId('founder');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenFolder = (folderId: FolderId) => {
    if ((folderId === 'founder' || folderId === 'samishtha') && !isVaultUnlocked) {
      requestUnlock('founder', { type: 'folder', folderId });
      return;
    }
    if (folderId === 'ayush') {
      if (!isVaultUnlocked) {
        requestUnlock('founder', { type: 'folder', folderId: 'founder' });
        return;
      }
      if (!isAyushUnlocked) {
        requestUnlock('ayush', { type: 'folder', folderId: 'ayush' });
        return;
      }
    }
    setActiveFolderId(folderId);
    setView('folderDetail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStoriesView = () => {
    if (!isVaultUnlocked) {
      requestUnlock('stories', { type: 'stories' });
      return;
    }
    setView('stories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenComposeStoryView = () => {
    if (!isVaultUnlocked) {
      requestUnlock('stories', { type: 'composeStory' });
      return;
    }
    setView('composeStory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPoem = (poem: Poem, fromFolderId?: FolderId) => {
    if (isProtectedPoem(poem) && !isVaultUnlocked) {
      requestUnlock('poem', { type: 'poem', poem, fromFolderId });
      return;
    }
    setReturnFolderId(fromFolderId ?? null);
    setSelectedPoemId(poem.id);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewCompose = () => {
    setEditingPoem(null);
    setView('compose');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartEditPoem = (poem: Poem) => {
    if (!user || poem.authorUid !== user.uid || poem.isCanonical) return;
    setEditingPoem(poem);
    setView('compose');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishedPoem = (newPoem: Poem) => {
    setEditingPoem(null);
    setFirestorePoems((prev) => [newPoem, ...prev]);
    setSelectedPoemId(newPoem.id);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdatedPoem = (updatedPoem: Poem) => {
    setFirestorePoems((prev) =>
      prev.map((p) => (p.id === updatedPoem.id ? updatedPoem : p))
    );
    setEditingPoem(null);
    setSelectedPoemId(updatedPoem.id);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePoem = async (poemId: string) => {
    await deletePoemById(poemId);
    setFirestorePoems((prev) => prev.filter((p) => p.id !== poemId));
  };

  const handleOpenStory = (story: HindiStory, fromFolderId?: FolderId) => {
    if (!isVaultUnlocked) {
      requestUnlock('story', { type: 'story', story, fromFolderId });
      return;
    }
    setReturnFolderId(fromFolderId ?? null);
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
    return mainPagePoems.filter((poem) => {
      if (moodFilter !== 'सभी' && !poem.moods.includes(moodFilter)) return false;
      if (q) {
        const hay = `${poem.title} ${poem.poetName} ${poem.lines.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mainPagePoems, moodFilter, searchQuery]);

  const myPublishedPoems = useMemo(() => {
    if (!user) return [];
    return firestorePoems.filter((p) => p.authorUid === user.uid && !p.isCanonical);
  }, [firestorePoems, user]);

  const myPublishedStories = useMemo(() => {
    if (!user) return [];
    return firestoreStories.filter((s) => s.authorUid === user.uid && !s.isCanonical);
  }, [firestoreStories, user]);

  const featuredPoem = mainPagePoems[0] || allPoems[0];
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleSelectNotification = (notif: AppNotification) => {
    if (!notif.read) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
      void markNotificationRead(notif.id);
    }
    setNotificationsOpen(false);
    if (notif.targetType === 'poem') {
      const targetPoem = allPoems.find((p) => p.id === notif.targetId);
      if (targetPoem) handleOpenPoem(targetPoem);
    } else if (notif.targetType === 'story') {
      const targetStory = allStories.find((s) => s.id === notif.targetId);
      if (targetStory) handleOpenStory(targetStory);
    } else if (notif.targetType === 'poet') {
      handleOpenPoetProfile(notif.senderUid, notif.senderName);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FBF7F0] text-[#1C1917] p-6 gap-4">
        <CalligraphyLogo size="lg" />
        <p className="text-sm font-ui-hi text-[#78716C]">लोड हो रहा है…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FBF7F0] text-[#1C1917]">
        <OfflineIndicator />
        <LoginGateModal
          signingIn={signingIn}
          errorMessage={authMessage}
          onSignIn={() => void handleSignIn()}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col text-[#1C1917]">
      {/* Delicate drifting Christmas & New Year snowfall ambience */}
      <FestiveSnowfall />

      {/* Strict 3-Zone Top Bar Contract with Festive Ribbon */}
      <header className="sticky top-0 z-30 bg-[#FBF7F0]/95 backdrop-blur-md border-b border-[#C89B3C]/45 shadow-[0_2px_16px_-10px_rgba(23,59,44,0.28)]">
        <FestiveHeaderRibbon onOpenContest={() => openContest('submit')} />
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Calligraphy Wordmark */}
          <button
            type="button"
            onClick={() => {
              setReturnFolderId(null);
              setView('discover');
            }}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A97B1E] rounded-md shrink-0"
          >
            <CalligraphyLogo size="sm" />
          </button>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            aria-label="मुख्य नेविगेशन"
            className="hidden md:flex items-center gap-7 text-sm font-ui-hi font-medium text-[#57534E]"
          >
            <button
              type="button"
              onClick={() => {
                setReturnFolderId(null);
                setView('discover');
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#121B36] ${
                view === 'discover' || view === 'folderDetail' || view === 'reader'
                  ? 'text-[#121B36] border-b-2 border-[#A97B1E]'
                  : ''
              }`}
            >
              काव्य संग्रह
            </button>
            <button
              type="button"
              onClick={() => {
                setReturnFolderId(null);
                setAutoOpenBook(false);
                setView('books');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#121B36] ${
                view === 'books' ? 'text-[#121B36] border-b-2 border-[#A97B1E]' : ''
              }`}
            >
              पुस्तकें
            </button>
            <button
              type="button"
              onClick={() => {
                setReturnFolderId(null);
                setView('sky');
              }}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#121B36] ${
                view === 'sky' ? 'text-[#121B36] border-b-2 border-[#A97B1E]' : ''
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C9A042]" aria-hidden="true" />
              <span>आकाश</span>
            </button>
            <button
              type="button"
              onClick={() => openContest('entries')}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 pb-0.5 transition-colors text-[#A97B1E] hover:text-[#121B36]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
              <span>प्रतियोगिता</span>
            </button>
            <button
              type="button"
              onClick={handleOpenStoriesView}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#121B36] ${
                view === 'stories' || view === 'storyReader' || view === 'composeStory'
                  ? 'text-[#121B36] border-b-2 border-[#A97B1E]'
                  : ''
              }`}
            >
              {!isVaultUnlocked && <Lock className="w-3.5 h-3.5 text-[#A97B1E]" aria-hidden="true" />}
              <span>कहानियाँ</span>
            </button>
            <button
              type="button"
              onClick={() => setView('profile')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#121B36] ${
                view === 'profile' || view === 'readingList'
                  ? 'text-[#121B36] border-b-2 border-[#A97B1E]'
                  : ''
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
                onClick={handleOpenNewCompose}
                className="px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#C9A042] text-[#0D142C] rounded-lg hover:bg-[#DFB95E] border border-[#C9A042]/60 transition-colors whitespace-nowrap shrink-0"
              >
                कविता लिखें
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#121B36] text-[#FBF5E6] rounded-lg hover:bg-[#1C2A52] border border-[#C9A042]/45 transition-colors whitespace-nowrap shrink-0"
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
            onClick={() => {
              setReturnFolderId(null);
              setView('discover');
            }}
            className={
              view === 'discover' || view === 'folderDetail' || view === 'reader'
                ? 'text-[#9A3412] font-semibold'
                : ''
            }
          >
            संग्रह
          </button>
          <button
            type="button"
            onClick={() => {
              setReturnFolderId(null);
              setAutoOpenBook(false);
              setView('books');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={view === 'books' ? 'text-[#121B36] font-semibold' : ''}
          >
            पुस्तकें
          </button>
          <button
            type="button"
            onClick={() => {
              setReturnFolderId(null);
              setView('sky');
            }}
            className={view === 'sky' ? 'text-[#121B36] font-semibold' : ''}
          >
            आकाश
          </button>
          <button
            type="button"
            onClick={() => openContest('entries')}
            className="text-[#A97B1E] font-semibold"
          >
            प्रतियोगिता
          </button>
          <button
            type="button"
            onClick={handleOpenStoriesView}
            className={`inline-flex items-center gap-1 ${
              view === 'stories' || view === 'storyReader' || view === 'composeStory'
                ? 'text-[#121B36] font-semibold'
                : ''
            }`}
          >
            {!isVaultUnlocked && <Lock className="w-3 h-3" aria-hidden="true" />}
            <span>कहानियाँ</span>
          </button>
          <button
            type="button"
            onClick={() => setView('profile')}
            className={
              view === 'profile' || view === 'readingList' ? 'text-[#9A3412] font-semibold' : ''
            }
          >
            प्रोफ़ाइल
          </button>
        </nav>
      </header>

      <OfflineIndicator />

      {authMessage && (
        <div className="bg-[#EFE6D6] border-b border-[#DDD3C2] px-4 sm:px-6 py-2.5 flex items-center justify-center gap-3 text-xs font-ui-hi text-[#9A3412]">
          <span className="text-center">{authMessage}</span>
          <button
            type="button"
            onClick={() => setAuthMessage('')}
            className="p-1 text-[#57534E] hover:text-[#1C1917] shrink-0"
            aria-label="संदेश बंद करें"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {view === 'discover' && (
          <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-12">
            {/* New Year 2027 Gala Editorial Split Hero */}
            <section className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-10 border-b border-[#C9A042]/45">
              <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
                <p className="inline-flex items-center gap-2 text-xs font-ui-hi font-medium text-[#121B36]">
                  <Sparkles className="w-3.5 h-3.5 text-[#C9A042]" aria-hidden="true" />
                  <span>नववर्ष २०२७ विशेष साहित्य उत्सव</span>
                </p>
                <h1 className="font-display-hi text-4xl sm:text-5xl text-[#121B36] leading-[1.2] text-balance">
                  नववर्ष काव्य-संध्या प्रतियोगिता २०२७
                </h1>
                <p className="font-prose-hi text-lg text-[#4B5162] leading-relaxed max-w-xl">
                  पुराने वर्ष की स्मृतियाँ और नए बरस की उम्मीदों को अपनी कविता, ग़ज़ल या नज़्म में पिरोएँ। शीर्ष ३ विजेताओं को ११ जनवरी २०२७ को “नववर्ष काव्य-रत्न” सम्मान एवं मुख्य पृष्ठ पर विशेष प्रकाशन।
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs font-ui-hi text-[#121B36]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#A97B1E]" aria-hidden="true" />
                    <span>1 – 10 जनवरी 2027</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#C9A042]" aria-hidden="true" />
                    <span>परिणाम: 11 जनवरी 2027</span>
                  </span>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => openContest('submit')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-ui-hi font-medium bg-[#121B36] text-[#FBF5E6] rounded-lg hover:bg-[#1B284E] border border-[#C9A042]/50 shadow-sm transition-colors whitespace-nowrap"
                  >
                    <span>प्रतियोगिता में भाग लें</span>
                    <ArrowRight className="w-4 h-4 text-[#E8C872]" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openContest('entries')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-ui-hi font-medium text-[#121B36] border border-[#121B36]/30 bg-[#F5F0E6] hover:bg-[#EAEFF8] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>सभी प्रतिभागी ({DEMO_CONTEST_ENTRIES.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenPoem(featuredPoem)}
                    className="px-2 py-3 text-sm font-ui-hi font-medium text-[#4B5162] hover:text-[#A97B1E] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                  >
                    प्रमुख रचना पढ़ें
                  </button>
                </div>
              </div>

              {/* Painted New Year 2027 Contest Showcase Banner */}
              <div className="lg:col-span-7 flex items-center">
                <div
                  onClick={() => openContest('submit')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openContest('submit');
                    }
                  }}
                  aria-label="नववर्ष २०२७ काव्य-संध्या प्रतियोगिता खोलें"
                  className="group relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-[#C9A042]/70 bg-[#0D142C] shadow-[0_22px_50px_-20px_rgba(13,20,44,0.58)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A042]"
                >
                  <img
                    src={contestHeroArt}
                    alt="नववर्ष २०२७ साहित्य संध्या चित्रकला"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-700"
                  />

                  {/* Golden New Year Starburst Emblem */}
                  <HollyCornerMark className="absolute top-3 left-3 drop-shadow" />

                  {/* Deep Midnight Indigo Bottom Gradient Scrim */}
                  <div
                    className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#0A1024]/95 via-[#0F1733]/60 to-transparent"
                    aria-hidden="true"
                  />

                  {/* New Year Gala Banner Copy */}
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-wrap items-end justify-between gap-4 text-[#FBF8F1]">
                    <div className="space-y-1 max-w-md">
                      <p className="text-[11px] font-ui-hi tracking-[0.14em] text-[#F0D58C]">
                        शब्दसंध्या · नववर्ष २०२७ आयोजन
                      </p>
                      <h2 className="font-display-hi text-2xl sm:text-3xl leading-snug">
                        अपनी क़लम से सजाएँ नए साल की संध्या
                      </h2>
                      <p className="text-xs sm:text-sm font-ui-hi text-[#F3EEE3]/90">
                        1 – 10 जनवरी 2027 · ग़ज़ल · कविता · नज़्म · दोहा · गीत
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C9A042] text-[#0D142C] text-xs font-ui-hi font-semibold group-hover:bg-[#E2BD63] transition-colors shrink-0">
                      <span>रचना भेजें</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Access Showcase for All 23 UP Contest Entries & Live Voting */}
            <section
              aria-label="प्रतियोगिता के अन्य प्रतिभागियों की कविताएँ"
              className="rounded-2xl bg-[#F5F0E6] border border-[#C9A042]/55 p-5 sm:p-7 space-y-5 shadow-[0_8px_28px_-18px_rgba(18,27,54,0.3)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-ui-hi text-[#A97B1E] font-medium">
                    नववर्ष काव्य-संध्या प्रतियोगिता · प्रतिभागी मंच
                  </p>
                  <h2 className="font-display-hi text-2xl text-[#121B36]">
                    अन्य प्रतिभागियों की कविताएँ ({DEMO_CONTEST_ENTRIES.length}+)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openContest('entries')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#121B36] hover:bg-[#1B284E] text-[#FBF5E6] border border-[#C9A042]/45 text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap"
                >
                  <span>सभी {DEMO_CONTEST_ENTRIES.length} कविताएँ पढ़ें व वोट करें</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#E8C872]" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {DEMO_CONTEST_ENTRIES.slice(0, 3).map((entry, idx) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => openContest('entries')}
                    className="text-left p-4 rounded-xl bg-[#FBF8F1] border border-[#DDD5C4] hover:border-[#C9A042] transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-ui-hi">
                        <span className="text-[#A97B1E] font-medium">
                          #{idx + 1} · {entry.form}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#121B36] font-semibold tabular-nums">
                          <Heart className="w-3 h-3 fill-[#C9A042] text-[#C9A042]" aria-hidden="true" />
                          {entry.voteCount} वोट
                        </span>
                      </div>
                      <h3 className="font-display-hi text-lg text-[#121B36] leading-snug">
                        {entry.title}
                      </h3>
                      <p className="font-ui-hi text-xs text-[#4B5162]">
                        {entry.authorName} · {entry.city}
                      </p>
                      <p className="font-prose-hi text-sm text-[#323746] leading-relaxed line-clamp-2 pt-1">
                        {entry.lines.slice(0, 2).join('\n')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Founder Archival Calligraphy Folder (Maurya Sahab - Password Protected) */}
            <FounderArchiveFolder
              stories={allStories}
              poems={allPoems}
              isUnlocked={isVaultUnlocked}
              onOpenFolder={() => handleOpenFolder('founder')}
            />

            {/* Dedicated 10-Poem Awadhi Village Anthology Folder + Interactive Apna Gaon Map */}
            <GaonSeriesFolder onOpenFolder={() => handleOpenFolder('gaon')} />

            {/* 10-Poem 2000s-2019 UP School & Childhood Series Folder */}
            <SeriesArchiveFolder
              ariaLabel="स्कूल और बचपन शृंखला — 2000 से 2019"
              folderTabLabel="स्कूल व बचपन शृंखला"
              regionSubtitle="यूपी के कस्बों-शहरों का बचपन (2000–2019) · आधुनिक हिंदी काव्य शृंखला"
              title="स्कूल और बचपन — साइकिल, एक रुपये वाली पेप्सी व आख़िरी बेंच"
              summaryText="बारिश में भीगते घर आना, ट्यूशन की राहें, बोर्ड इम्तिहान व बिछड़े दोस्त"
              chapterCount={SCHOOL_SERIES_CHAPTERS.length}
              emblemVariant="school"
              onOpenFolder={() => handleOpenFolder('school')}
            />

            {/* 10-Poem Sangam, Hostel & Train Journey Series Folder */}
            <SeriesArchiveFolder
              ariaLabel="संगम, हॉस्टल और शहर का सफ़र शृंखला"
              folderTabLabel="संगम व हॉस्टल शृंखला"
              regionSubtitle="प्रयागराज, लखनऊ व काशी के दिन · ट्रेन का सफ़र, लॉज व कुल्हड़ की चाय"
              title="संगम, हॉस्टल और शहर का सफ़र — घर की याद से मंज़िल तक"
              summaryText="किराए का कमरा, रात की मैगी, माँ का टिफ़िन व परदेस की शामें"
              chapterCount={SANGAM_SERIES_CHAPTERS.length}
              emblemVariant="sangam"
              onOpenFolder={() => handleOpenFolder('sangam')}
            />

            {/* 8-Poem Ganga-Saryu Sacred Ghats & Peace Series Folder */}
            <SeriesArchiveFolder
              ariaLabel="पवित्र घाट और सुकून शृंखला"
              folderTabLabel="पवित्र घाट व सुकून"
              regionSubtitle="गंगा व सरयू के पावन तट · संध्या आरती, भक्ति व आत्मिक शांति"
              title="पवित्र घाट और सुकून — गंगा-सरयू किनारे अध्यात्म"
              summaryText="पानी में बहते दीये, मंदिर की सीढ़ियाँ, संन्यासी मौन व मन का विसर्जन"
              chapterCount={GHAT_SERIES_CHAPTERS.length}
              emblemVariant="ghat"
              onOpenFolder={() => handleOpenFolder('ghat')}
            />

            {/* Discovery Filter & Search Toolbar */}
            <section aria-label="कविता खोज और फ़िल्टर" className="space-y-4">
              <div className="relative max-w-md">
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
                        ? 'bg-[#121B36] text-[#FBF7F0]'
                        : 'text-[#4B5162] hover:text-[#121B36] hover:bg-[#EAEFF8]'
                    }`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
            </section>

            {/* Poetry Cards Grid */}
            <section aria-label="आज की कविताएँ">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display-hi text-2xl text-[#121B36]">आज की कविताएँ</h2>
                <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                  {loadingPoems ? 'संकलन लोड हो रहा है…' : `${filteredPoems.length} रचनाएँ`}
                </span>
              </div>

              {/* 19 December 2026 & 20 December 2026 Notes */}
              <DatedNotesSection />

              {filteredPoems.length === 0 ? (
                <div className="py-16 text-center bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl">
                  <p className="font-prose-hi text-lg text-[#57534E] mb-3">
                    चयनित फ़िल्टर के अनुसार कोई कविता नहीं मिली।
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setMoodFilter('सभी');
                    }}
                    className="px-4 py-2 text-xs font-ui-hi font-medium bg-[#121B36] text-[#FBF7F0] rounded-lg"
                  >
                    सभी फ़िल्टर हटाएँ
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {filteredPoems.map((poem) => {
                    const isSaved = activeSavedIds.includes(poem.id);
                    const isLiked = likedPoemIds.has(poem.id);
                    const likeCount = likeCountByPoemId.get(poem.id) || 0;
                    const canOpenPoet = poem.authorUid && poem.authorUid !== 'canonical-archive';
                    return (
                      <article
                        key={poem.id}
                        className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#C9A042]/70"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() => handleOpenPoem(poem)}
                            className="relative aspect-[16/10] w-full overflow-hidden block text-left"
                          >
                            <SceneryStage
                              sceneryUrl={poem.sceneryUrl}
                              scenerySvg={poem.scenerySvg}
                              preferSvg={Boolean(poem.scenerySvg)}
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
                            <button
                              type="button"
                              onClick={() => handleOpenPoem(poem)}
                              className="text-left block w-full"
                            >
                              <h3 className="font-display-hi text-2xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                                {poem.title}
                              </h3>
                            </button>

                            {canOpenPoet ? (
                              <button
                                type="button"
                                onClick={() => handleOpenPoetProfile(poem.authorUid, poem.poetName)}
                                className="font-prose-hi text-sm text-[#9A3412] hover:underline mt-1 mb-4 text-left block"
                              >
                                {poem.poetName}
                              </button>
                            ) : (
                              <p className="font-prose-hi text-sm text-[#9A3412] mt-1 mb-4">
                                {poem.poetName}
                              </p>
                            )}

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

                          <div className="flex items-center gap-2.5 text-[#78716C]">
                            <button
                              type="button"
                              onClick={() => void handleToggleLikePoem(poem.id)}
                              title="वाह कहें"
                              className={`inline-flex items-center gap-1 p-1 transition-colors ${
                                isLiked ? 'text-[#9A3412] font-medium' : 'hover:text-[#9A3412]'
                              }`}
                            >
                              <Heart
                                className={`w-4 h-4 ${isLiked ? 'fill-[#9A3412]' : ''}`}
                                aria-hidden="true"
                              />
                              {likeCount > 0 && <span className="tabular-nums">{likeCount}</span>}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenShareForPoem(poem)}
                              title="साझा करें"
                              className="p-1 hover:text-[#9A3412] transition-colors"
                            >
                              <Share2 className="w-4 h-4" aria-hidden="true" />
                            </button>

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

        {view === 'books' && (
          <BooksSectionView
            key={autoOpenBook ? 'open' : 'shelf'}
            initialOpen={autoOpenBook}
            onBackHome={() => {
              setAutoOpenBook(false);
              setView('discover');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'sky' && (
          <ConstellationSkyView
            poems={accessiblePoems}
            onOpenPoem={(poem) => handleOpenPoem(poem)}
            onBack={() => {
              setView('discover');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'folderDetail' &&
          ((activeFolderId !== 'founder' &&
            activeFolderId !== 'samishtha' &&
            activeFolderId !== 'ayush') ||
            ((activeFolderId === 'founder' || activeFolderId === 'samishtha') &&
              isVaultUnlocked) ||
            (activeFolderId === 'ayush' && isVaultUnlocked && isAyushUnlocked)) && (
          <FolderDetailView
            folderId={activeFolderId}
            poems={allPoems}
            stories={allStories}
            isFounderUnlocked={isVaultUnlocked}
            isAyushUnlocked={isAyushUnlocked}
            onLockFounder={handleLockVault}
            onLockAyush={handleLockAyush}
            onOpenSubFolder={(subId) => handleOpenFolder(subId)}
            onBackToFounder={() => {
              setActiveFolderId('founder');
              setView('folderDetail');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPoem={(poem) => handleOpenPoem(poem, activeFolderId)}
            onOpenStory={(story) => handleOpenStory(story, activeFolderId)}
            onBack={() => {
              setReturnFolderId(null);
              setView('discover');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'reader' && activePoem && (isVaultUnlocked || !isProtectedPoem(activePoem)) && (
          <PoemReaderView
            poem={activePoem}
            user={user}
            isSaved={activeSavedIds.includes(activePoem.id)}
            isLiked={likedPoemIds.has(activePoem.id)}
            likeCount={likeCountByPoemId.get(activePoem.id) || 0}
            onToggleSave={(id) => void handleToggleSave(id)}
            onToggleLike={(id) => void handleToggleLikePoem(id)}
            onSharePoem={handleOpenShareForPoem}
            onOpenPoetProfile={handleOpenPoetProfile}
            onBack={() => {
              if (returnFolderId) {
                setActiveFolderId(returnFolderId);
                setView('folderDetail');
              } else {
                setView('discover');
              }
            }}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {view === 'stories' && isVaultUnlocked && (
          <StoriesSectionView
            stories={allStories}
            onOpenStory={(story) => handleOpenStory(story)}
            onStartComposeStory={handleOpenComposeStoryView}
            onLockStories={handleLockVault}
          />
        )}

        {view === 'storyReader' && activeStory && isVaultUnlocked && (
          <StoryReaderView
            story={activeStory}
            user={user}
            onShareStory={handleOpenShareForStory}
            onOpenPoetProfile={handleOpenPoetProfile}
            onBack={() => {
              if (returnFolderId) {
                setActiveFolderId(returnFolderId);
                setView('folderDetail');
              } else {
                setView('stories');
              }
            }}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {view === 'composeStory' && isVaultUnlocked && (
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
            poems={accessiblePoems}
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
            editingPoem={editingPoem}
            onSignIn={() => void handleSignIn()}
            onPublished={handlePublishedPoem}
            onUpdated={handleUpdatedPoem}
            onCancelEdit={() => {
              setEditingPoem(null);
              setView('profile');
            }}
          />
        )}

        {view === 'profile' && (
          <ProfileView
            user={user}
            profile={profile}
            poetProfile={poetProfile}
            myPoems={myPublishedPoems}
            myStories={myPublishedStories}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onUpdateDisplayName={handleUpdateDisplayName}
            onUpdatePublicBio={handleUpdatePublicBio}
            onOpenPoem={handleOpenPoem}
            onEditPoem={handleStartEditPoem}
            onDeletePoem={handleDeletePoem}
            onOpenStory={handleOpenStory}
            onDeleteStory={handleDeleteStory}
            onOpenReadingList={() => setView('readingList')}
            unreadNotifications={unreadNotificationsCount}
            onOpenNotifications={() => setNotificationsOpen(true)}
          />
        )}
      </main>

      {/* Modals for Private Archive Lock, Sharing, Poet Profiles & Notifications */}
      <PrivateArchiveModal
        open={unlockPromptReason !== null}
        reason={unlockPromptReason ?? 'founder'}
        onClose={() => {
          setUnlockPromptReason(null);
          setPendingUnlockAction(null);
        }}
        onUnlocked={handleVaultUnlocked}
      />

      <ShareModal
        target={shareTarget}
        onClose={() => setShareTarget(null)}
      />

      <PoetProfileModal
        poet={activePoetModal}
        poems={accessiblePoems}
        stories={accessibleStories}
        currentUser={user}
        isFollowing={activePoetModal ? followingUids.has(activePoetModal.uid) : false}
        onClose={() => setActivePoetModal(null)}
        onToggleFollow={handleToggleFollow}
        onOpenPoem={handleOpenPoem}
        onOpenStory={handleOpenStory}
      />

      <NotificationsPanel
        open={notificationsOpen}
        notifications={notifications}
        onClose={() => setNotificationsOpen(false)}
        onSelectNotification={handleSelectNotification}
        onMarkAllRead={() => {
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          void markAllNotificationsRead(notifications);
        }}
      />

      <WinterContestModal
        open={contestModalOpen}
        initialTab={contestInitialTab}
        user={user}
        defaultAuthorName={activeDisplayName}
        onClose={() => setContestModalOpen(false)}
        onSignIn={() => void handleSignIn()}
      />

      {/* Quiet New Year 2027 Gala Editorial Footer */}
      {view !== 'reader' && view !== 'sky' && (
        <footer className="relative z-10 border-t border-[#C9A042]/45 bg-[#0E162E] text-[#EDE6D6] mt-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs font-ui-hi">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[#FBF5E6] font-medium">
                शब्दसंध्या — नववर्ष २०२७ की हार्दिक शुभकामनाएँ
              </span>
              <PWAInstallButton variant="compact" />
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <button type="button" onClick={() => setView('discover')} className="hover:text-[#F0D58C] transition-colors">
                काव्य संग्रह
              </button>
              <button type="button" onClick={() => setView('sky')} className="hover:text-[#F0D58C] transition-colors">
                रात का आसमान
              </button>
              <button type="button" onClick={() => openContest('submit')} className="hover:text-[#F0D58C] transition-colors">
                नववर्ष प्रतियोगिता
              </button>
              <button type="button" onClick={handleOpenStoriesView} className="hover:text-[#F0D58C] transition-colors">
                कहानियाँ
              </button>
              <button type="button" onClick={() => setView('readingList')} className="hover:text-[#F0D58C] transition-colors">
                पठन सूची
              </button>
              <button type="button" onClick={handleOpenNewCompose} className="hover:text-[#F0D58C] transition-colors">
                रचना साझा करें
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
