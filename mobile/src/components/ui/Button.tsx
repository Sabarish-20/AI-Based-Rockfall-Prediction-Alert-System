import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Colors, MinTouchTarget, Palette, Radii, Spacing } from '@/theme';

import { Text } from './Text';

type Props = PressableProps & {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  size?: 'md' | 'lg';
  color?: string;
};

export function Button({ label, variant = 'primary', size = 'md', color, style, ...rest }: Props) {
  const bg = color ?? (variant === 'primary' ? Palette.blue : variant === 'danger' ? Palette.red : variant === 'secondary' ? Palette.navy : 'transparent');
  const textColor = variant === 'outline' ? Colors.text : Palette.white;

  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        size === 'lg' && styles.lg,
        { backgroundColor: bg, opacity: pressed ? 0.85 : 1 },
        variant === 'outline' && { borderWidth: 2, borderColor: Colors.border },
        typeof style === 'function' ? undefined : style,
      ]}
      {...rest}
    >
      <Text variant={size === 'lg' ? 'h3' : 'bodyLg'} weight="bold" color={textColor} center>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MinTouchTarget,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  lg: {
    minHeight: MinTouchTarget + 16,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.xl,
  },
});
