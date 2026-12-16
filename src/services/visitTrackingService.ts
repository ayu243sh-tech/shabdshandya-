import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import {
  db,
  ensureFirestoreConnection,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

export const OWNER_ADMIN_EMAIL = 'ayu243sh@gmail.com';
const VISIT_DEDUPE_STORAGE_KEY = 'ss_last_visit_log_ts';
const VISIT_DEDUPE_WINDOW_MS = 15_000;

export type VisitDeviceType = 'mobile' | 'tablet' | 'desktop';
export type VisitRole = 'owner' | 'visitor';

export interface SiteVisitRecord {
  id: string;
  host: string;
  entryPath: string;
  deviceType: VisitDeviceType;
  referrerHost: string;
  visitorRole: VisitRole;
  visitedAtMs: number;
}

export function isVerifiedOwnerUser(user: User | null | undefined): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.trim().toLowerCase() === OWNER_ADMIN_EMAIL
  );
}

function detectDeviceType(): VisitDeviceType {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'desktop';
  }
  const ua = navigator.userAgent || '';
  const width = window.innerWidth || 1024;
  if (/ipad|tablet/i.test(ua) || (width >= 768 && width < 1024 && 'ontouchstart' in window)) {
    return 'tablet';
  }
  if (/mobi|android|iphone|ipod/i.test(ua) || width < 768) {
    return 'mobile';
  }
  return 'desktop';
}

function sanitizeHost(): string {
  if (typeof window === 'undefined') return 'unknown';
  const raw = (window.location.hostname || 'unknown').trim();
  return (raw || 'unknown').slice(0, 120);
}

function sanitizeEntryPath(): string {
  if (typeof window === 'undefined') return '/';
  const raw = `${window.location.pathname || '/'}${window.location.search || ''}`.trim();
  return (raw || '/').slice(0, 160);
}

function sanitizeReferrerHost(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'direct';
  try {
    const refHost = new URL(document.referrer).hostname.trim();
    return (refHost || 'direct').slice(0, 120);
  } catch {
    return 'direct';
  }
}

let visitLoggedInCurrentLoad = false;
let visitRecordPromise: Promise<void> | null = null;

/**
 * Silently records a single timestamped website open in Firestore.
 * Safe for both static Vercel deployments and AI Studio preview.
 * Deduplicates React StrictMode double-mounts and rapid refreshes within 15 seconds.
 */
export async function recordSiteVisit(
  currentUser: User | null | undefined
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (visitLoggedInCurrentLoad) return;
  if (visitRecordPromise) return visitRecordPromise;

  try {
    const lastLoggedRaw = window.sessionStorage.getItem(VISIT_DEDUPE_STORAGE_KEY);
    if (lastLoggedRaw) {
      const lastLoggedMs = Number(lastLoggedRaw);
      if (!Number.isNaN(lastLoggedMs) && Date.now() - lastLoggedMs < VISIT_DEDUPE_WINDOW_MS) {
        visitLoggedInCurrentLoad = true;
        return;
      }
    }
  } catch {
    // Ignore storage access errors in private browsing modes
  }

  visitRecordPromise = (async () => {
    try {
      const canReach = await ensureFirestoreConnection();
      if (!canReach) return;

      const visitRef = doc(collection(db, 'siteVisits'));
      const visitorRole: VisitRole = isVerifiedOwnerUser(currentUser) ? 'owner' : 'visitor';

      await setDoc(visitRef, {
        host: sanitizeHost(),
        entryPath: sanitizeEntryPath(),
        deviceType: detectDeviceType(),
        referrerHost: sanitizeReferrerHost(),
        visitorRole,
        visitedAt: serverTimestamp(),
      });

      visitLoggedInCurrentLoad = true;
      try {
        window.sessionStorage.setItem(VISIT_DEDUPE_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage write errors
      }
    } catch {
      // Never surface background visit-log errors to visitors
    } finally {
      visitRecordPromise = null;
    }
  })();

  return visitRecordPromise;
}

export async function fetchRecentSiteVisits(maxItems = 150): Promise<SiteVisitRecord[]> {
  const canReach = await ensureFirestoreConnection();
  if (!canReach) return [];

  try {
    const q = query(
      collection(db, 'siteVisits'),
      orderBy('visitedAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.visitedAt;
      const visitedAtMs = ts instanceof Timestamp ? ts.toMillis() : Date.now();
      return {
        id: d.id,
        host: typeof data.host === 'string' ? data.host : 'unknown',
        entryPath: typeof data.entryPath === 'string' ? data.entryPath : '/',
        deviceType:
          data.deviceType === 'mobile' || data.deviceType === 'tablet' || data.deviceType === 'desktop'
            ? data.deviceType
            : 'desktop',
        referrerHost: typeof data.referrerHost === 'string' ? data.referrerHost : 'direct',
        visitorRole: data.visitorRole === 'owner' ? 'owner' : 'visitor',
        visitedAtMs,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'siteVisits');
  }
}

export async function deleteSiteVisit(visitId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'siteVisits', visitId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `siteVisits/${visitId}`);
  }
}

export function getISTDateKey(ms: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms));
}

export function formatVisitDateIST(ms: number): string {
  return new Intl.DateTimeFormat('hi-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatVisitTimeIST(ms: number): string {
  return new Intl.DateTimeFormat('hi-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(new Date(ms));
}
