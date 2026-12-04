import { Feather } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { OptionSheet, SheetOption } from '@/shared/ui/OptionSheet';
import { Colors } from '@/shared/theme/theme';
import { resetDatabase } from '@/core/db/migrations';
import { useColorScheme } from '@/shared/theme/useColorScheme';
import { useAuth } from '@/features/auth';
import { useSync } from '@/features/sync';
import { ThemePreference, useSettingsStore } from '@/core/preferences/settingsStore';
import { showToast } from '@/shared/ui/toastStore';

const THEME_OPTIONS: SheetOption[] = [
  { id: 'system', label: 'System Default', icon: 'smartphone' },
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
];

export function SettingsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const db = useSQLiteContext();
  const { theme, autoSync, setTheme, setAutoSync } = useSettingsStore();
  const { isAuthenticated, user, signOut } = useAuth();
  const { pendingCount, isSyncing, syncNow } = useSync();

  const [themeSheetOpen, setThemeSheetOpen] = useState(false);

  const handleResetDb = async () => {
    await resetDatabase(db);
    showToast('Local database reset', 'info');
  };

  return (
    <ScrollView
      className="flex-1 bg-app-bg dark:bg-slate-950"
      contentContainerClassName="p-5 gap-5 pb-10">
      {/* Appearance */}
      <View className="bg-app-surface dark:bg-slate-900 rounded-2xl border border-app-border dark:border-slate-800 overflow-hidden">
        <Pressable
          onPress={() => setThemeSheetOpen(true)}
          className="flex-row items-center justify-between px-4 py-4 active:opacity-75">
          <View className="flex-row items-center gap-3">
            <Feather name="moon" size={18} color={colors.tint} />
            <View>
              <Text className="text-sm font-inter-semibold text-app-ink dark:text-slate-100">
                Appearance
              </Text>
              <Text className="text-xs text-app-muted dark:text-slate-400 capitalize">{theme}</Text>
            </View>
          </View>
          <Feather name="chevron-right" size={18} color={colors.icon} />
        </Pressable>
      </View>

      {/* Sync & Local Data */}
      <View className="bg-app-surface dark:bg-slate-900 rounded-2xl border border-app-border dark:border-slate-800 divide-y divide-app-border dark:divide-slate-800">
        <View className="flex-row items-center justify-between px-4 py-3.5">
          <View className="flex-row items-center gap-3">
            <Feather name="refresh-cw" size={18} color={colors.tint} />
            <View>
              <Text className="text-sm font-inter-semibold text-app-ink dark:text-slate-100">
                Auto Sync
              </Text>
              <Text className="text-xs text-app-muted dark:text-slate-400">
                {pendingCount} pending in queue
              </Text>
            </View>
          </View>
          <Switch value={autoSync} onValueChange={setAutoSync} />
        </View>

        <Pressable
          disabled={isSyncing}
          onPress={() => void syncNow()}
          className="flex-row items-center justify-between px-4 py-4 active:opacity-75">
          <Text className="text-sm font-inter-medium text-app-ink dark:text-slate-100">
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </Text>
          <Feather name="upload-cloud" size={18} color={colors.icon} />
        </Pressable>

        <Pressable
          onPress={() => void handleResetDb()}
          className="flex-row items-center justify-between px-4 py-4 active:opacity-75">
          <Text className="text-sm font-inter-medium text-app-danger">Reset Local Database</Text>
          <Feather name="trash-2" size={18} color="#dc2626" />
        </Pressable>
      </View>

      {/* Auth */}
      <View className="bg-app-surface dark:bg-slate-900 rounded-2xl p-4 border border-app-border dark:border-slate-800 gap-3">
        <Text className="text-xs font-inter-bold uppercase tracking-wider text-app-subtle dark:text-slate-400">
          Account
        </Text>
        <Text className="text-sm text-app-muted dark:text-slate-300">
          {isAuthenticated && user
            ? `Signed in as ${user.email}`
            : 'Not signed in. Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env to enable auth.'}
        </Text>
        {isAuthenticated ? (
          <Pressable
            onPress={() => void signOut()}
            className="self-start px-4 py-2 rounded-xl bg-app-danger-light active:opacity-75">
            <Text className="text-xs font-inter-bold text-app-danger">Sign Out</Text>
          </Pressable>
        ) : null}
      </View>

      <OptionSheet
        visible={themeSheetOpen}
        onClose={() => setThemeSheetOpen(false)}
        title="Appearance"
        options={THEME_OPTIONS}
        selectedId={theme}
        onSelect={(id) => {
          if (id) setTheme(id as ThemePreference);
        }}
      />
    </ScrollView>
  );
}
