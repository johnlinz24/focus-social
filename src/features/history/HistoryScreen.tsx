import React from 'react';
import { Text, View } from 'react-native';

import { sectionTitle } from '@/features/rules';
import { NoteText } from '@/shared/ui/NoteText';
import { Screen, SectionHeading } from '@/shared/ui/Screen';

import type { HistoryEvent } from './historyRepo';
import { useHistory } from './useHistory';

function dayLabel(ms: number): string {
  const d = new Date(ms);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

/** What happened, in words; the owner's note (if any) is shown under it in their handwriting. */
function describe(e: HistoryEvent): { text: string; note: string | null } {
  const where = e.sectionId ? sectionTitle(e.sectionId) : '';
  switch (e.type) {
    case 'rule_disabled':
      return { text: `Turned off ${where}`, note: e.note };
    case 'bypass':
      return { text: `Let in to ${where} for 5 min`, note: e.note };
    default:
      return { text: e.note ?? 'Focus session', note: null };
  }
}

export function HistoryScreen() {
  const { data = [], isLoading } = useHistory();
  const days: [string, HistoryEvent[]][] = [];
  for (const e of data) {
    const day = dayLabel(e.occurredAt);
    const last = days[days.length - 1];
    if (last && last[0] === day) last[1].push(e);
    else days.push([day, [e]]);
  }

  return (
    <Screen title="History">
      {!isLoading && data.length === 0 ? (
        <Text className="text-app-graphite">Nothing yet. Turn-offs, “let me in” and sessions show up here.</Text>
      ) : null}
      {days.map(([day, events], i) => (
        <View key={day}>
          <SectionHeading first={i === 0}>{day}</SectionHeading>
          {events.map((e, j) => {
            const { text, note } = describe(e);
            return (
              <View key={e.id} className={`flex-row gap-4 py-3.5 ${j < events.length - 1 ? 'border-b border-app-hair' : ''}`}>
                <Text className="w-11 pt-px text-sm text-app-graphite" style={{ fontVariant: ['tabular-nums'] }}>
                  {new Date(e.occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
                <View className="min-w-0 flex-1">
                  <Text className="text-base text-app-ink">{text}</Text>
                  {note ? <NoteText className="mt-0.5">{note}</NoteText> : null}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}
