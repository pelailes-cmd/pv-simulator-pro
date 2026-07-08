import 'react-native-gesture-handler';
import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@/theme';
import {
  hydrateStore,
  startStorePersistence,
} from '@/store/projectStore';
import { makeAsyncStorageAdapter, setStorageAdapter } from '@/store/storage';

// Install the AsyncStorage adapter and hydrate/persist at app boot. Every
// store mutation is written through to disk automatically — projects the
// user creates, edits to node parameters, connections, and assumptions all
// survive a full app restart with no explicit "Save" step.
setStorageAdapter(makeAsyncStorageAdapter(AsyncStorage));

export default function RootLayout() {
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    (async () => {
      try {
        await hydrateStore();
      } catch {
        // Ignore: fresh install or corrupted cache — user starts from scratch.
      }
      if (cancelled) return;
      unsubscribe = startStorePersistence();
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  // We render even before hydration to keep the splash short; the store
  // simply appears empty until it finishes loading (usually <100 ms).
  void hydrated;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bgElevated },
            headerTitleStyle: { color: colors.text },
            headerTintColor: colors.accent,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="projects" options={{ title: 'Projects' }} />
          <Stack.Screen name="library" options={{ title: 'Equipment Library' }} />
          <Stack.Screen name="workspace/[projectId]" options={{ title: 'Workspace' }} />
          <Stack.Screen name="results/[projectId]" options={{ title: 'Simulation Results' }} />
          <Stack.Screen
            name="presentation/[projectId]"
            options={{ title: 'Presentation', headerShown: false, presentation: 'modal' }}
          />
          <Stack.Screen name="estimate/[projectId]" options={{ title: 'Estimate' }} />
          <Stack.Screen name="estimate/boq/[projectId]" options={{ title: 'BOQ' }} />
          <Stack.Screen name="estimate/bom/[projectId]" options={{ title: 'BOM' }} />
          <Stack.Screen name="estimate/manpower/[projectId]" options={{ title: 'Manpower' }} />
          <Stack.Screen name="estimate/settings/[projectId]" options={{ title: 'Cost settings' }} />
          <Stack.Screen
            name="estimate/presentation/[projectId]"
            options={{ title: 'Estimate Presentation', headerShown: false, presentation: 'modal' }}
          />
          <Stack.Screen name="compare/[projectId]" options={{ title: 'Compare vs Grid' }} />
          <Stack.Screen name="compare/[projectId]/setup" options={{ title: 'Grid usage' }} />
          <Stack.Screen name="compare/[projectId]/results" options={{ title: 'Compare Results' }} />
          <Stack.Screen name="compare/[projectId]/charts" options={{ title: 'Savings & payback' }} />
          <Stack.Screen name="compare/[projectId]/settings" options={{ title: 'Compare settings' }} />
          <Stack.Screen
            name="compare/[projectId]/presentation"
            options={{ title: 'Compare Presentation', headerShown: false, presentation: 'modal' }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
