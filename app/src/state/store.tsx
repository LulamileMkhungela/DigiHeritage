import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  ArchiveItem,
  Circle,
  CommunityRequest,
  HeritageCollection,
  HeritageGroup,
  ItemKind,
  Person,
  Profile,
  Progress,
  Question,
  SocialNotification,
  SocialPost,
  SocialReactionType,
  SocialStory,
  ChatThread,
  DirectMessage,
} from '../types';
import { db } from '../lib/db';
import { BADGES, awardXp, emptyProgress, evaluateBadges } from '../lib/progress';
import { claimMilestones } from '../lib/engage';
import { SEED_ITEMS } from '../content/seedArchive';
import { SEED_QUESTIONS } from '../content/indaba';
import { uid } from '../lib/ids';
import {
  SEED_CHATS,
  SEED_COLLECTIONS,
  SEED_GROUPS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_POSTS,
  SEED_STORIES,
} from '../content/social';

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

  // Social & Grouping state
  posts: SocialPost[];
  collections: HeritageCollection[];
  groups: HeritageGroup[];
  stories: SocialStory[];
  notifications: SocialNotification[];
  chatThreads: ChatThread[];
  messages: Record<string, DirectMessage[]>;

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

  // Social & Grouping actions
  savePost: (post: SocialPost) => Promise<void>;
  reactToPost: (postId: string, reaction: SocialReactionType) => void;
  addComment: (postId: string, text: string) => void;
  saveCollection: (col: HeritageCollection) => Promise<void>;
  addItemToCollection: (collectionId: string, itemId: string) => Promise<void>;
  removeItemFromCollection: (collectionId: string, itemId: string) => Promise<void>;
  batchGroupItems: (collectionId: string, itemIds: string[]) => Promise<void>;
  saveGroup: (group: HeritageGroup) => Promise<void>;
  toggleJoinGroup: (groupId: string) => Promise<void>;
  addItemToGroup: (groupId: string, itemId: string) => Promise<void>;
  toggleFollow: (handle: string) => void;
  addStory: (story: SocialStory) => Promise<void>;
  sendDirectMessage: (threadId: string, text: string, attachedItem?: { id: string; title: string; kind: ItemKind }) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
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

  // Social & Grouping
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [collections, setCollections] = useState<HeritageCollection[]>([]);
  const [groups, setGroups] = useState<HeritageGroup[]>([]);
  const [stories, setStories] = useState<SocialStory[]>([]);
  const [notifications, setNotifications] = useState<SocialNotification[]>([]);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [messages, setMessages] = useState<Record<string, DirectMessage[]>>({});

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
      const [p, pr, lp, seeded, rq, rt, cc, qs, pst, col, grp, sty, ntf, chs, msg] = await Promise.all([
        db.get<Profile>('profile'),
        db.get<Progress>('progress'),
        db.get<string>('lastPull'),
        db.get<boolean>('seeded'),
        db.get<CommunityRequest[]>('requests'),
        db.get<Person[]>('roots'),
        db.get<Circle[]>('circles'),
        db.get<Question[]>('questions'),
        db.get<SocialPost[]>('posts'),
        db.get<HeritageCollection[]>('collections'),
        db.get<HeritageGroup[]>('groups'),
        db.get<SocialStory[]>('stories'),
        db.get<SocialNotification[]>('notifications'),
        db.get<ChatThread[]>('chats'),
        db.get<Record<string, DirectMessage[]>>('messages'),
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

      // Initialize Social Media and Collections seed data
      if (!pst || pst.length === 0) {
        await db.set('posts', SEED_POSTS);
        setPosts(SEED_POSTS);
      } else {
        setPosts(pst);
      }

      if (!col || col.length === 0) {
        await db.set('collections', SEED_COLLECTIONS);
        setCollections(SEED_COLLECTIONS);
      } else {
        setCollections(col);
      }

      if (!grp || grp.length === 0) {
        await db.set('groups', SEED_GROUPS);
        setGroups(SEED_GROUPS);
      } else {
        setGroups(grp);
      }

      if (!sty || sty.length === 0) {
        await db.set('stories', SEED_STORIES);
        setStories(SEED_STORIES);
      } else {
        setStories(sty);
      }

      if (!ntf || ntf.length === 0) {
        await db.set('notifications', SEED_NOTIFICATIONS);
        setNotifications(SEED_NOTIFICATIONS);
      } else {
        setNotifications(ntf);
      }

      if (!chs || chs.length === 0) {
        await db.set('chats', SEED_CHATS);
        setChatThreads(SEED_CHATS);
      } else {
        setChatThreads(chs);
      }

      if (!msg || Object.keys(msg).length === 0) {
        await db.set('messages', SEED_MESSAGES);
        setMessages(SEED_MESSAGES);
      } else {
        setMessages(msg);
      }

      if (!seeded) {
        for (const s of SEED_ITEMS) await db.putItem(s);
        await db.set('seeded', true);
      }

      if (!p || !p.name) {
        if (import.meta.env.MODE !== 'test') {
          const defaultProfile: Profile = {
            deviceId: uid('dev'),
            name: 'Sipho Zulu',
            handle: '@sipho_zulu',
            clan: 'Mntungwa, Mbulazi kaMabhedla',
            homeLang: 'zu',
            learningLang: 'xh',
            dailyGoal: 50,
            custodian: true,
            createdAt: new Date().toISOString(),
          };
          await db.set('profile', defaultProfile);
          setProfile(defaultProfile);
        } else {
          setProfile(undefined);
        }
      } else {
        setProfile(p);
      }
      if (pr) {
        const merged: Progress = {
          ...emptyProgress(),
          ...pr,
          counters: { ...emptyProgress().counters, ...pr.counters },
          following: pr.following ?? ['@gogo_nomsa', '@kasi_sipho'],
          savedCollections: pr.savedCollections ?? ['col-gogo-hearth'],
          joinedGroups: pr.joinedGroups ?? ['grp-zulu-lore', 'grp-kasi-games'],
        };
        progressRef.current = merged;
        setProgress(merged);
      } else {
        // default following & groups
        setProgress((prev) => ({
          ...prev,
          following: ['@gogo_nomsa', '@kasi_sipho'],
          savedCollections: ['col-gogo-hearth'],
          joinedGroups: ['grp-zulu-lore', 'grp-kasi-games'],
        }));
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

  // ---------------------------------------------------------------- Social & Grouping Handlers

  const savePost = useCallback(
    async (post: SocialPost) => {
      setPosts((prev) => {
        const exists = prev.some((p) => p.id === post.id);
        const updated = exists ? prev.map((p) => (p.id === post.id ? post : p)) : [post, ...prev];
        void db.set('posts', updated);
        return updated;
      });
      award(15, 'Published to the Kraal', (p) => ({
        ...p,
        counters: { ...p.counters, postsCreated: (p.counters.postsCreated ?? 0) + 1 },
      }));
    },
    [award],
  );

  const reactToPost = useCallback(
    (postId: string, reaction: SocialReactionType) => {
      setPosts((prev) => {
        const next = prev.map((p) => {
          if (p.id !== postId) return p;
          const userReactions = p.userReactions || [];
          const has = userReactions.includes(reaction);
          const nextReactions = has ? userReactions.filter((r) => r !== reaction) : [...userReactions, reaction];
          const countDiff = has ? -1 : 1;
          const currentCount = p.reactions?.[reaction] ?? 0;
          return {
            ...p,
            userReactions: nextReactions,
            reactions: {
              ...p.reactions,
              [reaction]: Math.max(0, currentCount + countDiff),
            },
          };
        });
        void db.set('posts', next);
        return next;
      });

      // Special bonus for gifting beads
      if (reaction === 'beads') {
        update((p) => {
          const currentBeads = p.beads ?? 0;
          const diff = currentBeads >= 5 ? 5 : 0;
          return {
            ...p,
            beads: Math.max(0, currentBeads - diff),
            counters: { ...p.counters, reactionsGiven: (p.counters.reactionsGiven ?? 0) + 1 },
          };
        });
        award(5, 'Gifted 5 beads of appreciation');
      } else {
        award(2, 'Cultural appreciation', (p) => ({
          ...p,
          counters: { ...p.counters, reactionsGiven: (p.counters.reactionsGiven ?? 0) + 1 },
        }));
      }
    },
    [award, update],
  );

  const addComment = useCallback(
    (postId: string, text: string) => {
      if (!text.trim()) return;
      const comment = {
        id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        postId,
        author: {
          name: profile?.name || 'You',
          handle: profile?.handle || `@${(profile?.name || 'user').toLowerCase().replace(/\s+/g, '_')}`,
          clan: profile?.clan || 'Custodian',
          avatarEmoji: profile?.avatarEmoji || '👤',
        },
        text: text.trim(),
        createdAt: new Date().toISOString(),
        likes: 0,
        liked: false,
      };

      setPosts((prev) => {
        const next = prev.map((p) => (p.id === postId ? { ...p, comments: [...(p.comments || []), comment] } : p));
        void db.set('posts', next);
        return next;
      });

      award(5, 'Commented with respect', (p) => ({
        ...p,
        counters: { ...p.counters, commentsPosted: (p.counters.commentsPosted ?? 0) + 1 },
      }));
    },
    [profile, award],
  );

  const saveCollection = useCallback(
    async (col: HeritageCollection) => {
      setCollections((prev) => {
        const exists = prev.some((c) => c.id === col.id);
        const updated = exists ? prev.map((c) => (c.id === col.id ? col : c)) : [col, ...prev];
        void db.set('collections', updated);
        return updated;
      });
      award(15, `Created collection "${col.title}"`, (p) => ({
        ...p,
        savedCollections: Array.from(new Set([...(p.savedCollections ?? []), col.id])),
        counters: { ...p.counters, collectionsCreated: (p.counters.collectionsCreated ?? 0) + 1 },
      }));
    },
    [award],
  );

  const addItemToCollection = useCallback(
    async (collectionId: string, itemId: string) => {
      let colTitle = '';
      setCollections((prev) => {
        const updated = prev.map((c) => {
          if (c.id !== collectionId) return c;
          colTitle = c.title;
          const current = c.itemIds || [];
          if (current.includes(itemId)) return c;
          return { ...c, itemIds: [...current, itemId], updatedAt: new Date().toISOString() };
        });
        void db.set('collections', updated);
        return updated;
      });

      // Also annotate ArchiveItem with collectionIds
      setItems((prev) => {
        const updated = prev.map((it) => {
          if (it.id !== itemId) return it;
          const currentCols = it.collectionIds || [];
          if (currentCols.includes(collectionId)) return it;
          const nextItem = { ...it, collectionIds: [...currentCols, collectionId] };
          void db.putItem(nextItem);
          return nextItem;
        });
        return updated;
      });

      award(10, `Grouped into "${colTitle || 'collection'}"`, (p) => ({
        ...p,
        counters: { ...p.counters, itemsGrouped: (p.counters.itemsGrouped ?? 0) + 1 },
      }));
      toast(`Grouped into "${colTitle}"`, '📁');
    },
    [award, toast],
  );

  const removeItemFromCollection = useCallback(async (collectionId: string, itemId: string) => {
    setCollections((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== collectionId) return c;
        return { ...c, itemIds: (c.itemIds || []).filter((id) => id !== itemId), updatedAt: new Date().toISOString() };
      });
      void db.set('collections', updated);
      return updated;
    });

    setItems((prev) => {
      const updated = prev.map((it) => {
        if (it.id !== itemId) return it;
        const nextItem = { ...it, collectionIds: (it.collectionIds || []).filter((id) => id !== collectionId) };
        void db.putItem(nextItem);
        return nextItem;
      });
      return updated;
    });
  }, []);

  const batchGroupItems = useCallback(
    async (collectionId: string, itemIds: string[]) => {
      let colTitle = '';
      setCollections((prev) => {
        const updated = prev.map((c) => {
          if (c.id !== collectionId) return c;
          colTitle = c.title;
          const set = new Set([...(c.itemIds || []), ...itemIds]);
          return { ...c, itemIds: Array.from(set), updatedAt: new Date().toISOString() };
        });
        void db.set('collections', updated);
        return updated;
      });

      setItems((prev) => {
        const updated = prev.map((it) => {
          if (!itemIds.includes(it.id)) return it;
          const set = new Set([...(it.collectionIds || []), collectionId]);
          const nextItem = { ...it, collectionIds: Array.from(set) };
          void db.putItem(nextItem);
          return nextItem;
        });
        return updated;
      });

      award(15, `Batch-grouped ${itemIds.length} items into "${colTitle}"`, (p) => ({
        ...p,
        counters: { ...p.counters, itemsGrouped: (p.counters.itemsGrouped ?? 0) + itemIds.length },
      }));
      toast(`Grouped ${itemIds.length} items into "${colTitle}"`, '📁');
    },
    [award, toast],
  );

  const saveGroup = useCallback(async (group: HeritageGroup) => {
    setGroups((prev) => {
      const exists = prev.some((g) => g.id === group.id);
      const updated = exists ? prev.map((g) => (g.id === group.id ? group : g)) : [group, ...prev];
      void db.set('groups', updated);
      return updated;
    });
  }, []);

  const toggleJoinGroup = useCallback(
    async (groupId: string) => {
      let joined = false;
      let groupName = '';
      setGroups((prev) => {
        const updated = prev.map((g) => {
          if (g.id !== groupId) return g;
          groupName = g.name;
          joined = !g.isJoined;
          return {
            ...g,
            isJoined: joined,
            membersCount: Math.max(1, g.membersCount + (joined ? 1 : -1)),
          };
        });
        void db.set('groups', updated);
        return updated;
      });

      update((p) => {
        const current = p.joinedGroups || [];
        const next = joined ? Array.from(new Set([...current, groupId])) : current.filter((id) => id !== groupId);
        return {
          ...p,
          joinedGroups: next,
          beads: joined ? p.beads + 10 : p.beads,
        };
      });

      if (joined) {
        toast(`Joined ${groupName}! +10 beads 📿`, '⭕');
      } else {
        toast(`Left ${groupName}`, '👋');
      }
    },
    [toast, update],
  );

  const addItemToGroup = useCallback(
    async (groupId: string, itemId: string) => {
      let grpName = '';
      setGroups((prev) => {
        const updated = prev.map((g) => {
          if (g.id !== groupId) return g;
          grpName = g.name;
          const current = g.itemIds || [];
          if (current.includes(itemId)) return g;
          return { ...g, itemIds: [...current, itemId] };
        });
        void db.set('groups', updated);
        return updated;
      });

      setItems((prev) => {
        const updated = prev.map((it) => {
          if (it.id !== itemId) return it;
          const nextItem = { ...it, groupId };
          void db.putItem(nextItem);
          return nextItem;
        });
        return updated;
      });

      award(10, `Contributed item to ${grpName}`);
      toast(`Added to ${grpName}`, '⭕');
    },
    [award, toast],
  );

  const toggleFollow = useCallback(
    (handle: string) => {
      let isFollowing = false;
      update((p) => {
        const list = p.following || [];
        const has = list.includes(handle);
        isFollowing = !has;
        const next = has ? list.filter((h) => h !== handle) : [...list, handle];
        return { ...p, following: next };
      });
      toast(isFollowing ? `Following ${handle}` : `Unfollowed ${handle}`, '👤');
    },
    [toast, update],
  );

  const addStory = useCallback(
    async (story: SocialStory) => {
      setStories((prev) => {
        const updated = [story, ...prev];
        void db.set('stories', updated);
        return updated;
      });
      award(10, 'Shared a 24h heritage moment');
      toast('Story moment shared!', '📸');
    },
    [award, toast],
  );

  const sendDirectMessage = useCallback(
    (threadId: string, text: string, attachedItem?: { id: string; title: string; kind: ItemKind }) => {
      if (!text.trim()) return;
      const userMsg: DirectMessage = {
        id: `msg-${Date.now()}`,
        threadId,
        fromUser: true,
        text: text.trim(),
        attachedItem,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => {
        const current = prev[threadId] || [];
        const next = { ...prev, [threadId]: [...current, userMsg] };
        void db.set('messages', next);
        return next;
      });

      setChatThreads((prev) => {
        const updated = prev.map((c) => (c.id === threadId ? { ...c, lastMessage: text.trim(), lastAt: new Date().toISOString() } : c));
        void db.set('chats', updated);
        return updated;
      });

      // Warm elder response after 1.2 seconds if communicating with an elder
      if (threadId.includes('nomsa') || threadId.includes('sipho') || threadId.includes('fatima')) {
        window.setTimeout(() => {
          let elderReply = 'Camagu! Siyabonga for keeping our heritage alive. 🙏✨';
          if (threadId.includes('nomsa')) elderReply = 'Sawubona mntanami! Keep practicing and honoring your ancestors. Siyabonga!';
          if (threadId.includes('sipho')) elderReply = 'Sharp sharp my friend! Keep playing and mastering those mill moves! 🐄';
          if (threadId.includes('fatima')) elderReply = 'Shukran! Cooking with love and patience always makes the best barakat. ❤️';

          const replyMsg: DirectMessage = {
            id: `msg-reply-${Date.now()}`,
            threadId,
            fromUser: false,
            text: elderReply,
            createdAt: new Date().toISOString(),
          };

          setMessages((prev) => {
            const current = prev[threadId] || [];
            const next = { ...prev, [threadId]: [...current, replyMsg] };
            void db.set('messages', next);
            return next;
          });

          setChatThreads((prev) => {
            const updated = prev.map((c) => (c.id === threadId ? { ...c, lastMessage: elderReply, lastAt: new Date().toISOString(), unread: 1 } : c));
            void db.set('chats', updated);
            return updated;
          });
        }, 1200);
      }
    },
    [],
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      void db.set('notifications', updated);
      return updated;
    });
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      void db.set('notifications', updated);
      return updated;
    });
  }, []);

  const resetAll = useCallback(async () => {
    await db.reset();
    window.location.reload();
  }, []);

  const value = useMemo<AppState>(
    () => ({
      ready,
      profile,
      progress,
      items,
      lastPull,
      online,
      toasts,
      requests,
      roots,
      circles,
      questions,
      posts,
      collections,
      groups,
      stories,
      notifications,
      chatThreads,
      messages,
      saveRequests,
      saveRoots,
      saveCircles,
      saveQuestions,
      update,
      saveProfile,
      award,
      saveItem,
      saveItems,
      removeItem,
      setLastPull,
      toast,
      resetAll,
      savePost,
      reactToPost,
      addComment,
      saveCollection,
      addItemToCollection,
      removeItemFromCollection,
      batchGroupItems,
      saveGroup,
      toggleJoinGroup,
      addItemToGroup,
      toggleFollow,
      addStory,
      sendDirectMessage,
      markNotificationRead,
      clearNotifications,
    }),
    [
      ready,
      profile,
      progress,
      items,
      lastPull,
      online,
      toasts,
      requests,
      roots,
      circles,
      questions,
      posts,
      collections,
      groups,
      stories,
      notifications,
      chatThreads,
      messages,
      saveRequests,
      saveRoots,
      saveCircles,
      saveQuestions,
      update,
      saveProfile,
      award,
      saveItem,
      saveItems,
      removeItem,
      setLastPull,
      toast,
      resetAll,
      savePost,
      reactToPost,
      addComment,
      saveCollection,
      addItemToCollection,
      removeItemFromCollection,
      batchGroupItems,
      saveGroup,
      toggleJoinGroup,
      addItemToGroup,
      toggleFollow,
      addStory,
      sendDirectMessage,
      markNotificationRead,
      clearNotifications,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}
