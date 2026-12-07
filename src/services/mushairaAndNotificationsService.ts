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
  AppNotification,
  MushairaEntry,
  MushairaVote,
  NotificationType,
  PoemForm,
} from '../types/poetry';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

// --- Weekly Mushaira Contests ---
export async function fetchMushairaEntries(weekKey: string): Promise<MushairaEntry[]> {
  const path = 'mushairaEntries';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      where('weekKey', '==', weekKey),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          weekKey: String(data.weekKey || weekKey),
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'साहित्यकार'),
          title: String(data.title || ''),
          lines: Array.isArray(data.lines) ? data.lines.map(String) : [],
          form: (data.form || 'ग़ज़ल') as PoemForm,
          sceneryUrl: String(data.sceneryUrl || ''),
          voteCount: typeof data.voteCount === 'number' ? data.voteCount : 0,
          isPublic: Boolean(data.isPublic),
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.voteCount - a.voteCount || (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMushairaVotes(weekKey: string): Promise<MushairaVote[]> {
  const path = 'mushairaVotes';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      where('weekKey', '==', weekKey),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        entryId: String(data.entryId || ''),
        weekKey: String(data.weekKey || weekKey),
        userUid: String(data.userUid || ''),
        isPublic: Boolean(data.isPublic),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitMushairaEntry(
  input: {
    weekKey: string;
    title: string;
    lines: string[];
    form: PoemForm;
    sceneryUrl: string;
    authorName: string;
  },
  user: User
): Promise<MushairaEntry> {
  const entryRef = doc(collection(db, 'mushairaEntries'));
  const cleanLines = input.lines.map((l) => l.trim()).filter(Boolean).slice(0, 24);
  const cleanName = (input.authorName || user.displayName || 'साहित्यकार').trim().slice(0, 80);

  const payload = {
    weekKey: input.weekKey.slice(0, 64),
    authorUid: user.uid,
    authorName: cleanName,
    title: input.title.trim().slice(0, 140),
    lines: cleanLines,
    form: input.form,
    sceneryUrl: input.sceneryUrl.slice(0, 500),
    voteCount: 0,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(entryRef, payload);
    return {
      id: entryRef.id,
      ...payload,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mushairaEntries/${entryRef.id}`);
  }
}

export async function deleteMushairaEntry(entryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mushairaEntries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mushairaEntries/${entryId}`);
  }
}

export async function toggleMushairaVote(
  entry: MushairaEntry,
  user: User,
  currentlyVoted: boolean
): Promise<boolean> {
  const voteId = `${entry.id}__${user.uid}`;
  const voteRef = doc(db, 'mushairaVotes', voteId);
  const entryRef = doc(db, 'mushairaEntries', entry.id);

  try {
    const entrySnap = await getDoc(entryRef);
    if (!entrySnap.exists()) return currentlyVoted;

    const batch = writeBatch(db);
    if (currentlyVoted) {
      batch.delete(voteRef);
      if (Number(entrySnap.data()?.voteCount || 0) > 0) {
        batch.update(entryRef, {
          voteCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      return false;
    } else {
      batch.set(voteRef, {
        entryId: entry.id,
        weekKey: entry.weekKey,
        userUid: user.uid,
        isPublic: true,
        createdAt: serverTimestamp(),
      });
      batch.update(entryRef, {
        voteCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mushairaVotes/${voteId}`);
  }
}

// --- Scoped Community Notifications ---
export async function createNotification(input: {
  recipientUid: string;
  sender: User;
  senderName: string;
  type: NotificationType;
  targetType: 'poem' | 'story' | 'poet' | 'mushaira';
  targetId: string;
  targetTitle: string;
  message: string;
}): Promise<void> {
  if (
    !input.recipientUid ||
    input.recipientUid === 'canonical-archive' ||
    input.recipientUid === input.sender.uid
  ) {
    return;
  }

  const notifRef = doc(collection(db, 'notifications'));
  try {
    await setDoc(notifRef, {
      recipientUid: input.recipientUid.slice(0, 128),
      senderUid: input.sender.uid,
      senderName: (input.senderName || input.sender.displayName || 'साहित्यकार').trim().slice(0, 80),
      type: input.type,
      targetType: input.targetType,
      targetId: input.targetId.slice(0, 128),
      targetTitle: input.targetTitle.trim().slice(0, 140),
      message: input.message.trim().slice(0, 240),
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking notification failure should never interrupt user actions
  }
}

export function subscribeToNotifications(
  recipientUid: string,
  onData: (items: AppNotification[]) => void
): () => void {
  const q = query(
    collection(db, 'notifications'),
    where('recipientUid', '==', recipientUid),
    limit(40)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: AppNotification[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          recipientUid: String(data.recipientUid || ''),
          senderUid: String(data.senderUid || ''),
          senderName: String(data.senderName || 'साहित्यकार'),
          type: (data.type || 'like') as NotificationType,
          targetType: (data.targetType || 'poem') as AppNotification['targetType'],
          targetId: String(data.targetId || ''),
          targetTitle: String(data.targetTitle || ''),
          message: String(data.message || ''),
          read: Boolean(data.read),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(list);
    },
    () => {
      onData([]);
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore non-critical read toggle error
  }
}

export async function markAllNotificationsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.read).slice(0, 30);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const n of unread) {
      batch.update(doc(db, 'notifications', n.id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch {
    // Ignore non-critical batch mark-read error
  }
}
