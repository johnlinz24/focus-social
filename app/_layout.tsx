import 'react-native-gesture-handler';
import '@/global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { colorScheme as nativeWindColorScheme } from 'nativewind';
import React, { Suspense, useEffect } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SQLiteErrorBoundary } from '@/core/db/SQLiteErrorBoundary';
import { ToastHost } from '@/shared/ui/Toast';
import { Colors } from '@/shared/theme/theme';
import { migrateDatabase } from '@/core/db/migrations';
import { useColorScheme } from '@/shared/theme/useColorScheme';
import { queryClient } from '@/core/query/queryClient';
import { useAuthStore } from '@/features/auth';
import { BlockerBootstrap } from '@/features/rules';
import { useSettingsStore } from '@/core/preferences/settingsStore';

void SplashScreen.preventAutoHideAsync().catch(() => {
  // Splash screen might not be available or already hidden
});

export const unstable_settings = {
  anchor: '(tabs)',
};

function AuthBootstrap() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    void initializeAuth().catch((err) => {
      console.warn('AuthBootstrap non-blocking error:', err);
    });
  }, [initializeAuth]);

  return <AppContent />;
}

function AppContent() {
  const themePreference = useSettingsStore((state) => state.theme);
  const resolvedScheme = useColorScheme();
  const isDark = resolvedScheme === 'dark';

  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular': require('../assets/fonts/Inter/static/Inter_24pt-Regular.ttf'),
    'Inter-Medium': require('../assets/fonts/Inter/static/Inter_24pt-Medium.ttf'),
    'Inter-SemiBold': require('../assets/fonts/Inter/static/Inter_24pt-SemiBold.ttf'),
    'Inter-Bold': require('../assets/fonts/Inter/static/Inter_24pt-Bold.ttf'),
    'Inter-ExtraBold': require('../assets/fonts/Inter/static/Inter_24pt-ExtraBold.ttf'),
    'Inter-Black': require('../assets/fonts/Inter/static/Inter_24pt-Black.ttf'),
  });

  useEffect(() => {
    nativeWindColorScheme.set(themePreference);
  }, [themePreference]);

  const isReady = fontsLoaded || fontError != null;

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [isReady]);

  if (!isReady) {
    return <AppLoading />;
  }

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: Colors[resolvedScheme].background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <ToastHost />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

function AppLoading() {
  return (
    <View className="flex-1 items-center justify-center bg-app-bg dark:bg-slate-950 gap-3 px-6">
      <ActivityIndicator size="large" color={Colors.light.tint} />
      <Text className="text-app-muted dark:text-slate-400 text-sm font-medium">Loading...</Text>
    </View>
  );
}

export default function RootLayout() {
  // expo-sqlite (OPFS + devtools client) requires a browser environment on web;
  // render the lightweight loading shell during static Node SSR.
  const isWebSSR = Platform.OS === 'web' && typeof window === 'undefined';

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        {isWebSSR ? (
          <AppLoading />
        ) : (
          <SQLiteErrorBoundary>
            <Suspense fallback={<AppLoading />}>
              <SQLiteProvider databaseName="app.db" onInit={migrateDatabase} useSuspense>
                <BlockerBootstrap />
                <AuthBootstrap />
              </SQLiteProvider>
            </Suspense>
          </SQLiteErrorBoundary>
        )}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
