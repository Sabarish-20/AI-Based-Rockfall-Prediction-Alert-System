import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { Colors, Palette, Spacing, TierConfig, type Tier } from '@/theme';

/**
 * The explainability panel (spec: "names at least three concrete drivers,
 * not generic text"). `drivers` comes straight from the scenario point --
 * see backend/tools/generate_scenario.py build_drivers(), each one computed
 * from an actual delta in the data (pore pressure %, crack ratio, etc).
 */
export function WhyThisAlert({ tier, confidence, drivers }: { tier: Tier; confidence: number | null; drivers: string[] }) {
  const cfg = TierConfig[tier];

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="information-circle" size={20} color={Palette.navy} />
        <Text variant="h3" weight="bold">
          Why this alert
        </Text>
      </View>

      {drivers.length === 0 ? (
        <Text variant="body" color={Colors.textMuted}>
          Within the normal background-creep envelope -- no elevated signals.
        </Text>
      ) : (
        <>
          <Text variant="body" color={Colors.text}>
            Tier <Text weight="bold" color={cfg.color}>{cfg.label}</Text> was driven by {drivers.length} concurrent signals
            {confidence !== null ? `, at ${Math.round(confidence * 100)}% model confidence:` : ':'}
          </Text>
          <View style={styles.list}>
            {drivers.map((d, i) => (
              <View key={i} style={styles.listItem}>
                <Ionicons name="ellipse" size={7} color={Palette.blue} style={styles.bullet} />
                <Text variant="body" style={styles.listText}>
                  {d}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  list: { gap: Spacing.xs, marginTop: Spacing.xs },
  listItem: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  bullet: { marginTop: 7 },
  listText: { flex: 1 },
});
