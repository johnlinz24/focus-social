import type { SQLiteDatabase } from 'expo-sqlite';

import { drainEvents, type NativeEvent } from '@/core/blocker';
import type { SectionId } from '@/features/rules';

import { historyRepo } from './historyRepo';

/** The text a history row keeps: the owner's note, or a line describing a focus session. */
export function historyText(e: Pick<NativeEvent, 'type' | 'setName' | 'lap' | 'note'>): string | null {
  if (e.type === 'session_completed') return `Finished ${e.setName}, ${e.lap} ${e.lap === 1 ? 'lap' : 'laps'}`;
  if (e.type === 'session_ended_early') return `Ended ${e.setName} early, lap ${e.lap}`;
  return e.note;
}

/** Moves the native event log into history. Safe to run twice: rows dedupe on the native event id. */
export async function drainNativeEvents(db: SQLiteDatabase): Promise<number> {
  const events = await drainEvents();
  for (const e of events) {
    await historyRepo.add(db, {
      type: e.type,
      sectionId: e.sectionId as SectionId | null,
      note: historyText(e),
      occurredAt: e.at,
      nativeEventId: e.id,
    });
  }
  return events.length;
}
