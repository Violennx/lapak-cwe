'use client';

import { useState, useEffect } from 'react';

export default function CsChatWidget({ currentUser, onReviewsChanged, onShowToast }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'cs',
      text: 'Halo! Ada kendala transaksi COD, produk, atau akun di Lapak CWE?',
      time: 'Sekarang',
    },
  ]);
  const [draft, setDraft] = useState('');
  const [reviewReports, setReviewReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const fetchReviewReports = async () => {
    try {
      setIsLoadingReports(true);
      const res = await fetch('/api/reviews?mode=reports', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reports)) {
        setReviewReports(data.reports);
      }
    } catch (err) {
      console.error('Gagal memuat laporan ulasan:', err);
    } finally {
      setIsLoadingReports(false);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'review' && isAdmin) {
      fetchReviewReports();
    }
  }, [isOpen, activeTab, isAdmin]);

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: 'user',
        text,
        time: 'Baru saja',
      },
    ]);
    setDraft('');
  };

  const handleDeleteReview = async (idUlasan) => {
    const res = await fetch(`/api/reviews?id_ulasan=${idUlasan}`, { method: 'DELETE' });
    if (res.ok) {
      setReviewReports((prev) => prev.filter((x) => Number(x.id_ulasan) !== Number(idUlasan)));
      if (typeof onReviewsChanged === 'function') onReviewsChanged();
      if (typeof onShowToast === 'function') onShowToast('Ulasan & laporannya berhasil dihapus.');
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-2.5">
      {isOpen && (
        <div className="w-80 sm:w-96 bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden">
          <div className="px-4 py-3 bg-teal-600 text-white flex items-center justify-between">
            <div>
              <p className="text-sm font-bold leading-tight">Kotak Masuk Laporan CS</p>
              <p className="text-[11px] text-teal-100">Panel Admin CS & Bantuan Lapak CWE</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
              aria-label="Tutup panel CS"
            >
              ✕
            </button>
          </div>

          <div className="flex gap-1.5 px-3 py-2 bg-gray-50 border-b border-gray-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`px-3 py-1 rounded-lg cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-teal-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              Chat CS
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              className={`px-3 py-1 rounded-lg cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-rose-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              Review
            </button>
          </div>

          {activeTab === 'chat' ? (
            <>
              <div className="p-3 space-y-2 max-h-64 overflow-y-auto text-xs bg-white">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3 py-2 max-w-[85%] ${
                      m.sender === 'user'
                        ? 'ml-auto bg-teal-600 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    <p>{m.text}</p>
                    <p className={`text-[10px] mt-1 ${m.sender === 'user' ? 'text-teal-100' : 'text-gray-400'}`}>
                      {m.time}
                    </p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSend} className="p-2.5 border-t border-gray-200 flex gap-2 bg-gray-50">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Tulis pesan ke CS..."
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-teal-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Kirim
                </button>
              </form>
            </>
          ) : (
            <div className="p-3 space-y-2.5 max-h-80 overflow-y-auto text-xs bg-white">
              {!isAdmin ? (
                <p className="text-[11px] text-gray-500 py-6 text-center">
                  Moderasi laporan ulasan hanya tersedia untuk akun Admin CS.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-gray-900">🚩 Laporan Ulasan</span>
                    <button
                      type="button"
                      onClick={fetchReviewReports}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer"
                    >
                      {isLoadingReports ? 'Memuat...' : 'Muat Ulang'}
                    </button>
                  </div>

                  {reviewReports.length === 0 ? (
                    <p className="text-[11px] text-gray-500 py-4 text-center">
                      Belum ada laporan ulasan.
                    </p>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {reviewReports.map((rep) => (
                        <div
                          key={rep.id_report || `${rep.id_ulasan}-${rep.id_user}`}
                          className="py-2 space-y-1.5"
                        >
                          <p className="font-semibold text-gray-900">
                            Ulasan #{rep.id_ulasan} • {rep.status || 'pending'}
                          </p>
                          <p className="text-gray-600">Alasan: {rep.alasan || '-'}</p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rep.id_ulasan)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                            >
                              Hapus Ulasan
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReviewReports((prev) =>
                                  prev.filter(
                                    (x) => (x.id_report ?? x.id_ulasan) !== (rep.id_report ?? rep.id_ulasan)
                                  )
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold cursor-pointer"
                            >
                              Sembunyikan
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-12 h-12 rounded-full bg-teal-600 hover:bg-teal-700 text-white shadow-lg flex items-center justify-center text-lg font-bold cursor-pointer transition"
        aria-label="Buka panel CS"
      >
        {isOpen ? '✕' : '🎧'}
      </button>
    </div>
  );
}
