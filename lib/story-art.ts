function hashString(value: string) {
  let hash = 5381;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index);
  }

  return hash >>> 0;
}

/**
 * Deterministic, soft cover art for a story/series. Returns CSS background values plus the
 * hue so callers can tint related UI. Colors are kept low-chroma so covers sit calmly on the
 * paper background in both themes.
 */
export function getStoryArtwork(seed: string) {
  const hash = hashString(seed);
  const hue = hash % 360;
  const shift = 24 + ((hash >> 8) % 36);
  const lightness = 0.9 - ((hash >> 16) % 6) / 100;

  return {
    hue,
    surface: `linear-gradient(145deg, oklch(${lightness} 0.045 ${hue}) 0%, oklch(${(lightness - 0.08).toFixed(3)} 0.075 ${(hue + shift) % 360}) 100%)`,
    glow: `radial-gradient(120% 80% at 0% 0%, oklch(1 0 0 / 0.55) 0%, oklch(1 0 0 / 0) 60%)`,
    ink: `oklch(0.42 0.08 ${(hue + shift) % 360})`,
  };
}
