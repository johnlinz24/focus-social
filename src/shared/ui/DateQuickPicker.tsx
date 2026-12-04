import { Feather } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import palette from '@/shared/theme/palette';
import { useColorScheme } from '@/shared/theme/useColorScheme';
import { addDays, isSameDay, relativeDayLabel, startOfDay } from '@/shared/lib/dates';

interface DateQuickPickerProps {
  /** Selected day (time-of-day is ignored). */
  value: Date;
  onChange: (day: Date) => void;
  label?: string;
}

/**
 * Today / Yesterday / Pick date chips for selecting a day. Future dates are blocked.
 * "Pick date" opens the native picker (dialog on Android, inline calendar on iOS).
 */
export function DateQuickPicker({ value, onChange, label = 'Date' }: DateQuickPickerProps) {
  const [showIOSCalendar, setShowIOSCalendar] = useState(false);
  const isDark = useColorScheme() === 'dark';
  const today = startOfDay(new Date());
  const yesterday = addDays(today, -1);
  const isToday = isSameDay(value, today);
  const isYesterday = isSameDay(value, yesterday);
  const isCustom = !isToday && !isYesterday;

  const openPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode: 'date',
        maximumDate: today,
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChange(startOfDay(date));
        },
      });
    } else {
      setShowIOSCalendar((v) => !v);
    }
  };

  const chips = [
    { key: 'today', text: 'Today', selected: isToday, onPress: () => onChange(today) },
    {
      key: 'yesterday',
      text: 'Yesterday',
      selected: isYesterday,
      onPress: () => onChange(yesterday),
    },
    {
      key: 'pick',
      text: isCustom ? relativeDayLabel(value) : 'Pick date',
      selected: isCustom,
      onPress: openPicker,
      icon: 'calendar' as const,
    },
  ];

  return (
    <View>
      <Text className="text-app-ink dark:text-slate-200 text-xs font-bold uppercase tracking-wider mb-2">
        {label}
      </Text>
      <View accessibilityRole="radiogroup" className="flex-row gap-2">
        {chips.map((chip) => (
          <Pressable
            key={chip.key}
            accessibilityRole="radio"
            accessibilityState={{ selected: chip.selected }}
            accessibilityLabel={
              chip.key === 'pick' ? `Pick date, ${relativeDayLabel(value)}` : chip.text
            }
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => {
              if (chip.key !== 'pick') setShowIOSCalendar(false);
              chip.onPress();
            }}
            className={`flex-row items-center gap-1.5 px-3.5 py-2 rounded-xl border ${
              chip.selected
                ? 'bg-app-primary border-app-primary'
                : 'bg-app-bg dark:bg-slate-800 border-app-border dark:border-slate-700'
            }`}>
            {chip.icon ? (
              <Feather
                name={chip.icon}
                size={13}
                color={chip.selected ? '#ffffff' : isDark ? palette.dark.muted : palette.subtle}
              />
            ) : null}
            <Text
              className={`text-xs font-bold ${
                chip.selected ? 'text-white' : 'text-app-ink dark:text-slate-200'
              }`}>
              {chip.text}
            </Text>
          </Pressable>
        ))}
      </View>

      {Platform.OS === 'ios' && showIOSCalendar ? (
        <DateTimePicker
          value={value}
          mode="date"
          display="inline"
          maximumDate={today}
          accentColor={isDark ? palette.dark.primary : palette.primary}
          themeVariant={isDark ? 'dark' : 'light'}
          onChange={(_, date) => {
            if (date) {
              onChange(startOfDay(date));
              setShowIOSCalendar(false);
            }
          }}
        />
      ) : null}
    </View>
  );
}
