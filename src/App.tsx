import React, { useEffect, useMemo, useState } from 'react';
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
  Bookmark,
  BookmarkCheck,
  Heart,
  Share2,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import { CURATED_POEMS } from './data/curatedPoems';
import { CURATED_STORIES } from './data/curatedStories';
import { CURATED_GROUPS } from './data/curatedGroups';
import {
  ALL_ERAS,
  ALL_FORMS,
  ALL_MOODS,
  AppNotification,
  CommunityShare,
  HindiStory,
  LiteraryGroup,
  Poem,
  PoemEra,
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
  isAyushPeedaPoem,
  loadOrCreateUserProfile,
  syncPoemSceneryUpgrade,
  updateUserProfilePreferences,
} from './services/poetryService';
import {
  createCommunityShare,
  deleteCommunityShare,
  fetchCommunityShares,
  fetchConnections,
  fetchLiteraryGroups,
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
import { CalligraphyLogo } from './components/CalligraphyLogo';
import { SceneryStage } from './components/SceneryStage';
import { PoemReaderView } from './components/PoemReaderView';
import { ComposePoemView } from './components/ComposePoemView';
import { ReadingListView } from './components/ReadingListView';
import { ProfileView } from './components/ProfileView';
import { StoriesSectionView } from './components/StoriesSectionView';
import { StoryReaderView } from './components/StoryReaderView';
import { ComposeStoryView } from './components/ComposeStoryView';
import { CommunityHubView } from './components/CommunityHubView';
import { ShareModal, ShareTarget } from './components/ShareModal';
import { PoetProfileModal } from './components/PoetProfileModal';
import { NotificationsPanel } from './components/NotificationsPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { MindfulSanctuaryView } from './components/MindfulSanctuaryView';

type AppView =
  | 'discover'
  | 'reader'
  | 'stories'
  | 'storyReader'
  | 'composeStory'
  | 'sanctuary'
  | 'community'
  | 'readingList'
  | 'compose'
  | 'profile';

export default function App() {
  const [view, setView] = useState<AppView>('discover');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserPreferenceProfile | null>(null);
  const [poetProfile, setPoetProfile] = useState<PoetPublicProfile | null>(null);

  // Local fallback preferences when signed out
  const [guestMoods, setGuestMoods] = useState<string[]>(['शांत', 'विरह']);
  const [guestForms, setGuestForms] = useState<PoemForm[]>(['ग़ज़ल', 'मुक्तछंद']);
  const [guestSavedIds, setGuestSavedIds] = useState<string[]>([]);

  // Poems & Stories state
  const [firestorePoems, setFirestorePoems] = useState<Poem[]>([]);
  const [selectedPoemId, setSelectedPoemId] = useState<string>(CURATED_POEMS[0].id);
  const [editingPoem, setEditingPoem] = useState<Poem | null>(null);
  const [firestoreStories, setFirestoreStories] = useState<HindiStory[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<string>(CURATED_STORIES[0].id);
  const [loadingPoems, setLoadingPoems] = useState<boolean>(false);
  const [authMessage, setAuthMessage] = useState<string>('');

  // Social Community State
  const [poets, setPoets] = useState<PoetPublicProfile[]>([]);
  const [connections, setConnections] = useState<UserConnection[]>([]);
  const [poemLikes, setPoemLikes] = useState<PoemLike[]>([]);
  const [communityShares, setCommunityShares] = useState<CommunityShare[]>([]);
  const [firestoreGroups, setFirestoreGroups] = useState<LiteraryGroup[]>([]);
  const [deepLinkGroupId, setDeepLinkGroupId] = useState<string | null>(null);
  const [communityInitialTab, setCommunityInitialTab] = useState<
    'feed' | 'mushaira' | 'groups' | 'poets' | undefined
  >(undefined);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [activePoetModal, setActivePoetModal] = useState<PoetPublicProfile | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);

  // Discover filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [eraFilter, setEraFilter] = useState<'सभी' | PoemEra>('सभी');
  const [formFilter, setFormFilter] = useState<'सभी' | PoemForm>('सभी');
  const [moodFilter, setMoodFilter] = useState<string>('सभी');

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

  // Load public poems, stories, and community social data
  const refreshSocialData = async (uidOverride?: string) => {
    const activeUid = uidOverride ?? auth.currentUser?.uid ?? user?.uid;
    const [remotePoets, remoteConnections, remoteLikes, remoteShares, remoteGroups] =
      await Promise.all([
        fetchPublicPoets().catch(() => [] as PoetPublicProfile[]),
        fetchConnections(activeUid).catch(() => [] as UserConnection[]),
        fetchPoemLikes().catch(() => [] as PoemLike[]),
        fetchCommunityShares().catch(() => [] as CommunityShare[]),
        fetchLiteraryGroups().catch(() => [] as LiteraryGroup[]),
      ]);
    setPoets(remotePoets);
    setConnections(remoteConnections);
    setPoemLikes(remoteLikes);
    setCommunityShares(remoteShares);
    setFirestoreGroups(remoteGroups);
  };

  const refreshPoems = async () => {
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

  // Merge curated starter literary groups with Firestore groups
  const allGroups = useMemo(() => {
    const byId = new Map<string, LiteraryGroup>();
    for (const g of CURATED_GROUPS) {
      byId.set(g.id, g);
    }
    for (const remote of firestoreGroups) {
      byId.set(remote.id, remote);
    }
    return Array.from(byId.values());
  }, [firestoreGroups]);

  // Deep-link URL handling (?poem=... / ?story=... / ?group=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const poemParam = params.get('poem');
    const storyParam = params.get('story');
    const groupParam = params.get('group');

    if (poemParam && allPoems.some((p) => p.id === poemParam)) {
      setSelectedPoemId(poemParam);
      setView('reader');
    } else if (storyParam && allStories.some((s) => s.id === storyParam)) {
      setSelectedStoryId(storyParam);
      setView('storyReader');
    } else if (groupParam && allGroups.some((g) => g.id === groupParam)) {
      setDeepLinkGroupId(groupParam);
      setView('community');
    }
  }, [allPoems, allStories, allGroups]);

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
        setAuthMessage('Google प्रवेश विंडो बंद कर दी गई। लॉगिन के लिए पुनः “प्रवेश करें” दबाएँ।');
      } else {
        setAuthMessage(
          `Google प्रवेश पूरा नहीं हो सका${code ? ` (${code})` : ''}। कृपया पॉपअप अनुमति जाँचकर पुनः प्रयास करें।`
        );
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(null);
    setPoetProfile(null);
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

  const handlePublishShare = async (target: ShareTarget, commentary: string) => {
    if (!user) return;
    const created = await createCommunityShare(
      {
        authorName: activeDisplayName,
        targetType: target.type,
        targetId: target.id,
        targetTitle: target.title,
        targetAuthor: target.author,
        targetExcerpt: target.excerpt,
        targetImageUrl: target.imageUrl,
        commentary,
      },
      user
    );
    setCommunityShares((prev) => [created, ...prev]);
    const targetOwnerUid =
      target.type === 'poem'
        ? allPoems.find((p) => p.id === target.id)?.authorUid
        : allStories.find((s) => s.id === target.id)?.authorUid;
    if (targetOwnerUid) {
      void createNotification({
        recipientUid: targetOwnerUid,
        sender: user,
        senderName: activeDisplayName,
        type: 'share',
        targetType: target.type,
        targetId: target.id,
        targetTitle: target.title,
        message: 'ने आपकी रचना को समुदाय फ़ीड पर साझा किया।',
      });
    }
  };

  const handleDeleteShare = async (shareId: string) => {
    await deleteCommunityShare(shareId);
    setCommunityShares((prev) => prev.filter((s) => s.id !== shareId));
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

  const handleOpenPoem = (poem: Poem) => {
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
    } else if (notif.targetType === 'mushaira') {
      setCommunityInitialTab('mushaira');
      setView('community');
    } else if (notif.targetType === 'poet') {
      handleOpenPoetProfile(notif.senderUid, notif.senderName);
    }
  };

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
              onClick={() => setView('sanctuary')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'sanctuary' ? 'text-[#1C1917] border-b border-[#9A3412]' : ''
              }`}
            >
              संध्या सुकून
            </button>
            <button
              type="button"
              onClick={() => setView('community')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'community' ? 'text-[#1C1917] border-b border-[#9A3412]' : ''
              }`}
            >
              समूह व महफ़िल
            </button>
            <button
              type="button"
              onClick={() => setView('profile')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#1C1917] ${
                view === 'profile' || view === 'readingList'
                  ? 'text-[#1C1917] border-b border-[#9A3412]'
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
                className="px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
              >
                कविता लिखें
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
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
            onClick={() => setView('sanctuary')}
            className={view === 'sanctuary' ? 'text-[#9A3412] font-semibold' : ''}
          >
            संध्या सुकून
          </button>
          <button
            type="button"
            onClick={() => setView('community')}
            className={view === 'community' ? 'text-[#9A3412] font-semibold' : ''}
          >
            महफ़िल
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
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-12">
            {/* Editorial Split Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-10 border-b border-[#DDD3C2]">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                <p className="text-xs font-ui-hi text-[#9A3412]">
                  शास्त्रीय एवं समकालीन हिंदी-उर्दू काव्य समुदाय
                </p>
                <h1 className="font-display-hi text-4xl sm:text-5xl text-[#1C1917] leading-[1.2] text-balance">
                  जहाँ हर कविता अपने दृश्य में साँस लेती है
                </h1>
                <p className="font-prose-hi text-lg text-[#57534E] leading-relaxed max-w-xl">
                  ग़ालिब, कबीर, महादेवी और फ़ैज़ से लेकर आज की नई कलमों तक—रचनाओं को उनके दृश्य के भीतर पढ़ें, साहित्यकारों से जुड़ें, समूहों में संवाद करें और मनपसंद पंक्तियाँ साझा करें।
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
                    onClick={() => setView('sanctuary')}
                    className="px-5 py-3 text-sm font-ui-hi font-medium text-[#1C1917] border border-[#DDD3C2] bg-[#F5EFE4] hover:bg-[#EFE6D6] rounded-lg transition-colors whitespace-nowrap"
                  >
                    संध्या सुकून (प्रार्थना व ध्यान)
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('readingList')}
                    className="px-4 py-3 text-sm font-ui-hi font-medium text-[#57534E] hover:text-[#1C1917] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                  >
                    पठन सूची ({activeSavedIds.length})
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
                    const isLiked = likedPoemIds.has(poem.id);
                    const likeCount = likeCountByPoemId.get(poem.id) || 0;
                    const canOpenPoet = poem.authorUid && poem.authorUid !== 'canonical-archive';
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

        {view === 'reader' && activePoem && (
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
            onShareStory={handleOpenShareForStory}
            onOpenPoetProfile={handleOpenPoetProfile}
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

        {view === 'community' && (
          <CommunityHubView
            user={user}
            displayName={activeDisplayName}
            poems={allPoems}
            stories={allStories}
            poets={poets}
            shares={communityShares}
            groups={allGroups}
            initialGroupId={deepLinkGroupId}
            initialTab={communityInitialTab}
            unreadNotifications={unreadNotificationsCount}
            followingUids={followingUids}
            likedPoemIds={likedPoemIds}
            likeCountByPoemId={likeCountByPoemId}
            onSignIn={() => void handleSignIn()}
            onOpenPoem={handleOpenPoem}
            onOpenStory={handleOpenStory}
            onToggleLikePoem={handleToggleLikePoem}
            onOpenShareForPoem={handleOpenShareForPoem}
            onOpenShareForStory={handleOpenShareForStory}
            onOpenShareTarget={setShareTarget}
            onDeleteShare={handleDeleteShare}
            onOpenPoetProfile={handleOpenPoetProfile}
            onToggleFollow={handleToggleFollow}
            onGroupCreated={(created) => {
              setFirestoreGroups((prev) => [created, ...prev]);
            }}
            onGroupMembershipChanged={() => void refreshSocialData()}
            onNavigateCompose={handleOpenNewCompose}
            onOpenNotifications={() => setNotificationsOpen(true)}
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

        {view === 'sanctuary' && <MindfulSanctuaryView userUid={user?.uid} />}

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

      {/* Modals for Sharing, Poet Profiles & Community Notifications */}
      <ShareModal
        target={shareTarget}
        user={user}
        onClose={() => setShareTarget(null)}
        onSignIn={() => void handleSignIn()}
        onPublishShare={handlePublishShare}
      />

      <PoetProfileModal
        poet={activePoetModal}
        poems={allPoems}
        stories={allStories}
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

      {/* Quiet Editorial Footer */}
      {view !== 'reader' && view !== 'sanctuary' && (
        <footer className="border-t border-[#DDD3C2] bg-[#F5EFE4] mt-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs font-ui-hi text-[#78716C]">
            <div className="flex flex-wrap items-center gap-3">
              <span>शब्दसंध्या — हिंदी एवं उर्दू काव्य, कथाएँ और साहित्यिक समुदाय</span>
              <PWAInstallButton variant="compact" />
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <button type="button" onClick={() => setView('discover')} className="hover:text-[#1C1917]">
                काव्य संग्रह
              </button>
              <button type="button" onClick={() => setView('stories')} className="hover:text-[#1C1917]">
                कहानियाँ
              </button>
              <button type="button" onClick={() => setView('sanctuary')} className="hover:text-[#1C1917]">
                संध्या सुकून
              </button>
              <button type="button" onClick={() => setView('community')} className="hover:text-[#1C1917]">
                समूह व महफ़िल
              </button>
              <button type="button" onClick={() => setView('readingList')} className="hover:text-[#1C1917]">
                पठन सूची
              </button>
              <button type="button" onClick={handleOpenNewCompose} className="hover:text-[#1C1917]">
                रचना साझा करें
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
