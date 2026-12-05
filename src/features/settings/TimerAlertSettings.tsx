import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { setAlertStyle, testAlert, type AlertSound, type AlertVibration } from '@/core/blocker';
import { PaperButton } from '@/shared/ui/PaperButton';

const SOUNDS: { id: AlertSound; name: string; hint: string }[] = [
  { id: 'notification', name: 'Notification sound', hint: 'Quiet when your phone is on silent or vibrate.' },
  { id: 'alarm', name: 'Alarm', hint: 'Rings for a few seconds, even on silent.' },
  { id: 'none', name: 'None', hint: 'Only the notification.' },
];

const VIBRATIONS: { id: AlertVibration; name: string }[] = [
  { id: 'short', name: 'Short' },
  { id: 'long', name: 'Long' },
  { id: 'off', name: 'Off' },
];

/** A ring with a dot when chosen. */
function RadioMark({ on }: { on: boolean }) {
  return (
    <View className={`h-6 w-6 items-center justify-center rounded-full border-2 ${on ? 'border-app-ink' : 'border-app-edge'}`}>
      {on ? <View className="h-3 w-3 rounded-full bg-app-ink" /> : null}
    </View>
  );
}

/**
 * What plays when a work block, a break or the whole session ends. Saved on native, which plays it. Starts from the
 * saved choice and then keeps its own (only this screen changes it).
 */
export function TimerAlertSettings({ sound: savedSound, vibration: savedVibration }: { sound: AlertSound; vibration: AlertVibration }) {
  const [sound, setSound] = useState(savedSound);
  const [vibration, setVibration] = useState(savedVibration);

  const save = (s: AlertSound, v: AlertVibration) => {
    setSound(s);
    setVibration(v);
    void setAlertStyle(s, v);
  };
  const silent = sound === 'none' && vibration === 'off';

  return (
    <View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Sound">
        {SOUNDS.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityLabel={o.name}
            accessibilityHint={o.hint}
            accessibilityState={{ checked: sound === o.id }}
            onPress={() => save(o.id, vibration)}
            className="min-h-[56px] flex-row items-center gap-4 border-b border-app-hair py-3 active:opacity-70">
            <View className="flex-1">
              <Text className="font-sans-semibold text-base text-app-ink">{o.name}</Text>
              <Text className="text-sm text-app-graphite">{o.hint}</Text>
            </View>
            <RadioMark on={sound === o.id} />
          </Pressable>
        ))}
      </View>

      <View className="flex-row items-center gap-4 border-b border-app-hair py-3.5">
        <Text className="flex-1 font-sans-semibold text-base text-app-ink">Vibration</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Vibration" className="flex-row rounded-full border border-app-edge p-1">
          {VIBRATIONS.map((o) => {
            const on = vibration === o.id;
            return (
              <Pressable
                key={o.id}
                accessibilityRole="radio"
                accessibilityLabel={o.name}
                accessibilityState={{ checked: on }}
                onPress={() => save(sound, o.id)}
                className={`h-10 min-w-[64px] items-center justify-center rounded-full px-3.5 ${on ? 'bg-app-ink' : 'active:opacity-70'}`}>
                <Text className={`font-sans-semibold text-sm ${on ? 'text-app-paper' : 'text-app-ink'}`}>{o.name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="flex-row items-center gap-4 py-3.5">
        <Text className="flex-1 text-sm text-app-graphite">
          {silent ? 'Nothing plays when the timer ends.' : 'Plays when a work block or break ends.'}
        </Text>
        <PaperButton label="Test alert" variant="line" compact disabled={silent} onPress={testAlert} />
      </View>
    </View>
  );
}
