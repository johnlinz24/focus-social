import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import palette from '@/shared/theme/palette';
import { PaperButton } from '@/shared/ui/PaperButton';
import { Sheet } from '@/shared/ui/Sheet';

import { sectionName, type SectionId } from './catalog';

interface Props {
  sectionId: SectionId;
  initialNote: string | null;
  onBlock(note: string | null): void;
  onClose(): void;
}

/** Asked when turning a block on: the note is what the owner will meet when tempted. */
export function NoteSheet({ sectionId, initialNote, onBlock, onClose }: Props) {
  const [note, setNote] = useState(initialNote ?? '');
  const trimmed = note.trim();
  return (
    <Sheet visible title="Why are you blocking this?" onClose={onClose}>
      <Text className="text-sm text-app-graphite">
        {sectionName(sectionId)}. You’ll see this when you open it, and before you can turn it off.
      </Text>
      <Text nativeID="noteLabel" className="mb-1.5 mt-[18px] text-sm text-app-graphite">
        Your note
      </Text>
      <TextInput
        accessibilityLabelledBy="noteLabel"
        accessibilityLabel="Your note"
        autoFocus
        multiline
        maxLength={140}
        value={note}
        onChangeText={setNote}
        cursorColor={palette.pen}
        selectionColor={palette.pen}
        textAlignVertical="top"
        className="min-h-[112px] rounded-xl border-[1.5px] border-app-hair bg-app-paper px-3.5 py-3 font-hand text-xl text-app-pen focus:border-app-pen"
      />
      <View className="mt-7 flex-row gap-3">
        <PaperButton label="Skip note" variant="text" onPress={() => onBlock(null)} />
        <PaperButton label="Block" className="flex-1" onPress={() => onBlock(trimmed || null)} />
      </View>
    </Sheet>
  );
}
