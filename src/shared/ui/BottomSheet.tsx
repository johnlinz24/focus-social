import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import palette from '@/shared/theme/palette';
import { useColorScheme } from '@/shared/theme/useColorScheme';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Small uppercase label above the title. */
  eyebrow?: string;
  eyebrowClassName?: string;
  subtitle?: string;
  /** Pinned below the scrolling content (e.g. submit button). */
  footer?: React.ReactNode;
  /** 'white' for forms, 'muted' when the content is made of elevated cards. */
  tone?: 'white' | 'muted';
  /** Set false when children manage their own scrolling (e.g. a FlatList). */
  scrollable?: boolean;
  /** Prevent closing via backdrop/back button, e.g. while submitting. */
  dismissible?: boolean;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared slide-up sheet: backdrop tap + Android back to close, keyboard
 * avoidance, safe-area bottom padding, consistent header and close button.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  eyebrow,
  eyebrowClassName = 'text-app-subtle dark:text-slate-400',
  subtitle,
  footer,
  tone = 'white',
  scrollable = true,
  dismissible = true,
  headerRight,
  children,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [mounted, setMounted] = useState(visible);
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [sheetHeight, setSheetHeight] = useState(600);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 260 : 200,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, progress]);

  const requestClose = () => {
    if (dismissible) onClose();
  };

  const sheetBackground = isDark
    ? tone === 'white'
      ? palette.dark.surface
      : palette.dark.bg
    : tone === 'white'
      ? palette.surface
      : palette.bg;

  return (
    <Modal
      visible={mounted}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={requestClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end">
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            opacity: progress,
          }}>
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            style={{ flex: 1 }}
            onPress={requestClose}
          />
        </Animated.View>
        <Animated.View
          onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
          style={{
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '90%',
            backgroundColor: sheetBackground,
            width: '100%',
            maxWidth: 540,
            alignSelf: 'center',
            paddingBottom: Math.max(insets.bottom, 16),
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [sheetHeight, 0],
                }),
              },
            ],
          }}>
          <View className="flex-row items-start justify-between px-6 pt-6 pb-4 border-b border-app-border dark:border-slate-700">
            <View className="flex-1 pr-3">
              {eyebrow ? (
                <Text className={`text-xs font-black uppercase tracking-widest ${eyebrowClassName}`}>
                  {eyebrow}
                </Text>
              ) : null}
              <Text
                accessibilityRole="header"
                className="text-app-ink dark:text-slate-100 text-xl font-bold">
                {title}
              </Text>
              {subtitle ? (
                <Text className="text-app-muted dark:text-slate-400 text-xs mt-0.5">
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <View className="flex-row items-center gap-2">
              {headerRight}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={6}
                onPress={requestClose}
                className="w-9 h-9 rounded-full bg-app-mist dark:bg-slate-800 items-center justify-center active:opacity-70">
                <Feather color={isDark ? palette.dark.ink : palette.ink} name="x" size={18} />
              </Pressable>
            </View>
          </View>

          {scrollable ? (
            <ScrollView
              className="px-6"
              contentContainerStyle={{ paddingTop: 16, paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
          ) : (
            <View className="px-6 pt-4 flex-shrink">{children}</View>
          )}

          {footer ? <View className="px-6 pt-3">{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
