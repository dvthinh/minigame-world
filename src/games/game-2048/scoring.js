/**
 * Visual styling, high-contrast color palettes, and milestone helpers for 2048.
 */

export const TARGET_TILE = 2048;

export const TILE_STYLES = {
  2: { bg: '#1e293b', light: '#334155', text: '#e2e8f0', glow: null },
  4: { bg: '#273654', light: '#3b4f7a', text: '#f8fafc', glow: null },
  8: { bg: '#ea580c', light: '#fb923c', text: '#ffffff', glow: 'rgba(249, 115, 22, 0.35)' },
  16: { bg: '#e11d48', light: '#fb7185', text: '#ffffff', glow: 'rgba(244, 63, 94, 0.4)' },
  32: { bg: '#c026d3', light: '#e879f9', text: '#ffffff', glow: 'rgba(217, 70, 239, 0.4)' },
  64: { bg: '#7c3aed', light: '#a78bfa', text: '#ffffff', glow: 'rgba(139, 92, 246, 0.45)' },
  128: { bg: '#4f46e5', light: '#818cf8', text: '#ffffff', glow: 'rgba(99, 102, 241, 0.5)' },
  256: { bg: '#0284c7', light: '#38bdf8', text: '#ffffff', glow: 'rgba(14, 165, 233, 0.5)' },
  512: { bg: '#0d9488', light: '#2dd4bf', text: '#ffffff', glow: 'rgba(20, 184, 166, 0.55)' },
  1024: { bg: '#059669', light: '#34d399', text: '#ffffff', glow: 'rgba(16, 185, 129, 0.55)' },
  2048: { bg: '#d97706', light: '#fde047', text: '#090d1a', glow: 'rgba(250, 204, 21, 0.72)' },
};

export function getTileStyle(value) {
  if (TILE_STYLES[value]) return TILE_STYLES[value];
  // Super tiles (4096, 8192+)
  return {
    bg: '#06b6d4',
    light: '#a5f3fc',
    text: '#090d1a',
    glow: 'rgba(34, 211, 238, 0.8)',
  };
}

export function getTileFontSize(value) {
  const digits = String(value).length;
  if (digits <= 2) return 38;
  if (digits === 3) return 32;
  if (digits === 4) return 26;
  return 21;
}

export function getMergeComboIntensity(merges) {
  if (!merges || merges.length === 0) return 0;
  const maxVal = merges.reduce((m, item) => Math.max(m, item.value), 0);
  const tier = Math.max(1, Math.min(5, Math.floor(Math.log2(maxVal) / 2)));
  return Math.max(tier, merges.length);
}
