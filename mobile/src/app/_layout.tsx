import { setAudioModeAsync } from 'expo-audio';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-url-polyfill/auto';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { EvacuationAlertOverlay } from '@/components/EvacuationAlertOverlay';
import { ensureNotificationPermission } from '@/lib/notifications';
import { ScenarioProvider } from '@/state/scenario';
import { Colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    // So the evacuate siren cuts through a muted/silent-switched phone, and
    // (per app.json's UIBackgroundModes) keeps playing briefly if backgrounded.
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
    ensureNotificationPermission();
  }, []);

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <ScenarioProvider>
          <View style={styles.fill}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.background } }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="role-select" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="bench/[id]" options={{ presentation: 'card' }} />
              <Stack.Screen name="demo-control" options={{ presentation: 'modal' }} />
            </Stack>
            <EvacuationAlertOverlay />
          </View>
        </ScenarioProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
