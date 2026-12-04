import 'react-native-gesture-handler';
import '@/global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { Kalam_400Regular } from '@expo-google-fonts/kalam';
import {
  PublicSans_400Regular,
  PublicSans_500Medium,
  PublicSans_600SemiBold,
  PublicSans_700Bold,
  PublicSans_800ExtraBold,
} from '@expo-google-fonts/public-sans';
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
import { queryClient } from '@/core/query/queryClient';
import { useAuthStore } from '@/features/auth';
import { BlockerBootstrap } from '@/features/rules';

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
  // One visual world (night paper), whatever the system theme.
  const resolvedScheme = 'dark';
  const isDark = true;

  const [fontsLoaded, fontError] = useFonts({
    PublicSans_400Regular,
    PublicSans_500Medium,
    PublicSans_600SemiBold,
    PublicSans_700Bold,
    PublicSans_800ExtraBold,
    Kalam_400Regular,
  });


  useEffect(() => {
    nativeWindColorScheme.set('dark');
  }, []);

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
        <Stack.Screen name="onboarding" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
      <ToastHost />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

function AppLoading() {
  return (
    <View className="flex-1 items-center justify-center bg-app-paper gap-3 px-6">
      <ActivityIndicator size="large" color={Colors.dark.tint} />
      <Text className="text-app-graphite text-sm">Loading…</Text>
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
