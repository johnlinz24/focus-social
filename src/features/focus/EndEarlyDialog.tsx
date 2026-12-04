import React from 'react';
import { Text, View } from 'react-native';

import { CountdownButton } from '@/shared/ui/CountdownButton';
import { PaperButton } from '@/shared/ui/PaperButton';
import { PenLine } from '@/shared/ui/PenLine';
import { Sheet } from '@/shared/ui/Sheet';

const WAIT_SECONDS = 10;

interface Props {
  summary: string;
  onKeep(): void;
  onEnd(): void;
}

export function EndEarlyDialog({ summary, onKeep, onEnd }: Props) {
  return (
    <Sheet visible title="End this focus session?" onClose={onKeep}>
      <Text className="mt-1.5 text-base text-app-graphite">{summary} Your normal rules come back.</Text>
      <PenLine durationMs={WAIT_SECONDS * 1000} />
      <View className="mt-7 gap-2">
        <PaperButton label="Keep going" onPress={onKeep} />
        <CountdownButton seconds={WAIT_SECONDS} label="End session" onPress={onEnd} />
      </View>
    </Sheet>
  );
}
