import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { router } from 'expo-router';

import { Button, Card, Screen, Text, TierBadge } from '@/components/ui';
import { formatLastSync, formatTtfWindow } from '@/lib/format';
import { getLastSyncedAt } from '@/lib/localCache';
import { findHomeBench } from '@/lib/selfCrew';
import { useScenario } from '@/state/scenario';
import { useSession } from '@/state/session';
import { Colors, Palette, Radii, Spacing, TierConfig } from '@/theme';

export default function MyStatusScreen() {
  const { ready, sample, scenario, pitLayout, isUserInRunout } = useScenario();
  const account = useSession((s) => s.account);
  const role = useSession((s) => s.role);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  useEffect(() => {
    getLastSyncedAt().then(setLastSync);
    const id = setInterval(() => getLastSyncedAt().then(setLastSync), 15000);
    return () => clearInterval(id);
  }, []);

  if (!ready || !sample || !scenario || !pitLayout) {
    return (
      <Screen>
        <Text variant="h2">Loading…</Text>
      </Screen>
    );
  }

  const homeBench = findHomeBench(pitLayout, role);
  const bench = pitLayout.benches.find((b) => b.code === scenario.bench_id);
  const tierCfg = TierConfig[sample.tier];
  const showCountdown = sample.tier === 'WARN' || sample.tier === 'EVACUATE';

  return (
    <Screen>
      <View style={styles.greetingRow}>
        <View>
          <Text variant="h2" weight="black">
            {account?.displayName ?? 'Welcome'}
          </Text>
          <Text variant="body" color={Colors.textMuted}>
            {account?.roleLabel}
          </Text>
        </View>
      </View>

      {/* Dominant, full-width, colour-coded status card -- legible from arm's
          length via colour + icon + size, never colour alone. */}
      <View style={[styles.statusCard, { backgroundColor: tierCfg.color }]}>
        <Ionicons name={sample.tier === 'SAFE' ? 'shield-checkmark' : sample.tier === 'EVACUATE' ? 'alert-circle' : sample.tier === 'WARN' ? 'warning' : 'eye'} size={40} color={tierCfg.onColor} />
        <Text variant="display" weight="black" color={tierCfg.onColor} style={styles.tierWord}>
          {tierCfg.label.toUpperCase()}
        </Text>
        <Text variant="bodyLg" weight="medium" color={tierCfg.onColor} center>
          {bench?.name ?? scenario.bench_id}
        </Text>

        {showCountdown && (
          <View style={styles.countdownBlock}>
            <Text variant="label" color={tierCfg.onColor}>
              FAILURE EXPECTED IN
            </Text>
            <Text variant="h1" weight="black" color={tierCfg.onColor}>
              {formatTtfWindow(sample.ttf_window_min)}
            </Text>
          </View>
        )}
      </View>

      <Card style={styles.infoCard}>
        <InfoRow
          icon="location"
          label="Nearest bench"
          value={homeBench?.name ?? '—'}
        />
        <InfoRow
          icon={isUserInRunout ? 'warning' : 'checkmark-circle'}
          label="Runout zone"
          value={isUserInRunout ? 'You are inside the runout zone' : 'You are outside any runout zone'}
          valueColor={isUserInRunout ? Palette.red : Palette.green}
        />
      </Card>

      <Card style={styles.infoCard} backgroundColor={Colors.cardAlt}>
        <View style={styles.offlineRow}>
          <Ionicons name="cloud-offline" size={20} color={Palette.steel} />
          <Text variant="body" weight="bold" color={Palette.steel}>
            Offline — LoRa mesh connected
          </Text>
        </View>
        <Text variant="label" color={Colors.textMuted}>
          Last synced: {formatLastSync(lastSync)}
        </Text>
      </Card>

      {sample.tier !== 'SAFE' && (
        <Button label="View Bench Detail" variant="secondary" size="lg" onPress={() => router.push(`/bench/${scenario.bench_id}`)} />
      )}
    </Screen>
  );
}

function InfoRow({
  icon,
  label,
  value,
  valueColor,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={22} color={valueColor ?? Colors.text} />
      <View style={styles.infoRowText}>
        <Text variant="label" color={Colors.textMuted}>
          {label.toUpperCase()}
        </Text>
        <Text variant="bodyLg" weight="bold" color={valueColor}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  greetingRow: { marginBottom: Spacing.md },
  statusCard: {
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  tierWord: { letterSpacing: 1 },
  countdownBlock: { alignItems: 'center', marginTop: Spacing.md, gap: 2 },
  infoCard: { gap: Spacing.md, marginBottom: Spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  infoRowText: { gap: 2 },
  offlineRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
