import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
  deleteDoc,
  enableNetwork,
  Timestamp,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  db,
  ensureFirestoreConnection,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from '../lib/firebase';
import {
  Critique,
  CritiqueAspect,
  CuratedRecommendation,
  Poem,
  PoemEra,
  PoemForm,
  PoemLanguage,
  PoeticAnalysis,
  SceneryOption,
  UserPreferenceProfile,
  HindiStory,
  StoryGenre,
  StoryNote,
  StoryScene,
  StoryStatus,
} from '../types/poetry';
import {
  buildLocalPoeticAnalysis,
  buildLocalRecommendations,
  buildLocalSceneryOptions,
  transliterateHinglishToHindiLocal,
} from './localLiteraryFallback';
import { createNotification } from './mushairaAndNotificationsService';

const SOLITUDE_UPGRADE_URL = '/src/assets/images/scenery_solitude_dusk_1796558920336.jpg';
const SOLITUDE_UPGRADE_CAPTION =
  'संध्या के धुँधलके में अकेले झरोखे पर खड़ा मौन मन और नीचे अपने-अपने राग में गुज़रती भीड़ के साये।';

export function isAyushPeedaPoem(poem: Pick<Poem, 'title' | 'lines'>): boolean {
  const titleNorm = poem.title.trim().toLowerCase();
  const linesNorm = poem.lines.join(' ').toLowerCase();
  return (
    titleNorm.includes('peeda apne man ki') ||
    linesNorm.includes('sabne aapni marzi thopi') ||
    linesNorm.includes('apne hi raag aalape')
  );
}

export function isAllowedPoetPoem(
  poem: Pick<Poem, 'poetName' | 'title' | 'lines'>
): boolean {
  const lower = poem.poetName.trim().toLowerCase();
  const isMaurya =
    lower.includes('maurya') ||
    lower.includes('मौर्या') ||
    lower.includes('मौरया') ||
    lower.includes('ashish') ||
    lower.includes('आशीष') ||
    lower.includes('ayush') ||
    lower.includes('आयुष') ||
    isAyushPeedaPoem(poem);
  const isGhalib =
    lower.includes('ग़ालिब') ||
    lower.includes('गालिब') ||
    lower.includes('ghalib');
  const isEkLadka =
    lower.includes('एक लड़का') ||
    lower.includes('एक लड़का') ||
    lower.includes('ek ladka');
  return isMaurya || isGhalib || isEkLadka;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

export async function fetchPublicPoems(): Promise<Poem[]> {
  const path = 'poems';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    const poems = snap.docs.map((d) => {
      const data = d.data();
      const rawPoem: Poem = {
        id: d.id,
        title: String(data.title || ''),
        poetName: String(data.poetName || ''),
        era: data.era as PoemEra,
        form: data.form as PoemForm,
        language: data.language as PoemLanguage,
        moods: Array.isArray(data.moods) ? data.moods.map(String) : [],
        lines: Array.isArray(data.lines) ? data.lines.map(String) : [],
        sceneryUrl: String(data.sceneryUrl || ''),
        sceneryCaption: String(data.sceneryCaption || ''),
        sceneryMood: String(data.sceneryMood || 'twilight'),
        scenerySvg: undefined,
        authorUid: String(data.authorUid || ''),
        isPublic: Boolean(data.isPublic),
        critiqueCount: typeof data.critiqueCount === 'number' ? data.critiqueCount : 0,
        createdAtMs: toMillis(data.createdAt),
      };

      if (isAyushPeedaPoem(rawPoem)) {
        return {
          ...rawPoem,
          sceneryUrl: SOLITUDE_UPGRADE_URL,
          sceneryMood: 'solitude',
          sceneryCaption: SOLITUDE_UPGRADE_CAPTION,
        };
      }

      if (!rawPoem.sceneryUrl || !rawPoem.sceneryUrl.startsWith('/src/assets/images/')) {
        return {
          ...rawPoem,
          sceneryUrl: SOLITUDE_UPGRADE_URL,
          sceneryMood: 'solitude',
        };
      }

      return rawPoem;
    });
    return poems.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

const syncedPoemUpgradeIds = new Set<string>();

export async function syncPoemSceneryUpgrade(poem: Poem): Promise<void> {
  if (!isAyushPeedaPoem(poem) || syncedPoemUpgradeIds.has(poem.id)) return;
  syncedPoemUpgradeIds.add(poem.id);
  try {
    await updateDoc(doc(db, 'poems', poem.id), {
      sceneryUrl: SOLITUDE_UPGRADE_URL,
      sceneryMood: 'solitude',
      sceneryCaption: SOLITUDE_UPGRADE_CAPTION,
      scenerySvg: '',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking owner sync: UI already renders upgraded artwork immediately
  }
}

export async function ensureCuratedPoemExists(poem: Poem, uid: string): Promise<void> {
  const poemRef = doc(db, 'poems', poem.id);
  try {
    const snap = await getDoc(poemRef);
    if (snap.exists()) return;

    await setDoc(poemRef, {
      title: poem.title.slice(0, 140),
      poetName: poem.poetName.slice(0, 100),
      era: poem.era,
      form: poem.form,
      language: poem.language,
      moods: poem.moods.slice(0, 4),
      lines: poem.lines.slice(0, 60),
      sceneryUrl: poem.sceneryUrl.slice(0, 500),
      sceneryCaption: poem.sceneryCaption.slice(0, 300),
      sceneryMood: poem.sceneryMood.slice(0, 60),
      authorUid: uid,
      isPublic: true,
      critiqueCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `poems/${poem.id}`);
  }
}

export interface PublishPoemInput {
  title: string;
  poetName: string;
  era: PoemEra;
  form: PoemForm;
  language: PoemLanguage;
  moods: string[];
  lines: string[];
  sceneryUrl: string;
  sceneryCaption: string;
  sceneryMood: string;
  scenerySvg?: string;
}

export async function publishNewPoem(input: PublishPoemInput, uid: string): Promise<string> {
  const newRef = doc(collection(db, 'poems'));
  const cleanLines = input.lines
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(0, 60);
  const cleanMoods = input.moods.slice(0, 4);

  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 140),
    poetName: input.poetName.trim().slice(0, 100),
    era: input.era,
    form: input.form,
    language: input.language,
    moods: cleanMoods.length > 0 ? cleanMoods : ['शांत'],
    lines: cleanLines.length > 0 ? cleanLines : ['अनाम पंक्ति'],
    sceneryUrl: input.sceneryUrl.slice(0, 500),
    sceneryCaption: input.sceneryCaption.trim().slice(0, 300),
    sceneryMood: input.sceneryMood.slice(0, 60) || 'solitude',
    authorUid: uid,
    isPublic: true,
    critiqueCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(newRef, payload);
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `poems/${newRef.id}`);
  }
}

export async function updateExistingPoem(
  poemId: string,
  input: PublishPoemInput,
  uid: string
): Promise<void> {
  const poemRef = doc(db, 'poems', poemId);
  const path = `poems/${poemId}`;

  try {
    const existingSnap = await getDoc(poemRef);
    if (!existingSnap.exists()) {
      throw new Error('यह कविता डेटाबेस में उपलब्ध नहीं है।');
    }
    const existingAuthorUid = String(existingSnap.data()?.authorUid || '');
    if (existingAuthorUid !== uid) {
      throw new Error('आप केवल अपनी प्रकाशित की हुई कविता ही संपादित कर सकते हैं।');
    }

    const cleanLines = input.lines
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
      .slice(0, 60);
    const cleanMoods = input.moods.slice(0, 4);

    await updateDoc(poemRef, {
      title: input.title.trim().slice(0, 140),
      poetName: input.poetName.trim().slice(0, 100),
      era: input.era,
      form: input.form,
      language: input.language,
      moods: cleanMoods.length > 0 ? cleanMoods : ['शांत'],
      lines: cleanLines.length > 0 ? cleanLines : ['अनाम पंक्ति'],
      sceneryUrl: input.sceneryUrl.slice(0, 500),
      sceneryCaption: input.sceneryCaption.trim().slice(0, 300),
      sceneryMood: input.sceneryMood.slice(0, 60) || 'solitude',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('आप केवल अपनी प्रकाशित') || error.message.includes('डेटाबेस में उपलब्ध नहीं'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePoemById(poemId: string): Promise<void> {
  const path = `poems/${poemId}`;
  try {
    await deleteDoc(doc(db, 'poems', poemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToCritiques(
  poemId: string,
  onData: (critiques: Critique[]) => void,
  onPermissionError?: (err: Error) => void
): () => void {
  const path = `poems/${poemId}/critiques`;
  const q = query(
    collection(db, 'poems', poemId, 'critiques'),
    where('poemId', '==', poemId),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Critique[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          poemId: String(data.poemId || poemId),
          lineIndex: typeof data.lineIndex === 'number' ? data.lineIndex : -1,
          lineExcerpt: String(data.lineExcerpt || ''),
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'साहित्यकार'),
          aspect: (data.aspect || 'भाव') as CritiqueAspect,
          body: String(data.body || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
      onData(items);
    },
    (error) => {
      const msg = error instanceof Error ? error.message.toLowerCase() : '';
      // Canonical poems that have not yet been synced to Firestore may not exist until first critique
      if (msg.includes('permission')) {
        if (onPermissionError) {
          onPermissionError(error);
        }
        return;
      }
      if (msg.includes('offline') || msg.includes('unavailable')) {
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addVerseCritique(
  poem: Poem,
  lineIndex: number,
  lineExcerpt: string,
  aspect: CritiqueAspect,
  body: string,
  user: User
): Promise<void> {
  await ensureCuratedPoemExists(poem, user.uid);

  const poemRef = doc(db, 'poems', poem.id);
  const critiqueRef = doc(collection(db, 'poems', poem.id, 'critiques'));
  const authorName = (user.displayName || 'साहित्यकार').trim().slice(0, 80);

  const batch = writeBatch(db);
  batch.set(critiqueRef, {
    poemId: poem.id,
    lineIndex,
    lineExcerpt: lineExcerpt.slice(0, 240),
    authorUid: user.uid,
    authorName,
    aspect,
    body: body.trim().slice(0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(poemRef, {
    critiqueCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    void createNotification({
      recipientUid: poem.authorUid,
      sender: user,
      senderName: authorName,
      type: 'critique',
      targetType: 'poem',
      targetId: poem.id,
      targetTitle: poem.title,
      message:
        lineIndex >= 0
          ? `ने आपकी कविता की पंक्ति ${lineIndex + 1} पर सजीव समीक्षा लिखी।`
          : 'ने आपकी कविता पर साहित्यिक समीक्षा लिखी।',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `poems/${poem.id}/critiques/${critiqueRef.id}`);
  }
}

export async function deleteVerseCritique(poemId: string, critiqueId: string): Promise<void> {
  const poemRef = doc(db, 'poems', poemId);
  const critiqueRef = doc(db, 'poems', poemId, 'critiques', critiqueId);
  try {
    const poemSnap = await getDoc(poemRef);
    const currentCount = poemSnap.exists() ? Number(poemSnap.data()?.critiqueCount ?? 0) : 0;
    if (currentCount > 0) {
      const batch = writeBatch(db);
      batch.delete(critiqueRef);
      batch.update(poemRef, {
        critiqueCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await deleteDoc(critiqueRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `poems/${poemId}/critiques/${critiqueId}`);
  }
}

function readCachedProfile(user: User): UserPreferenceProfile {
  const defaultProfile: UserPreferenceProfile = {
    uid: user.uid,
    displayName: (user.displayName || 'साहित्यकार').slice(0, 80),
    preferredMoods: ['शांत', 'विरह'],
    preferredForms: ['ग़ज़ल', 'मुक्तछंद'],
    savedPoemIds: [],
  };
  try {
    const raw = window.localStorage.getItem(`shabdsandhya_profile_${user.uid}`);
    if (!raw) return defaultProfile;
    const parsed = JSON.parse(raw) as Partial<UserPreferenceProfile>;
    return {
      uid: user.uid,
      displayName: String(parsed.displayName || defaultProfile.displayName),
      preferredMoods: Array.isArray(parsed.preferredMoods) ? parsed.preferredMoods.map(String) : defaultProfile.preferredMoods,
      preferredForms: Array.isArray(parsed.preferredForms) ? (parsed.preferredForms as PoemForm[]) : defaultProfile.preferredForms,
      savedPoemIds: Array.isArray(parsed.savedPoemIds) ? parsed.savedPoemIds.map(String) : [],
    };
  } catch {
    return defaultProfile;
  }
}

function writeCachedProfile(profile: UserPreferenceProfile): void {
  try {
    window.localStorage.setItem(`shabdsandhya_profile_${profile.uid}`, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

export async function loadOrCreateUserProfile(user: User): Promise<UserPreferenceProfile> {
  const canReach = await ensureFirestoreConnection();
  if (!canReach) {
    return readCachedProfile(user);
  }

  const userRef = doc(db, 'users', user.uid);
  const fetchOrCreate = async (): Promise<UserPreferenceProfile> => {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      const loaded: UserPreferenceProfile = {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'साहित्यकार'),
        preferredMoods: Array.isArray(data.preferredMoods) ? data.preferredMoods.map(String) : ['शांत', 'विरह'],
        preferredForms: Array.isArray(data.preferredForms) ? (data.preferredForms as PoemForm[]) : ['ग़ज़ल', 'मुक्तछंद'],
        savedPoemIds: Array.isArray(data.savedPoemIds) ? data.savedPoemIds.map(String) : [],
      };
      writeCachedProfile(loaded);
      return loaded;
    }

    const initialProfile: UserPreferenceProfile = {
      uid: user.uid,
      displayName: (user.displayName || 'साहित्यकार').slice(0, 80),
      preferredMoods: ['शांत', 'विरह'],
      preferredForms: ['ग़ज़ल', 'मुक्तछंद'],
      savedPoemIds: [],
    };

    await setDoc(userRef, {
      ...initialProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    writeCachedProfile(initialProfile);
    return initialProfile;
  };

  try {
    return await fetchOrCreate();
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      try {
        await enableNetwork(db);
        return await fetchOrCreate();
      } catch {
        return readCachedProfile(user);
      }
    }
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }
}

export async function updateUserProfilePreferences(
  uid: string,
  updates: Partial<Pick<UserPreferenceProfile, 'displayName' | 'preferredMoods' | 'preferredForms' | 'savedPoemIds'>>
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const cleanPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    cleanPayload.displayName = updates.displayName.trim().slice(0, 80) || 'साहित्यकार';
  }
  if (updates.preferredMoods !== undefined) {
    cleanPayload.preferredMoods = updates.preferredMoods.slice(0, 8);
  }
  if (updates.preferredForms !== undefined) {
    cleanPayload.preferredForms = updates.preferredForms.slice(0, 6);
  }
  if (updates.savedPoemIds !== undefined) {
    cleanPayload.savedPoemIds = updates.savedPoemIds.slice(0, 100);
  }

  try {
    await updateDoc(userRef, cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Server AI Endpoints (with Static-Host / Offline Semantic Fallback) ---
async function safePostJson<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const contentType = res.headers.get('content-type') || '';
    const text = await res.text();

    if (!contentType.includes('application/json')) {
      return null;
    }

    let parsed: (T & { error?: string }) | null = null;
    try {
      parsed = JSON.parse(text) as T & { error?: string };
    } catch {
      return null;
    }

    if (res.status === 400 && parsed?.error) {
      throw new Error(parsed.error);
    }

    if (!res.ok || !parsed) {
      return null;
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof Error && err.message && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      // Only rethrow explicit 400 validation errors from our own backend
      if (err.message.includes('कृपया')) {
        throw err;
      }
    }
    return null;
  }
}

export async function analyzePoemWithAI(poem: Poem): Promise<PoeticAnalysis> {
  const data = await safePostJson<PoeticAnalysis>('/api/poems/analyze', {
    title: poem.title,
    poetName: poem.poetName,
    form: poem.form,
    language: poem.language,
    lines: poem.lines,
  });
  if (data && typeof data.bhavarth === 'string' && data.bhavarth.trim().length > 0) {
    return data;
  }
  return buildLocalPoeticAnalysis(poem);
}

export interface ComposedSceneryResult {
  options: SceneryOption[];
  sceneryCaption: string;
  sceneryMood: string;
  sceneryUrl: string;
}

export async function composePoemScenery(params: {
  title: string;
  form: PoemForm;
  moods: string[];
  lines: string[];
  excludeKeys?: string[];
  variationSeed?: number;
}): Promise<ComposedSceneryResult> {
  const data = await safePostJson<ComposedSceneryResult>('/api/scenery/compose', params);
  if (data && Array.isArray(data.options) && data.options.length > 0) {
    return data;
  }
  return buildLocalSceneryOptions(params);
}

export async function transliteratePoemToDevanagari(params: {
  title: string;
  lines: string[];
}): Promise<{ titleHindi: string; linesHindi: string[] }> {
  const data = await safePostJson<{ titleHindi?: string; linesHindi?: string[] }>(
    '/api/poems/transliterate',
    params
  );
  if (
    data &&
    typeof data.titleHindi === 'string' &&
    Array.isArray(data.linesHindi) &&
    data.linesHindi.length === params.lines.length
  ) {
    return {
      titleHindi: data.titleHindi,
      linesHindi: data.linesHindi.map(String),
    };
  }
  return transliterateHinglishToHindiLocal(params);
}

export async function fetchPersonalizedMatches(
  preferredMoods: string[],
  preferredForms: PoemForm[],
  poems: Poem[]
): Promise<CuratedRecommendation[]> {
  const data = await safePostJson<{ recommendations?: CuratedRecommendation[] }>('/api/poems/match', {
    preferredMoods,
    preferredForms,
    poems: poems.map((p) => ({
      id: p.id,
      title: p.title,
      poetName: p.poetName,
      form: p.form,
      moods: p.moods,
    })),
  });
  if (data && Array.isArray(data.recommendations) && data.recommendations.length > 0) {
    return data.recommendations;
  }
  return buildLocalRecommendations(preferredMoods, preferredForms, poems);
}

// --- Illustrated Hindi Stories (Firestore) ---
export async function fetchPublicStories(): Promise<HindiStory[]> {
  const path = 'stories';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    const stories = snap.docs.map((d) => {
      const data = d.data();
      const rawScenes = Array.isArray(data.scenes) ? data.scenes : [];
      const scenes: StoryScene[] = rawScenes.map((s: Record<string, unknown>, idx: number) => ({
        sceneNumber: typeof s.sceneNumber === 'number' ? s.sceneNumber : idx + 1,
        sceneTitle: String(s.sceneTitle || `दृश्य ${idx + 1}`),
        sceneSetting: String(s.sceneSetting || ''),
        sceneImageUrl: String(s.sceneImageUrl || ''),
        sceneSvg: typeof s.sceneSvg === 'string' ? s.sceneSvg : undefined,
        narrative: String(s.narrative || ''),
      }));

      return {
        id: d.id,
        title: String(data.title || ''),
        authorName: String(data.authorName || ''),
        genre: (data.genre || 'प्रेम कथा') as StoryGenre,
        moods: Array.isArray(data.moods) ? data.moods.map(String) : ['शांत'],
        summary: String(data.summary || ''),
        coverImageUrl: String(data.coverImageUrl || scenes[0]?.sceneImageUrl || ''),
        statusText: (data.statusText || 'पूर्ण कथा') as StoryStatus,
        scenes,
        authorUid: String(data.authorUid || ''),
        isPublic: Boolean(data.isPublic),
        createdAtMs: toMillis(data.createdAt),
      };
    });
    return stories.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function ensureCuratedStoryExists(story: HindiStory, uid: string): Promise<void> {
  const storyRef = doc(db, 'stories', story.id);
  try {
    const snap = await getDoc(storyRef);
    if (snap.exists()) return;

    await setDoc(storyRef, {
      title: story.title.slice(0, 140),
      authorName: story.authorName.slice(0, 100),
      genre: story.genre,
      statusText: story.statusText,
      summary: story.summary.slice(0, 500),
      coverImageUrl: story.coverImageUrl.slice(0, 500),
      moods: story.moods.slice(0, 4),
      scenes: story.scenes.slice(0, 10).map((s) => ({
        sceneNumber: s.sceneNumber,
        sceneTitle: s.sceneTitle.slice(0, 140),
        sceneSetting: s.sceneSetting.slice(0, 180),
        sceneImageUrl: s.sceneImageUrl.slice(0, 500),
        narrative: s.narrative.slice(0, 3000),
      })),
      authorUid: uid,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stories/${story.id}`);
  }
}

export interface PublishStoryInput {
  title: string;
  authorName: string;
  genre: StoryGenre;
  statusText: StoryStatus;
  summary: string;
  moods: string[];
  scenes: StoryScene[];
}

export async function publishNewStory(input: PublishStoryInput, uid: string): Promise<string> {
  const newRef = doc(collection(db, 'stories'));
  const cleanScenes = input.scenes.slice(0, 10).map((s, idx) => {
    const base: Record<string, unknown> = {
      sceneNumber: idx + 1,
      sceneTitle: s.sceneTitle.trim().slice(0, 140) || `दृश्य ${idx + 1}`,
      sceneSetting: s.sceneSetting.trim().slice(0, 180),
      sceneImageUrl: s.sceneImageUrl.slice(0, 500),
      narrative: s.narrative.trim().slice(0, 3000),
    };
    if (s.sceneSvg && s.sceneSvg.length <= 30000) {
      base.sceneSvg = s.sceneSvg;
    }
    return base;
  });

  const coverUrl = cleanScenes[0]?.sceneImageUrl ? String(cleanScenes[0].sceneImageUrl) : '';

  try {
    await setDoc(newRef, {
      title: input.title.trim().slice(0, 140),
      authorName: input.authorName.trim().slice(0, 100),
      genre: input.genre,
      statusText: input.statusText,
      summary: input.summary.trim().slice(0, 500),
      coverImageUrl: coverUrl,
      moods: input.moods.slice(0, 4),
      scenes: cleanScenes,
      authorUid: uid,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stories/${newRef.id}`);
  }
}

export async function deleteStoryById(storyId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'stories', storyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}`);
  }
}

export function subscribeToStoryNotes(
  storyId: string,
  onData: (notes: StoryNote[]) => void,
  onPermissionError?: (err: Error) => void
): () => void {
  const path = `stories/${storyId}/notes`;
  const q = query(
    collection(db, 'stories', storyId, 'notes'),
    where('storyId', '==', storyId),
    limit(80)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const notes: StoryNote[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          storyId: String(data.storyId || storyId),
          sceneIndex: typeof data.sceneIndex === 'number' ? data.sceneIndex : -1,
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'पाठक'),
          body: String(data.body || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      notes.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
      onData(notes);
    },
    (error) => {
      const msg = error instanceof Error ? error.message.toLowerCase() : '';
      if (msg.includes('permission')) {
        if (onPermissionError) onPermissionError(error);
        return;
      }
      if (msg.includes('offline') || msg.includes('unavailable')) {
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addStoryNote(
  story: HindiStory,
  sceneIndex: number,
  body: string,
  user: User
): Promise<void> {
  await ensureCuratedStoryExists(story, user.uid);
  const noteRef = doc(collection(db, 'stories', story.id, 'notes'));
  try {
    await setDoc(noteRef, {
      storyId: story.id,
      sceneIndex,
      authorUid: user.uid,
      authorName: (user.displayName || 'पाठक').trim().slice(0, 80),
      body: body.trim().slice(0, 800),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stories/${story.id}/notes/${noteRef.id}`);
  }
}

export async function deleteStoryNote(storyId: string, noteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'stories', storyId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}/notes/${noteId}`);
  }
}


