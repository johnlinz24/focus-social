import React from 'react';
import { Text, View } from 'react-native';

import { CountdownButton } from '@/shared/ui/CountdownButton';
import { NoteText } from '@/shared/ui/NoteText';
import { PaperButton } from '@/shared/ui/PaperButton';
import { PenLine } from '@/shared/ui/PenLine';
import { Sheet } from '@/shared/ui/Sheet';

import { sectionName, type SectionId } from './catalog';
import type { BlockRule } from './rulesRepo';

const WAIT_SECONDS = 10;

function blockedOn(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface Props {
  sectionId: SectionId;
  rule: BlockRule | undefined;
  onKeep(): void;
  onTurnOff(): void;
}

/** Turning a block off: the owner's own note, a pen line drawing under it, and a 10 s wait. */
export function UnblockDialog({ sectionId, rule, onKeep, onTurnOff }: Props) {
  const on = blockedOn(rule?.blockedSince ?? null);
  const name = sectionName(sectionId);
  return (
    <Sheet visible title={on ? `You blocked ${name} on ${on}` : `You blocked ${name}`} onClose={onKeep}>
      <View className="mt-[18px]">
        {rule?.note ? (
          <NoteText size={24}>{rule.note}</NoteText>
        ) : (
          <Text className="text-app-graphite">You didn’t leave a note. Take a moment anyway.</Text>
        )}
        <PenLine durationMs={WAIT_SECONDS * 1000} />
      </View>
      <View className="mt-7 gap-2">
        <PaperButton label="Keep it blocked" onPress={onKeep} />
        <CountdownButton seconds={WAIT_SECONDS} label="Turn off anyway" onPress={onTurnOff} />
      </View>
    </Sheet>
  );
}
