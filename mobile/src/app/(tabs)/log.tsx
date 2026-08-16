import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Screen, Text } from '@/components/ui';
import { buildDgmsReport } from '@/lib/dgmsReport';
import { computeCrewRows, useCrewAckStore } from '@/state/crew';
import { useIncidentLog, type IncidentEntry } from '@/state/incidentLog';
import { useScenario } from '@/state/scenario';
import { Colors, Palette, Radii, Spacing } from '@/theme';

const KIND_ICON: Record<IncidentEntry['kind'], keyof typeof Ionicons.glyphMap> = {
  tier_change: 'trending-up',
  alert_dispatch: 'megaphone',
  acknowledgement: 'checkmark-done',
};

const KIND_COLOR: Record<IncidentEntry['kind'], string> = {
  tier_change: Palette.blue,
  alert_dispatch: Palette.red,
  acknowledgement: Palette.green,
};

export default function IncidentLogScreen() {
  const entries = useIncidentLog((s) => s.entries);
  const { sample, scenario, pitLayout } = useScenario();
  const manualAcks = useCrewAckStore((s) => s.manualAcks);
  const [reportVisible, setReportVisible] = useState(false);
  const [reportText, setReportText] = useState('');

  const generateReport = () => {
    if (!scenario || !sample || !pitLayout) return;
    const bench = pitLayout.benches.find((b) => b.code === scenario.bench_id);
    const crewRows = computeCrewRows(pitLayout, scenario.bench_id, scenario.markers.evacuate, sample.sampledAtDay, manualAcks);
    const report = buildDgmsReport({
      benchId: scenario.bench_id,
      benchName: bench?.name ?? scenario.bench_id,
      entries,
      crewRows,
      generatedAt: new Date(),
    });
    setReportText(report);
    setReportVisible(true);
  };

  return (
    <Screen>
      <Text variant="h2" weight="black" style={styles.title}>
        Incident Log
      </Text>
      <Text variant="body" color={Colors.textMuted} style={styles.subtitle}>
        Auto-generated audit trail for this run — every tier change, alert dispatch, and acknowledgement.
      </Text>

      <Button label="Generate DGMS report" onPress={generateReport} />

      <View style={styles.list}>
        {entries.length === 0 ? (
          <Text variant="body" color={Colors.textMuted} style={styles.empty}>
            No events yet this run. Entries appear as the scenario plays.
          </Text>
        ) : (
          [...entries].reverse().map((e) => (
            <Card key={e.id} style={styles.entry}>
              <Ionicons name={KIND_ICON[e.kind]} size={20} color={KIND_COLOR[e.kind]} />
              <View style={styles.entryText}>
                <Text variant="body" weight="medium">
                  {e.message}
                </Text>
                <Text variant="label" color={Colors.textMuted}>
                  {e.createdAt.toLocaleTimeString()} · day {e.t_days.toFixed(3)}
                </Text>
              </View>
            </Card>
          ))
        )}
      </View>

      <Modal visible={reportVisible} animationType="slide" onRequestClose={() => setReportVisible(false)}>
        <Screen>
          <Text variant="h2" weight="black" style={styles.title}>
            DGMS Summary Sheet
          </Text>
          <View style={styles.reportBox}>
            <Text variant="mono">{reportText}</Text>
          </View>
          <Button label="Close" variant="secondary" onPress={() => setReportVisible(false)} />
        </Screen>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 2 },
  subtitle: { marginBottom: Spacing.md },
  list: { marginTop: Spacing.lg, gap: Spacing.sm },
  empty: { textAlign: 'center', marginTop: Spacing.xl },
  entry: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  entryText: { flex: 1, gap: 2 },
  reportBox: {
    backgroundColor: Colors.card,
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginVertical: Spacing.md,
  },
});
