import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { router } from 'expo-router';

import { Button, Card, Screen, Text } from '@/components/ui';
import { DEMO_ACCOUNTS } from '@/lib/demoAccounts';
import { useSession } from '@/state/session';
import { Colors, Palette, Spacing } from '@/theme';

const LONG_PRESS_MS = 1500;

export default function RoleSelect() {
  const signInAs = useSession((s) => s.signInAs);
  const status = useSession((s) => s.status);
  const [pendingRole, setPendingRole] = useState<'operator' | 'safety_officer' | null>(null);

  const choose = async (role: 'operator' | 'safety_officer') => {
    setPendingRole(role);
    await signInAs(role);
    // push (not replace): keeps Role Select in the back stack, so the
    // presenter can navigate back to it mid-demo to reach Demo Control
    // again (long-press the logo) without relaunching the app.
    router.push('/(tabs)/status');
  };

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.container}>
        <Pressable
          onLongPress={() => router.push('/demo-control')}
          delayLongPress={LONG_PRESS_MS}
          style={styles.logoWrap}
          accessibilityLabel="PitGuard"
        >
          <View style={styles.logoBadge}>
            <Ionicons name="shield-checkmark" size={44} color={Palette.white} />
          </View>
          <Text variant="h1" color={Palette.navy} weight="black" style={styles.title}>
            PitGuard
          </Text>
          <Text variant="body" color={Colors.textMuted} center>
            AI-based rockfall prediction & evacuation alerting
          </Text>
        </Pressable>

        <View style={styles.roles}>
          <Text variant="label" color={Colors.textMuted} style={styles.sectionLabel}>
            SELECT YOUR ROLE
          </Text>

          <Card style={styles.roleCard}>
            <Text variant="h3" weight="bold">
              {DEMO_ACCOUNTS.operator.displayName}
            </Text>
            <Text variant="body" color={Colors.textMuted} style={styles.roleLabel}>
              {DEMO_ACCOUNTS.operator.roleLabel}
            </Text>
            <Button
              label={status === 'signing_in' && pendingRole === 'operator' ? 'Signing in…' : 'Continue as Operator'}
              size="lg"
              onPress={() => choose('operator')}
              disabled={status === 'signing_in'}
            />
          </Card>

          <Card style={styles.roleCard}>
            <Text variant="h3" weight="bold">
              {DEMO_ACCOUNTS.safety_officer.displayName}
            </Text>
            <Text variant="body" color={Colors.textMuted} style={styles.roleLabel}>
              {DEMO_ACCOUNTS.safety_officer.roleLabel}
            </Text>
            <Button
              label={status === 'signing_in' && pendingRole === 'safety_officer' ? 'Signing in…' : 'Continue as Safety Officer'}
              size="lg"
              variant="secondary"
              onPress={() => choose('safety_officer')}
              disabled={status === 'signing_in'}
            />
          </Card>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
  },
  logoWrap: { alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.xl },
  logoBadge: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: Palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: { marginTop: Spacing.xs },
  roles: { gap: Spacing.md },
  sectionLabel: { marginBottom: Spacing.xs },
  roleCard: { gap: Spacing.sm },
  roleLabel: { marginBottom: Spacing.sm },
});
