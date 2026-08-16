import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { Colors, Radii, Spacing } from '@/theme';

export function StatTile({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <View style={styles.tile}>
      <Text variant="label" color={Colors.textMuted}>
        {label.toUpperCase()}
      </Text>
      <Text variant="h2" weight="black">
        {value}
      </Text>
      {caption && (
        <Text variant="label" color={Colors.textMuted}>
          {caption}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 2,
  },
});
