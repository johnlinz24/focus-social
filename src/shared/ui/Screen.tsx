import React from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** A tab's page: night paper, a plain title, scrolling content. */
export function Screen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-app-paper">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}>
        <Text accessibilityRole="header" className="pb-[18px] pt-3 font-sans-bold text-[22px] text-app-ink">
          {title}
        </Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Small graphite heading above a group of lines. */
export function SectionHeading({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return (
    <Text accessibilityRole="header" className={`${first ? '' : 'mt-8'} mb-1 font-sans-semibold text-sm text-app-graphite`}>
      {children}
    </Text>
  );
}

/** A short notice on raised paper (locks, warnings). */
export function Banner({ children }: { children: React.ReactNode }) {
  return <Text className="mb-[18px] rounded-xl bg-app-paper-2 px-3.5 py-3 text-sm text-app-ink">{children}</Text>;
}
