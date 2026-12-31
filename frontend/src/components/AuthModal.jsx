'use client';

import { useState, useEffect } from 'react';
import {
  ShoppingBag,
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Calendar,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
} from 'lucide-react';
import { supabase } from '@/utils/supabaseClient';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  const [step, setStep] = useState('login');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [registeredUser, setRegisteredUser] = useState({
    name: '',
    email: '',
  });

  // State Form Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // State Form Daftar Akun
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    city: '',
    gender: 'Laki-laki',
    birthDate: '',
  });

  // State Verifikasi Email & OTP (dikelola server & dikirim ke Gmail)
  const [otpInput, setOtpInput] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isOpen) {
      setStatusMessage({ type: '', text: '' });
      setLoading(false);
      setGoogleLoading(false);
      setStep('login');
      setOtpInput('');
      setShowLoginPassword(false);
      setShowRegPassword(false);
    }
  }, [isOpen]);

  // Reset tombol Google saat user kembali dari halaman pilih akun Google (bfcache)
  useEffect(() => {
    const resetGoogleState = () => {
      setGoogleLoading(false);
      setStatusMessage((prev) =>
        prev.text === 'Mengarahkan ke halaman pilih akun Google...'
          ? { type: '', text: '' }
          : prev
      );
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        resetGoogleState();
      }
    };

    window.addEventListener('pageshow', resetGoogleState);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pageshow', resetGoogleState);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);


  if (!isOpen) return null;

  // 1. Proses Login Biasa ke TiDB Cloud (Admin dikecualikan dari Gmail & OTP)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;

    setLoading(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          email: loginEmail.trim().toLowerCase(),
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.code === 'USE_GOOGLE_LOGIN') {
          setStatusMessage({
            type: 'warning',
            text:
              data.error ||
              'Email ini pernah login menggunakan Sign in with Google. Silakan masuk lewat tombol Google di bawah.',
          });
          return;
        }

        if (data.code === 'NEED_VERIFICATION') {
          setRegisteredUser({
            name: '',
            email: data.email || loginEmail.trim().toLowerCase(),
          });
          setOtpInput('');
          setStatusMessage({
            type: 'info',
            text:
              data.error ||
              'Akun belum diverifikasi. Silakan masukkan kode OTP dari email kamu.',
          });
          setStep('verify');
          return;
        }

        setStatusMessage({ type: 'error', text: data.error || 'Gagal login.' });
        return;
      }

      onLoginSuccess(data.user);
      onClose();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Terjadi kesalahan jaringan: ' + err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  // 2. Proses Sign in with Google Asli via Supabase OAuth
  const handleGoogleLogin = async () => {
    if (loading || googleLoading) return;
    setGoogleLoading(true);
    setStatusMessage({
      type: 'info',
      text: 'Mengarahkan ke halaman pilih akun Google...',
    });

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        setStatusMessage({
          type: 'error',
          text: 'Gagal memulai login Google: ' + error.message,
        });
        setGoogleLoading(false);
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          'Gagal memulai login Google: ' +
          (err?.message || 'Terjadi kesalahan jaringan'),
      });
      setGoogleLoading(false);
    }
  };

  // 3. Proses Buat Akun -> Simpan status menunggu_verifikasi & kirim OTP asli ke Gmail
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = regForm.email.trim().toLowerCase();

    if (!/^[^\s@]+@gmail\.com$/i.test(normalizedEmail)) {
      setStatusMessage({
        type: 'error',
        text: 'Pendaftaran akun baru wajib menggunakan email Google (@gmail.com).',
      });
      return;
    }

    if (regForm.password.length < 6) {
      setStatusMessage({
        type: 'error',
        text: 'Password minimal 6 karakter.',
      });
      return;
    }

    setLoading(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          ...regForm,
          name: regForm.name.trim(),
          email: normalizedEmail,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.code === 'NEED_VERIFICATION') {
          setRegisteredUser({
            name: regForm.name.trim(),
            email: data.email || normalizedEmail,
          });
          setOtpInput('');
          setStatusMessage({ type: 'info', text: data.error });
          setStep('verify');
          return;
        }

        if (data.code === 'GOOGLE_ACCOUNT_EXISTS') {
          setStatusMessage({ type: 'warning', text: data.error });
          return;
        }

        setStatusMessage({
          type: 'error',
          text: data.error || 'Gagal mendaftar.',
        });
        return;
      }

      setRegisteredUser({
        name: regForm.name.trim(),
        email: data.email || normalizedEmail,
      });
      setOtpInput('');
      setResendCooldown(60);
      setStatusMessage({
        type: 'success',
        text:
          data.message ||
          `Kode OTP telah dikirim ke ${normalizedEmail}. Cek Kotak Masuk atau folder Spam.`,
      });
      setStep('verify');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Gagal terhubung ke server: ' + err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  // 4. Kirim Ulang Kode OTP lewat Server & Gmail SMTP
  const handleSendOtp = async () => {
    if (!registeredUser.email || loading || resendCooldown > 0) return;

    setLoading(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resend_otp',
          email: registeredUser.email,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.retryAfter) {
          setResendCooldown(Number(data.retryAfter));
        }
        setStatusMessage({
          type: data.code === 'USE_GOOGLE_LOGIN' ? 'warning' : 'error',
          text: data.error || 'Gagal mengirim ulang kode OTP.',
        });
        return;
      }

      setOtpInput('');
      setResendCooldown(Number(data.retryAfter || 60));
      setStatusMessage({
        type: 'info',
        text:
          data.message ||
          `Kode OTP baru telah dikirim ke ${registeredUser.email}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Gagal terhubung ke server: ' + err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  // 5. Verifikasi OTP ke Server -> Aktifkan Akun -> Kembali ke Login
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const code = otpInput.trim();
    if (!/^\d{6}$/.test(code)) {
      setStatusMessage({
        type: 'error',
        text: 'Masukkan 6 digit angka kode OTP dari email kamu.',
      });
      return;
    }

    setLoading(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_otp',
          email: registeredUser.email,
          otp: code,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: data.error || 'Kode OTP tidak sesuai atau sudah kedaluwarsa.',
        });
        return;
      }

      setLoginEmail(registeredUser.email);
      setLoginPassword('');
      setOtpInput('');
      setResendCooldown(0);
      setStatusMessage({
        type: 'success',
        text:
          data.message ||
          'Email berhasil diverifikasi! Silakan login ulang menggunakan akun Anda.',
      });
      setStep('login');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Gagal terhubung ke server: ' + err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const StatusIcon =
    statusMessage.type === 'error'
      ? AlertCircle
      : statusMessage.type === 'warning'
      ? AlertTriangle
      : statusMessage.type === 'success'
      ? CheckCircle2
      : Info;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-200/80 my-auto animate-fade-up"
      >
        {/* Pita Gradien Atas */}
        <div className="h-1.5 bg-gradient-to-r from-red-600 via-orange-500 to-amber-500" />

        <div className="p-5 sm:p-6">
          {/* Header Modal */}
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 via-orange-500 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-orange-500/25 shrink-0">
                <ShoppingBag className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold text-gray-900 tracking-tight leading-tight">
                  {step === 'login' && 'Login'}
                  {step === 'register' && 'Daftar Akun'}
                  {step === 'verify' && 'Verifikasi Email'}
                </h2>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5 truncate">
                  Lapak{' '}
                  <span className="font-bold text-orange-600">CWE</span> · Marketplace Kampus
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 -mr-1 -mt-1 rounded-xl text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" strokeWidth={2.2} />
            </button>
          </div>

          {/* Notifikasi Status */}
          {statusMessage.text && (
            <div
              className={`mb-4 p-3 rounded-xl text-xs leading-relaxed border flex items-start gap-2.5 ${
                statusMessage.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : statusMessage.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-orange-50 border-orange-200 text-orange-800'
              }`}
            >
              <StatusIcon className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.2} />
              <span className="min-w-0 break-words">{statusMessage.text}</span>
            </div>
          )}

          {/* ==================== TAMPILAN 1: LOGIN ==================== */}
          {step === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={2}
                  />
                  <input
                    type="email"
                    required
                    placeholder="nama@gmail.com atau akun admin"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={2}
                  />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    placeholder="Masukkan password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={
                      showLoginPassword ? 'Sembunyikan password' : 'Lihat password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer transition"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" strokeWidth={2} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={2} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-gray-500">Belum punya akun mahasiswa?</span>
                <button
                  type="button"
                  onClick={() => {
                    setStatusMessage({ type: '', text: '' });
                    setGoogleLoading(false);
                    setStep('register');
                  }}
                  className="inline-flex items-center gap-1 text-orange-600 hover:text-red-600 font-bold hover:underline cursor-pointer transition"
                >
                  Daftar akun
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm shadow-orange-500/25 transition active:scale-[0.98] cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.5} />}
                <span>{loading ? 'Memproses...' : 'Masuk ke Beranda'}</span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-gray-200" />
                <span className="flex-shrink mx-3 text-[11px] font-medium text-gray-400">
                  atau
                </span>
                <div className="flex-grow border-t border-gray-200" />
              </div>

              {/* Tombol Sign in with Google */}
              <button
                type="button"
                disabled={loading || googleLoading}
                onClick={handleGoogleLogin}
                className="w-full bg-white border border-gray-300 hover:bg-gray-50 hover:border-gray-400 disabled:opacity-60 text-gray-800 font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2.5 transition active:scale-[0.98] cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-orange-500 shrink-0" strokeWidth={2.5} />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 21.1 7.4 24 12 24z"
                  />
                  </svg>
                )}
                <span>
                  {googleLoading ? 'Mengarahkan ke Google...' : 'Sign in with Google'}
                </span>
              </button>
            </form>
          )}

          {/* ==================== TAMPILAN 2: DAFTAR AKUN ==================== */}
          {step === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={2}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Fidia Neysiamesi"
                    value={regForm.name}
                    onChange={(e) =>
                      setRegForm({ ...regForm, name: e.target.value })
                    }
                    className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Email Google (@gmail.com)
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={2}
                    />
                    <input
                      type="email"
                      required
                      placeholder="nama@gmail.com"
                      value={regForm.email}
                      onChange={(e) =>
                        setRegForm({ ...regForm, email: e.target.value })
                      }
                      className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={2}
                    />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="Minimal 6 karakter"
                      value={regForm.password}
                      onChange={(e) =>
                        setRegForm({ ...regForm, password: e.target.value })
                      }
                      className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl pl-8 pr-8 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((prev) => !prev)}
                      aria-label={
                        showRegPassword
                          ? 'Sembunyikan password'
                          : 'Lihat password'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 rounded cursor-pointer transition"
                    >
                      {showRegPassword ? (
                        <EyeOff className="w-3.5 h-3.5" strokeWidth={2} />
                      ) : (
                        <Eye className="w-3.5 h-3.5" strokeWidth={2} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-gray-500 -mt-1">
                Wajib menggunakan akun Gmail aktif — kode OTP 6 digit akan dikirim ke email tersebut.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    No. HP / WhatsApp
                  </label>
                  <div className="relative">
                    <Phone
                      className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={2}
                    />
                    <input
                      type="tel"
                      required
                      placeholder="08xxxxxxxxxx"
                      value={regForm.phone}
                      onChange={(e) =>
                        setRegForm({ ...regForm, phone: e.target.value })
                      }
                      className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Lokasi / Kota
                  </label>
                  <div className="relative">
                    <MapPin
                      className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={2}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Bekasi / Tambun"
                      value={regForm.city}
                      onChange={(e) =>
                        setRegForm({ ...regForm, city: e.target.value })
                      }
                      className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={regForm.gender}
                    onChange={(e) =>
                      setRegForm({ ...regForm, gender: e.target.value })
                    }
                    className="w-full bg-white text-gray-900 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Tanggal Ultah
                  </label>
                  <div className="relative">
                    <Calendar
                      className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={2}
                    />
                    <input
                      type="date"
                      required
                      value={regForm.birthDate}
                      onChange={(e) =>
                        setRegForm({ ...regForm, birthDate: e.target.value })
                      }
                      className="w-full bg-white text-gray-900 border border-gray-300 rounded-xl pl-8 pr-2.5 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm shadow-orange-500/25 mt-2 transition active:scale-[0.98] cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.5} />}
                <span>{loading ? 'Mengirim OTP ke Email...' : 'Buat Akun'}</span>
              </button>

              <p className="text-center text-xs text-gray-500 pt-1">
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setStatusMessage({ type: '', text: '' });
                    setGoogleLoading(false);
                    setStep('login');
                  }}
                  className="text-orange-600 hover:text-red-600 font-bold hover:underline cursor-pointer transition"
                >
                  Kembali ke Login
                </button>
              </p>
            </form>
          )}

          {/* ==================== TAMPILAN 3: VERIFIKASI EMAIL ==================== */}
          {step === 'verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="bg-orange-50/70 p-3.5 rounded-2xl border border-orange-200/80 text-xs text-gray-700 leading-relaxed flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-white border border-orange-200 text-orange-600 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" strokeWidth={2.2} />
                </div>
                <p>
                  Masukkan 6 digit kode verifikasi yang telah dikirim ke email{' '}
                  <span className="font-bold text-gray-900 break-all">
                    {registeredUser.email}
                  </span>
                  . Periksa juga folder <strong>Spam</strong> jika belum masuk ke Kotak Masuk. Kode berlaku 10 menit.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-gray-700">
                    Kode OTP
                  </label>
                  <button
                    type="button"
                    disabled={loading || resendCooldown > 0}
                    onClick={handleSendOtp}
                    className="text-xs text-orange-600 hover:text-red-600 font-bold hover:underline disabled:text-gray-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed transition"
                  >
                    {resendCooldown > 0
                      ? `Kirim ulang (${resendCooldown}d)`
                      : 'Kirim ulang kode OTP'}
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={otpInput}
                  onChange={(e) =>
                    setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className="w-full bg-white text-gray-900 placeholder:text-gray-300 border border-gray-300 rounded-xl px-4 py-3 text-center tracking-[0.45em] font-extrabold text-lg focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otpInput.length !== 6}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm shadow-orange-500/25 transition active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.5} />}
                <span>
                  {loading ? 'Memverifikasi...' : 'Verifikasi & Login Ulang'}
                </span>
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStatusMessage({ type: '', text: '' });
                    setGoogleLoading(false);
                    setStep('login');
                  }}
                  className="inline-flex items-center gap-1 text-xs text-orange-600 hover:text-red-600 font-bold hover:underline cursor-pointer transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.4} />
                  Kembali ke Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
