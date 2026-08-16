import { scaleLinear } from 'd3-scale';
import { line as d3line } from 'd3-shape';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui';
import { Colors, Palette, Spacing } from '@/theme';

interface Props {
  label: string;
  values: number[];
  latestLabel: string;
  color?: string;
  height?: number;
}

export function Sparkline({ label, values, latestLabel, color = Palette.blue, height = 48 }: Props) {
  const width = 260;
  if (values.length < 2) return null;

  const x = scaleLinear().domain([0, values.length - 1]).range([2, width - 2]);
  const [yMin, yMax] = [Math.min(...values), Math.max(...values)];
  const pad = (yMax - yMin) * 0.15 || 1;
  const y = scaleLinear()
    .domain([yMin - pad, yMax + pad])
    .range([height - 2, 2]);

  const path = d3line<number>()
    .x((_, i) => x(i))
    .y((v) => y(v))(values);

  return (
    <View style={styles.row}>
      <View style={styles.labelCol}>
        <Text variant="label" color={Colors.textMuted}>
          {label.toUpperCase()}
        </Text>
        <Text variant="h3" weight="bold">
          {latestLabel}
        </Text>
      </View>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path d={path ?? ''} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, justifyContent: 'space-between' },
  labelCol: { gap: 2, minWidth: 96 },
});
