import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React from 'react';

import { TextTabBar } from '@/shared/ui/TextTabBar';

const renderTabBar = (props: BottomTabBarProps) => <TextTabBar {...props} />;

export default function TabLayout() {
  return (
    <Tabs tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Focus' }} />
      <Tabs.Screen name="rules" options={{ title: 'Rules' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
