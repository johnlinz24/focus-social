import React from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  visible: boolean;
  onClose(): void;
  title: string;
  children: React.ReactNode;
}

/** Bottom sheet on a dimmed scrim. Back button and scrim tap close it. */
export function Sheet({ visible, onClose, title, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="height" className="flex-1 justify-end">
        <Pressable accessibilityLabel="Close" className="absolute inset-0 bg-app-scrim" onPress={onClose} />
        <View className="max-h-[92%] rounded-t-3xl bg-app-paper-2" accessibilityViewIsModal>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 14, paddingBottom: 28 + insets.bottom }}>
            <View className="mb-[18px] h-1 w-9 self-center rounded bg-app-hair" />
            <Text accessibilityRole="header" className="mb-1 font-sans-bold text-xl text-app-ink">
              {title}
            </Text>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
