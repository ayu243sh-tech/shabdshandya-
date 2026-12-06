import {
  collection,
  deleteDoc,
  doc,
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
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  CommunityShare,
  GroupCategory,
  GroupPost,
  GroupPostReply,
  GroupPostType,
  LiteraryGroup,
  PoemForm,
  PoemLike,
  PoetPublicProfile,
  UserConnection,
} from '../types/poetry';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

// --- Public Poet Profiles ---
export async function syncPublicPoetProfile(
  user: User,
  overrides?: Partial<Pick<PoetPublicProfile, 'displayName' | 'bio' | 'favoriteForm'>>
): Promise<PoetPublicProfile> {
  const path = `poets/${user.uid}`;
  const poetRef = doc(db, 'poets', user.uid);

  try {
    const snap = await getDoc(poetRef);
    const defaultName = (overrides?.displayName || user.displayName || 'साहित्यकार').trim().slice(0, 80) || 'साहित्यकार';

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

      return {
        uid: user.uid,
        displayName: String(overrides?.displayName ?? data.displayName ?? defaultName),
        bio: String(overrides?.bio ?? data.bio ?? ''),
        favoriteForm: (overrides?.favoriteForm ?? data.favoriteForm ?? 'ग़ज़ल') as PoemForm,
        followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
        followingCount: typeof data.followingCount === 'number' ? data.followingCount : 0,
        createdAtMs: toMillis(data.createdAt),
      };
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
    return initial;
  } catch (error) {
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

// --- Community Reposts / Shares ---
export async function fetchCommunityShares(): Promise<CommunityShare[]> {
  const path = 'communityShares';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'साहित्यकार'),
          targetType: (data.targetType === 'story' ? 'story' : 'poem') as 'poem' | 'story',
          targetId: String(data.targetId || ''),
          targetTitle: String(data.targetTitle || ''),
          targetAuthor: String(data.targetAuthor || ''),
          targetExcerpt: String(data.targetExcerpt || ''),
          targetImageUrl: String(data.targetImageUrl || ''),
          commentary: String(data.commentary || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCommunityShare(
  input: Omit<CommunityShare, 'id' | 'authorUid' | 'createdAtMs'>,
  user: User
): Promise<CommunityShare> {
  const shareRef = doc(collection(db, 'communityShares'));
  const payload = {
    authorUid: user.uid,
    authorName: (input.authorName || user.displayName || 'साहित्यकार').trim().slice(0, 80),
    targetType: input.targetType,
    targetId: input.targetId.slice(0, 128),
    targetTitle: input.targetTitle.trim().slice(0, 140),
    targetAuthor: input.targetAuthor.trim().slice(0, 100),
    targetExcerpt: input.targetExcerpt.trim().slice(0, 300),
    targetImageUrl: input.targetImageUrl.trim().slice(0, 500),
    commentary: input.commentary.trim().slice(0, 400),
    isPublic: true,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(shareRef, payload);
    return {
      id: shareRef.id,
      ...payload,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `communityShares/${shareRef.id}`);
  }
}

export async function deleteCommunityShare(shareId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'communityShares', shareId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `communityShares/${shareId}`);
  }
}

// --- Literary Groups (महफ़िल / समूह) ---
export async function fetchLiteraryGroups(): Promise<LiteraryGroup[]> {
  const path = 'groups';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          description: String(data.description || ''),
          category: (data.category || 'मुक्त संवाद') as GroupCategory,
          coverImageUrl: String(data.coverImageUrl || ''),
          creatorUid: String(data.creatorUid || ''),
          creatorName: String(data.creatorName || ''),
          memberCount: typeof data.memberCount === 'number' ? data.memberCount : 1,
          isPublic: Boolean(data.isPublic),
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLiteraryGroup(
  input: {
    name: string;
    description: string;
    category: GroupCategory;
    coverImageUrl: string;
    creatorName: string;
  },
  user: User
): Promise<LiteraryGroup> {
  const groupRef = doc(collection(db, 'groups'));
  const memberRef = doc(db, 'groups', groupRef.id, 'members', user.uid);
  const cleanCreatorName = (input.creatorName || user.displayName || 'साहित्यकार').trim().slice(0, 80);

  const groupData = {
    name: input.name.trim().slice(0, 80),
    description: input.description.trim().slice(0, 300),
    category: input.category,
    coverImageUrl: input.coverImageUrl.slice(0, 500),
    creatorUid: user.uid,
    creatorName: cleanCreatorName,
    memberCount: 1,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(groupRef, groupData);
  batch.set(memberRef, {
    groupId: groupRef.id,
    uid: user.uid,
    displayName: cleanCreatorName,
    role: 'admin',
    joinedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      id: groupRef.id,
      name: groupData.name,
      description: groupData.description,
      category: groupData.category,
      coverImageUrl: groupData.coverImageUrl,
      creatorUid: user.uid,
      creatorName: cleanCreatorName,
      memberCount: 1,
      isPublic: true,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${groupRef.id}`);
  }
}

export async function checkIsGroupMember(groupId: string, uid: string): Promise<boolean> {
  const memberRef = doc(db, 'groups', groupId, 'members', uid);
  try {
    const snap = await getDoc(memberRef);
    return snap.exists();
  } catch {
    return false;
  }
}

export async function joinLiteraryGroup(
  group: LiteraryGroup,
  user: User,
  displayName: string
): Promise<void> {
  const groupRef = doc(db, 'groups', group.id);
  const memberRef = doc(db, 'groups', group.id, 'members', user.uid);
  const cleanName = (displayName || user.displayName || 'साहित्यकार').trim().slice(0, 80);

  try {
    const [groupSnap, memberSnap] = await Promise.all([getDoc(groupRef), getDoc(memberRef)]);
    if (memberSnap.exists()) return;

    const batch = writeBatch(db);
    if (!groupSnap.exists()) {
      batch.set(groupRef, {
        name: group.name.slice(0, 80),
        description: group.description.slice(0, 300),
        category: group.category,
        coverImageUrl: group.coverImageUrl.slice(0, 500),
        creatorUid: user.uid,
        creatorName: group.creatorName.slice(0, 80) || cleanName,
        memberCount: 1,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(memberRef, {
        groupId: group.id,
        uid: user.uid,
        displayName: cleanName,
        role: 'admin',
        joinedAt: serverTimestamp(),
      });
    } else {
      batch.set(memberRef, {
        groupId: group.id,
        uid: user.uid,
        displayName: cleanName,
        role: 'member',
        joinedAt: serverTimestamp(),
      });
      batch.update(groupRef, {
        memberCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `groups/${group.id}/members/${user.uid}`);
  }
}

export async function leaveLiteraryGroup(groupId: string, uid: string): Promise<void> {
  const groupRef = doc(db, 'groups', groupId);
  const memberRef = doc(db, 'groups', groupId, 'members', uid);
  try {
    const [groupSnap, memberSnap] = await Promise.all([getDoc(groupRef), getDoc(memberRef)]);
    if (!memberSnap.exists()) return;

    const batch = writeBatch(db);
    batch.delete(memberRef);
    if (groupSnap.exists() && Number(groupSnap.data()?.memberCount || 0) > 0) {
      batch.update(groupRef, {
        memberCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}/members/${uid}`);
  }
}

export function subscribeToGroupPosts(
  groupId: string,
  onData: (posts: GroupPost[]) => void,
  onPermissionError?: (err: Error) => void
): () => void {
  const path = `groups/${groupId}/posts`;
  const q = query(
    collection(db, 'groups', groupId, 'posts'),
    where('groupId', '==', groupId),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: GroupPost[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          groupId: String(data.groupId || groupId),
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'साहित्यकार'),
          postType: (data.postType || 'विमर्श') as GroupPostType,
          body: String(data.body || ''),
          attachedPoemId: String(data.attachedPoemId || ''),
          attachedPoemTitle: String(data.attachedPoemTitle || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(items);
    },
    (error) => {
      if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
        if (onPermissionError) onPermissionError(error);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createGroupPost(
  group: LiteraryGroup,
  input: {
    postType: GroupPostType;
    body: string;
    attachedPoemId?: string;
    attachedPoemTitle?: string;
    authorName: string;
  },
  user: User
): Promise<void> {
  await joinLiteraryGroup(group, user, input.authorName);

  const postRef = doc(collection(db, 'groups', group.id, 'posts'));
  try {
    await setDoc(postRef, {
      groupId: group.id,
      authorUid: user.uid,
      authorName: (input.authorName || user.displayName || 'साहित्यकार').trim().slice(0, 80),
      postType: input.postType,
      body: input.body.trim().slice(0, 1500),
      attachedPoemId: (input.attachedPoemId || '').slice(0, 128),
      attachedPoemTitle: (input.attachedPoemTitle || '').slice(0, 140),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${group.id}/posts/${postRef.id}`);
  }
}

export async function deleteGroupPost(groupId: string, postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'groups', groupId, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}/posts/${postId}`);
  }
}

export function subscribeToGroupReplies(
  groupId: string,
  postId: string,
  onData: (replies: GroupPostReply[]) => void
): () => void {
  const path = `groups/${groupId}/posts/${postId}/replies`;
  const q = query(
    collection(db, 'groups', groupId, 'posts', postId, 'replies'),
    where('groupId', '==', groupId),
    where('postId', '==', postId),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: GroupPostReply[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          groupId: String(data.groupId || groupId),
          postId: String(data.postId || postId),
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'साहित्यकार'),
          body: String(data.body || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createGroupReply(
  groupId: string,
  postId: string,
  body: string,
  authorName: string,
  user: User
): Promise<void> {
  const replyRef = doc(collection(db, 'groups', groupId, 'posts', postId, 'replies'));
  try {
    await setDoc(replyRef, {
      groupId,
      postId,
      authorUid: user.uid,
      authorName: (authorName || user.displayName || 'साहित्यकार').trim().slice(0, 80),
      body: body.trim().slice(0, 800),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${groupId}/posts/${postId}/replies/${replyRef.id}`);
  }
}

export async function deleteGroupReply(
  groupId: string,
  postId: string,
  replyId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'groups', groupId, 'posts', postId, 'replies', replyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}/posts/${postId}/replies/${replyId}`);
  }
}
