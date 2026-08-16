import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Polygon, Text as SvgText } from 'react-native-svg';

import { router } from 'expo-router';

import { Card, Screen, Text } from '@/components/ui';
import { boundingBox, centroid, polygonToSvgPoints } from '@/lib/geometry';
import { findHomeBench } from '@/lib/selfCrew';
import { useScenario } from '@/state/scenario';
import { useSession } from '@/state/session';
import { Colors, Palette, Radii, Spacing, TierConfig, type Tier } from '@/theme';

const SENSOR_HEALTH_COLOR: Record<string, string> = {
  online: Palette.green,
  degraded: Palette.amber,
  offline: Palette.red,
};

const MAP_W = 100;
const MAP_H = 92;

export default function PitMapScreen() {
  const { ready, sample, scenario, pitLayout } = useScenario();
  const role = useSession((s) => s.role);

  if (!ready || !sample || !scenario || !pitLayout) {
    return (
      <Screen>
        <Text variant="h2">Loading…</Text>
      </Screen>
    );
  }

  const homeBench = findHomeBench(pitLayout, role);
  const userPos = homeBench ? centroid(homeBench.polygon) : null;
  const showRunout = sample.tier !== 'SAFE';

  return (
    <Screen>
      <Text variant="h2" weight="black" style={styles.title}>
        Pit Map
      </Text>
      <Text variant="body" color={Colors.textMuted} style={styles.subtitle}>
        Tap a bench for detail. Schematic, not to scale.
      </Text>

      <Card style={styles.mapCard}>
        <View style={styles.mapStack}>
        <Svg width="100%" height={320} viewBox={`0 0 ${MAP_W} ${MAP_H}`}>
          <Polygon points={`0,0 ${MAP_W},0 ${MAP_W},${MAP_H} 0,${MAP_H}`} fill={Colors.card} />

          {pitLayout.benches.map((bench) => {
            const tier: Tier = bench.code === scenario.bench_id ? sample.tier : 'SAFE';
            const cfg = TierConfig[tier];
            return (
              <Polygon
                key={bench.code}
                points={polygonToSvgPoints(bench.polygon)}
                fill={cfg.color}
                fillOpacity={0.35}
                stroke={cfg.color}
                strokeWidth={0.6}
              />
            );
          })}

          {showRunout && (
            <Polygon
              points={polygonToSvgPoints(scenario.runout_polygon)}
              fill={Palette.red}
              fillOpacity={0.22}
              stroke={Palette.red}
              strokeWidth={0.8}
              strokeDasharray="2,1.5"
            />
          )}

          {pitLayout.benches.flatMap((bench) =>
            bench.sensor_nodes.map((node) => (
              <Circle
                key={node.code}
                cx={node.x}
                cy={node.y}
                r={1.4}
                fill={SENSOR_HEALTH_COLOR[node.health] ?? Palette.steel}
                stroke={Palette.white}
                strokeWidth={0.4}
              />
            ))
          )}

          {/* Labels paint last (above sensor dots/runout) so they stay legible;
              nudged above the polygon centroid since that's also where the
              position dot and sensor nodes tend to sit. */}
          {pitLayout.benches.map((bench) => {
            const box = boundingBox(bench.polygon);
            const cx = (box.minX + box.maxX) / 2;
            const labelY = box.minY + (box.maxY - box.minY) * 0.24;
            return (
              <SvgText
                key={`${bench.code}-label`}
                x={cx}
                y={labelY}
                fontSize={4}
                fontWeight="bold"
                fill={Palette.navy}
                stroke={Palette.white}
                strokeWidth={0.22}
                textAnchor="middle"
              >
                {bench.code}
              </SvgText>
            );
          })}

          {userPos && (
            <>
              <Circle cx={userPos[0]} cy={userPos[1]} r={2.6} fill={Palette.blue} stroke={Palette.white} strokeWidth={0.6} />
              <Circle cx={userPos[0]} cy={userPos[1]} r={4.2} fill={Palette.blue} fillOpacity={0.18} />
            </>
          )}
        </Svg>

          {/* react-native-svg's onPress doesn't reliably reach touch/click
              events on the web target, so bench taps use plain RN Pressable
              overlays (percentage-positioned from each polygon's bbox) on
              top of the purely-decorative SVG -- works identically on web
              and native. */}
          {pitLayout.benches.map((bench) => {
            const box = boundingBox(bench.polygon);
            return (
              <Pressable
                key={`${bench.code}-hit`}
                onPress={() => router.push(`/bench/${bench.code}`)}
                accessibilityRole="button"
                accessibilityLabel={`${bench.name} detail`}
                style={[
                  styles.hitArea,
                  {
                    left: `${(box.minX / MAP_W) * 100}%`,
                    top: `${(box.minY / MAP_H) * 100}%`,
                    width: `${((box.maxX - box.minX) / MAP_W) * 100}%`,
                    height: `${((box.maxY - box.minY) / MAP_H) * 100}%`,
                  },
                ]}
              />
            );
          })}
        </View>
      </Card>

      <Card style={styles.legendCard}>
        <Text variant="label" color={Colors.textMuted} style={styles.legendTitle}>
          LEGEND
        </Text>
        <View style={styles.legendGrid}>
          {(['SAFE', 'WATCH', 'WARN', 'EVACUATE'] as Tier[]).map((t) => (
            <LegendItem key={t} color={TierConfig[t].color} label={TierConfig[t].label} />
          ))}
        </View>
        <View style={styles.legendGrid}>
          <LegendItem color={Palette.blue} label="Your position" dot />
          <LegendItem color={SENSOR_HEALTH_COLOR.online} label="Sensor online" dot />
          <LegendItem color={SENSOR_HEALTH_COLOR.degraded} label="Sensor degraded" dot />
          <LegendItem color={SENSOR_HEALTH_COLOR.offline} label="Sensor offline" dot />
        </View>
      </Card>
    </Screen>
  );
}

function LegendItem({ color, label, dot }: { color: string; label: string; dot?: boolean }) {
  return (
    <View style={styles.legendItem}>
      <View style={[dot ? styles.legendDot : styles.legendSwatch, { backgroundColor: color }]} />
      <Text variant="label" color={Colors.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 2 },
  subtitle: { marginBottom: Spacing.md },
  mapCard: { padding: Spacing.sm, marginBottom: Spacing.md },
  mapStack: { position: 'relative' },
  hitArea: { position: 'absolute' },
  legendCard: { gap: Spacing.sm },
  legendTitle: { marginBottom: 2 },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 12, height: 12, borderRadius: Radii.sm },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
});
