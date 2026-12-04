import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { BottomSheet } from '@/shared/ui/BottomSheet';
import palette from '@/shared/theme/palette';
import { useColorScheme } from '@/shared/theme/useColorScheme';

export interface SheetOption {
  id: string | null;
  label: string;
  icon?: keyof typeof Feather.glyphMap | null;
  color?: string | null;
}

interface OptionSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: SheetOption[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

/** Single-choice list in a bottom sheet; selecting closes it. */
export function OptionSheet({
  visible,
  onClose,
  title,
  options,
  selectedId,
  onSelect,
}: OptionSheetProps) {
  const isDark = useColorScheme() === 'dark';

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <View accessibilityRole="radiogroup" className="gap-1">
        {options.map((opt) => {
          const isSelected = opt.id === selectedId;
          return (
            <Pressable
              key={opt.id ?? '__all'}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                onSelect(opt.id);
                onClose();
              }}
              className={`flex-row items-center gap-3 px-3 py-3.5 rounded-xl ${
                isSelected
                  ? 'bg-app-primary-light dark:bg-blue-950'
                  : 'active:bg-app-mist dark:active:bg-slate-800'
              }`}>
              <Feather
                name={opt.icon || (opt.id ? 'folder' : 'layers')}
                size={16}
                color={opt.color || (isDark ? palette.dark.muted : palette.subtle)}
              />
              <Text
                className="flex-1 text-app-ink dark:text-slate-100 text-sm font-bold"
                numberOfLines={1}>
                {opt.label}
              </Text>
              {isSelected ? (
                <Feather
                  name="check"
                  size={16}
                  color={isDark ? palette.dark.primary : palette.primary}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}
