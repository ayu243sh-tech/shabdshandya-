import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  limit,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db } from '../lib/firebase';
import { PoemForm } from '../types/poetry';

export const WINTER_CONTEST_WEEK_KEY = 'winter-newyear-2026-27';

export interface ContestEntry {
  id: string;
  weekKey: string;
  authorUid: string;
  authorName: string;
  title: string;
  lines: string[];
  form: PoemForm;
  sceneryUrl: string;
  voteCount: number;
  createdAtMs: number;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

export function subscribeToContestEntries(
  onData: (entries: ContestEntry[]) => void,
  onError?: () => void
): () => void {
  const q = query(
    collection(db, 'mushairaEntries'),
    where('weekKey', '==', WINTER_CONTEST_WEEK_KEY),
    limit(60)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: ContestEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          weekKey: String(data.weekKey || WINTER_CONTEST_WEEK_KEY),
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'कवि'),
          title: String(data.title || 'शीर्षकहीन'),
          lines: Array.isArray(data.lines)
            ? data.lines.map((l) => String(l)).filter(Boolean)
            : [],
          form: (data.form || 'मुक्तछंद') as PoemForm,
          sceneryUrl: String(data.sceneryUrl || ''),
          voteCount: typeof data.voteCount === 'number' ? data.voteCount : 0,
          createdAtMs: toMillis(data.createdAt),
        };
      });
      list.sort((a, b) => b.voteCount - a.voteCount || b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    () => {
      onError?.();
    }
  );
}

export function subscribeToUserContestVotes(
  userUid: string,
  onData: (votedEntryIds: Set<string>) => void
): () => void {
  const q = query(
    collection(db, 'mushairaVotes'),
    where('weekKey', '==', WINTER_CONTEST_WEEK_KEY),
    where('userUid', '==', userUid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snap) => {
      const set = new Set<string>();
      for (const d of snap.docs) {
        const data = d.data();
        if (typeof data.entryId === 'string') {
          set.add(data.entryId);
        }
      }
      onData(set);
    },
    () => {
      onData(new Set());
    }
  );
}

export async function submitContestEntry(
  input: {
    title: string;
    authorName: string;
    form: PoemForm;
    lines: string[];
  },
  user: User
): Promise<string> {
  const cleanTitle = input.title.trim().slice(0, 140);
  const cleanAuthor = (input.authorName || user.displayName || 'कवि').trim().slice(0, 80);
  const cleanLines = input.lines
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 24);

  if (cleanTitle.length < 1) {
    throw new Error('कृपया अपनी रचना का शीर्षक लिखें।');
  }
  if (cleanLines.length < 1) {
    throw new Error('कृपया कविता की कम से कम १ पंक्ति लिखें।');
  }

  const ref = doc(collection(db, 'mushairaEntries'));
  await setDoc(ref, {
    weekKey: WINTER_CONTEST_WEEK_KEY,
    authorUid: user.uid,
    authorName: cleanAuthor,
    title: cleanTitle,
    lines: cleanLines,
    form: input.form,
    sceneryUrl: '',
    voteCount: 0,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return ref.id;
}

export async function toggleContestVote(
  entry: ContestEntry,
  user: User,
  currentlyVoted: boolean
): Promise<void> {
  const voteId = `${entry.id}__${user.uid}`;
  const entryRef = doc(db, 'mushairaEntries', entry.id);
  const voteRef = doc(db, 'mushairaVotes', voteId);

  const batch = writeBatch(db);
  if (currentlyVoted) {
    batch.delete(voteRef);
    batch.update(entryRef, {
      voteCount: Math.max(0, entry.voteCount - 1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(voteRef, {
      entryId: entry.id,
      weekKey: entry.weekKey,
      userUid: user.uid,
      isPublic: true,
      createdAt: serverTimestamp(),
    });
    batch.update(entryRef, {
      voteCount: entry.voteCount + 1,
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}
