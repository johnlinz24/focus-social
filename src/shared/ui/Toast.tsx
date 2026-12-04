import { Feather } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import palette from '@/shared/theme/palette';
import { useToastStore } from '@/shared/ui/toastStore';

const DURATION_MS = 2500;

const STYLES = {
  success: { icon: 'check-circle', color: palette['success-light'] },
  error: { icon: 'alert-circle', color: palette['danger-light'] },
  info: { icon: 'info', color: palette['primary-light'] },
} as const;

/** Renders the current toast above the bottom safe area. Mount once at the app root. */
export function ToastHost() {
  const { id, message, type, hide } = useToastStore();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, DURATION_MS);
    return () => clearTimeout(timer);
  }, [id, message, hide]);

  if (!message) return null;
  const style = STYLES[type];

  return (
    <Animated.View
      key={id}
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(150)}
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 88 }}>
      <Pressable
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        onPress={hide}
        className="flex-row items-center gap-2.5 self-center bg-slate-900 dark:bg-slate-800 rounded-2xl px-4 py-3 shadow-lg border border-slate-700/40"
        style={{ maxWidth: 480 }}>
        <Feather color={style.color} name={style.icon} size={18} />
        <Text className="text-white text-sm font-semibold flex-shrink">{message}</Text>
      </Pressable>
    </Animated.View>
  );
}
