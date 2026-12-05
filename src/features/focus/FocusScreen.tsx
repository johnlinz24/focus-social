import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  blockerHealth,
  endSessionEarly,
  openAccessibilitySettings,
  pauseSession,
  resumeSession,
  startSession,
  useBlockerStatus,
  type LiveBlockerStatus,
} from '@/core/blocker';
import { sectionName, sectionTitle, useRules } from '@/features/rules';
import { NoteText } from '@/shared/ui/NoteText';
import { PaperButton } from '@/shared/ui/PaperButton';
import { Screen, SectionHeading } from '@/shared/ui/Screen';
import { showToast } from '@/shared/ui/toastStore';

import { EndEarlyDialog } from './EndEarlyDialog';
import { useFocusSets } from './focusSetsStore';
import { clockTime, describeSet, formatRemaining } from './format';
import { phaseAt } from './phase';

/** Wall clock, ticking once a second while mounted. */
function useWallClock(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function FocusScreen() {
  const { status, refresh } = useBlockerStatus();
  const session = status?.session ?? null;
  return session ? <Running status={status!} refresh={refresh} /> : <Idle status={status} />;
}

function Idle({ status }: { status: LiveBlockerStatus | null }) {
  const { sets } = useFocusSets();
  const { rules } = useRules();
  const blocked = Object.values(rules).filter((r) => r?.blocked);

  const start = (id: string) => {
    const set = sets.find((s) => s.id === id);
    if (set) void startSession(set).catch((e: Error) => showToast(e.message, 'error'));
  };

  return (
    <Screen title="Focus">
      <BlockerBanner status={status} />
      <Text className="font-sans-semibold text-xl leading-7 text-app-ink">
        No session running. {blocked.length ? `${blocked.length} ${blocked.length === 1 ? 'rule is' : 'rules are'} on.` : 'No rules are on.'}
      </Text>

      <SectionHeading>Start a focus set</SectionHeading>
      {sets.map((s, i) => (
        <View key={s.id} className={`flex-row items-center gap-4 py-3.5 ${i < sets.length - 1 ? 'border-b border-app-hair' : ''}`}>
          <View className="min-w-0 flex-1">
            <Text className="font-sans-semibold text-base text-app-ink">{s.name}</Text>
            <Text className="text-sm text-app-graphite">{describeSet(s)}</Text>
          </View>
          <PaperButton label="Start" compact accessibilityLabel={`Start ${s.name}`} onPress={() => start(s.id)} />
        </View>
      ))}

      <SectionHeading>Blocked right now</SectionHeading>
      {blocked.length ? (
        blocked.map((r, i) => (
          <View key={r!.sectionId} className={`py-3.5 ${i < blocked.length - 1 ? 'border-b border-app-hair' : ''}`}>
            <Text className="font-sans-semibold text-base text-app-ink">{sectionTitle(r!.sectionId)}</Text>
            {r!.note ? <NoteText className="mt-0.5">{r!.note}</NoteText> : null}
          </View>
        ))
      ) : (
        <Text className="py-3.5 text-app-graphite">Nothing. Block a section in Rules.</Text>
      )}
    </Screen>
  );
}

/** Says when blocking doesn't work: the Accessibility switch is off, or it's on but Android stopped the blocker. */
function BlockerBanner({ status }: { status: LiveBlockerStatus | null }) {
  const router = useRouter();
  const health = blockerHealth(status);
  if (health !== 'off' && health !== 'stopped') return null;
  const off = health === 'off';
  return (
    <View className="mb-[18px] rounded-xl bg-app-paper-2 px-3.5 py-3">
      <Text className="text-sm text-app-ink">
        {off
          ? 'Blocking is off. Accessibility for Focus Social is turned off in Android settings.'
          : 'Blocking has stopped. Android still shows Focus Social as on, but the blocker isn’t running. Turn Focus Social off, then on again, in Accessibility settings.'}
      </Text>
      <Pressable
        accessibilityRole="link"
        onPress={() => (off ? router.push('/onboarding') : openAccessibilitySettings())}
        hitSlop={8}
        className="mt-1 self-start"
      >
        <Text className="font-sans-bold text-sm text-app-pencil">{off ? 'Turn it on' : 'Open Accessibility settings'}</Text>
      </Pressable>
    </View>
  );
}

function Running({ status, refresh }: { status: LiveBlockerStatus; refresh(): Promise<void> }) {
  const s = status.session!;
  const wall = useWallClock();
  const { rules } = useRules();
  const [ending, setEnding] = useState(false);

  const info = phaseAt(s, status.nowMs + (wall - status.readAtWallMs));
  const done = info.phase === 'done';
  useEffect(() => {
    if (done) void refresh(); // native ends the session; pick up the new state
  }, [done, refresh]);

  const work = info.phase === 'work';
  const lapText = s.laps ? `lap ${info.lap} of ${s.laps}` : `lap ${info.lap}`;
  const at = clockTime(wall + info.remainingMs);
  const breakMin = Math.round(s.breakMs / 60_000);
  const next = work
    ? info.lastLap
      ? `Done at ${at}. This is the last lap.`
      : `Break at ${at} for ${breakMin} min.`
    : `Lap ${info.lap + 1} starts at ${at}.`;
  const scope = work
    ? s.blockMessages
      ? 'Everything is blocked, messages too.'
      : 'Everything is blocked except messages.'
    : 'Nothing is blocked during the break.';
  const withNote = Object.values(rules).find((r) => r?.blocked && r.note);

  return (
    <Screen title="Focus">
      <BlockerBanner status={status} />
      <Text className={`font-sans-bold text-lg ${work ? 'text-app-pencil' : 'text-app-ink'}`}>
        {s.setName}: {work ? 'work' : 'break'}, {lapText}
        {s.paused ? ' (paused)' : ''}
      </Text>
      <Text
        accessibilityLabel={`${formatRemaining(info.remainingMs)} left`}
        className="my-2.5 font-sans-extrabold text-[96px] leading-[100px] tracking-tighter text-app-ink"
        style={{ fontVariant: ['tabular-nums'] }}
        adjustsFontSizeToFit
        numberOfLines={1}>
        {formatRemaining(info.remainingMs)}
      </Text>
      <Text className="font-sans-medium text-xl leading-7 text-app-ink">{s.paused ? 'Paused.' : next}</Text>
      <Text className="mt-1.5 text-base text-app-graphite">{scope}</Text>

      {work && withNote?.note ? (
        <View className="mt-8 rounded-xl bg-app-paper-2 px-[18px] pb-[18px] pt-4">
          <NoteText size={22}>{withNote.note}</NoteText>
          <Text className="mt-1.5 text-sm text-app-graphite">You, blocking {sectionName(withNote.sectionId)}</Text>
        </View>
      ) : null}

      <View className="mt-7 flex-row gap-3">
        <PaperButton
          label={s.paused ? 'Resume' : 'Pause'}
          variant="line"
          className="flex-1"
          onPress={() => void (s.paused ? resumeSession() : pauseSession()).then(refresh)}
        />
        <PaperButton label="End early" className="flex-1" onPress={() => setEnding(true)} />
      </View>
      {s.paused && work ? <Text className="mt-3 text-sm text-app-graphite">Paused. Blocking stays on.</Text> : null}

      {ending ? (
        <EndEarlyDialog
          summary={`${s.setName}, lap ${info.lap}. ${formatRemaining(info.remainingMs)} of ${work ? 'work' : 'break'} left.`}
          onKeep={() => setEnding(false)}
          onEnd={() => {
            setEnding(false);
            void endSessionEarly().then(refresh);
          }}
        />
      ) : null}
    </Screen>
  );
}
