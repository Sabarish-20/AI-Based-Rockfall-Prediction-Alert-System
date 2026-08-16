import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalSearchParams } from 'expo-router';

import { FrameViewer } from '@/components/FrameViewer';
import { StatTile } from '@/components/StatTile';
import { Card, Screen, Text, TierBadge } from '@/components/ui';
import { InverseVelocityChart } from '@/components/charts/InverseVelocityChart';
import { Sparkline } from '@/components/charts/Sparkline';
import { WhyThisAlert } from '@/components/WhyThisAlert';
import { formatTtfWindow } from '@/lib/format';
import { useScenario } from '@/state/scenario';
import { Colors, Spacing } from '@/theme';

const SPARKLINE_WINDOW_DAYS = 3;

export default function BenchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, sample, scenario, pitLayout } = useScenario();

  const windowed = useMemo(() => {
    if (!scenario || !sample) return { observed: [], sparkline: [] as NonNullable<typeof scenario>['timeline'] };
    const onset = scenario.markers.onset ?? 0;
    const observed = scenario.timeline.filter((p) => p.t_days >= onset && p.t_days <= sample.sampledAtDay);
    const sparkline = scenario.timeline.filter(
      (p) => p.t_days >= sample.sampledAtDay - SPARKLINE_WINDOW_DAYS && p.t_days <= sample.sampledAtDay
    );
    return { observed, sparkline };
  }, [scenario, sample]);

  if (!ready || !sample || !scenario || !pitLayout) {
    return (
      <Screen>
        <Text variant="h2">Loading…</Text>
      </Screen>
    );
  }

  const bench = pitLayout.benches.find((b) => b.code === id) ?? pitLayout.benches.find((b) => b.code === scenario.bench_id);
  const sparklineSeries = windowed.sparkline.length >= 2 ? windowed.sparkline : scenario.timeline.slice(0, 2);

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <Text variant="h2" weight="black">
            {bench?.name ?? scenario.bench_id}
          </Text>
          <Text variant="body" color={Colors.textMuted}>
            {scenario.bench_id} · day {sample.sampledAtDay.toFixed(2)}
          </Text>
        </View>
        <TierBadge tier={sample.tier} />
      </View>

      <Card style={styles.section}>
        <Text variant="h3" weight="bold">
          Inverse-velocity trend
        </Text>
        <Text variant="label" color={Colors.textMuted}>
          1/v vs. time — Fukuzono (1985) / Rose &amp; Hungr (2007)
        </Text>
        <InverseVelocityChart observed={windowed.observed} currentTDays={sample.sampledAtDay} ttfWindowMin={sample.ttf_window_min} />
        <View style={styles.ttfRow}>
          <Text variant="label" color={Colors.textMuted}>
            PREDICTED FAILURE WINDOW
          </Text>
          <Text variant="h3" weight="bold">
            {formatTtfWindow(sample.ttf_window_min)}
          </Text>
        </View>
      </Card>

      <Card style={styles.section}>
        <Text variant="h3" weight="bold">
          Sensor trends (last {SPARKLINE_WINDOW_DAYS} days)
        </Text>
        <Sparkline
          label="Displacement (tilt sensor)"
          values={sparklineSeries.map((p) => p.displacement_mm)}
          latestLabel={`${sample.displacement_mm.toFixed(1)} mm`}
        />
        <Sparkline
          label="Pore-water pressure"
          values={sparklineSeries.map((p) => p.pore_pressure_kpa)}
          latestLabel={`${sample.pore_pressure_kpa.toFixed(0)} kPa`}
        />
        <Sparkline
          label="Rainfall (24h)"
          values={sparklineSeries.map((p) => p.rainfall_mm_24h)}
          latestLabel={`${sample.rainfall_mm_24h.toFixed(0)} mm`}
        />
        <Sparkline
          label="Acoustic emission rate"
          values={sparklineSeries.map((p) => p.ae_events_per_hr)}
          latestLabel={`${sample.ae_events_per_hr.toFixed(0)} /hr`}
        />
      </Card>

      <Card style={styles.section}>
        <Text variant="h3" weight="bold">
          Drone survey
        </Text>
        <FrameViewer frameAsset={sample.frame_asset} />
      </Card>

      <WhyThisAlert tier={sample.tier} confidence={sample.confidence} drivers={sample.drivers} />

      <View style={styles.statRow}>
        <StatTile label="Factor of safety" value={sample.factor_of_safety.toFixed(2)} caption="secondary indicator" />
        <StatTile label="P(failure)" value={`${Math.round(sample.p_failure * 100)}%`} caption="secondary indicator" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.md },
  section: { gap: Spacing.sm, marginBottom: Spacing.md },
  ttfRow: { alignItems: 'center', gap: 2, marginTop: Spacing.sm },
  statRow: { flexDirection: 'row', gap: Spacing.md },
});
