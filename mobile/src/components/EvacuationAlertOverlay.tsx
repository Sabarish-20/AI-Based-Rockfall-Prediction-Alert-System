import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAudioPlayer } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { findSelfCrewMember } from '@/lib/selfCrew';
import { useAlertStore } from '@/state/alert';
import { useCrewAckStore } from '@/state/crew';
import { useIncidentLog } from '@/state/incidentLog';
import { useScenario } from '@/state/scenario';
import { useSession } from '@/state/session';
import { MinTouchTarget, Palette, Radii, Spacing } from '@/theme';

const KEEP_AWAKE_TAG = 'pitguard-evacuate';
const HAPTIC_INTERVAL_MS = 700;

/**
 * Full-screen red takeover (spec screen 5). Mounted once from the root
 * layout so it renders above all navigation whenever the alert store is
 * active -- fires regardless of which tab is open, wakes/keeps the screen
 * on, loops a siren, and pulses haptics until acknowledged. The
 * OS-level scheduled notification that covers the backgrounded case lives
 * in lib/notifications.ts (triggered from the WARN/EVACUATE tier
 * transitions in state/scenario.tsx).
 */
export function EvacuationAlertOverlay() {
  const active = useAlertStore((s) => s.active);
  const sample = useAlertStore((s) => s.sample);
  const acknowledgedAt = useAlertStore((s) => s.acknowledgedAt);
  const acknowledge = useAlertStore((s) => s.acknowledge);
  const { pitLayout, scenario } = useScenario();
  const account = useSession((s) => s.account);

  const player = useAudioPlayer(require('../../assets/sounds/siren.wav'));
  const hapticTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const alarming = active && !acknowledgedAt;

  // Siren: loop while alarming, stop the instant it's acknowledged or dismissed.
  useEffect(() => {
    player.loop = true;
    if (alarming) {
      player.seekTo(0);
      player.play();
    } else {
      player.pause();
    }
    return () => player.pause();
  }, [alarming, player]);

  // Sustained haptics: expo-haptics has no native loop, so pulse on an interval.
  useEffect(() => {
    if (alarming) {
      hapticTimer.current = setInterval(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }, HAPTIC_INTERVAL_MS);
    }
    return () => {
      if (hapticTimer.current) clearInterval(hapticTimer.current);
      hapticTimer.current = null;
    };
  }, [alarming]);

  // Keep the screen awake for the duration of the takeover (spec: "wakes the screen").
  useEffect(() => {
    if (active) {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
      return () => {
        deactivateKeepAwake(KEEP_AWAKE_TAG);
      };
    }
  }, [active]);

  if (!active || !sample) return null;

  const bench = pitLayout?.benches.find((b) => b.code === scenario?.bench_id);
  const muster = pitLayout?.muster_point;
  const [low, high] = sample.ttf_window_min ?? [0, 0];

  const handleAcknowledge = () => {
    acknowledge();
    const selfCrew = findSelfCrewMember(pitLayout, account?.role ?? null);
    if (selfCrew) useCrewAckStore.getState().acknowledge(selfCrew.id);
    useIncidentLog.getState().add({
      t_days: sample.t_days,
      kind: 'acknowledgement',
      message: `${account?.displayName ?? 'Crew member'} acknowledged the evacuate alert ("I am clear")`,
      payload: { role: account?.role },
    });
  };

  return (
    <Modal visible transparent={false} animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        <Ionicons name="alert-circle" size={72} color={Palette.white} />
        <Text variant="display" color={Palette.white} weight="black" center style={styles.headline}>
          EVACUATE
        </Text>
        <Text variant="h2" color={Palette.white} weight="bold" center>
          {bench?.name ?? scenario?.bench_id}
        </Text>

        <View style={styles.infoBlock}>
          <Text variant="label" color={Palette.white}>
            FAILURE EXPECTED IN
          </Text>
          <Text variant="h1" color={Palette.white} weight="black">
            {Math.round(low)}–{Math.round(high)} min
          </Text>
        </View>

        {muster && (
          <View style={styles.infoBlock}>
            <Text variant="label" color={Palette.white}>
              MOVE TO
            </Text>
            <Text variant="h3" color={Palette.white} weight="bold" center>
              {muster.name}
            </Text>
            <Text variant="body" color={Palette.white} center>
              {muster.direction}
            </Text>
          </View>
        )}

        {acknowledgedAt ? (
          <View style={styles.ackedBadge}>
            <Ionicons name="checkmark-circle" size={28} color={Palette.green} />
            <Text variant="bodyLg" weight="bold" color={Palette.white}>
              You're marked clear
            </Text>
          </View>
        ) : (
          <Pressable onPress={handleAcknowledge} style={styles.ackButton} accessibilityRole="button">
            <Text variant="h2" weight="black" color={Palette.red} center>
              I AM CLEAR
            </Text>
          </Pressable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.red,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  headline: { letterSpacing: 2 },
  infoBlock: { alignItems: 'center', gap: 4, marginTop: Spacing.sm },
  ackedBadge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.lg },
  ackButton: {
    marginTop: Spacing.xl,
    width: '100%',
    minHeight: MinTouchTarget + 24,
    backgroundColor: Palette.white,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
