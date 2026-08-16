import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { FRAME_DETECTION_IMAGES, FRAME_HEATMAP_IMAGES } from '@/lib/frameAssets';
import { Colors, Palette, Radii, Spacing } from '@/theme';

/** Drone frame with the detected-crack bounding box, toggled against a
 * Grad-CAM-style heat overlay (spec screen 4). Pre-rendered image assets,
 * as the master prompt explicitly allows -- there's no on-device model. */
export function FrameViewer({ frameAsset }: { frameAsset: string | null }) {
  const [mode, setMode] = useState<'detection' | 'heat'>('detection');

  if (!frameAsset || !FRAME_DETECTION_IMAGES[frameAsset]) return null;

  const source = mode === 'detection' ? FRAME_DETECTION_IMAGES[frameAsset] : FRAME_HEATMAP_IMAGES[frameAsset];

  return (
    <View>
      <Image source={source} style={styles.image} resizeMode="cover" />
      <View style={styles.toggleRow}>
        <ToggleChip label="Detection" active={mode === 'detection'} onPress={() => setMode('detection')} />
        <ToggleChip label="Heat overlay" active={mode === 'heat'} onPress={() => setMode('heat')} />
      </View>
    </View>
  );
}

function ToggleChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text variant="label" color={active ? Palette.white : Colors.text}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 480 / 320, borderRadius: Radii.md, backgroundColor: Colors.card },
  toggleRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Palette.navy, borderColor: Palette.navy },
});
