import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage/persistStorage';

import type { FocusSet } from './types';

export const WORK_RANGE = { min: 5, max: 180, step: 5 } as const;
export const BREAK_RANGE = { min: 5, max: 60, step: 5 } as const;
export const MAX_LAPS = 8;

const STARTER_SETS: FocusSet[] = [
  { id: 'study', name: 'Study', workMinutes: 50, breakMinutes: 10, laps: 3, blockMessages: true },
  { id: 'exercise', name: 'Exercise', workMinutes: 30, breakMinutes: 15, laps: 2, blockMessages: false },
  { id: 'project', name: 'Project work', workMinutes: 60, breakMinutes: 5, laps: 0, blockMessages: true },
];

const clampStep = (n: number, r: { min: number; max: number; step: number }) =>
  Math.min(r.max, Math.max(r.min, Math.round(n / r.step) * r.step));

function normalize<T extends Partial<Omit<FocusSet, 'id'>>>(patch: T): T {
  const out = { ...patch };
  if (out.name !== undefined) out.name = out.name.trim() || 'Focus set';
  if (out.workMinutes !== undefined) out.workMinutes = clampStep(out.workMinutes, WORK_RANGE);
  if (out.breakMinutes !== undefined) out.breakMinutes = clampStep(out.breakMinutes, BREAK_RANGE);
  if (out.laps !== undefined) out.laps = Math.min(MAX_LAPS, Math.max(0, Math.round(out.laps)));
  return out;
}

let counter = 0;
const newId = () => `set-${Date.now().toString(36)}-${(counter++).toString(36)}`;

interface FocusSetsState {
  sets: FocusSet[];
  addSet: (s: Omit<FocusSet, 'id'>) => string;
  updateSet: (id: string, patch: Partial<Omit<FocusSet, 'id'>>) => void;
  removeSet: (id: string) => void;
}

export const useFocusSets = create<FocusSetsState>()(
  persist(
    (set) => ({
      sets: STARTER_SETS,
      addSet: (s) => {
        const id = newId();
        set((state) => ({ sets: [...state.sets, { id, ...normalize(s) }] }));
        return id;
      },
      updateSet: (id, patch) =>
        set((state) => ({ sets: state.sets.map((s) => (s.id === id ? { ...s, ...normalize(patch) } : s)) })),
      removeSet: (id) => set((state) => ({ sets: state.sets.filter((s) => s.id !== id) })),
    }),
    {
      name: 'focus-sets',
      version: 1,
      storage: createJSONStorage(() => persistStorage),
      partialize: (state) => ({ sets: state.sets }),
    }
  )
);
