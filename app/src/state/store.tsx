import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ArchiveItem, Circle, CommunityRequest, Person, Profile, Progress, Question } from '../types';
import { db } from '../lib/db';
import { BADGES, awardXp, emptyProgress, evaluateBadges } from '../lib/progress';
import { claimMilestones } from '../lib/engage';
import { SEED_ITEMS } from '../content/seedArchive';
import { SEED_QUESTIONS } from '../content/indaba';

export interface Toast {
  id: number;
  text: string;
  emoji?: string;
}

interface AppState {
  ready: boolean;
  profile?: Profile;
  progress: Progress;
  items: ArchiveItem[];
  lastPull?: string;
  online: boolean;
  toasts: Toast[];
  requests: CommunityRequest[];
  roots: Person[];
  circles: Circle[];
  questions: Question[];
  saveRequests: (list: CommunityRequest[]) => Promise<void>;
  saveRoots: (list: Person[]) => Promise<void>;
  saveCircles: (list: Circle[]) => Promise<void>;
  saveQuestions: (list: Question[]) => Promise<void>;
  /** Change progress without awarding XP (beads, shop, game state…). */
  update: (mutate: (p: Progress) => Progress) => void;
  saveProfile: (p: Profile) => Promise<void>;
  /** Award XP, optionally mutating progress first (counters, completions…). */
  award: (xp: number, reason?: string, mutate?: (p: Progress) => Progress) => void;
  saveItem: (item: ArchiveItem) => Promise<void>;
  saveItems: (items: ArchiveItem[]) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  setLastPull: (iso: string) => Promise<void>;
  toast: (text: string, emoji?: string) => void;
  resetAll: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile>();
  const [progress, setProgress] = useState<Progress>(emptyProgress());
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [lastPull, setLastPullState] = useState<string>();
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [requests, setRequests] = useState<CommunityRequest[]>([]);
  const [roots, setRoots] = useState<Person[]>([]);
  const [circles, setCircles] = useState<Circle[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const toastId = useRef(0);
  const progressRef = useRef(progress);
  const itemsRef = useRef(items);
  progressRef.current = progress;
  itemsRef.current = items;

  const toast = useCallback((text: string, emoji?: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, text, emoji }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // ---- load
  useEffect(() => {
    (async () => {
      const [p, pr, lp, seeded, rq, rt, cc, qs] = await Promise.all([
        db.get<Profile>('profile'),
        db.get<Progress>('progress'),
        db.get<string>('lastPull'),
        db.get<boolean>('seeded'),
        db.get<CommunityRequest[]>('requests'),
        db.get<Person[]>('roots'),
        db.get<Circle[]>('circles'),
        db.get<Question[]>('questions'),
      ]);
      setRequests(rq ?? []);
      setRoots(rt ?? []);
      setCircles(cc ?? []);
      if (!qs || qs.length === 0) {
        await db.set('questions', SEED_QUESTIONS);
        setQuestions(SEED_QUESTIONS);
      } else {
        setQuestions(qs);
      }
      if (!seeded) {
        for (const s of SEED_ITEMS) await db.putItem(s);
        await db.set('seeded', true);
      }
      setProfile(p);
      if (pr) {
        const merged = { ...emptyProgress(), ...pr, counters: { ...emptyProgress().counters, ...pr.counters } };
        progressRef.current = merged;
        setProgress(merged);
      }
      setLastPullState(lp);
      setItems(await db.allItems());
      setReady(true);
    })().catch((e) => {
      console.error(e);
      setReady(true);
    });
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    // Ask the browser not to evict our archive under storage pressure.
    navigator.storage?.persist?.().catch(() => undefined);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const saveProfile = useCallback(async (p: Profile) => {
    await db.set('profile', p);
    setProfile(p);
  }, []);

  const commitProgress = useCallback(
    (next: Progress, itemsNow: ArchiveItem[] = itemsRef.current) => {
      const { progress: withBadges, earned } = evaluateBadges(next, itemsNow);
      progressRef.current = withBadges;
      setProgress(withBadges);
      void db.set('progress', withBadges);
      for (const id of earned) {
        const b = BADGES.find((x) => x.id === id);
        if (b) toast(`Badge earned: ${b.name}`, b.emoji);
      }
    },
    [toast],
  );

  const award = useCallback(
    (xp: number, reason?: string, mutate?: (p: Progress) => Progress) => {
      let next = progressRef.current;
      if (mutate) next = mutate(next);
      if (xp > 0) {
        next = awardXp(next, xp);
        const { progress: withMilestones, reached } = claimMilestones(next);
        next = withMilestones;
        for (const m of reached) toast(`${m.days}-day streak! ${m.title}: +${m.beads} beads & a streak freeze`, '🔥');
      }
      commitProgress(next);
      if (xp > 0 && reason) toast(`+${xp} XP · ${reason}`, '✨');
    },
    [commitProgress, toast],
  );

  const update = useCallback((mutate: (p: Progress) => Progress) => commitProgress(mutate(progressRef.current)), [commitProgress]);

  const saveRequests = useCallback(async (list: CommunityRequest[]) => {
    await db.set('requests', list);
    setRequests(list);
  }, []);
  const saveRoots = useCallback(async (list: Person[]) => {
    await db.set('roots', list);
    setRoots(list);
  }, []);
  const saveCircles = useCallback(async (list: Circle[]) => {
    await db.set('circles', list);
    setCircles(list);
  }, []);
  const saveQuestions = useCallback(async (list: Question[]) => {
    await db.set('questions', list);
    setQuestions(list);
  }, []);

  const saveItems = useCallback(
    async (list: ArchiveItem[]) => {
      for (const it of list) await db.putItem(it);
      const map = new Map(itemsRef.current.map((i) => [i.id, i]));
      list.forEach((i) => map.set(i.id, i));
      const next = Array.from(map.values());
      itemsRef.current = next;
      setItems(next);
      commitProgress(progressRef.current, next);
    },
    [commitProgress],
  );

  const saveItem = useCallback((item: ArchiveItem) => saveItems([item]), [saveItems]);

  const removeItem = useCallback(async (id: string) => {
    await db.deleteItem(id);
    setItems((list) => list.filter((i) => i.id !== id));
  }, []);

  const setLastPull = useCallback(async (iso: string) => {
    await db.set('lastPull', iso);
    setLastPullState(iso);
  }, []);

  const resetAll = useCallback(async () => {
    await db.reset();
    window.location.reload();
  }, []);

  const value = useMemo<AppState>(
    () => ({ ready, profile, progress, items, lastPull, online, toasts, requests, roots, circles, questions, saveRequests, saveRoots, saveCircles, saveQuestions, update, saveProfile, award, saveItem, saveItems, removeItem, setLastPull, toast, resetAll }),
    [ready, profile, progress, items, lastPull, online, toasts, requests, roots, circles, questions, saveRequests, saveRoots, saveCircles, saveQuestions, update, saveProfile, award, saveItem, saveItems, removeItem, setLastPull, toast, resetAll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}
