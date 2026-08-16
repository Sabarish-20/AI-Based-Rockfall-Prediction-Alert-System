import { scaleLinear } from 'd3-scale';
import { line as d3line } from 'd3-shape';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';

import { Text } from '@/components/ui';
import { Colors, Palette, Spacing } from '@/theme';

interface ObservedPoint {
  t_days: number;
  inv_velocity: number;
}

interface Props {
  observed: ObservedPoint[];
  currentTDays: number;
  ttfWindowMin: [number, number] | null;
  height?: number;
}

const WIDTH = 320;

/**
 * The credibility chart (spec screen 4): observed 1/v points, the fitted
 * extrapolation line, a shaded confidence wedge, and a marker at the
 * predicted failure window -- reusing the scenario's own regression output
 * (ttfWindowMin, already computed in backend/app/domain/inverse_velocity.py)
 * rather than re-deriving a fit on-device. Never renders a single confident
 * timestamp: the wedge is the whole point.
 */
export function InverseVelocityChart({ observed, currentTDays, ttfWindowMin, height = 220 }: Props) {
  if (observed.length < 2) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text variant="body" color={Colors.textMuted} center>
          No acceleration trend yet -- chart appears once the bench enters tertiary creep.
        </Text>
      </View>
    );
  }

  const currentInvV = observed[observed.length - 1].inv_velocity;
  const [lowMin, highMin] = ttfWindowMin ?? [0, 0];
  const lowT = currentTDays + lowMin / 1440;
  const highT = currentTDays + highMin / 1440;
  const centerT = currentTDays + (lowMin + highMin) / 2 / 1440;

  const tMax = Math.max(currentTDays, highT) + 0.02;
  const tMin = observed[0].t_days;
  const vMax = Math.max(...observed.map((p) => p.inv_velocity), currentInvV) * 1.15;

  const x = scaleLinear().domain([tMin, tMax]).range([44, WIDTH - 10]);
  const y = scaleLinear().domain([0, vMax || 1]).range([height - 28, 12]);

  const observedPath = d3line<ObservedPoint>()
    .x((p) => x(p.t_days))
    .y((p) => y(p.inv_velocity))(observed);

  const hasFit = ttfWindowMin !== null && highMin > 0;

  return (
    <View>
      <Svg width={WIDTH} height={height} viewBox={`0 0 ${WIDTH} ${height}`}>
        {/* y=0 baseline */}
        <Line x1={44} y1={y(0)} x2={WIDTH - 10} y2={y(0)} stroke={Colors.border} strokeWidth={1} />
        {/* y axis */}
        <Line x1={44} y1={12} x2={44} y2={height - 28} stroke={Colors.border} strokeWidth={1} />
        <SvgText x={4} y={18} fontSize={9} fill={Colors.textMuted}>
          1/v
        </SvgText>
        <SvgText x={4} y={y(0) + 3} fontSize={9} fill={Colors.textMuted}>
          0
        </SvgText>

        {hasFit && (
          <Polygon
            points={`${x(currentTDays)},${y(currentInvV)} ${x(lowT)},${y(0)} ${x(highT)},${y(0)}`}
            fill={Palette.red}
            fillOpacity={0.16}
          />
        )}

        {hasFit && (
          <Line
            x1={x(currentTDays)}
            y1={y(currentInvV)}
            x2={x(centerT)}
            y2={y(0)}
            stroke={Palette.red}
            strokeWidth={2}
            strokeDasharray="6,4"
          />
        )}

        {hasFit && (
          <Line x1={x(centerT)} y1={12} x2={x(centerT)} y2={height - 28} stroke={Palette.red} strokeWidth={1} strokeDasharray="2,3" />
        )}

        <Path d={observedPath ?? ''} stroke={Palette.blue} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {observed.map((p, i) => (
          <Circle key={i} cx={x(p.t_days)} cy={y(p.inv_velocity)} r={i === observed.length - 1 ? 4 : 2} fill={Palette.blue} />
        ))}

        <SvgText x={44} y={height - 8} fontSize={9} fill={Colors.textMuted}>
          day {tMin.toFixed(1)}
        </SvgText>
        <SvgText x={WIDTH - 60} y={height - 8} fontSize={9} fill={Colors.textMuted}>
          day {tMax.toFixed(2)}
        </SvgText>
      </Svg>

      <View style={styles.legendRow}>
        <LegendDot color={Palette.blue} label="Observed 1/v" />
        {hasFit && <LegendDot color={Palette.red} label="Fit + failure window" />}
      </View>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, { backgroundColor: color }]} />
      <Text variant="label" color={Colors.textMuted}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg },
  legendRow: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.xs, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 10, height: 10, borderRadius: 5 },
});
