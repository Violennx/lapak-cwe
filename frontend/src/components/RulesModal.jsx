'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  X,
  ShieldCheck,
  Ban,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { prohibitedItems, safetyRules } from '../utils/dummyData';

export default function RulesModal({
  isOpen,
  onClose,
  onConfirm,
  isSellFlow = false,
}) {
  const [activeTab, setActiveTab] = useState('rules'); // 'rules' | 'prohibited'
  const [isAgreed, setIsAgreed] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setIsAgreed(false);
    onClose();
  };

  const handleProceed = () => {
    if (!isAgreed) return;
    setIsAgreed(false);
    if (onConfirm) {
      onConfirm();
    } else {
      onClose();
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white text-gray-900 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-200/80 my-auto animate-fade-up"
      >
        {/* Header Peringatan */}
        <div className="relative overflow-hidden bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/15 blur-xl" />

          <div className="relative flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" strokeWidth={2.3} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold leading-snug tracking-tight">
                {isSellFlow
                  ? 'Peringatan Sebelum Upload Produk'
                  : 'Pemberitahuan & Aturan Lapak CWE'}
              </h2>
              <p className="text-xs text-orange-50/95 mt-0.5 leading-snug">
                {isSellFlow
                  ? 'Pastikan produkmu tidak melanggar aturan sebelum ditayangkan.'
                  : 'Baca panduan keamanan transaksi & daftar barang terlarang.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="relative p-1.5 -mr-1 -mt-1 rounded-xl text-white/85 hover:text-white hover:bg-white/15 transition cursor-pointer shrink-0"
            aria-label="Tutup pemberitahuan"
          >
            <X className="w-5 h-5" strokeWidth={2.2} />
          </button>
        </div>

        {/* Tab Navigasi */}
        <div className="flex border-b border-gray-200 bg-gray-50/80 px-5 gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('rules')}
            className={`relative py-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'rules'
                ? 'text-orange-600'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" strokeWidth={2.2} />
            <span>Aturan Transaksi Aman</span>
            {activeTab === 'rules' && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('prohibited')}
            className={`relative py-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'prohibited'
                ? 'text-red-600'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Ban className="w-4 h-4" strokeWidth={2.2} />
            <span>Barang Terlarang Dijual</span>
            {activeTab === 'prohibited' && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-red-600" />
            )}
          </button>
        </div>

        {/* Isi Konten */}
        <div className="p-5 max-h-[340px] overflow-y-auto space-y-3">
          {activeTab === 'rules' && (
            <>
              <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5 leading-relaxed">
                <Info
                  className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                  strokeWidth={2.2}
                />
                <p>
                  <b>Penting:</b> Demi mencegah penipuan di lingkungan kampus,{' '}
                  <b>
                    jangan memberikan nomor rekening, kode OTP, atau data pribadi ke sembarang orang
                  </b>
                  .
                </p>
              </div>

              {safetyRules.map((rule, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-gray-50/90 border border-gray-200/70"
                >
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-[13px] font-bold text-gray-900">
                      {rule.title}
                    </h4>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      {rule.desc}
                    </p>
                  </div>
                </div>
              ))}
            </>
          )}

          {activeTab === 'prohibited' && (
            <>
              <div className="bg-red-50 border border-red-200/90 rounded-2xl p-3.5 text-xs text-red-800 flex items-start gap-2.5 leading-relaxed">
                <Ban
                  className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                  strokeWidth={2.2}
                />
                <p>
                  Akun yang menayangkan barang terlarang di bawah ini akan otomatis diblokir oleh pengurus Lapak CWE.
                </p>
              </div>

              {prohibitedItems.map((item, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-red-50/40 border border-red-100"
                >
                  <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                    <X className="w-3.5 h-3.5" strokeWidth={2.6} />
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-[13px] font-bold text-gray-900">
                      {item.title}
                    </h4>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Footer Persetujuan */}
        <div className="p-4 sm:p-5 bg-gray-50 border-t border-gray-200/80 space-y-3">
          <label className="flex items-start gap-2.5 text-xs text-gray-700 cursor-pointer select-none leading-relaxed">
            <input
              type="checkbox"
              checked={isAgreed}
              onChange={(e) => setIsAgreed(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-orange-600 rounded cursor-pointer shrink-0"
            />
            <span>
              Saya menjamin barang yang diunggah bukan termasuk{' '}
              <b>barang terlarang</b> dan setuju mematuhi{' '}
              <b>aturan keamanan Lapak CWE</b>.
            </span>
          </label>

          <button
            type="button"
            onClick={handleProceed}
            disabled={!isAgreed}
            className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition ${
              isAgreed
                ? 'bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white shadow-sm shadow-orange-500/25 active:scale-[0.98] cursor-pointer'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {isAgreed && <CheckCircle2 className="w-4 h-4" strokeWidth={2.4} />}
            <span>
              {isSellFlow
                ? 'Saya Mengerti & Lanjut Upload Produk'
                : 'Saya Mengerti & Lanjutkan'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
