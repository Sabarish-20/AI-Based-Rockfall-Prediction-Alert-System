import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { router } from 'expo-router';

import { Card, Text } from '@/components/ui';
import { cancelPendingEvacuateNotification } from '@/lib/notifications';
import { useAlertStore } from '@/state/alert';
import { useCrewAckStore } from '@/state/crew';
import { useIncidentLog } from '@/state/incidentLog';
import { useScenario } from '@/state/scenario';
import type { MarkerName, Speed, Tier } from '@/scenario-engine';
import { Colors, MinTouchTarget, Palette, Radii, Spacing, TierConfig } from '@/theme';

const SPEEDS: Speed[] = [1, 10, 60, 300];
const MARKERS: { key: MarkerName; label: string; autoplay?: boolean }[] = [
  { key: 'pre_rain', label: 'Pre-rain' },
  { key: 'rain_event', label: 'Rain event' },
  { key: 'onset', label: 'Onset of acceleration' },
  { key: 'watch', label: 'Watch' },
  { key: 'warn', label: 'Warn' },
  { key: 't_minus_40', label: 'T-minus 40 min', autoplay: true },
  { key: 'evacuate', label: 'Evacuate', autoplay: true },
];
const TIERS: Tier[] = ['SAFE', 'WATCH', 'WARN', 'EVACUATE'];

export default function DemoControl() {
  const { engine, sample, scenario } = useScenario();
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(300);

  if (!engine || !sample || !scenario) {
    return (
      <View style={styles.center}>
        <Text>Loading scenario…</Text>
      </View>
    );
  }

  const togglePlay = () => {
    if (playing) {
      engine.pause();
      setPlaying(false);
    } else {
      engine.play();
      setPlaying(true);
    }
  };

  const jumpTo = (marker: (typeof MARKERS)[number]) => {
    engine.seekToMarker(marker.key);
    if (marker.autoplay) {
      engine.play();
      setPlaying(true);
    } else {
      engine.pause();
      setPlaying(false);
    }
  };

  const forceTier = (tier: Tier) => {
    engine.forceTier(tier);
    engine.pause();
    setPlaying(false);
  };

  const resetAll = () => {
    engine.reset();
    setPlaying(false);
    setSpeed(300);
    engine.setSpeed(300);
    const newRunToken = `run-${Date.now()}`;
    useIncidentLog.getState().reset(newRunToken);
    useCrewAckStore.getState().reset(newRunToken);
    useAlertStore.getState().dismiss();
    cancelPendingEvacuateNotification();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="h2" weight="black">
          Demo Control
        </Text>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/status'))}
          hitSlop={12}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={26} color={Colors.text} />
        </Pressable>
      </View>
      <Text variant="label" color={Palette.red}>
        HIDDEN PRESENTER PANEL — NOT PART OF NORMAL NAVIGATION
      </Text>

      <Card style={styles.statusCard}>
        <View style={styles.statusRow}>
          <Text variant="body" color={Colors.textMuted}>
            Day {sample.sampledAtDay.toFixed(3)} of {engine.maxDay.toFixed(2)}
          </Text>
          <View style={[styles.tierChip, { backgroundColor: TierConfig[sample.tier].color }]}>
            <Text variant="label" color={TierConfig[sample.tier].onColor}>
              {sample.tier}
            </Text>
          </View>
        </View>
        <Slider
          minimumValue={engine.minDay}
          maximumValue={engine.maxDay}
          value={sample.sampledAtDay}
          onSlidingComplete={(v) => engine.seekToDay(v)}
          minimumTrackTintColor={Palette.blue}
          maximumTrackTintColor={Colors.border}
          thumbTintColor={Palette.navy}
        />
        <Pressable onPress={togglePlay} style={[styles.playBtn, { backgroundColor: playing ? Palette.steel : Palette.blue }]}>
          <Ionicons name={playing ? 'pause' : 'play'} size={22} color={Palette.white} />
          <Text variant="bodyLg" weight="bold" color={Palette.white}>
            {playing ? 'Pause' : 'Play'}
          </Text>
        </Pressable>
      </Card>

      <Text variant="label" color={Colors.textMuted} style={styles.sectionLabel}>
        SPEED
      </Text>
      <View style={styles.row}>
        {SPEEDS.map((s) => (
          <Pressable
            key={s}
            onPress={() => {
              setSpeed(s);
              engine.setSpeed(s);
            }}
            style={[styles.chip, speed === s && styles.chipActive]}
          >
            <Text variant="body" weight="bold" color={speed === s ? Palette.white : Colors.text}>
              {s}×
            </Text>
          </Pressable>
        ))}
      </View>

      <Text variant="label" color={Colors.textMuted} style={styles.sectionLabel}>
        JUMP TO MARKER
      </Text>
      <View style={styles.wrapRow}>
        {MARKERS.map((m) => (
          <Pressable key={m.key} onPress={() => jumpTo(m)} style={styles.markerChip}>
            <Text variant="body" weight="medium">
              {m.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text variant="label" color={Colors.textMuted} style={styles.sectionLabel}>
        FORCE TIER
      </Text>
      <View style={styles.row}>
        {TIERS.map((t) => (
          <Pressable key={t} onPress={() => forceTier(t)} style={[styles.chip, { backgroundColor: TierConfig[t].color }]}>
            <Text variant="body" weight="bold" color={TierConfig[t].onColor}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={resetAll} style={styles.resetBtn}>
        <Ionicons name="refresh" size={22} color={Palette.white} />
        <Text variant="bodyLg" weight="bold" color={Palette.white}>
          Full reset to t=0
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeBtn: { padding: Spacing.xs },
  statusCard: { gap: Spacing.sm, marginTop: Spacing.sm },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tierChip: { paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radii.pill },
  playBtn: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MinTouchTarget,
    borderRadius: Radii.md,
  },
  sectionLabel: { marginTop: Spacing.sm },
  row: { flexDirection: 'row', gap: Spacing.sm },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    flex: 1,
    minHeight: MinTouchTarget,
    borderRadius: Radii.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: Palette.navy, borderColor: Palette.navy },
  markerChip: {
    minHeight: MinTouchTarget,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MinTouchTarget + 8,
    borderRadius: Radii.lg,
    backgroundColor: Palette.red,
    marginTop: Spacing.lg,
  },
});
