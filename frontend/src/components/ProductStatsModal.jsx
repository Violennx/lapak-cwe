'use client';

import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Info,
  Eye,
  MousePointerClick,
  MessageCircle,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Type,
  TrendingUp,
  BarChart3,
  Calendar,
} from 'lucide-react';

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
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return {
      value: `${y}-${m}-${day}`,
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
    <div className="fixed inset-0 z-50 bg-gray-50 overflow-y-auto">
      {/* Header Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="p-2 -ml-2 rounded-xl hover:bg-orange-50 text-gray-800 hover:text-orange-600 transition active:scale-95 cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-gray-900 tracking-tight truncate">
              Rincian Iklan
            </h1>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-orange-700 text-[11px] font-bold shrink-0">
            <BarChart3 className="w-3.5 h-3.5" strokeWidth={2.2} />
            CTR {ctrRate}%
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 pb-16 space-y-5 animate-fade-up">
        {/* Ringkasan Produk */}
        <section className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
                    {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(product.image || '')) ? (
            <video
              src={product.image}
              className="w-16 h-16 rounded-xl object-cover bg-gray-100 shrink-0 border border-gray-200"
              muted
              playsInline
            />
          ) : (
            <img
              src={product.image}
              alt={product.name}
              className="w-16 h-16 rounded-xl object-cover bg-gray-100 shrink-0 border border-gray-200"
            />
          )}

          <div className="min-w-0 flex-1">
            <p className="text-sm sm:text-base font-bold text-gray-900 truncate">
              {product.name}
            </p>
            <p className="text-sm font-extrabold text-orange-600 mt-0.5">
              Rp {Number(product.price || 0).toLocaleString('id-ID')}
            </p>
          </div>
        </section>

        {/* Kartu Statistik & Grafik Utama */}
        <section className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-5">
          {/* Judul Rentang Waktu & Timestamp */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
                {currentRangeObj.title}
              </h2>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-gray-400 shrink-0" strokeWidth={2.2} />
                <span>
                  Terakhir dimutakhirkan {stats.updatedAt || 'baru saja'}
                </span>
              </p>
            </div>
          </div>

          {/* 3 Metrik Utama: Impresi > Klik > Obrolan */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-3">
            <div className="flex-1 min-w-0 bg-gray-50/90 border border-gray-200/70 rounded-2xl py-3.5 px-2 text-center flex flex-col items-center">
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center mb-1.5">
                <Eye className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <span className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-none">
                {loading ? '...' : stats.impressions}
              </span>
              <span className="text-[11px] font-semibold text-gray-500 mt-1.5">
                Impresi
              </span>
            </div>

            <ChevronRight
              className="w-4 h-4 text-gray-300 shrink-0"
              strokeWidth={2.5}
            />

            <div className="flex-1 min-w-0 bg-gray-50/90 border border-gray-200/70 rounded-2xl py-3.5 px-2 text-center flex flex-col items-center">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-1.5">
                <MousePointerClick className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <span className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-none">
                {loading ? '...' : stats.clicks}
              </span>
              <span className="text-[11px] font-semibold text-gray-500 mt-1.5">
                Klik
              </span>
            </div>

            <ChevronRight
              className="w-4 h-4 text-gray-300 shrink-0"
              strokeWidth={2.5}
            />

            <div className="flex-1 min-w-0 bg-gray-50/90 border border-gray-200/70 rounded-2xl py-3.5 px-2 text-center flex flex-col items-center">
              <div className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mb-1.5">
                <MessageCircle className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <span className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-none">
                {loading ? '...' : stats.chats}
              </span>
              <span className="text-[11px] font-semibold text-gray-500 mt-1.5">
                Obrolan
              </span>
            </div>
          </div>

          {/* Toggle Penjelasan Metrik */}
          <div className="text-center">
            <button
              type="button"
              onClick={() => setShowMeaning((prev) => !prev)}
              className="text-xs font-bold text-orange-600 hover:text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer transition"
            >
              <span>Apa artinya ini?</span>
              {showMeaning ? (
                <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.4} />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.4} />
              )}
            </button>

            {showMeaning && (
              <div className="mt-3 p-3.5 rounded-2xl bg-orange-50/60 border border-orange-200/80 text-left text-xs text-gray-700 space-y-1.5 leading-relaxed">
                <p>
                  <b className="text-gray-900">Impresi:</b> Jumlah kali iklan barangmu tampil di beranda mahasiswa lain.
                </p>
                <p>
                  <b className="text-gray-900">Klik:</b> Jumlah kali mahasiswa membuka halaman detail iklan ini (Rasio Klik / CTR:{' '}
                  <b className="text-orange-700">{ctrRate}%</b>).
                </p>
                <p>
                  <b className="text-gray-900">Obrolan:</b> Jumlah calon pembeli yang memulai chat negosiasi untuk barang ini.
                </p>
              </div>
            )}
          </div>

          {/* Status Performa Iklan */}
          <div
            className={`rounded-2xl p-3.5 text-xs sm:text-sm border flex items-start gap-2.5 leading-relaxed ${
              stats.clicks > 0
                ? 'bg-orange-50/70 border-orange-200/80 text-orange-950'
                : 'bg-gray-50 border-gray-200/80 text-gray-700'
            }`}
          >
            <TrendingUp
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                stats.clicks > 0 ? 'text-orange-600' : 'text-gray-400'
              }`}
              strokeWidth={2.3}
            />
            <p>
              {stats.clicks > 0
                ? `Iklan Anda menarik perhatian dengan rasio klik ${ctrRate}%! Pertahankan respons chat yang cepat.`
                : 'Iklan Anda sudah aktif tayang di Lapak CWE, ikuti saran di bawah untuk meningkatkan klik pembeli!'}
            </p>
          </div>

          {/* Filter Pill Impresi / Klik & Dropdown Rentang Waktu */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-full">
              <button
                type="button"
                onClick={() => setActiveMetric('impressions')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  activeMetric === 'impressions'
                    ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Impresi
              </button>
              <button
                type="button"
                onClick={() => setActiveMetric('clicks')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  activeMetric === 'clicks'
                    ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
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
                className="text-xs font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 inline-flex items-center gap-1.5 py-1.5 px-3 rounded-full transition cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span>{currentRangeObj.label}</span>
                <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.4} />
              </button>

              {isDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setIsDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-44 bg-white border border-gray-200 rounded-2xl shadow-xl py-1.5 z-30 max-h-72 overflow-y-auto">
                    {rangeOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setRange(opt.value);
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-xs transition cursor-pointer ${
                          range === opt.value
                            ? 'font-bold text-orange-700 bg-orange-50'
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Grafik Batang Harian */}
          <div className="pt-2">
            {stats.chartData.length === 0 ? (
              <div className="h-44 rounded-2xl border border-dashed border-gray-200 flex items-center justify-center text-xs text-gray-400">
                {loading
                  ? 'Memuat data grafik...'
                  : 'Belum ada aktivitas pada rentang waktu ini.'}
              </div>
            ) : (
              <div className="flex items-stretch gap-2 h-48 pt-4">
                {/* Label Sumbu Y */}
                <div className="flex flex-col justify-between pb-6 text-[10px] font-semibold text-gray-400 shrink-0 min-w-[20px] text-right">
                  <span>{maxChartValue}</span>
                  <span>0</span>
                </div>

                {/* Area Batang */}
                <div className="flex-1 flex items-end justify-between gap-2 overflow-x-auto no-scrollbar border-l border-b border-gray-200 pl-3 pb-1">
                  {stats.chartData.map((bar) => {
                    const val =
                      activeMetric === 'impressions'
                        ? bar.impressions
                        : bar.clicks;
                    const heightPercent = Math.max(
                      6,
                      Math.round((val / maxChartValue) * 100)
                    );

                    return (
                      <div
                        key={bar.date}
                        className="flex-1 min-w-[28px] h-full flex flex-col items-center justify-end group"
                        title={`${bar.fullLabel}: ${val} ${
                          activeMetric === 'impressions' ? 'Impresi' : 'Klik'
                        }`}
                      >
                        <span className="text-[10px] font-bold text-gray-700 mb-1">
                          {val > 0 ? val : ''}
                        </span>
                        <div className="w-full max-w-[30px] flex-1 flex items-end">
                          <div
                            style={{ height: `${val === 0 ? 4 : heightPercent}%` }}
                            className={`w-full rounded-t-lg transition-all duration-300 ${
                              val > 0
                                ? 'bg-gradient-to-t from-red-600 to-orange-400 group-hover:from-red-700 group-hover:to-orange-500'
                                : 'bg-gray-200'
                            }`}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-gray-500 mt-2 text-center leading-tight whitespace-nowrap">
                          {bar.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Bagian Saran Perbaikan */}
        <section className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
            Saran Perbaikan
          </h3>

          <div className="flex items-start gap-3.5 pb-4 border-b border-gray-100">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200/70 flex items-center justify-center text-orange-600 shrink-0">
              <ImageIcon className="w-5 h-5" strokeWidth={2.1} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">
                Gunakan cover foto yang lebih jelas
              </p>
              <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                Foto pencahayaan terang meningkatkan rasio klik mahasiswa hingga 2x lipat.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-600 shrink-0">
              <Type className="w-5 h-5" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">
                Tulis detail kondisi & lokasi COD kampus
              </p>
              <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                Cantumkan kelengkapan barang dan titik temu (kantin/parkiran) agar cepat deal.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
