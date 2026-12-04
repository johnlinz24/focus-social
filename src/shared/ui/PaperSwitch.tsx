import React from 'react';
import { Pressable, View } from 'react-native';

interface Props {
  value: boolean;
  onValueChange(next: boolean): void;
  label: string;
  disabled?: boolean;
}

/** Material-style switch; "on" is red pencil, because on means the app is enforcing something. */
export function PaperSwitch({ value, onValueChange, label, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
      className={`h-8 w-[52px] justify-center rounded-full border-2 ${value ? 'border-app-pencil bg-app-pencil' : 'border-app-graphite'} ${disabled ? 'opacity-40' : ''}`}>
      <View
        className={`rounded-full ${value ? 'ml-[22px] h-6 w-6 bg-app-pencil-ink' : 'ml-[6px] h-4 w-4 bg-app-graphite'}`}
      />
    </Pressable>
  );
}
