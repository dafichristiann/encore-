import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  MapPin,
  Ticket,
  KeyRound,
  Mail,
  Lock,
  Moon,
  Sun,
  User,
  Phone,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import type { Store, ThemeMode, UserProfile, Voucher } from '../types/api';
import { EncoreBadgeLogo, EncoreHorizontalLogo } from './EncoreLogo';

export type AuthMode = 'login' | 'register' | 'forgot';
type InternalStep = 'login' | 'register' | 'forgot' | 'reset' | 'success';

interface Props {
  initialMode: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  onBack: () => void;
  backLabel?: string;
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onOpenColorVision: () => void;
  themeMode?: ThemeMode;
  onToggleTheme?: () => void;
  selectedStore: Store;
  vouchers: Voucher[];
  isBackendOnline: boolean;
}

export const AuthPage: React.FC<Props> = ({
  initialMode,
  onModeChange,
  onBack,
  backLabel = 'Kembali ke Menu',
  onAuthSuccess,
  onOpenColorVision,
  themeMode = 'light',
  onToggleTheme,
  selectedStore,
  vouchers,
  isBackendOnline,
}) => {
  const [step, setStep] = useState<InternalStep>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devResetCode, setDevResetCode] = useState('');
  const [recoveredAccount, setRecoveredAccount] = useState<{
    name: string;
    email: string;
    maskedEmail: string;
  } | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setStep(initialMode);
    setError('');
  }, [initialMode]);

  const switchMode = (next: AuthMode) => {
    setStep(next);
    setError('');
    onModeChange?.(next);
  };

  const fillDemoAccount = () => {
    setIdentifier('dafi@encorecoffee.id');
    setPassword('kopi1234');
    setError('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.userLogin(identifier.trim(), password);
      onAuthSuccess(res.token, res.user);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk. Periksa kembali email/nomor HP dan password Anda.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password harus terdiri dari minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password belum cocok. Periksa kembali kedua kolom password.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.userRegister(name.trim(), email.trim(), phone.trim(), password);
      onAuthSuccess(res.token, res.user);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Pendaftaran belum berhasil. Pastikan email belum pernah terdaftar.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.userForgotPassword(identifier.trim());
      setDevResetCode(res.reset_code || '');
      setRecoveredAccount({
        name: res.account_name || '',
        email: res.email || identifier.trim(),
        maskedEmail: res.masked_email || identifier.trim(),
      });
      setStep('reset');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Akun dengan email atau nomor HP tersebut tidak ditemukan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Password baru harus terdiri dari minimal 6 karakter.');
      return;
    }
    setLoading(true);
    try {
      const targetIdent = recoveredAccount?.email || identifier.trim();
      const res = await apiClient.userResetPassword(targetIdent, resetCode.trim(), newPassword);
      setSuccessMsg(res.message || 'Password berhasil diperbarui.');
      setStep('success');
      if (res.token && res.user) {
        setTimeout(() => onAuthSuccess(res.token!, res.user!), 900);
      } else if (res.token) {
        const me = await apiClient.userMe(res.token);
        setTimeout(() => onAuthSuccess(res.token!, me.user), 900);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Kode OTP tidak sesuai atau sudah kedaluwarsa. Minta kode baru.'
      );
    } finally {
      setLoading(false);
    }
  };

  const editorialHeadline =
    step === 'register'
      ? 'Nikmati setiap tegukan, simpan pesanan favoritmu.'
      : step === 'forgot' || step === 'reset'
        ? 'Pulihkan akses akunmu dan lanjutkan pesanan.'
        : 'Racikan kopi favoritmu, siap diseduh tanpa antre.';

  const activeVouchers = vouchers.filter((v) => v.is_active !== false).slice(0, 2);

  const inputCls =
    'w-full h-12 pl-11 pr-4 rounded-xl border border-[var(--kk-border)] bg-[var(--kk-card-bg)] text-[15px] text-[var(--kk-text)] placeholder:text-[var(--kk-muted)] focus:outline-none focus:border-[var(--kk-red)] focus:ring-2 focus:ring-[var(--kk-red)]/15 transition-colors';

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--kk-bg)', color: 'var(--kk-text)' }}>
      {/* Dedicated Top Bar */}
      <header
        className="sticky top-0 z-30 border-b border-[var(--kk-border)]"
        style={{ backgroundColor: 'var(--kk-card-bg)' }}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-[72px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 md:gap-5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-semibold transition-colors shrink-0"
              style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backLabel}</span>
            </button>
            <span className="sm:hidden">
              <EncoreBadgeLogo size={32} />
            </span>
            <span className="hidden sm:block">
              <EncoreHorizontalLogo height={36} />
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--kk-border)] text-xs"
              style={{ backgroundColor: 'var(--kk-surface)' }}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kk-red)' }} />
              <span className="font-semibold" style={{ color: 'var(--kk-text)' }}>
                {selectedStore.name}
              </span>
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: isBackendOnline ? 'var(--kk-mint-text)' : '#B45309' }}
                title={isBackendOnline ? 'Terhubung ke PostgreSQL' : 'Mode Offline'}
              />
            </div>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={themeMode === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Malam'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-semibold transition-colors"
                style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
              >
                {themeMode === 'dark' ? (
                  <Sun className="w-4 h-4" style={{ color: 'var(--kk-red)' }} />
                ) : (
                  <Moon className="w-4 h-4" style={{ color: 'var(--kk-red)' }} />
                )}
                <span className="hidden sm:inline">{themeMode === 'dark' ? 'Terang' : 'Malam'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenColorVision}
              aria-label="Pengaturan Buta Warna & RGB"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-semibold transition-colors"
              style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
            >
              <Eye className="w-4 h-4" style={{ color: 'var(--kk-red)' }} />
              <span className="hidden sm:inline">Buta Warna</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Auth Canvas */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Visual & Coffee Story Panel */}
        <section
          aria-label="Informasi Encore Coffee Ruko Fünf"
          className="lg:col-span-5 relative bg-[#1F130D] text-white overflow-hidden flex flex-col justify-end min-h-[210px] sm:min-h-[250px] lg:min-h-[calc(100vh-72px)]"
        >
          <img
            src="/assets/images/auth-hero-coffee.jpg"
            alt="Es Encore Aren Signature di meja bar kayu"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(25,15,10,0.28) 0%, rgba(25,15,10,0.48) 45%, rgba(25,15,10,0.94) 85%, #190F0A 100%)',
            }}
          />

          <div className="relative z-10 p-6 sm:p-8 lg:p-10 xl:p-12 space-y-5">
            <div className="space-y-2.5 max-w-md">
              <h2 className="text-xl sm:text-2xl lg:text-[30px] font-bold leading-[1.2] tracking-[-0.02em] text-white">
                {editorialHeadline}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[#E7D8C9]">
                Pesan langsung untuk Dine In atau Pickup di {selectedStore.name} dan bayar praktis
                memakai QRIS tanpa biaya tambahan.
              </p>
            </div>

            {/* Live Store & Voucher Connection (hidden on very compact mobile to keep form immediately reachable) */}
            <div className="hidden sm:block pt-4 border-t border-white/15 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#E7D8C9]">
                <span className="font-semibold text-white">{selectedStore.name}</span>
                <span>{selectedStore.open_status}</span>
              </div>

              {activeVouchers.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
                  {activeVouchers.map((v) => (
                    <div
                      key={v.id}
                      className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 flex items-start gap-2.5"
                    >
                      <Ticket className="w-4 h-4 text-[#F3C98B] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{v.code}</div>
                        <div className="text-[11px] text-[#E7D8C9] truncate">{v.title}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <section
          className="lg:col-span-7 flex flex-col justify-center px-5 py-8 sm:px-10 md:px-14 lg:px-16 xl:px-20"
          style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
        >
          <div className="w-full max-w-[440px] mx-auto">
            {/* Mode Switcher Tabs for Login & Register */}
            {(step === 'login' || step === 'register') && (
              <div
                role="tablist"
                aria-label="Pilih mode autentikasi"
                className="flex border-b border-[var(--kk-border)] mb-7"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={step === 'login'}
                  onClick={() => switchMode('login')}
                  className="flex-1 pb-3.5 text-sm font-bold border-b-2 transition-colors"
                  style={{
                    borderColor: step === 'login' ? 'var(--kk-red)' : 'transparent',
                    color: step === 'login' ? 'var(--kk-text)' : 'var(--kk-muted)',
                  }}
                >
                  Masuk ke Akun
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={step === 'register'}
                  onClick={() => switchMode('register')}
                  className="flex-1 pb-3.5 text-sm font-bold border-b-2 transition-colors"
                  style={{
                    borderColor: step === 'register' ? 'var(--kk-red)' : 'transparent',
                    color: step === 'register' ? 'var(--kk-text)' : 'var(--kk-muted)',
                  }}
                >
                  Daftar Akun Baru
                </button>
              </div>
            )}

            {/* Back link for Forgot / Reset steps */}
            {(step === 'forgot' || step === 'reset') && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold mb-6 transition-colors text-[var(--kk-muted)] hover:text-[var(--kk-text)]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali ke Masuk ke Akun
              </button>
            )}

            {/* Page Heading (no eyebrow/kicker) */}
            {step !== 'success' && (
              <div className="mb-6">
                <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.18] text-[var(--kk-text)]">
                  {step === 'login' && 'Masuk ke Akun'}
                  {step === 'register' && 'Daftar Akun Baru'}
                  {step === 'forgot' && 'Lupa Akun atau Password'}
                  {step === 'reset' && 'Atur Ulang Password'}
                </h1>
                <p className="text-sm text-[var(--kk-muted)] mt-1.5 leading-relaxed">
                  {step === 'login' && `Encore Coffee · ${selectedStore.name}`}
                  {step === 'register' && `Encore Coffee · ${selectedStore.name}`}
                  {step === 'forgot' &&
                    'Masukkan email atau nomor HP yang terdaftar untuk menemukan akun dan kode OTP.'}
                  {step === 'reset' &&
                    'Masukkan kode OTP 6 digit dan tentukan password baru untuk akun Anda.'}
                </p>
              </div>
            )}

            {/* Error Alert */}
            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5"
                style={{
                  backgroundColor: 'var(--kk-red-soft)',
                  borderColor: 'var(--kk-red)',
                  color: 'var(--kk-red)',
                }}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* ── LOGIN ── */}
            {step === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="auth-login-ident" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                    Email atau Nomor HP
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                    <input
                      id="auth-login-ident"
                      type="text"
                      autoComplete="username"
                      placeholder="contoh@email.com atau 0812xxxx"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-login-pwd" className="text-[13px] font-semibold text-[var(--kk-text)]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--kk-red)' }}
                    >
                      Lupa akun atau password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                    <input
                      id="auth-login-pwd"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Masukkan password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className={inputCls + ' pr-11'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((p) => !p)}
                      aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--kk-muted)] hover:text-[var(--kk-text)] p-1"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-bold text-sm hover:opacity-95 transition-opacity disabled:opacity-60 mt-2"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  {loading ? 'Memproses...' : 'Masuk sekarang'}
                </button>

                <div className="pt-4 border-t border-[var(--kk-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--kk-muted)]">
                  <span>
                    Baru di Encore Coffee?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-bold hover:underline"
                      style={{ color: 'var(--kk-red)' }}
                    >
                      Daftar Akun Baru
                    </button>
                  </span>
                  <button
                    type="button"
                    onClick={fillDemoAccount}
                    className="font-semibold text-[var(--kk-text)] underline underline-offset-4 hover:opacity-75 text-left sm:text-right"
                  >
                    Isi akun demo
                  </button>
                </div>
              </form>
            )}

            {/* ── REGISTER ── */}
            {step === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label htmlFor="auth-reg-name" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                    Nama lengkap
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                    <input
                      id="auth-reg-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Nama untuk pesanan di outlet"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="auth-reg-email" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                      Email aktif
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                      <input
                        id="auth-reg-email"
                        type="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-reg-phone" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                      Nomor HP
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                      <input
                        id="auth-reg-phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="0812xxxxxxxx"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-reg-pwd" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                    <input
                      id="auth-reg-pwd"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimal 6 karakter"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className={inputCls + ' pr-11'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((p) => !p)}
                      aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--kk-muted)] hover:text-[var(--kk-text)] p-1"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-reg-confirm" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                    Ulangi password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                    <input
                      id="auth-reg-confirm"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Ketik ulang password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className={inputCls}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-bold text-sm hover:opacity-95 transition-opacity disabled:opacity-60 mt-2"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  {loading ? 'Mendaftarkan akun...' : 'Daftar dan masuk'}
                </button>

                <p className="pt-4 border-t border-[var(--kk-border)] text-center text-xs text-[var(--kk-muted)]">
                  Sudah terdaftar di Encore Coffee?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold hover:underline"
                    style={{ color: 'var(--kk-red)' }}
                  >
                    Masuk ke Akun
                  </button>
                </p>
              </form>
            )}

            {/* ── FORGOT ACCOUNT / PASSWORD ── */}
            {step === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[var(--kk-surface)] border border-[var(--kk-border)] text-xs text-[var(--kk-text)] flex items-start gap-2.5 leading-relaxed">
                  <KeyRound className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--kk-red)' }} />
                  <span>
                    Lupa email login Anda? Gunakan nomor HP yang terdaftar saat mendaftar untuk
                    menampilkan kembali email akun dan membuat password baru.
                  </span>
                </div>

                <div>
                  <label htmlFor="auth-forgot-ident" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                    Email atau Nomor HP terdaftar
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                    <input
                      id="auth-forgot-ident"
                      type="text"
                      placeholder="contoh@email.com atau 0812xxxx"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                      className={inputCls}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-bold text-sm hover:opacity-95 transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  {loading ? 'Mencari akun...' : 'Cari akun saya'}
                </button>
              </form>
            )}

            {/* ── RESET PASSWORD ── */}
            {step === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                {recoveredAccount && (
                  <div
                    className="p-3.5 rounded-xl border text-xs space-y-0.5"
                    style={{
                      backgroundColor: 'var(--kk-mint-bg)',
                      borderColor: 'var(--kk-mint-text)',
                      color: 'var(--kk-mint-text)',
                    }}
                  >
                    <div className="font-bold">Akun ditemukan: {recoveredAccount.name}</div>
                    <div>
                      Email terdaftar:{' '}
                      <span className="font-semibold underline underline-offset-2">
                        {recoveredAccount.email}
                      </span>
                    </div>
                  </div>
                )}

                {devResetCode && (
                  <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B] text-xs text-[#92400E] flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold">Kode OTP Pemulihan (Demo)</div>
                      <div className="text-[11px] text-[#B45309] mt-0.5">
                        Berlaku 15 menit. Klik kode untuk mengisi otomatis.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResetCode(devResetCode)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#F59E0B] font-mono text-sm font-bold text-[#78350F] hover:bg-[#FEF3C7] shrink-0"
                    >
                      {devResetCode}
                    </button>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-reset-code" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                    Kode OTP 6 digit
                  </label>
                  <input
                    id="auth-reset-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="000000"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    required
                    className="w-full h-12 px-4 rounded-xl border border-[var(--kk-border)] bg-[var(--kk-card-bg)] font-mono text-lg tracking-[0.3em] text-center text-[var(--kk-text)] focus:outline-none focus:border-[var(--kk-red)] focus:ring-2 focus:ring-[var(--kk-red)]/15"
                  />
                </div>

                <div>
                  <label htmlFor="auth-reset-pwd" className="block text-[13px] font-semibold text-[var(--kk-text)] mb-1.5">
                    Password baru
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kk-muted)]" />
                    <input
                      id="auth-reset-pwd"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimal 6 karakter"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className={inputCls + ' pr-11'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((p) => !p)}
                      aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--kk-muted)] hover:text-[var(--kk-text)] p-1"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-bold text-sm hover:opacity-95 transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  {loading ? 'Menyimpan password...' : 'Simpan password baru'}
                </button>
              </form>
            )}

            {/* ── SUCCESS ── */}
            {step === 'success' && (
              <div className="py-6 space-y-4">
                <div
                  className="w-12 h-12 rounded-2xl border flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--kk-mint-bg)',
                    borderColor: 'var(--kk-mint-text)',
                  }}
                >
                  <CheckCircle2 className="w-6 h-6" style={{ color: 'var(--kk-mint-text)' }} />
                </div>
                <div>
                  <h1 className="text-2xl font-bold" style={{ color: 'var(--kk-text)' }}>
                    Akun berhasil dipulihkan
                  </h1>
                  <p className="text-sm mt-1" style={{ color: 'var(--kk-muted)' }}>
                    {successMsg}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onBack}
                  className="px-6 h-11 rounded-xl text-sm font-bold"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  Lanjutkan ke halaman Saya
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
