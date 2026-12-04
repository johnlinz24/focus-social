import { Link } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

export default function ModalScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-app-bg dark:bg-slate-950 p-6 gap-4">
      <Text className="text-xl font-inter-bold text-app-ink dark:text-slate-100">
        Sample Modal
      </Text>
      <Text className="text-sm text-center text-app-muted dark:text-slate-400 max-w-xs">
        Replace this screen with any full-screen modal route you need.
      </Text>
      <Link href="/" dismissTo asChild>
        <Pressable className="px-5 py-3 rounded-xl bg-app-primary active:opacity-80">
          <Text className="text-sm font-inter-semibold text-white">Dismiss</Text>
        </Pressable>
      </Link>
    </View>
  );
}
