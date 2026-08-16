import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { Colors, Type } from '@/theme';

type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyLg' | 'label' | 'mono';

export type AppTextProps = TextProps & {
  variant?: Variant;
  color?: string;
  weight?: 'regular' | 'medium' | 'bold' | 'black';
  center?: boolean;
};

const weightMap: Record<NonNullable<AppTextProps['weight']>, TextProps['style']> = {
  regular: { fontWeight: '400' },
  medium: { fontWeight: '600' },
  bold: { fontWeight: '700' },
  black: { fontWeight: '800' },
};

export function Text({ variant = 'body', color, weight, center, style, ...rest }: AppTextProps) {
  return (
    <RNText
      style={[
        styles[variant],
        { color: color ?? Colors.text },
        weight ? weightMap[weight] : undefined,
        center ? { textAlign: 'center' } : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  display: { fontSize: Type.display, lineHeight: Type.display * 1.08, fontWeight: '800' },
  h1: { fontSize: Type.h1, lineHeight: Type.h1 * 1.15, fontWeight: '800' },
  h2: { fontSize: Type.h2, lineHeight: Type.h2 * 1.2, fontWeight: '700' },
  h3: { fontSize: Type.h3, lineHeight: Type.h3 * 1.25, fontWeight: '700' },
  body: { fontSize: Type.body, lineHeight: Type.body * 1.4, fontWeight: '500' },
  bodyLg: { fontSize: Type.bodyLg, lineHeight: Type.bodyLg * 1.4, fontWeight: '500' },
  label: { fontSize: Type.label, lineHeight: Type.label * 1.3, fontWeight: '600', letterSpacing: 0.3 },
  mono: { fontSize: Type.body, lineHeight: Type.body * 1.4, fontFamily: 'monospace' },
});
