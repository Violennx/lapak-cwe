'use client';

import { useState, useEffect } from 'react';

export default function ProductStatsModal({ isOpen, onClose, product }) {
  const [range, setRange] = useState('7d');
  const [activeMetric, setActiveMetric] = useState('impressions'); // 'impressions' | 'clicks'
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showMeaning, setShowMeaning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    impressions: 0,
    clicks: 0,
    chats: 0,
    chartData: [],
    updatedAt: '',
  });

  // Buat daftar pilihan tanggal 7 hari terakhir untuk dropdown
  const recentDates = Array.from({ length: 6 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (idx + 1));
    return {
      value: d.toISOString().split('T')[0],
      label: d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
    };
  });

  const rangeOptions = [
    { value: '7d', label: '7 hari terakhir', title: 'Statistik 7-Hari' },
    { value: '30d', label: '30 hari terakhir', title: 'Statistik 30-Hari' },
    { value: 'today', label: 'Hari ini', title: 'Statistik Hari Ini' },
    ...recentDates.map((d) => ({
      value: d.value,
      label: d.label,
      title: `Statistik ${d.label}`,
    })),
  ];

  const currentRangeObj =
    rangeOptions.find((opt) => opt.value === range) || rangeOptions[0];

  useEffect(() => {
    if (!isOpen || !product?.id) return;

    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/analytics?id_barang=${product.id}&range=${encodeURIComponent(range)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (res.ok) {
          setStats({
            impressions: data.impressions ?? 0,
            clicks: data.clicks ?? 0,
            chats: data.clicks ?? 0,
            chats: data.chats ?? 0,
            chartData: Array.isArray(data.chartData) ? data.chartData : [],
            updatedAt: data.updatedAt || '',
          });
        }
      } catch (err) {
        console.error('Gagal mengambil statistik:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [isOpen, product?.id, range]);

  if (!isOpen || !product) return null;

  const maxChartValue = Math.max(
    1,
    ...stats.chartData.map((d) =>
      activeMetric === 'impressions' ? d.impressions : d.clicks
    )
  );

  const ctrRate =
    stats.impressions > 0
      ? ((stats.clicks / stats.impressions) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
      {/* Header Top Bar */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-gray-100 text-gray-800 cursor-pointer"
            aria-label="Kembali"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-lg font-extrabold text-gray-900">Rincian Iklan</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-4 pb-16 space-y-6">
        {/* Ringkasan Produk */}
        <div className="flex items-center gap-3.5 pb-4 border-b border-gray-100">
          <img
            src={product.image}
            alt={product.name}
            className="w-14 h-14 rounded-lg object-cover bg-gray-100 shrink-0 border border-gray-200"
          />
          <div className="min-w-0">
            <p className="text-base font-bold text-gray-900 truncate">{product.name}</p>
            <p className="text-sm text-gray-600 mt-0.5">
              Rp {Number(product.price || 0).toLocaleString('id-ID')}
            </p>
          </div>
        </div>

        {/* Judul Rentang Waktu & Timestamp */}
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">
            {currentRangeObj.title}
          </h2>
          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-gray-400 text-[10px] font-bold">
              i
            </span>
            <span>
              Terakhir dimutakhirkan {stats.updatedAt || 'baru saja'}
            </span>
          </p>
        </div>

        {/* 3 Metrik Utama: Impresi > Klik > Obrolan */}
        <div className="grid grid-cols-5 items-center text-center py-2">
          <div className="col-span-1 flex flex-col items-center">
            <svg className="w-5 h-5 text-gray-600 mb-1.5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span className="text-2xl font-extrabold text-gray-900">
              {loading ? '...' : stats.impressions}
            </span>
            <span className="text-xs text-gray-500 mt-1">Impresi</span>
          </div>

          <div className="col-span-1 text-gray-300 font-bold text-lg">&rsaquo;</div>

          <div className="col-span-1 flex flex-col items-center">
            <svg className="w-5 h-5 text-gray-600 mb-1.5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
            </svg>
            <span className="text-2xl font-extrabold text-gray-900">
              {loading ? '...' : stats.clicks}
            </span>
            <span className="text-xs text-gray-500 mt-1">Klik</span>
          </div>

          <div className="col-span-1 text-gray-300 font-bold text-lg">&rsaquo;</div>

          <div className="col-span-1 flex flex-col items-center">
            <svg className="w-5 h-5 text-gray-600 mb-1.5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span className="text-2xl font-extrabold text-gray-900">
              {loading ? '...' : stats.chats}
            </span>
            <span className="text-xs text-gray-500 mt-1">Obrolan</span>
          </div>
        </div>

        {/* Tombol Apa artinya ini? */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => setShowMeaning((prev) => !prev)}
            className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Apa artinya ini?</span>
            <span className="text-[10px]">{showMeaning ? '▲' : '▼'}</span>
          </button>

          {showMeaning && (
            <div className="mt-3 p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-left text-xs text-gray-600 space-y-1.5">
              <p><b>Impresi:</b> Jumlah kali iklan barangmu tampil di beranda mahasiswa lain.</p>
              <p><b>Klik:</b> Jumlah kali mahasiswa membuka halaman detail iklan ini (Rasio Klik / CTR: <b>{ctrRate}%</b>).</p>
              <p><b>Obrolan:</b> Jumlah calon pembeli yang memulai chat negosiasi untuk barang ini.</p>
            </div>
          )}
        </div>

        {/* Status Performa Iklan */}
        <div className="py-3.5 border-y border-gray-200 text-sm text-gray-700">
          {stats.clicks > 0
            ? `Iklan Anda menarik perhatian dengan rasio klik ${ctrRate}%! Pertahankan respons chat yang cepat.`
            : 'Iklan Anda sudah aktif tayang di Lapak CWE, ikuti saran di bawah untuk meningkatkan klik pembeli!'}
        </div>

        {/* Filter Pill Impresi / Klik & Dropdown Rentang Waktu */}
        <div className="flex items-center justify-between gap-2 relative">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveMetric('impressions')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                activeMetric === 'impressions'
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Impresi
            </button>
            <button
              type="button"
              onClick={() => setActiveMetric('clicks')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                activeMetric === 'clicks'
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Klik
            </button>
          </div>

          {/* Dropdown Rentang Hari */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="text-xs font-bold text-teal-700 flex items-center gap-1 py-1.5 px-2 rounded-lg hover:bg-teal-50 cursor-pointer"
            >
              <span>{currentRangeObj.label}</span>
              <span className="text-[10px]">▼</span>
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white border border-gray-200 rounded-xl shadow-xl py-1.5 z-30 max-h-72 overflow-y-auto">
                {rangeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setRange(opt.value);
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-xs hover:bg-gray-50 cursor-pointer ${
                      range === opt.value
                        ? 'font-bold text-teal-700 bg-teal-50/60'
                        : 'text-gray-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Grafik Batang Harian */}
        <div className="pt-2">
          <div className="flex items-end gap-2 h-44 border-l border-gray-200 pl-3 pt-4 relative">
            <span className="absolute -left-1 top-2 text-[10px] text-gray-400">
              {maxChartValue}
            </span>
            <span className="absolute -left-1 bottom-6 text-[10px] text-gray-400">
              0
            </span>

            <div className="flex-1 h-full flex items-end justify-between gap-1.5 overflow-x-auto pb-1">
              {stats.chartData.map((bar) => {
                const val =
                  activeMetric === 'impressions' ? bar.impressions : bar.clicks;
                const heightPercent = Math.max(
                  4,
                  Math.round((val / maxChartValue) * 100)
                );

                return (
                  <div
                    key={bar.date}
                    className="flex-1 min-w-[26px] h-full flex flex-col items-center justify-end group"
                    title={`${bar.fullLabel}: ${val} ${
                      activeMetric === 'impressions' ? 'Impresi' : 'Klik'
                    }`}
                  >
                    <span className="text-[10px] font-bold text-gray-600 mb-1">
                      {val > 0 ? val : ''}
                    </span>
                    <div
                      style={{ height: `${val === 0 ? 3 : heightPercent}%` }}
                      className={`w-full max-w-[28px] rounded-t transition-all duration-300 ${
                        val > 0 ? 'bg-teal-600' : 'bg-blue-400/50'
                      }`}
                    />
                    <span className="text-[10px] text-gray-500 mt-1.5 text-center leading-tight whitespace-nowrap">
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bagian Saran Perbaikan */}
        <div className="pt-4 border-t border-gray-200 space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
            SARAN PERBAIKAN
          </h3>

          <div className="flex items-start gap-3.5 pb-3.5 border-b border-gray-100">
            <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-700 shrink-0 text-base">
              🖼️
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">
                Gunakan cover foto yang lebih jelas
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                Foto pencahayaan terang meningkatkan rasio klik mahasiswa hingga 2x lipat
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-700 shrink-0 text-base font-serif font-bold">
              T
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">
                Tulis detail kondisi & lokasi COD kampus
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                Cantumkan kelengkapan barang dan titik temu (kantin/parkiran) agar cepat deal
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}