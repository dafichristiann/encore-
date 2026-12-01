import type { ColorVisionSettings, FontScale, SurfaceTone } from '../types/api';

export const SURFACE_PRESETS: Record<
  SurfaceTone,
  { label: string; desc: string; bg: string; cardBg: string; surface: string; border: string }
> = {
  white: {
    label: 'Putih Bersih',
    desc: 'Latar standar terang',
    bg: '#FFFFFF',
    cardBg: '#FFFFFF',
    surface: '#F7F7F8',
    border: '#EAECEF',
  },
  warm_cream: {
    label: 'Krem Hangat',
    desc: 'Mengurangi silau putih',
    bg: '#FAF5EE',
    cardBg: '#FFFDF9',
    surface: '#F3ECE2',
    border: '#E5DCCF',
  },
  soft_gray: {
    label: 'Abu Lembut',
    desc: 'Kontras teduh di layar',
    bg: '#F3F4F6',
    cardBg: '#FAFAFB',
    surface: '#E6E8EC',
    border: '#D7DCE3',
  },
};

export const FONT_SCALE_MAP: Record<FontScale, { label: string; rootPercent: string }> = {
  normal: { label: 'Standar (100%)', rootPercent: '100%' },
  large: { label: 'Besar (110%)', rootPercent: '110%' },
  xlarge: { label: 'Ekstra (120%)', rootPercent: '120%' },
};

export const DEFAULT_COLOR_VISION: ColorVisionSettings = {
  mode: 'normal',
  redChannel: 100,
  greenChannel: 100,
  blueChannel: 100,
  warmth: 0,
  primaryAccent: '#D42C36',
  successColor: '#2E7D32',
  infoColor: '#0E7490',
  textColor: '#1D1D1F',
  mutedTextColor: '#595D66',
  surfaceTone: 'white',
  fontScale: 'normal',
  highContrast: false,
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return [29, 29, 31];
  }
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((c) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Picks black or white text to guarantee maximum contrast on custom color buttons. */
export function pickContrastText(bgHex: string): string {
  const onWhite = getContrastRatio('#FFFFFF', bgHex);
  const onDark = getContrastRatio('#111827', bgHex);
  return onWhite >= onDark ? '#FFFFFF' : '#111827';
}

export function hexToSoftBg(hex: string, alpha = 0.12): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function darkenHex(hex: string, factor = 0.82): string {
  const [r, g, b] = parseHexRgb(hex);
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n * factor)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Merges potentially partial stored settings with defaults. */
export function normalizeColorVisionSettings(
  raw: Partial<ColorVisionSettings> | null | undefined
): ColorVisionSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_COLOR_VISION };
  return {
    ...DEFAULT_COLOR_VISION,
    ...raw,
    redChannel: clampNum(raw.redChannel, 30, 150, DEFAULT_COLOR_VISION.redChannel),
    greenChannel: clampNum(raw.greenChannel, 30, 150, DEFAULT_COLOR_VISION.greenChannel),
    blueChannel: clampNum(raw.blueChannel, 30, 150, DEFAULT_COLOR_VISION.blueChannel),
    warmth: clampNum(raw.warmth, 0, 40, DEFAULT_COLOR_VISION.warmth),
    surfaceTone: raw.surfaceTone && raw.surfaceTone in SURFACE_PRESETS ? raw.surfaceTone : 'white',
    fontScale: raw.fontScale && raw.fontScale in FONT_SCALE_MAP ? raw.fontScale : 'normal',
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function computeCssVars(settings: ColorVisionSettings): Record<string, string> {
  const surface = SURFACE_PRESETS[settings.surfaceTone] ?? SURFACE_PRESETS.white;
  const mutedColor = settings.highContrast ? settings.textColor : settings.mutedTextColor;
  const borderColor = settings.highContrast ? settings.textColor : surface.border;

  return {
    '--kk-red': settings.primaryAccent,
    '--kk-red-dark': darkenHex(settings.primaryAccent),
    '--kk-red-soft': hexToSoftBg(settings.primaryAccent, 0.13),
    '--kk-on-red': pickContrastText(settings.primaryAccent),
    '--kk-mint-text': settings.successColor,
    '--kk-mint-bg': hexToSoftBg(settings.successColor, 0.13),
    '--kk-on-mint': pickContrastText(settings.successColor),
    '--kk-teal': settings.infoColor,
    '--kk-teal-soft': hexToSoftBg(settings.infoColor, 0.13),
    '--kk-on-teal': pickContrastText(settings.infoColor),
    '--kk-text': settings.textColor,
    '--kk-muted': mutedColor,
    '--kk-icon': settings.textColor,
    '--kk-bg': surface.bg,
    '--kk-card-bg': surface.cardBg,
    '--kk-surface': surface.surface,
    '--kk-border': borderColor,
  };
}

/** Builds a 4x5 SVG feColorMatrix string applying RGB channel gain, blue-light warmth, and monochrome mode. */
export function computeColorMatrixValues(settings: ColorVisionSettings): string {
  const warmRatio = settings.warmth / 100;
  const rGain = (settings.redChannel / 100) * (1 + warmRatio * 0.12);
  const gGain = (settings.greenChannel / 100) * (1 - warmRatio * 0.08);
  const bGain = (settings.blueChannel / 100) * (1 - warmRatio * 0.9);

  if (settings.mode === 'achromatopsia') {
    const r = (0.2126 * rGain).toFixed(4);
    const g = (0.7152 * gGain).toFixed(4);
    const b = (0.0722 * bGain).toFixed(4);
    return `${r} ${g} ${b} 0 0  ${r} ${g} ${b} 0 0  ${r} ${g} ${b} 0 0  0 0 0 1 0`;
  }

  return `${rGain.toFixed(3)} 0 0 0 0  0 ${gGain.toFixed(3)} 0 0 0  0 0 ${bGain.toFixed(3)} 0 0  0 0 0 1 0`;
}

export function isMatrixFilterActive(settings: ColorVisionSettings): boolean {
  return (
    settings.mode === 'achromatopsia' ||
    settings.redChannel !== 100 ||
    settings.greenChannel !== 100 ||
    settings.blueChannel !== 100 ||
    settings.warmth > 0
  );
}
