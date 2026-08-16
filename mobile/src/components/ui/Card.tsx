import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { Colors, Radii, Spacing } from '@/theme';

type Props = PropsWithChildren<{ style?: ViewProps['style']; backgroundColor?: string }>;

export function Card({ children, style, backgroundColor }: Props) {
  return <View style={[styles.card, { backgroundColor: backgroundColor ?? Colors.card }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
