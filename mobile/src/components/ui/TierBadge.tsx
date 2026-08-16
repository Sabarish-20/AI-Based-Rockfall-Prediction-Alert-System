import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Radii, Spacing, TierConfig, type Tier } from '@/theme';

import { Text } from './Text';

const iconMap: Record<Tier, keyof typeof Ionicons.glyphMap> = {
  SAFE: 'shield-checkmark',
  WATCH: 'eye',
  WARN: 'warning',
  EVACUATE: 'alert-circle',
};

/**
 * Tier must be legible from arm's length without reading a word — colour +
 * icon + size, never colour alone (spec calls out colour-blind operators).
 */
export function TierBadge({ tier, size = 'md' }: { tier: Tier; size?: 'sm' | 'md' | 'lg' }) {
  const cfg = TierConfig[tier];
  const iconSize = size === 'lg' ? 28 : size === 'md' ? 20 : 16;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.color }, size === 'lg' && styles.badgeLg]}>
      <Ionicons name={iconMap[tier]} size={iconSize} color={cfg.onColor} />
      <Text variant={size === 'lg' ? 'h2' : 'h3'} weight="black" color={cfg.onColor}>
        {cfg.label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
  },
  badgeLg: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
});
