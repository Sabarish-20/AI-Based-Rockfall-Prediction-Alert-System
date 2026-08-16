import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Spacing } from '@/theme';

type Props = PropsWithChildren<{
  scroll?: boolean;
  padded?: boolean;
  style?: ViewProps['style'];
  backgroundColor?: string;
}>;

/** Shared screen chrome: safe-area + optional scroll + consistent padding. */
export function Screen({ children, scroll = true, padded = true, style, backgroundColor }: Props) {
  const Container = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: backgroundColor ?? Colors.background }]} edges={['top', 'left', 'right']}>
      <Container
        style={scroll ? undefined : [styles.flexFill, style]}
        contentContainerStyle={scroll ? [padded && styles.padded, style] : undefined}
      >
        {children}
      </Container>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flexFill: { flex: 1 },
  padded: { padding: Spacing.md, paddingBottom: Spacing.xxl },
});
