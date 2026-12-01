import type { ColorVisionSettings, FontScale, SurfaceTone, ThemeMode } from '../types/api';

export const SURFACE_PRESETS: Record<
  SurfaceTone,
  {
    label: string;
    desc: string;
    theme: ThemeMode;
    bg: string;
    cardBg: string;
    surface: string;
    border: string;
  }
> = {
  white: {
    label: 'Putih Bersih',
    desc: 'Latar terang standar',
    theme: 'light',
    bg: '#FFFFFF',
    cardBg: '#FFFFFF',
    surface: '#F7F7F8',
    border: '#EAECEF',
  },
  warm_cream: {
    label: 'Krem Hangat',
    desc: 'Mengurangi silau putih',
    theme: 'light',
    bg: '#FAF5EE',
    cardBg: '#FFFDF9',
    surface: '#F3ECE2',
    border: '#E5DCCF',
  },
  soft_gray: {
    label: 'Abu Lembut',
    desc: 'Kontras teduh siang hari',
    theme: 'light',
    bg: '#F3F4F6',
    cardBg: '#FAFAFB',
    surface: '#E6E8EC',
    border: '#D7DCE3',
  },
  dark_espresso: {
    label: 'Espresso Gelap',
    desc: 'Mode malam hangat kopi',
    theme: 'dark',
    bg: '#14110F',
    cardBg: '#1D1815',
    surface: '#28211C',
    border: '#3E332C',
  },
  dark_charcoal: {
    label: 'Arang Malam',
    desc: 'Mode malam netral kontras',
    theme: 'dark',
    bg: '#111317',
    cardBg: '#1A1D23',
    surface: '#252932',
    border: '#383F4D',
  },
};

export const FONT_SCALE_MAP: Record<FontScale, { label: string; rootPercent: string }> = {
  normal: { label: 'Standar (100%)', rootPercent: '100%' },
  large: { label: 'Besar (110%)', rootPercent: '110%' },
  xlarge: { label: 'Ekstra (120%)', rootPercent: '120%' },
};

export const DEFAULT_COLOR_VISION: ColorVisionSettings = {
  mode: 'normal',
  themeMode: 'light',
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

const LIGHT_TO_DARK_ACCENTS: Record<string, string> = {
  '#d42c36': '#F05A63',
  '#9e4731': '#E58A6E',
  '#c81e32': '#FB7185',
  '#005ab5': '#60A5FA',
  '#1d4ed8': '#60A5FA',
  '#0f766e': '#2DD4BF',
  '#7c3aed': '#A78BFA',
  '#1f2937': '#E5E7EB',
  '#2e7d32': '#4ADE80',
  '#2b6947': '#4ADE80',
  '#b45309': '#FBBF24',
  '#92400e': '#FBBF24',
  '#0e7490': '#38BDF8',
  '#0e667a': '#38BDF8',
  '#0369a1': '#38BDF8',
  '#be123c': '#FDA4AF',
  '#374151': '#D1D5DB',
  '#4b5563': '#9CA3AF',
};

const DARK_TO_LIGHT_ACCENTS: Record<string, string> = {
  '#f05a63': '#D42C36',
  '#e58a6e': '#9E4731',
  '#fb7185': '#C81E32',
  '#60a5fa': '#005AB5',
  '#2dd4bf': '#0F766E',
  '#a78bfa': '#7C3AED',
  '#e5e7eb': '#1F2937',
  '#4ade80': '#2E7D32',
  '#fbbf24': '#B45309',
  '#38bdf8': '#0E7490',
  '#fda4af': '#BE123C',
  '#d1d5db': '#374151',
  '#9ca3af': '#4B5563',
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

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

/** Merges potentially partial stored settings with defaults. */
export function normalizeColorVisionSettings(
  raw: Partial<ColorVisionSettings> | null | undefined
): ColorVisionSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_COLOR_VISION };
  const surfaceTone: SurfaceTone =
    raw.surfaceTone && raw.surfaceTone in SURFACE_PRESETS ? raw.surfaceTone : 'white';
  const inferredTheme = SURFACE_PRESETS[surfaceTone].theme;
  return {
    ...DEFAULT_COLOR_VISION,
    ...raw,
    themeMode: raw.themeMode === 'dark' || raw.themeMode === 'light' ? raw.themeMode : inferredTheme,
    redChannel: clampNum(raw.redChannel, 30, 150, DEFAULT_COLOR_VISION.redChannel),
    greenChannel: clampNum(raw.greenChannel, 30, 150, DEFAULT_COLOR_VISION.greenChannel),
    blueChannel: clampNum(raw.blueChannel, 30, 150, DEFAULT_COLOR_VISION.blueChannel),
    warmth: clampNum(raw.warmth, 0, 40, DEFAULT_COLOR_VISION.warmth),
    surfaceTone,
    fontScale: raw.fontScale && raw.fontScale in FONT_SCALE_MAP ? raw.fontScale : 'normal',
  };
}

/** Switches smoothly between Light Mode and Dark Mode while preserving contrast and accessibility choices. */
export function switchThemeMode(
  current: ColorVisionSettings,
  targetTheme: ThemeMode
): ColorVisionSettings {
  if (targetTheme === current.themeMode && SURFACE_PRESETS[current.surfaceTone].theme === targetTheme) {
    return current;
  }

  const mapAccent = (hex: string, table: Record<string, string>) =>
    table[hex.toLowerCase()] ?? hex;

  if (targetTheme === 'dark') {
    const nextSurface: SurfaceTone =
      SURFACE_PRESETS[current.surfaceTone].theme === 'dark' ? current.surfaceTone : 'dark_espresso';
    const currentTextLum = getRelativeLuminance(current.textColor);
    const currentMutedLum = getRelativeLuminance(current.mutedTextColor);
    return {
      ...current,
      themeMode: 'dark',
      mode: current.mode === 'normal' ? 'dark_mode' : current.mode,
      surfaceTone: nextSurface,
      textColor: currentTextLum < 0.35 ? '#F7F3EE' : current.textColor,
      mutedTextColor: currentMutedLum < 0.35 ? '#C4BAB0' : current.mutedTextColor,
      primaryAccent: mapAccent(current.primaryAccent, LIGHT_TO_DARK_ACCENTS),
      successColor: mapAccent(current.successColor, LIGHT_TO_DARK_ACCENTS),
      infoColor: mapAccent(current.infoColor, LIGHT_TO_DARK_ACCENTS),
    };
  }

  const nextSurface: SurfaceTone =
    SURFACE_PRESETS[current.surfaceTone].theme === 'light' ? current.surfaceTone : 'white';
  const currentTextLum = getRelativeLuminance(current.textColor);
  const currentMutedLum = getRelativeLuminance(current.mutedTextColor);
  return {
    ...current,
    themeMode: 'light',
    mode: current.mode === 'dark_mode' ? 'normal' : current.mode,
    surfaceTone: nextSurface,
    textColor: currentTextLum > 0.45 ? '#1D1D1F' : current.textColor,
    mutedTextColor: currentMutedLum > 0.45 ? '#595D66' : current.mutedTextColor,
    primaryAccent: mapAccent(current.primaryAccent, DARK_TO_LIGHT_ACCENTS),
    successColor: mapAccent(current.successColor, DARK_TO_LIGHT_ACCENTS),
    infoColor: mapAccent(current.infoColor, DARK_TO_LIGHT_ACCENTS),
  };
}

export function computeCssVars(settings: ColorVisionSettings): Record<string, string> {
  const surface = SURFACE_PRESETS[settings.surfaceTone] ?? SURFACE_PRESETS.white;
  const isDark = surface.theme === 'dark' || settings.themeMode === 'dark';
  const softAlpha = isDark ? 0.22 : 0.13;
  const mutedColor = settings.highContrast ? settings.textColor : settings.mutedTextColor;
  const borderColor = settings.highContrast
    ? isDark
      ? '#FAF5EE'
      : '#1D1D1F'
    : surface.border;

  return {
    '--kk-red': settings.primaryAccent,
    '--kk-red-dark': darkenHex(settings.primaryAccent),
    '--kk-red-soft': hexToSoftBg(settings.primaryAccent, softAlpha),
    '--kk-on-red': pickContrastText(settings.primaryAccent),
    '--kk-mint-text': settings.successColor,
    '--kk-mint-bg': hexToSoftBg(settings.successColor, softAlpha),
    '--kk-on-mint': pickContrastText(settings.successColor),
    '--kk-teal': settings.infoColor,
    '--kk-teal-soft': hexToSoftBg(settings.infoColor, softAlpha),
    '--kk-on-teal': pickContrastText(settings.infoColor),
    '--kk-text': settings.textColor,
    '--kk-muted': mutedColor,
    '--kk-icon': settings.textColor,
    '--kk-bg': surface.bg,
    '--kk-card-bg': surface.cardBg,
    '--kk-surface': surface.surface,
    '--kk-border': borderColor,
    '--encore-wordmark': isDark ? '#FAF5EE' : '#2A221E',
    '--encore-tagline': isDark ? '#E89B82' : '#B85D43',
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
