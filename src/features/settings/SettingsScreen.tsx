import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { blockerHealth, isBlockerAvailable, openAccessibilitySettings, useBlockerStatus } from '@/core/blocker';
import { describeSet, FocusSetSheet, useFocusSets, type FocusSet } from '@/features/focus';
import { PaperButton } from '@/shared/ui/PaperButton';
import { Banner, Screen, SectionHeading } from '@/shared/ui/Screen';

import { TimerAlertSettings } from './TimerAlertSettings';

type Editing = { set?: FocusSet } | null;

export function SettingsScreen() {
  const router = useRouter();
  const { status } = useBlockerStatus();
  const { sets } = useFocusSets();
  const [editing, setEditing] = useState<Editing>(null);
  const locked = status?.session != null;

  const health = blockerHealth(status);
  const toOnboarding = () => router.push('/onboarding');
  const setup: { name: string; state: string; fix?: () => void }[] = [
    {
      name: 'Accessibility',
      state: health == null ? 'Checking…' : health === 'running' ? 'On' : health === 'off' ? 'Off' : 'Stopped. Turn it off, then on again.',
      fix: health === 'off' ? toOnboarding : health === 'stopped' ? openAccessibilitySettings : undefined,
    },
    ...([
      ['Notifications', status?.notificationsGranted],
      ['Run in background', status?.batteryUnrestricted],
    ] as const).map(([name, on]) => ({
      name,
      state: on == null ? 'Checking…' : on ? 'On' : 'Off',
      fix: on === false ? toOnboarding : undefined,
    })),
  ];

  return (
    <Screen title="Settings">
      {locked ? <Banner>Focus sets are locked until the session ends.</Banner> : null}
      <SectionHeading first>Focus sets</SectionHeading>
      {sets.map((s) => (
        <View key={s.id} className="flex-row items-center gap-4 border-b border-app-hair py-3.5">
          <View className="min-w-0 flex-1">
            <Text className="font-sans-semibold text-base text-app-ink">{s.name}</Text>
            <Text className="text-sm text-app-graphite">{describeSet(s)}</Text>
          </View>
          <PaperButton
            label="Edit"
            variant="line"
            compact
            disabled={locked}
            accessibilityLabel={`Edit ${s.name}`}
            onPress={() => setEditing({ set: s })}
          />
        </View>
      ))}
      <PaperButton label="Add a set" variant="line" className="mt-3.5" disabled={locked} onPress={() => setEditing({})} />

      {isBlockerAvailable && status ? (
        <>
          <SectionHeading>Timer alert</SectionHeading>
          <TimerAlertSettings sound={status.alertSound} vibration={status.alertVibration} />
        </>
      ) : null}

      <SectionHeading>Setup</SectionHeading>
      {setup.map(({ name, state, fix }, i) => (
        <View key={name} className={`flex-row items-center gap-4 py-3.5 ${i < setup.length - 1 ? 'border-b border-app-hair' : ''}`}>
          <View className="flex-1">
            <Text className="font-sans-semibold text-base text-app-ink">{name}</Text>
            <Text className="text-sm text-app-graphite">{state}</Text>
          </View>
          {fix ? <PaperButton label="Fix" variant="line" compact accessibilityLabel={`Fix ${name}`} onPress={fix} /> : null}
        </View>
      ))}

      {editing ? <FocusSetSheet set={editing.set} onClose={() => setEditing(null)} /> : null}
    </Screen>
  );
}
