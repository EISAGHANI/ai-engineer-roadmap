"use client";

import { create, type StoreApi, type UseBoundStore } from "zustand";
import { persist } from "zustand/middleware";
import { createOpSender } from "./op-sender";
import { applyOps, enqueue, newOpId, type PendingOp } from "./pending-sync";
import { sanitizeLearning, type LearningData, type LearningValue, type Placement } from "./learning-data";
import { applyQuizResult, applyReviewAnswer, type QuizRecord } from "./review";
import { addActivityDay, localDay, MAX_ACTIVITY_DAYS } from "./weekly-goal";

export { sanitizeLearning, type LearningData, type LearningValue, type Placement };

export interface LearningState extends LearningData {
  pending: PendingOp<LearningValue>[];
  recordQuiz: (conceptId: string, score: number, total: number) => void;
  recordReview: (conceptId: string, correct: boolean, questionKey: string) => void;
  recordActivity: () => void;
  /** Add past active days (backfill); only new days are queued. */
  addDays: (days: string[]) => void;
  setPlacement: (p: Placement) => void;
  resetAll: () => void;
  replaceAll: (data: unknown) => void;
  exportData: () => LearningData;
  syncWithServer: () => Promise<void>;
  /** Forget this browser's copy on sign-out (the account keeps its data). */
  clearLocal: () => void;
}

const API = "/api/learning";

function toMap(d: LearningData): Record<string, LearningValue> {
  const map: Record<string, LearningValue> = {};
  for (const [id, rec] of Object.entries(d.quiz)) map[`quiz:${id}`] = rec;
  for (const day of d.activity) map[`day:${day}`] = true;
  if (d.placement) map.placement = d.placement;
  return map;
}

function fromMap(map: Record<string, LearningValue>): LearningData {
  const data: LearningData = { quiz: {}, activity: [], placement: null };
  for (const [key, value] of Object.entries(map)) {
    if (key.startsWith("quiz:")) data.quiz[key.slice(5)] = value as QuizRecord;
    else if (key.startsWith("day:")) data.activity.push(key.slice(4));
    else if (key === "placement") data.placement = value as Placement;
  }
  data.activity = data.activity.sort().slice(-MAX_ACTIVITY_DAYS);
  return data;
}

/** Local days on which concepts were ticked, added to the activity list. */
export function backfillActivity(used: Record<string, string>, activity: string[]): string[] {
  return Object.values(used)
    .filter((iso) => !Number.isNaN(Date.parse(iso)))
    .reduce((acc, iso) => addActivityDay(acc, localDay(new Date(iso))), activity);
}

const sender: ReturnType<typeof createOpSender<LearningValue>> = createOpSender<LearningValue>(
  API,
  (): PendingOp<LearningValue>[] => useLearning.getState().pending,
  (ids: Set<string>): void =>
    useLearning.setState((s: LearningState) => ({ pending: s.pending.filter((op) => !ids.has(op.id)) })),
);

const setOp = (key: string, value: LearningValue): PendingOp<LearningValue> => ({ id: newOpId(), kind: "set", key, value });

export const useLearning: UseBoundStore<StoreApi<LearningState>> & {
  persist: {
    hasHydrated: () => boolean;
    rehydrate: () => Promise<void> | void;
    onFinishHydration: (fn: (state: LearningState) => void) => () => void;
  };
} = create<LearningState>()(
  persist(
    (set, get) => {
      const push = (...ops: PendingOp<LearningValue>[]) => {
        set((s) => ({ pending: ops.reduce((q, op) => enqueue(q, op), s.pending) }));
        sender.schedule();
      };
      return {
        quiz: {},
        activity: [],
        placement: null,
        pending: [],
        recordQuiz: (conceptId, score, total) => {
          const rec = applyQuizResult(get().quiz[conceptId], score, total, new Date());
          set((s) => ({ quiz: { ...s.quiz, [conceptId]: rec } }));
          push(setOp(`quiz:${conceptId}`, rec));
          get().recordActivity();
        },
        recordReview: (conceptId, correct, questionKey) => {
          const current = get().quiz[conceptId];
          if (!current) return;
          const rec = applyReviewAnswer(current, correct, questionKey, new Date());
          set((s) => ({ quiz: { ...s.quiz, [conceptId]: rec } }));
          push(setOp(`quiz:${conceptId}`, rec));
          get().recordActivity();
        },
        recordActivity: () => {
          const day = localDay();
          if (get().activity.includes(day)) return;
          set((s) => ({ activity: addActivityDay(s.activity, day) }));
          push(setOp(`day:${day}`, true));
        },
        addDays: (days) => {
          const fresh = Array.from(new Set(days)).filter((d) => !get().activity.includes(d));
          if (fresh.length === 0) return;
          set((s) => ({ activity: fresh.reduce(addActivityDay, s.activity) }));
          push(...fresh.map((d) => setOp(`day:${d}`, true)));
        },
        setPlacement: (p) => {
          set({ placement: p });
          push(setOp("placement", p));
        },
        resetAll: () => {
          set({ quiz: {}, activity: [], placement: null });
          push({ id: newOpId(), kind: "clear" });
        },
        replaceAll: (value) => {
          const data = sanitizeLearning(value);
          set(data);
          push(
            { id: newOpId(), kind: "clear" },
            ...Object.entries(toMap(data)).map(([key, v]) => setOp(key, v)),
          );
        },
        exportData: () => {
          const { quiz, activity, placement } = get();
          return { quiz, activity, placement };
        },
        clearLocal: () => {
          sender.setSignedIn(false);
          set({ quiz: {}, activity: [], placement: null, pending: [] });
        },
        syncWithServer: async () => {
          try {
            const res = await fetch(API, { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as { synced?: boolean };
            sender.setSignedIn(Boolean(data.synced));
            if (!data.synced) return;
            const server = toMap(sanitizeLearning(data));
            set((s) => fromMap(applyOps(server, s.pending)));
            await sender.flushPending();
          } catch {
            // Offline: keep local state; pending changes are sent next time.
          }
        },
      };
    },
    {
      name: "aier-learning-v1",
      partialize: (s) => ({ quiz: s.quiz, activity: s.activity, placement: s.placement, pending: s.pending }),
      // Rehydrated after mount by <SettingsEffect /> so server and first client render match.
      skipHydration: true,
    },
  ),
);
