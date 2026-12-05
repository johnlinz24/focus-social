import { useRouter } from 'expo-router';
import React from 'react';
import { PermissionsAndroid, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  openAccessibilitySettings,
  openAppInfo,
  openBatterySettings,
  useBlockerStatus,
} from '@/core/blocker';
import { PaperButton } from '@/shared/ui/PaperButton';

interface Step {
  title: string;
  detail: string;
  /** Button label and what it opens; none for a step only the phone can do (locking the app in Recents). */
  action?: { label: string; run(): void };
  /** true: done; false: not done; null: the phone doesn't say (Autostart, Recents lock). */
  done: boolean | null;
}

/**
 * The Android settings the blocker needs, with the paths as they read on Xiaomi HyperOS (checked on a Xiaomi 14T,
 * Android 16). Each button opens the right page; status refreshes on coming back.
 */
export function OnboardingScreen() {
  const router = useRouter();
  const { status, refresh } = useBlockerStatus();
  const blocking = status?.accessibilityEnabled ?? null;

  const steps: Step[] = [
    {
      title: 'Allow notifications',
      detail: 'So the focus timer can stay in your notification bar.',
      action: {
        label: 'Allow',
        run: () => {
          if (Platform.OS === 'android' && Platform.Version >= 33) {
            void PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).then(refresh);
          } else openAppInfo();
        },
      },
      done: status?.notificationsGranted ?? null,
    },
    {
      title: 'Allow restricted settings',
      detail:
        'In App info, tap More (top right), then Allow restricted settings. Android asks this for apps installed from a computer before Accessibility can be turned on. If More shows no such option, skip this step.',
      action: { label: 'Open App info', run: openAppInfo },
      done: blocking ? true : null,
    },
    {
      title: 'Turn on the blocker',
      detail:
        'Settings → Additional settings → Accessibility → Downloaded apps → Focus Social, then turn it on. This is how it sees which screen of an app you are on. Android won’t allow it during a phone call.',
      action: { label: 'Open Accessibility', run: openAccessibilitySettings },
      done: blocking,
    },
    {
      title: 'Let it run in the background',
      detail: 'Android asks whether Focus Social may always run in the background. Tap Allow, so battery saving doesn’t stop the blocker.',
      action: { label: 'Allow', run: openBatterySettings },
      done: status?.batteryUnrestricted ?? null,
    },
    {
      title: 'Turn on Autostart',
      detail:
        'In App info, turn on Autostart. Without it, HyperOS keeps the blocker off after the phone restarts. The phone doesn’t tell the app, so check it yourself.',
      action: { label: 'Open App info', run: openAppInfo },
      done: null,
    },
    {
      title: 'Lock it in Recents',
      detail:
        'Open Recents, press and hold Focus Social, and tap the lock. Clearing recent apps then leaves the blocker running.',
      done: null,
    },
  ];
  const allDone = steps.every((s) => s.done !== false);

  return (
    <SafeAreaView className="flex-1 bg-app-paper">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}>
        <Text accessibilityRole="header" className="pb-1 pt-3 font-sans-bold text-[22px] text-app-ink">
          Set up blocking
        </Text>
        <Text className="text-sm text-app-graphite">
          {steps.length} settings on your phone. Each button opens the right page; come back here after.
        </Text>
        {steps.map((s, i) => (
          <View key={s.title} className={`py-3.5 ${i < steps.length - 1 ? 'border-b border-app-hair' : ''}`}>
            <Text className="font-sans-semibold text-base text-app-ink">
              {s.title}
              {s.done ? <Text className="font-sans text-sm text-app-graphite">  Done</Text> : null}
            </Text>
            <Text className="text-sm text-app-graphite">{s.detail}</Text>
            {s.done || !s.action ? null : (
              <PaperButton label={s.action.label} variant="line" compact className="mt-2.5 self-start" onPress={s.action.run} />
            )}
          </View>
        ))}
        <PaperButton label={allDone ? 'Done' : 'Later'} className="mt-[18px]" onPress={() => router.back()} />
      </ScrollView>
    </SafeAreaView>
  );
}
