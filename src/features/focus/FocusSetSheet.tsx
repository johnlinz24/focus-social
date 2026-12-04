import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import palette from '@/shared/theme/palette';
import { PaperButton } from '@/shared/ui/PaperButton';
import { PaperSwitch } from '@/shared/ui/PaperSwitch';
import { Sheet } from '@/shared/ui/Sheet';

import { BREAK_RANGE, MAX_LAPS, WORK_RANGE, useFocusSets } from './focusSetsStore';
import type { FocusSet } from './types';

const LAP_STEPS = [...Array.from({ length: MAX_LAPS }, (_, i) => i + 1), 0];

function Stepper({ label, value, text, onStep, canLess, canMore }: {
  label: string; value: number; text: string; onStep(d: -1 | 1): void; canLess: boolean; canMore: boolean;
}) {
  const btn = (d: -1 | 1, enabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${d < 0 ? 'Less' : 'More'} ${label.toLowerCase()}`}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={() => onStep(d)}
      className={`h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-app-edge ${enabled ? 'active:opacity-70' : 'opacity-40'}`}>
      <Text className="font-sans-semibold text-xl text-app-ink">{d < 0 ? '−' : '+'}</Text>
    </Pressable>
  );
  return (
    <View className="flex-row items-center gap-4 border-b border-app-hair py-3.5" accessibilityValue={{ text }}>
      <Text className="flex-1 font-sans-semibold text-base text-app-ink">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        {btn(-1, canLess)}
        <Text className="min-w-[104px] text-center font-sans-semibold text-base text-app-ink" style={{ fontVariant: ['tabular-nums'] }}>
          {text}
        </Text>
        {btn(1, canMore)}
      </View>
    </View>
  );
}

interface Props {
  /** Undefined creates a new set. */
  set?: FocusSet;
  onClose(): void;
}

export function FocusSetSheet({ set, onClose }: Props) {
  const { sets, addSet, updateSet, removeSet } = useFocusSets();
  const [d, setD] = useState<Omit<FocusSet, 'id'>>(
    set ?? { name: '', workMinutes: 25, breakMinutes: 5, laps: 4, blockMessages: true }
  );
  const lapIndex = LAP_STEPS.indexOf(d.laps);

  const save = () => {
    if (set) updateSet(set.id, d);
    else addSet(d);
    onClose();
  };

  return (
    <Sheet visible title={set ? `Edit ${set.name}` : 'New focus set'} onClose={onClose}>
      <Text nativeID="setNameLabel" className="mb-1.5 mt-[18px] text-sm text-app-graphite">
        Name
      </Text>
      <TextInput
        accessibilityLabel="Name"
        accessibilityLabelledBy="setNameLabel"
        maxLength={24}
        value={d.name}
        onChangeText={(name) => setD({ ...d, name })}
        placeholder="Study"
        placeholderTextColor={palette.graphite}
        cursorColor={palette.pen}
        selectionColor={palette.pen}
        className="h-[52px] rounded-xl border-[1.5px] border-app-edge bg-app-paper px-3.5 font-sans-semibold text-[17px] text-app-ink focus:border-app-pen"
      />
      <View className="mt-2">
        <Stepper
          label="Work"
          value={d.workMinutes}
          text={`${d.workMinutes} min`}
          canLess={d.workMinutes > WORK_RANGE.min}
          canMore={d.workMinutes < WORK_RANGE.max}
          onStep={(s) => setD({ ...d, workMinutes: d.workMinutes + s * WORK_RANGE.step })}
        />
        <Stepper
          label="Break"
          value={d.breakMinutes}
          text={`${d.breakMinutes} min`}
          canLess={d.breakMinutes > BREAK_RANGE.min}
          canMore={d.breakMinutes < BREAK_RANGE.max}
          onStep={(s) => setD({ ...d, breakMinutes: d.breakMinutes + s * BREAK_RANGE.step })}
        />
        <Stepper
          label="Laps"
          value={d.laps}
          text={d.laps === 0 ? 'Until I stop' : `${d.laps} ${d.laps === 1 ? 'lap' : 'laps'}`}
          canLess={lapIndex > 0}
          canMore={lapIndex < LAP_STEPS.length - 1}
          onStep={(s) => setD({ ...d, laps: LAP_STEPS[lapIndex + s] })}
        />
        <View className="flex-row items-start gap-4 py-3.5">
          <View className="flex-1">
            <Text className="font-sans-semibold text-base text-app-ink">Block messages during work</Text>
            <Text className="text-sm text-app-graphite">
              {d.blockMessages
                ? "Messenger and every app's messages are blocked too."
                : 'Messages stay open; everything else is blocked.'}
            </Text>
          </View>
          <PaperSwitch
            label="Block messages during work"
            value={d.blockMessages}
            onValueChange={(blockMessages) => setD({ ...d, blockMessages })}
          />
        </View>
      </View>
      <View className="mt-7 flex-row gap-3">
        {set && sets.length > 1 ? (
          <PaperButton
            label="Delete"
            variant="text"
            onPress={() => {
              removeSet(set.id);
              onClose();
            }}
          />
        ) : null}
        <PaperButton label="Save" className="flex-1" onPress={save} />
      </View>
    </Sheet>
  );
}
