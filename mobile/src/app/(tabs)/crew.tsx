import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Screen, Text } from '@/components/ui';
import { computeCrewRows, useCrewAckStore, type CrewRow } from '@/state/crew';
import { useScenario } from '@/state/scenario';
import { Colors, Palette, Radii, Spacing } from '@/theme';

export default function CrewStatusScreen() {
  const { ready, sample, scenario, pitLayout } = useScenario();
  const manualAcks = useCrewAckStore((s) => s.manualAcks);

  if (!ready || !sample || !scenario || !pitLayout) {
    return (
      <Screen>
        <Text variant="h2">Loading…</Text>
      </Screen>
    );
  }

  const rows = computeCrewRows(pitLayout, scenario.bench_id, scenario.markers.evacuate, sample.sampledAtDay, manualAcks);
  const inRunout = rows.filter((r) => r.inRunout);
  const elsewhere = rows.filter((r) => !r.inRunout);
  const unacknowledgedCount = inRunout.filter((r) => !r.acknowledged).length;

  return (
    <Screen>
      <Text variant="h2" weight="black" style={styles.title}>
        Crew Status
      </Text>
      <Text variant="body" color={Colors.textMuted} style={styles.subtitle}>
        {inRunout.length} in {scenario.bench_id} runout zone · {rows.length} total on site
      </Text>

      {/* The number a mine manager actually cares about. */}
      <View style={[styles.unackCard, { backgroundColor: unacknowledgedCount > 0 ? Palette.red : Palette.green }]}>
        <Ionicons name={unacknowledgedCount > 0 ? 'warning' : 'checkmark-circle'} size={32} color={Palette.white} />
        <Text variant="display" weight="black" color={Palette.white}>
          {unacknowledgedCount}
        </Text>
        <Text variant="bodyLg" weight="bold" color={Palette.white} center>
          unacknowledged in runout zone
        </Text>
      </View>

      {inRunout.length > 0 && (
        <Section title={`Inside ${scenario.bench_id} runout zone`}>
          {inRunout.map((r) => (
            <CrewRowItem key={r.id} row={r} />
          ))}
        </Section>
      )}

      <Section title="Elsewhere in the pit">
        {elsewhere.map((r) => (
          <CrewRowItem key={r.id} row={r} />
        ))}
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="label" color={Colors.textMuted} style={styles.sectionTitle}>
        {title.toUpperCase()}
      </Text>
      <View style={styles.sectionList}>{children}</View>
    </View>
  );
}

function CrewRowItem({ row }: { row: CrewRow }) {
  return (
    <Card style={styles.row} backgroundColor={row.inRunout && !row.acknowledged ? '#FCEBE8' : Colors.card}>
      <Ionicons name={row.kind === 'vehicle' ? 'car' : 'person'} size={22} color={Colors.text} />
      <View style={styles.rowText}>
        <Text variant="bodyLg" weight="bold">
          {row.name}
        </Text>
        <Text variant="label" color={Colors.textMuted}>
          {row.roleLabel}
        </Text>
      </View>
      {row.inRunout ? (
        row.acknowledged ? (
          <View style={[styles.badge, { backgroundColor: Palette.green }]}>
            <Ionicons name="checkmark" size={14} color={Palette.white} />
            <Text variant="label" color={Palette.white}>
              {row.acknowledgedAt === 'you' ? 'You' : 'Clear'}
            </Text>
          </View>
        ) : (
          <View style={[styles.badge, { backgroundColor: Palette.red }]}>
            <Text variant="label" color={Palette.white}>
              Pending
            </Text>
          </View>
        )
      ) : (
        <View style={[styles.badge, { backgroundColor: Colors.cardAlt }]}>
          <Text variant="label" color={Colors.textMuted}>
            Not at risk
          </Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 2 },
  subtitle: { marginBottom: Spacing.md },
  unackCard: {
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  section: { marginBottom: Spacing.md },
  sectionTitle: { marginBottom: Spacing.sm },
  sectionList: { gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rowText: { flex: 1, gap: 1 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radii.pill },
});
