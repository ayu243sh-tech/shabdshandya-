import {
  collection,
  deleteDoc,
  doc,
  enableNetwork,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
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
  PoemForm,
  PoemLike,
  PoetPublicProfile,
  UserConnection,
} from '../types/poetry';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

const POET_CACHE_PREFIX = 'shabdsandhya_poet_profile_';

function readCachedPoetProfile(
  user: User,
  overrides?: Partial<Pick<PoetPublicProfile, 'displayName' | 'bio' | 'favoriteForm'>>
): PoetPublicProfile {
  const defaultName =
    (overrides?.displayName || user.displayName || 'साहित्यकार').trim().slice(0, 80) || 'साहित्यकार';
  const fallback: PoetPublicProfile = {
    uid: user.uid,
    displayName: defaultName,
    bio: (overrides?.bio || 'हिंदी-उर्दू काव्य और साहित्य प्रेमी।').trim().slice(0, 240),
    favoriteForm: overrides?.favoriteForm || 'ग़ज़ल',
    followersCount: 0,
    followingCount: 0,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`${POET_CACHE_PREFIX}${user.uid}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PoetPublicProfile>;
    return {
      uid: user.uid,
      displayName: String(overrides?.displayName ?? parsed.displayName ?? defaultName),
      bio: String(overrides?.bio ?? parsed.bio ?? fallback.bio),
      favoriteForm: (overrides?.favoriteForm ?? parsed.favoriteForm ?? 'ग़ज़ल') as PoemForm,
      followersCount: typeof parsed.followersCount === 'number' ? parsed.followersCount : 0,
      followingCount: typeof parsed.followingCount === 'number' ? parsed.followingCount : 0,
      createdAtMs: typeof parsed.createdAtMs === 'number' ? parsed.createdAtMs : undefined,
    };
  } catch {
    return fallback;
  }
}

function writeCachedPoetProfile(profile: PoetPublicProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${POET_CACHE_PREFIX}${profile.uid}`, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

// --- Public Poet Profiles ---
export async function syncPublicPoetProfile(
  user: User,
  overrides?: Partial<Pick<PoetPublicProfile, 'displayName' | 'bio' | 'favoriteForm'>>
): Promise<PoetPublicProfile> {
  const path = `poets/${user.uid}`;
  const poetRef = doc(db, 'poets', user.uid);

  const canReach = await ensureFirestoreConnection();
  if (!canReach) {
    return readCachedPoetProfile(user, overrides);
  }

  const runSync = async (): Promise<PoetPublicProfile> => {
    const snap = await getDoc(poetRef);
    const defaultName =
      (overrides?.displayName || user.displayName || 'साहित्यकार').trim().slice(0, 80) || 'साहित्यकार';

    if (snap.exists()) {
      const data = snap.data();
      const needsPublicBackfill = data.isPublic !== true;
      if (
        needsPublicBackfill ||
        (overrides &&
          (overrides.displayName !== undefined ||
            overrides.bio !== undefined ||
            overrides.favoriteForm !== undefined))
      ) {
        const updatePayload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (needsPublicBackfill) {
          updatePayload.isPublic = true;
        }
        if (overrides?.displayName !== undefined) {
          updatePayload.displayName = overrides.displayName.trim().slice(0, 80) || 'साहित्यकार';
        }
        if (overrides?.bio !== undefined) {
          updatePayload.bio = overrides.bio.trim().slice(0, 240);
        }
        if (overrides?.favoriteForm !== undefined) {
          updatePayload.favoriteForm = overrides.favoriteForm;
        }
        await updateDoc(poetRef, updatePayload);
      }

      const resolved: PoetPublicProfile = {
        uid: user.uid,
        displayName: String(overrides?.displayName ?? data.displayName ?? defaultName),
        bio: String(overrides?.bio ?? data.bio ?? ''),
        favoriteForm: (overrides?.favoriteForm ?? data.favoriteForm ?? 'ग़ज़ल') as PoemForm,
        followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
        followingCount: typeof data.followingCount === 'number' ? data.followingCount : 0,
        createdAtMs: toMillis(data.createdAt),
      };
      writeCachedPoetProfile(resolved);
      return resolved;
    }

    const initial: PoetPublicProfile = {
      uid: user.uid,
      displayName: defaultName,
      bio: (overrides?.bio || 'हिंदी-उर्दू काव्य और साहित्य प्रेमी।').trim().slice(0, 240),
      favoriteForm: overrides?.favoriteForm || 'ग़ज़ल',
      followersCount: 0,
      followingCount: 0,
    };

    await setDoc(poetRef, {
      ...initial,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    writeCachedPoetProfile(initial);
    return initial;
  };

  try {
    return await runSync();
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      try {
        await enableNetwork(db);
        return await runSync();
      } catch {
        return readCachedPoetProfile(user, overrides);
      }
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicPoets(): Promise<PoetPublicProfile[]> {
  const path = 'poets';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(80));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'साहित्यकार'),
          bio: String(data.bio || ''),
          favoriteForm: (data.favoriteForm || 'ग़ज़ल') as PoemForm,
          followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
          followingCount: typeof data.followingCount === 'number' ? data.followingCount : 0,
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.followersCount - a.followersCount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Follow / Connect Graph ---
export async function fetchConnections(followerUid?: string): Promise<UserConnection[]> {
  if (!followerUid) return [];
  const path = 'connections';
  try {
    const q = query(
      collection(db, path),
      where('followerUid', '==', followerUid),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        followerUid: String(data.followerUid || ''),
        targetUid: String(data.targetUid || ''),
        followerName: String(data.followerName || 'पाठक'),
        targetName: String(data.targetName || 'कवि'),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFollowPoet(
  currentUser: User,
  followerDisplayName: string,
  targetUid: string,
  targetDisplayName: string,
  currentlyFollowing: boolean
): Promise<boolean> {
  if (currentUser.uid === targetUid || targetUid === 'canonical-archive') {
    return currentlyFollowing;
  }

  const connectionId = `${currentUser.uid}__${targetUid}`;
  const connRef = doc(db, 'connections', connectionId);
  const targetPoetRef = doc(db, 'poets', targetUid);
  const followerPoetRef = doc(db, 'poets', currentUser.uid);

  try {
    const [targetSnap, followerSnap] = await Promise.all([
      getDoc(targetPoetRef),
      getDoc(followerPoetRef),
    ]);

    const batch = writeBatch(db);
    if (currentlyFollowing) {
      batch.delete(connRef);
      if (targetSnap.exists() && Number(targetSnap.data()?.followersCount || 0) > 0) {
        batch.update(targetPoetRef, {
          followersCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      }
      if (followerSnap.exists() && Number(followerSnap.data()?.followingCount || 0) > 0) {
        batch.update(followerPoetRef, {
          followingCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      return false;
    } else {
      batch.set(connRef, {
        followerUid: currentUser.uid,
        targetUid,
        followerName: (followerDisplayName || currentUser.displayName || 'पाठक').trim().slice(0, 80),
        targetName: (targetDisplayName || 'साहित्यकार').trim().slice(0, 80),
        createdAt: serverTimestamp(),
      });
      if (targetSnap.exists()) {
        batch.update(targetPoetRef, {
          followersCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
      if (followerSnap.exists()) {
        batch.update(followerPoetRef, {
          followingCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `connections/${connectionId}`);
  }
}

// --- Poem Appreciation (Likes / वाह) ---
export async function fetchPoemLikes(): Promise<PoemLike[]> {
  const path = 'poemLikes';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        poemId: String(data.poemId || ''),
        userUid: String(data.userUid || ''),
        userName: String(data.userName || 'पाठक'),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function togglePoemLike(
  poemId: string,
  user: User,
  displayName: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const likeId = `${poemId}__${user.uid}`;
  const likeRef = doc(db, 'poemLikes', likeId);
  try {
    if (currentlyLiked) {
      await deleteDoc(likeRef);
      return false;
    }
    await setDoc(likeRef, {
      poemId,
      userUid: user.uid,
      userName: (displayName || user.displayName || 'पाठक').trim().slice(0, 80),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `poemLikes/${likeId}`);
  }
}

