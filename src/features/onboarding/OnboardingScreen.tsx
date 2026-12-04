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
  action: string;
  done: boolean | null;
  run(): void;
}

/** Four Android settings the blocker needs. Each opens the right page; status refreshes on coming back. */
export function OnboardingScreen() {
  const router = useRouter();
  const { status, refresh } = useBlockerStatus();

  const steps: Step[] = [
    {
      title: 'Allow notifications',
      detail: 'So the timer can stay in your notification bar.',
      action: 'Allow',
      done: status?.notificationsGranted ?? null,
      run: () => {
        if (Platform.OS === 'android' && Platform.Version >= 33) {
          void PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).then(refresh);
        } else openAppInfo();
      },
    },
    {
      title: 'Allow restricted settings',
      detail:
        'Settings → Apps → Focus Social → ⋮ (top right) → Allow restricted settings. Android asks this for apps installed from a computer, before Accessibility can be turned on.',
      action: 'Open App info',
      done: status?.accessibilityEnabled ? true : null,
      run: openAppInfo,
    },
    {
      title: 'Turn on Accessibility',
      detail:
        'Settings → Accessibility → Installed apps → Focus Social. This is how it sees which screen of Instagram you are on.',
      action: 'Open Accessibility',
      done: status?.accessibilityEnabled ?? null,
      run: openAccessibilitySettings,
    },
    {
      title: 'Keep it running',
      detail:
        'Battery → Unrestricted for Focus Social. Then Settings → Battery → Background usage limits → Never sleeping apps → add Focus Social.',
      action: 'Open Battery',
      done: status?.batteryUnrestricted ?? null,
      run: openBatterySettings,
    },
  ];
  const allDone = steps.every((s) => s.done !== false);

  return (
    <SafeAreaView className="flex-1 bg-app-paper">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}>
        <Text accessibilityRole="header" className="pb-1 pt-3 font-sans-bold text-[22px] text-app-ink">
          Set up blocking
        </Text>
        <Text className="text-sm text-app-graphite">Four Android settings. Each opens the right page; come back here after.</Text>
        {steps.map((s, i) => (
          <View key={s.title} className={`py-3.5 ${i < steps.length - 1 ? 'border-b border-app-hair' : ''}`}>
            <Text className="font-sans-semibold text-base text-app-ink">
              {s.title}
              {s.done ? <Text className="font-sans text-sm text-app-graphite">  Done</Text> : null}
            </Text>
            <Text className="text-sm text-app-graphite">{s.detail}</Text>
            {s.done ? null : <PaperButton label={s.action} variant="line" compact className="mt-2.5 self-start" onPress={s.run} />}
          </View>
        ))}
        <PaperButton label={allDone ? 'Done' : 'Later'} className="mt-[18px]" onPress={() => router.back()} />
      </ScrollView>
    </SafeAreaView>
  );
}
