import {
  collection,
  doc,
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
import { db } from '../lib/firebase';
import {
  AppNotification,
  NotificationType,
} from '../types/poetry';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

// --- Scoped Notifications ---
export async function createNotification(input: {
  recipientUid: string;
  sender: User;
  senderName: string;
  type: NotificationType;
  targetType: 'poem' | 'story' | 'poet';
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
