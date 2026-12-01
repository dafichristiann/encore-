import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, RotateCcw, X, Check } from 'lucide-react';
import type { ColorBlindMode, ColorVisionSettings } from '../types/api';
import { COLOR_VISION_PRESETS } from '../data/kopiKenanganData';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: ColorVisionSettings;
  onChange: (next: ColorVisionSettings) => void;
}

const MODE_OPTIONS: { id: ColorBlindMode; label: string; desc: string }[] = [
  { id: 'normal', label: 'Normal (Standar)', desc: 'Palet asli Kopi Kenangan' },
  { id: 'protanopia', label: 'Protanopia (Merah)', desc: 'Mengganti merah dengan biru/amber kontras tinggi' },
  { id: 'deuteranopia', label: 'Deuteranopia (Hijau)', desc: 'Mengganti hijau/merah dengan biru & emas' },
  { id: 'tritanopia', label: 'Tritanopia (Biru)', desc: 'Mengganti biru/kuning dengan crimson & deep teal' },
];

const PRIMARY_SWATCHES = ['#D42C36', '#005AB5', '#1D4ED8', '#0F766E', '#7C3AED', '#C2410C'];
const SUCCESS_SWATCHES = ['#2E7D32', '#D97706', '#B45309', '#0F766E', '#0284C7', '#6D28D9'];
const INFO_SWATCHES = ['#2BB6A8', '#0284C7', '#BE123C', '#4338CA', '#0D9488'];

export const ColorVisionModal: React.FC<Props> = ({ isOpen, onClose, settings, onChange }) => {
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

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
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
            className="relative z-10 w-full md:max-w-xl bg-white rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#EAECEF] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: 'var(--kk-red)' }}
                >
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#1D1D1F]">
                    Aksesibilitas Warna & RGB (Buta Warna)
                  </h2>
                  <p className="text-xs text-[#6E7179]">
                    Sesuaikan kanal R/G/B dan ganti warna merah, hijau, atau biru sesuai kenyamanan mata
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Tutup"
                className="p-2 rounded-full hover:bg-[#F7F7F8] text-[#6E7179]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-6 space-y-6">
              {/* Preset Modes */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#1D1D1F] mb-2.5">
                  Mode Preset Buta Warna
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MODE_OPTIONS.map((opt) => {
                    const active = settings.mode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => selectPreset(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all flex items-start justify-between gap-2 ${
                          active
                            ? 'border-[var(--kk-red)] bg-[var(--kk-red-soft)]/60'
                            : 'border-[#EAECEF] hover:border-[#A67C52]'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-[#1D1D1F]">{opt.label}</div>
                          <div className="text-[11px] text-[#6E7179] mt-0.5">{opt.desc}</div>
                        </div>
                        {active && (
                          <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--kk-red)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RGB Channel Customization */}
              <div className="p-4 rounded-2xl bg-[#F7F7F8] border border-[#EAECEF] space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#1D1D1F]">
                    Kustomisasi Kanal RGB Layar (%)
                  </h3>
                  <span className="text-[11px] font-mono text-[#6E7179]">
                    R:{settings.redChannel}% G:{settings.greenChannel}% B:{settings.blueChannel}%
                  </span>
                </div>

                {[
                  { label: 'Red (Merah)', key: 'redChannel' as const, color: '#DC2626', value: settings.redChannel },
                  { label: 'Green (Hijau)', key: 'greenChannel' as const, color: '#16A34A', value: settings.greenChannel },
                  { label: 'Blue (Biru)', key: 'blueChannel' as const, color: '#2563EB', value: settings.blueChannel },
                ].map((ch) => (
                  <div key={ch.key} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span style={{ color: ch.color }}>{ch.label}</span>
                      <span>{ch.value}%</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={150}
                      value={ch.value}
                      onChange={(e) => updateField(ch.key, Number(e.target.value))}
                      className="w-full accent-[#1D1D1F] cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              {/* Custom Replacement Colors for Red / Green / Blue */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#1D1D1F]">
                  Ganti Warna Elemen UI Secara Langsung
                </h3>

                {/* Replace Red */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-[#EAECEF]">
                  <div>
                    <div className="text-xs font-bold text-[#1D1D1F]">Pengganti Merah (Tombol & Aktif)</div>
                    <div className="text-[11px] text-[#6E7179]">Untuk pengguna buta warna merah</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {PRIMARY_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => updateField('primaryAccent', hex)}
                        aria-label={`Pilih warna ${hex}`}
                        className={`w-6 h-6 rounded-full border-2 transition-transform ${
                          settings.primaryAccent.toLowerCase() === hex.toLowerCase()
                            ? 'border-[#1D1D1F] scale-110'
                            : 'border-white shadow-xs'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={settings.primaryAccent}
                      onChange={(e) => updateField('primaryAccent', e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer border border-[#EAECEF]"
                      title="Pilih warna kustom"
                    />
                  </div>
                </div>

                {/* Replace Green */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-[#EAECEF]">
                  <div>
                    <div className="text-xs font-bold text-[#1D1D1F]">Pengganti Hijau (Badge Baru & Sukses)</div>
                    <div className="text-[11px] text-[#6E7179]">Untuk pengguna buta warna hijau</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {SUCCESS_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => updateField('successColor', hex)}
                        aria-label={`Pilih warna ${hex}`}
                        className={`w-6 h-6 rounded-full border-2 transition-transform ${
                          settings.successColor.toLowerCase() === hex.toLowerCase()
                            ? 'border-[#1D1D1F] scale-110'
                            : 'border-white shadow-xs'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={settings.successColor}
                      onChange={(e) => updateField('successColor', e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer border border-[#EAECEF]"
                      title="Pilih warna kustom"
                    />
                  </div>
                </div>

                {/* Replace Blue/Teal */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-[#EAECEF]">
                  <div>
                    <div className="text-xs font-bold text-[#1D1D1F]">Pengganti Biru/Teal (Indikator Status)</div>
                    <div className="text-[11px] text-[#6E7179]">Untuk pengguna buta warna biru</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {INFO_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => updateField('infoColor', hex)}
                        aria-label={`Pilih warna ${hex}`}
                        className={`w-6 h-6 rounded-full border-2 transition-transform ${
                          settings.infoColor.toLowerCase() === hex.toLowerCase()
                            ? 'border-[#1D1D1F] scale-110'
                            : 'border-white shadow-xs'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={settings.infoColor}
                      onChange={(e) => updateField('infoColor', e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer border border-[#EAECEF]"
                      title="Pilih warna kustom"
                    />
                  </div>
                </div>
              </div>

              {/* High Contrast Toggle */}
              <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7F7F8] border border-[#EAECEF] cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-[#1D1D1F]">Mode Kontras Tinggi (WCAG)</div>
                  <div className="text-[11px] text-[#6E7179]">
                    Mempertegas garis batas (border) dan teks agar tidak mengandalkan warna saja
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => updateField('highContrast', e.target.checked)}
                  className="w-4 h-4 accent-[#1D1D1F]"
                />
              </label>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[#EAECEF] bg-white flex items-center justify-between gap-3">
              <button
                onClick={() => selectPreset('normal')}
                className="px-4 py-2.5 rounded-xl border border-[#EAECEF] text-xs font-bold text-[#1D1D1F] hover:bg-[#F7F7F8] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Normal
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm transition-colors"
                style={{ backgroundColor: 'var(--kk-red)' }}
              >
                Terapkan Pengaturan
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
