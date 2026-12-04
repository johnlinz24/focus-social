import { Feather } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { BottomSheet } from '@/shared/ui/BottomSheet';
import { DateQuickPicker } from '@/shared/ui/DateQuickPicker';
import { OptionSheet, SheetOption } from '@/shared/ui/OptionSheet';
import { Colors } from '@/shared/theme/theme';
import { useColorScheme } from '@/shared/theme/useColorScheme';
import { useAuth } from '@/features/auth';
import { useDatabase } from '@/core/db/useDatabase';
import { startOfDay } from '@/shared/lib/dates';
import { isSupabaseConfigured } from '@/core/supabase/client';
import { showToast } from '@/shared/ui/toastStore';

const SAMPLE_OPTIONS: SheetOption[] = [
  { id: 'alpha', label: 'Option Alpha', icon: 'layers' },
  { id: 'beta', label: 'Option Beta', icon: 'compass' },
  { id: 'gamma', label: 'Option Gamma', icon: 'star' },
];

export function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const { isReady: dbReady } = useDatabase();
  const { isAuthenticated, user } = useAuth();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [optionSheetOpen, setOptionSheetOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>('alpha');
  const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(new Date()));

  return (
    <ScrollView
      className="flex-1 bg-app-bg dark:bg-slate-950"
      contentContainerClassName="p-5 gap-5 pb-10">
      <View className="gap-1">
        <Text className="text-2xl font-inter-bold text-app-ink dark:text-slate-100">
          Expo Boilerplate
        </Text>
        <Text className="text-sm text-app-muted dark:text-slate-400">
          Expo Router, NativeWind, Zustand, React Query, SQLite, and Supabase ready to go.
        </Text>
      </View>

      {/* Stack Status */}
      <View className="bg-app-surface dark:bg-slate-900 rounded-2xl p-4 border border-app-border dark:border-slate-800 gap-3">
        <Text className="text-xs font-inter-bold uppercase tracking-wider text-app-subtle dark:text-slate-400">
          Stack Status
        </Text>
        <StatusRow
          label="Local SQLite"
          value={dbReady ? 'Ready' : 'Initializing...'}
          active={dbReady}
        />
        <StatusRow
          label="Supabase"
          value={isSupabaseConfigured ? 'Configured' : 'Not configured (.env)'}
          active={isSupabaseConfigured}
        />
        <StatusRow
          label="Auth Session"
          value={isAuthenticated && user ? user.email : 'Signed out'}
          active={isAuthenticated}
        />
      </View>

      {/* Reusable Primitives Playground */}
      <View className="bg-app-surface dark:bg-slate-900 rounded-2xl p-4 border border-app-border dark:border-slate-800 gap-4">
        <Text className="text-xs font-inter-bold uppercase tracking-wider text-app-subtle dark:text-slate-400">
          UI Primitives
        </Text>

        <DateQuickPicker value={selectedDate} onChange={setSelectedDate} />

        <View className="flex-row flex-wrap gap-2">
          <ActionButton
            icon="check-circle"
            label="Show Toast"
            onPress={() => showToast('Toast primitive works!', 'success')}
          />
          <ActionButton
            icon="layers"
            label="Bottom Sheet"
            onPress={() => setSheetOpen(true)}
          />
          <ActionButton
            icon="list"
            label="Option Sheet"
            onPress={() => setOptionSheetOpen(true)}
          />
          <Link href="/modal" asChild>
            <Pressable className="flex-row items-center gap-2 px-3.5 py-2.5 rounded-xl bg-app-mist dark:bg-slate-800 active:opacity-75">
              <Feather name="external-link" size={15} color={colors.text} />
              <Text className="text-xs font-inter-semibold text-app-ink dark:text-slate-100">
                Open Modal
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        eyebrow="Example"
        title="Reusable Bottom Sheet"
        subtitle="Keyboard-aware, safe-area padded, and theme-aware.">
        <Text className="text-sm leading-6 text-app-muted dark:text-slate-300">
          Use this component for forms, confirmations, or detail drawers across your app.
        </Text>
      </BottomSheet>

      <OptionSheet
        visible={optionSheetOpen}
        onClose={() => setOptionSheetOpen(false)}
        title="Choose an option"
        options={SAMPLE_OPTIONS}
        selectedId={selectedOption}
        onSelect={(id) => {
          setSelectedOption(id);
          showToast(`Selected ${id ?? 'none'}`, 'info');
        }}
      />
    </ScrollView>
  );
}

function StatusRow({
  label,
  value,
  active,
}: {
  label: string;
  value: string;
  active: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-sm text-app-ink dark:text-slate-200 font-inter-medium">{label}</Text>
      <View className="flex-row items-center gap-2">
        <View
          className={`w-2 h-2 rounded-full ${
            active ? 'bg-app-success' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        />
        <Text className="text-xs text-app-muted dark:text-slate-400">{value}</Text>
      </View>
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-2 px-3.5 py-2.5 rounded-xl bg-app-mist dark:bg-slate-800 active:opacity-75">
      <Feather name={icon} size={15} color={colors.tint} />
      <Text className="text-xs font-inter-semibold text-app-ink dark:text-slate-100">{label}</Text>
    </Pressable>
  );
}
