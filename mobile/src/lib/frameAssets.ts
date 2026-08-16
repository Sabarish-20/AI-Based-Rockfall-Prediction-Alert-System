import type { ImageSourcePropType } from 'react-native';

/**
 * Metro can't `require()` a dynamic string, so every possible frame_asset
 * value from the scenario JSON (see backend/tools/generate_scenario.py
 * FRAME_CHECKPOINTS) needs a static require() here. Each checkpoint ships
 * two pre-rendered variants: the raw drone frame with the detected-crack
 * bounding box, and a Grad-CAM-style heat overlay (tools/generate_frames.py).
 */
export const FRAME_DETECTION_IMAGES: Record<string, ImageSourcePropType> = {
  'frames/b04_pre_rain.jpg': require('../../assets/frames/b04_pre_rain.jpg'),
  'frames/b04_rain_event.jpg': require('../../assets/frames/b04_rain_event.jpg'),
  'frames/b04_onset.jpg': require('../../assets/frames/b04_onset.jpg'),
  'frames/b04_watch.jpg': require('../../assets/frames/b04_watch.jpg'),
  'frames/b04_warn.jpg': require('../../assets/frames/b04_warn.jpg'),
  'frames/b04_accelerating.jpg': require('../../assets/frames/b04_accelerating.jpg'),
  'frames/b04_evacuate.jpg': require('../../assets/frames/b04_evacuate.jpg'),
};

export const FRAME_HEATMAP_IMAGES: Record<string, ImageSourcePropType> = {
  'frames/b04_pre_rain.jpg': require('../../assets/frames/b04_pre_rain_heat.jpg'),
  'frames/b04_rain_event.jpg': require('../../assets/frames/b04_rain_event_heat.jpg'),
  'frames/b04_onset.jpg': require('../../assets/frames/b04_onset_heat.jpg'),
  'frames/b04_watch.jpg': require('../../assets/frames/b04_watch_heat.jpg'),
  'frames/b04_warn.jpg': require('../../assets/frames/b04_warn_heat.jpg'),
  'frames/b04_accelerating.jpg': require('../../assets/frames/b04_accelerating_heat.jpg'),
  'frames/b04_evacuate.jpg': require('../../assets/frames/b04_evacuate_heat.jpg'),
};
