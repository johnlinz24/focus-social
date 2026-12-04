import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Text-only bottom navigation with a Material-style active pill. No icons. */
export function TextTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row items-center border-t border-app-hair bg-app-paper px-2"
      style={{ height: 76 + insets.bottom, paddingBottom: 6 + insets.bottom }}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const title = descriptors[route.key].options.title ?? route.name;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigation.navigate(route.name, route.params);
            }}
            className={`mx-1 h-12 flex-1 items-center justify-center rounded-full ${focused ? 'bg-app-paper-3' : ''}`}>
            <Text className={`text-[15px] ${focused ? 'font-sans-bold text-app-ink' : 'font-sans-medium text-app-graphite'}`}>
              {title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
