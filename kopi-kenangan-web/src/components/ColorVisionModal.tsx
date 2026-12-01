import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  MapPin,
  RotateCcw,
  ShoppingBag,
  Sun,
  Type,
  X,
} from 'lucide-react';
import type { ColorBlindMode, ColorVisionSettings, FontScale, SurfaceTone } from '../types/api';
import { COLOR_VISION_PRESETS } from '../data/kopiKenanganData';
import {
  computeColorMatrixValues,
  FONT_SCALE_MAP,
  getContrastRatio,
  isMatrixFilterActive,
  pickContrastText,
  SURFACE_PRESETS,
} from '../utils/colorAccessibility';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: ColorVisionSettings;
  onChange: (next: ColorVisionSettings) => void;
}

const MODE_OPTIONS: { id: ColorBlindMode; label: string; desc: string }[] = [
  { id: 'normal', label: 'Normal (Standar)', desc: 'Palet asli Encore Coffee' },
  { id: 'protanopia', label: 'Protanopia (Merah)', desc: 'Biru kontras tinggi & amber pengganti merah' },
  { id: 'deuteranopia', label: 'Deuteranopia (Hijau)', desc: 'Biru royal & emas pengganti merah-hijau' },
  { id: 'tritanopia', label: 'Tritanopia (Biru)', desc: 'Crimson & deep teal pengganti biru-kuning' },
  { id: 'achromatopsia', label: 'Akromatopsia (Monokrom)', desc: 'Skala abu-abu kontras tinggi & font besar' },
  { id: 'eye_comfort', label: 'Kenyamanan Mata (Warm)', desc: 'Latar krem hangat & kurangi cahaya biru' },
];

const PRIMARY_SWATCHES = ['#D42C36', '#005AB5', '#1D4ED8', '#0F766E', '#7C3AED', '#9E4731'];
const SUCCESS_SWATCHES = ['#2E7D32', '#B45309', '#92400E', '#0F766E', '#0369A1', '#374151'];
const INFO_SWATCHES = ['#0E7490', '#0284C7', '#BE123C', '#4338CA', '#0F766E', '#4B5563'];

const TEXT_SWATCHES = [
  { hex: '#1D1D1F', name: 'Arang' },
  { hex: '#000000', name: 'Hitam' },
  { hex: '#2A221E', name: 'Espresso' },
  { hex: '#1E293B', name: 'Slate' },
];

const MUTED_SWATCHES = [
  { hex: '#595D66', name: 'Abu Standar' },
  { hex: '#374151', name: 'Abu Gelap' },
  { hex: '#4D413A', name: 'Cokelat Hangat' },
  { hex: '#1D1D1F', name: 'Kontras Penuh' },
];

export const ColorVisionModal: React.FC<Props> = ({ isOpen, onClose, settings, onChange }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const selectPreset = (mode: ColorBlindMode) => {
    onChange({ ...COLOR_VISION_PRESETS[mode] });
  };

  const updateField = <K extends keyof ColorVisionSettings>(
    key: K,
    value: ColorVisionSettings[K]
  ) => {
    onChange({
      ...settings,
      mode: 'custom',
      [key]: value,
    });
  };

  const resetChannelsOnly = () => {
    onChange({
      ...settings,
      mode: 'custom',
      redChannel: 100,
      greenChannel: 100,
      blueChannel: 100,
      warmth: 0,
    });
  };

  const activeSurface = SURFACE_PRESETS[settings.surfaceTone] ?? SURFACE_PRESETS.white;
  const ctaTextHex = pickContrastText(settings.primaryAccent);
  const ctaRatio = getContrastRatio(ctaTextHex, settings.primaryAccent);
  const bodyTextRatio = getContrastRatio(settings.textColor, activeSurface.cardBg);
  const mutedRatio = getContrastRatio(
    settings.highContrast ? settings.textColor : settings.mutedTextColor,
    activeSurface.cardBg
  );
  const matrixValues = computeColorMatrixValues(settings);
  const matrixActive = isMatrixFilterActive(settings);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="color-vision-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 340 }}
            className="relative z-10 w-full md:max-w-2xl rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border"
            style={{
              backgroundColor: 'var(--kk-card-bg)',
              color: 'var(--kk-text)',
              borderColor: 'var(--kk-border)',
            }}
          >
            {/* Dedicated SVG Matrix for Live Preview Box */}
            <svg className="hidden" aria-hidden="true">
              <defs>
                <filter id="kk-rgb-preview-filter">
                  <feColorMatrix type="matrix" values={matrixValues} />
                </filter>
              </defs>
            </svg>

            {/* Header */}
            <div
              className="px-5 md:px-6 py-4 border-b flex items-center justify-between gap-3"
              style={{ borderColor: 'var(--kk-border)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  <Eye className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 id="color-vision-modal-title" className="font-bold text-base leading-snug">
                    Aksesibilitas Warna, Kanal RGB & Kenyamanan Mata
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--kk-muted)' }}>
                    Atur kanal R/G/B, ganti warna merah/hijau/biru pada ikon, tombol, badge, font, dan latar
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Tutup pengaturan aksesibilitas"
                className="p-2 rounded-full transition-colors shrink-0 hover:opacity-80"
                style={{ backgroundColor: 'var(--kk-surface)', color: 'var(--kk-text)' }}
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-5 md:p-6 space-y-6">
              {/* Real-time Live Preview */}
              <div
                className="rounded-2xl border p-4 space-y-3"
                style={{
                  borderColor: 'var(--kk-border)',
                  backgroundColor: 'var(--kk-surface)',
                }}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide">
                    Pratinjau Langsung (Ikon, Tombol, Font & Filter RGB)
                  </span>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span
                      className="px-2 py-0.5 rounded-md border"
                      style={{
                        backgroundColor: bodyTextRatio >= 4.5 ? 'var(--kk-mint-bg)' : 'var(--kk-red-soft)',
                        color: bodyTextRatio >= 4.5 ? 'var(--kk-mint-text)' : 'var(--kk-red)',
                        borderColor: bodyTextRatio >= 4.5 ? 'var(--kk-mint-text)' : 'var(--kk-red)',
                      }}
                    >
                      Font {bodyTextRatio.toFixed(1)}:1 {bodyTextRatio >= 4.5 ? 'AA' : 'Rendah'}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-md border"
                      style={{
                        backgroundColor: ctaRatio >= 4.5 ? 'var(--kk-mint-bg)' : 'var(--kk-red-soft)',
                        color: ctaRatio >= 4.5 ? 'var(--kk-mint-text)' : 'var(--kk-red)',
                        borderColor: ctaRatio >= 4.5 ? 'var(--kk-mint-text)' : 'var(--kk-red)',
                      }}
                    >
                      Tombol {ctaRatio.toFixed(1)}:1
                    </span>
                  </div>
                </div>

                {/* Filtered Preview Card */}
                <div
                  className="rounded-xl border p-4 space-y-3"
                  style={{
                    backgroundColor: activeSurface.cardBg,
                    borderColor: settings.highContrast ? settings.textColor : activeSurface.border,
                    filter: matrixActive ? 'url(#kk-rgb-preview-filter)' : undefined,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border"
                          style={{
                            backgroundColor: 'var(--kk-mint-bg)',
                            color: 'var(--kk-mint-text)',
                            borderColor: 'var(--kk-mint-text)',
                          }}
                        >
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> Baru / Sukses
                        </span>
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border"
                          style={{
                            backgroundColor: 'var(--kk-teal-soft)',
                            color: 'var(--kk-teal)',
                            borderColor: 'var(--kk-teal)',
                          }}
                        >
                          <Clock className="w-3 h-3" aria-hidden="true" /> Pickup 8 mnt
                        </span>
                      </div>
                      <h3 className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                        Kopi Aren Signature
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--kk-muted)' }}>
                        Contoh font deskripsi & ikon di atas latar {activeSurface.label.toLowerCase()}.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <MapPin className="w-4 h-4" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                      <Heart
                        className="w-4 h-4"
                        style={{ color: 'var(--kk-red)', fill: 'var(--kk-red)' }}
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--kk-border)' }}>
                    <span className="font-bold text-sm" style={{ color: 'var(--kk-red)' }}>
                      Rp18.000
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className="px-3 py-1.5 rounded-lg border text-xs font-bold"
                        style={{
                          borderColor: 'var(--kk-border)',
                          color: 'var(--kk-text)',
                          backgroundColor: activeSurface.surface,
                        }}
                      >
                        Detail
                      </span>
                      <span
                        className="px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                        style={{
                          backgroundColor: 'var(--kk-red)',
                          color: 'var(--kk-on-red)',
                        }}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" /> Pesan
                      </span>
                    </div>
                  </div>
                </div>

                {(bodyTextRatio < 4.5 || mutedRatio < 4.5) && (
                  <p className="text-xs font-semibold" style={{ color: 'var(--kk-red)' }}>
                    Catatan kontras: rasio teks dengan latar saat ini di bawah 4.5:1. Pilih warna font lebih gelap atau aktifkan Mode Kontras Tinggi agar tetap nyaman dibaca.
                  </p>
                )}
              </div>

              {/* Preset Modes */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide mb-2.5">
                  1. Mode Preset Buta Warna & Kenyamanan Mata
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MODE_OPTIONS.map((opt) => {
                    const active = settings.mode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectPreset(opt.id)}
                        className="p-3 rounded-xl border text-left transition-all flex items-start justify-between gap-2"
                        style={{
                          borderColor: active ? 'var(--kk-red)' : 'var(--kk-border)',
                          backgroundColor: active ? 'var(--kk-red-soft)' : 'var(--kk-card-bg)',
                        }}
                      >
                        <div>
                          <div className="text-xs font-bold" style={{ color: 'var(--kk-text)' }}>
                            {opt.label}
                          </div>
                          <div className="text-[11px] mt-0.5" style={{ color: 'var(--kk-muted)' }}>
                            {opt.desc}
                          </div>
                        </div>
                        {active && (
                          <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--kk-red)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RGB Channel + Warmth Customization */}
              <div
                className="p-4 rounded-2xl border space-y-3.5"
                style={{ backgroundColor: 'var(--kk-surface)', borderColor: 'var(--kk-border)' }}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide">
                    2. Penyesuaian Kanal RGB Layar & Filter Hangat
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono" style={{ color: 'var(--kk-muted)' }}>
                      R:{settings.redChannel}% G:{settings.greenChannel}% B:{settings.blueChannel}%
                    </span>
                    <button
                      type="button"
                      onClick={resetChannelsOnly}
                      className="text-[11px] font-bold px-2 py-0.5 rounded-md border"
                      style={{
                        borderColor: 'var(--kk-border)',
                        backgroundColor: 'var(--kk-card-bg)',
                        color: 'var(--kk-text)',
                      }}
                    >
                      Normal 100%
                    </button>
                  </div>
                </div>

                {[
                  {
                    label: 'Red (Kanal Merah)',
                    key: 'redChannel' as const,
                    color: '#C81E32',
                    value: settings.redChannel,
                    min: 30,
                    max: 150,
                  },
                  {
                    label: 'Green (Kanal Hijau)',
                    key: 'greenChannel' as const,
                    color: '#15803D',
                    value: settings.greenChannel,
                    min: 30,
                    max: 150,
                  },
                  {
                    label: 'Blue (Kanal Biru)',
                    key: 'blueChannel' as const,
                    color: '#1D4ED8',
                    value: settings.blueChannel,
                    min: 30,
                    max: 150,
                  },
                ].map((ch) => (
                  <div key={ch.key} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <label htmlFor={`slider-${ch.key}`} style={{ color: ch.color }}>
                        {ch.label}
                      </label>
                      <span style={{ color: 'var(--kk-text)' }}>{ch.value}%</span>
                    </div>
                    <input
                      id={`slider-${ch.key}`}
                      type="range"
                      min={ch.min}
                      max={ch.max}
                      value={ch.value}
                      onChange={(e) => updateField(ch.key, Number(e.target.value))}
                      className="w-full accent-[var(--kk-red)]"
                    />
                  </div>
                ))}

                <div className="pt-2 border-t space-y-1" style={{ borderColor: 'var(--kk-border)' }}>
                  <div className="flex justify-between text-xs font-semibold">
                    <label htmlFor="slider-warmth" className="inline-flex items-center gap-1.5">
                      <Sun className="w-3.5 h-3.5" style={{ color: 'var(--kk-caramel)' }} aria-hidden="true" />
                      Filter Hangat Anti-Silau (Kurangi Biru)
                    </label>
                    <span>{settings.warmth}%</span>
                  </div>
                  <input
                    id="slider-warmth"
                    type="range"
                    min={0}
                    max={40}
                    value={settings.warmth}
                    onChange={(e) => updateField('warmth', Number(e.target.value))}
                    className="w-full accent-[var(--kk-red)]"
                  />
                </div>
              </div>

              {/* Custom Replacement Colors for Red / Green / Blue Elements */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wide">
                  3. Pengganti Warna Elemen (Ikon, Tombol, Badge & Focus)
                </h3>

                {[
                  {
                    title: 'Pengganti Merah (Tombol Utama, Tab & Ikon Aktif, Harga Promo)',
                    desc: 'Otomatis menyesuaikan warna teks di atas tombol agar kontras tetap tinggi',
                    key: 'primaryAccent' as const,
                    value: settings.primaryAccent,
                    swatches: PRIMARY_SWATCHES,
                  },
                  {
                    title: 'Pengganti Hijau (Badge Baru, Status Sukses, Voucher & Koneksi)',
                    desc: 'Mengubah semua label sukses, stok tersedia, dan ikon centang',
                    key: 'successColor' as const,
                    value: settings.successColor,
                    swatches: SUCCESS_SWATCHES,
                  },
                  {
                    title: 'Pengganti Biru / Teal (Indikator Pickup, Info & Status Antrean)',
                    desc: 'Untuk pengguna tritanopia atau yang sensitif terhadap warna biru terang',
                    key: 'infoColor' as const,
                    value: settings.infoColor,
                    swatches: INFO_SWATCHES,
                  },
                ].map((group) => (
                  <div
                    key={group.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-xl border"
                    style={{ borderColor: 'var(--kk-border)', backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div>
                      <div className="text-xs font-bold" style={{ color: 'var(--kk-text)' }}>
                        {group.title}
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: 'var(--kk-muted)' }}>
                        {group.desc}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {group.swatches.map((hex) => {
                        const selected = group.value.toLowerCase() === hex.toLowerCase();
                        return (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateField(group.key, hex)}
                            aria-label={`Pilih warna ${hex} untuk ${group.title}`}
                            className={`w-6 h-6 rounded-full border-2 transition-transform ${
                              selected ? 'scale-110' : ''
                            }`}
                            style={{
                              backgroundColor: hex,
                              borderColor: selected ? 'var(--kk-text)' : '#FFFFFF',
                            }}
                          />
                        );
                      })}
                      <input
                        type="color"
                        value={group.value}
                        aria-label={`Pilih warna kustom untuk ${group.title}`}
                        onChange={(e) => updateField(group.key, e.target.value)}
                        className="w-7 h-7 rounded border"
                        style={{ borderColor: 'var(--kk-border)' }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Font Colors, Surface & Typography Scale */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                  4. Warna Font, Latar Kenyamanan & Ukuran Teks
                </h3>

                {/* Primary & Muted Font Color */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{ borderColor: 'var(--kk-border)', backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div className="text-xs font-bold">Font Utama & Ikon Netral</div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {TEXT_SWATCHES.map((sw) => {
                        const selected = settings.textColor.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() => updateField('textColor', sw.hex)}
                            className="px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1"
                            style={{
                              borderColor: selected ? 'var(--kk-red)' : 'var(--kk-border)',
                              backgroundColor: selected ? 'var(--kk-red-soft)' : 'var(--kk-surface)',
                              color: 'var(--kk-text)',
                            }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block"
                              style={{ backgroundColor: sw.hex }}
                            />
                            {sw.name}
                          </button>
                        );
                      })}
                      <input
                        type="color"
                        value={settings.textColor}
                        aria-label="Warna font utama kustom"
                        onChange={(e) => updateField('textColor', e.target.value)}
                        className="w-7 h-7 rounded border"
                        style={{ borderColor: 'var(--kk-border)' }}
                      />
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{ borderColor: 'var(--kk-border)', backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div className="text-xs font-bold">Font Sekunder & Deskripsi</div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {MUTED_SWATCHES.map((sw) => {
                        const selected = settings.mutedTextColor.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() => updateField('mutedTextColor', sw.hex)}
                            className="px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1"
                            style={{
                              borderColor: selected ? 'var(--kk-red)' : 'var(--kk-border)',
                              backgroundColor: selected ? 'var(--kk-red-soft)' : 'var(--kk-surface)',
                              color: 'var(--kk-text)',
                            }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block"
                              style={{ backgroundColor: sw.hex }}
                            />
                            {sw.name}
                          </button>
                        );
                      })}
                      <input
                        type="color"
                        value={settings.mutedTextColor}
                        aria-label="Warna font sekunder kustom"
                        onChange={(e) => updateField('mutedTextColor', e.target.value)}
                        className="w-7 h-7 rounded border"
                        style={{ borderColor: 'var(--kk-border)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Page Ground & Font Scale */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{ borderColor: 'var(--kk-border)', backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div className="text-xs font-bold">Latar Halaman & Kartu</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(SURFACE_PRESETS) as SurfaceTone[]).map((tone) => {
                        const preset = SURFACE_PRESETS[tone];
                        const active = settings.surfaceTone === tone;
                        return (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => updateField('surfaceTone', tone)}
                            className="p-2 rounded-lg border text-left transition-all"
                            style={{
                              borderColor: active ? 'var(--kk-red)' : 'var(--kk-border)',
                              backgroundColor: preset.bg,
                              color: '#1D1D1F',
                            }}
                          >
                            <div className="text-[11px] font-bold leading-tight">{preset.label}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{ borderColor: 'var(--kk-border)', backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div className="text-xs font-bold">Ukuran Font Global</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(FONT_SCALE_MAP) as FontScale[]).map((scale) => {
                        const active = settings.fontScale === scale;
                        return (
                          <button
                            key={scale}
                            type="button"
                            onClick={() => updateField('fontScale', scale)}
                            className="px-2 py-2 rounded-lg border text-[11px] font-bold transition-all"
                            style={{
                              borderColor: active ? 'var(--kk-red)' : 'var(--kk-border)',
                              backgroundColor: active ? 'var(--kk-red)' : 'var(--kk-surface)',
                              color: active ? 'var(--kk-on-red)' : 'var(--kk-text)',
                            }}
                          >
                            {FONT_SCALE_MAP[scale].label.split(' ')[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* High Contrast Toggle */}
              <label
                htmlFor="toggle-high-contrast"
                className="flex items-center justify-between p-3.5 rounded-xl border gap-3"
                style={{ backgroundColor: 'var(--kk-surface)', borderColor: 'var(--kk-border)' }}
              >
                <div>
                  <div className="text-xs font-bold">Mode Kontras Tinggi (WCAG AA/AAA)</div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--kk-muted)' }}>
                    Mempertegas garis batas elemen, garis bawah tautan, dan warna teks agar tidak bergantung pada hue saja
                  </div>
                </div>
                <input
                  id="toggle-high-contrast"
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => updateField('highContrast', e.target.checked)}
                  className="w-4 h-4 accent-[var(--kk-red)] shrink-0"
                />
              </label>
            </div>

            {/* Footer */}
            <div
              className="px-5 md:px-6 py-4 border-t flex items-center justify-between gap-3"
              style={{ borderColor: 'var(--kk-border)', backgroundColor: 'var(--kk-card-bg)' }}
            >
              <button
                type="button"
                onClick={() => selectPreset('normal')}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5"
                style={{
                  borderColor: 'var(--kk-border)',
                  backgroundColor: 'var(--kk-surface)',
                  color: 'var(--kk-text)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Reset Normal
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl text-xs font-bold shadow-sm transition-opacity hover:opacity-95"
                style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
              >
                Simpan & Terapkan
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
