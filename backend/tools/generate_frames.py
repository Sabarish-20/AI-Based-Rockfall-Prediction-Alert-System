#!/usr/bin/env python3
"""
Generate placeholder drone-frame imagery for each scenario checkpoint: a
synthetic pit-wall frame with a detected-crack bounding box, plus a
Grad-CAM-style heat overlay variant. These are illustrative stand-ins, not
real detector/CNN output -- there's no trained model in this hackathon build
(see PLAN's "flagging what's unrealistic" note) -- but they're driven by the
same per-checkpoint progression as the scenario data (crack grows, heat
intensifies) rather than being arbitrary.

Usage: tools/generate_frames.py [--out-dir ../mobile/assets/frames]
"""

from __future__ import annotations

import argparse
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 480, 320

# (checkpoint key, display stage 0..1 progression, confidence label)
CHECKPOINTS = [
    ("b04_pre_rain", 0.05, 0.31),
    ("b04_rain_event", 0.15, 0.35),
    ("b04_onset", 0.30, 0.52),
    ("b04_watch", 0.5, 0.68),
    ("b04_warn", 0.72, 0.85),
    ("b04_accelerating", 0.88, 0.91),
    ("b04_evacuate", 1.0, 0.96),
]


def rock_background(seed: int) -> Image.Image:
    rng = np.random.default_rng(seed)
    base = rng.integers(90, 130, size=(H, W), dtype=np.uint8)
    # smooth it a bit for a rocky-texture feel
    img = Image.fromarray(base, mode="L").filter(ImageFilter.GaussianBlur(3))
    arr = np.array(img).astype(np.float32)
    # add some directional streaks (bench strata)
    for _ in range(14):
        y = rng.integers(0, H)
        thickness = rng.integers(1, 3)
        shade = rng.integers(-20, 20)
        arr[max(0, y - thickness) : y + thickness, :] += shade
    arr = np.clip(arr, 40, 200).astype(np.uint8)
    rgb = np.stack([arr, (arr * 0.93).astype(np.uint8), (arr * 0.85).astype(np.uint8)], axis=-1)
    return Image.fromarray(rgb, mode="RGB")


def crack_path(progress: float, seed: int) -> list[tuple[int, int]]:
    rng = random.Random(seed)
    cx, cy = W * 0.55, H * 0.58
    length = 40 + progress * 170
    n = 10
    pts = []
    angle = -0.35
    x, y = cx - length / 2, cy
    for i in range(n):
        x += (length / n) * math.cos(angle)
        y += (length / n) * math.sin(angle) + rng.uniform(-6, 6)
        angle += rng.uniform(-0.25, 0.25)
        pts.append((x, y))
    return pts


def draw_detection_frame(checkpoint: str, progress: float, confidence: float, seed: int) -> Image.Image:
    img = rock_background(seed)
    draw = ImageDraw.Draw(img)
    pts = crack_path(progress, seed)
    aperture = 1 + progress * 5

    for i in range(len(pts) - 1):
        draw.line([pts[i], pts[i + 1]], fill=(20, 16, 14), width=max(1, int(aperture)))

    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    pad = 14
    box = (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad)
    draw.rectangle(box, outline=(232, 150, 12), width=3)

    font = ImageFont.load_default()
    label = f"crack {confidence*100:.0f}%"
    draw.rectangle((box[0], box[1] - 16, box[0] + 8 * len(label) + 6, box[1]), fill=(232, 150, 12))
    draw.text((box[0] + 3, box[1] - 15), label, fill=(27, 43, 58), font=font)

    draw.text((8, H - 16), f"PitGuard demo frame - {checkpoint} (illustrative, not real CV output)", fill=(255, 255, 255), font=font)
    return img


def draw_heat_overlay(base: Image.Image, progress: float, seed: int) -> Image.Image:
    rng = np.random.default_rng(seed + 999)
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W * 0.55, H * 0.58
    spread = 30 + progress * 70
    dist2 = (xx - cx) ** 2 + (yy - cy) ** 2
    heat = np.exp(-dist2 / (2 * spread**2))
    heat += 0.05 * rng.normal(size=heat.shape)
    heat = np.clip(heat, 0, 1)
    intensity = 0.35 + 0.55 * progress  # overlay gets more intense closer to failure

    # simple blue -> yellow -> red colormap
    r = np.clip(heat * 2.2, 0, 1)
    g = np.clip(1.4 - abs(heat - 0.5) * 2.4, 0, 1)
    b = np.clip(1 - heat * 1.8, 0, 1)
    rgb = (np.stack([r, g, b], axis=-1) * 255).astype(np.uint8)
    heat_img = Image.fromarray(rgb, mode="RGB")

    dimmed = Image.eval(base.convert("L"), lambda p: int(p * 0.6)).convert("RGB")
    alpha = Image.fromarray((heat * intensity * 255).astype(np.uint8), mode="L")
    composite = Image.composite(heat_img, dimmed, alpha)

    draw = ImageDraw.Draw(composite)
    font = ImageFont.load_default()
    draw.text((8, H - 16), "Grad-CAM-style heat overlay (illustrative)", fill=(255, 255, 255), font=font)
    return composite


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out-dir", default=str(Path(__file__).resolve().parents[2] / "mobile" / "assets" / "frames"))
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    for i, (checkpoint, progress, confidence) in enumerate(CHECKPOINTS):
        seed = 1000 + i
        detection = draw_detection_frame(checkpoint, progress, confidence, seed)
        detection.save(out_dir / f"{checkpoint}.jpg", quality=82)

        heat = draw_heat_overlay(detection, progress, seed)
        heat.save(out_dir / f"{checkpoint}_heat.jpg", quality=82)

        print(f"wrote {checkpoint}.jpg + {checkpoint}_heat.jpg")

    print(f"\n{len(CHECKPOINTS) * 2} images written to {out_dir}")


if __name__ == "__main__":
    main()
