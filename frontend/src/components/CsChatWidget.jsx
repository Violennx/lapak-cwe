'use client';

import { useState, useEffect, useCallback } from 'react';

export default function CsChatWidget({ currentUser, onReviewsChanged, onShowToast }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');

  const [conversations, setConversations] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [reviewReports, setReviewReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const myUserId = currentUser?.id_user ?? currentUser?.id ?? null;

  const fetchChatData = useCallback(async () => {
    if (!myUserId) return;
    try {
      setIsLoadingChat(true);
      if (isAdmin) {
        const convRes = await fetch('/api/cs-chat?role=admin', { cache: 'no-store' });
        const convData = await convRes.json();
        if (!convRes.ok) return;

        const list = Array.isArray(convData.conversations) ? convData.conversations : [];
        setConversations(list);

        const targetId = selectedUserId ?? list[0]?.id_user ?? null;
        setSelectedUserId(targetId);

        if (targetId) {
          const msgRes = await fetch(
            `/api/cs-chat?role=admin&target_user_id=${encodeURIComponent(targetId)}`,
            { cache: 'no-store' }
          );
          const msgData = await msgRes.json();
          if (msgRes.ok && Array.isArray(msgData.messages)) {
            setMessages(msgData.messages);
          }
        } else {
          setMessages([]);
        }
      } else {
        const res = await fetch(`/api/cs-chat?id_user=${encodeURIComponent(myUserId)}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      }
    } catch (err) {
      console.error('Gagal memuat chat CS:', err);
    } finally {
      setIsLoadingChat(false);
    }
  }, [myUserId, isAdmin, selectedUserId]);

  const fetchReviewReports = useCallback(async () => {
    if (!isAdmin) return;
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
  }, [isAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    if (activeTab === 'chat') {
      fetchChatData();
    } else if (activeTab === 'review' && isAdmin) {
      fetchReviewReports();
    }
  }, [isOpen, activeTab, isAdmin, fetchChatData, fetchReviewReports]);

  useEffect(() => {
    if (!isAdmin) {
      setActiveTab('chat');
    }
  }, [isAdmin]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    const targetUserId = isAdmin ? selectedUserId : myUserId;
    if (!text || !targetUserId || isSending) return;

    try {
      setIsSending(true);
      const payload = {
        id_user: targetUserId,
        sender_role: isAdmin ? 'admin' : 'user',
        pesan: text,
        gambar_url: null,
      };

      const res = await fetch('/api/cs-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setDraft('');
        await fetchChatData();
      } else if (typeof onShowToast === 'function') {
        onShowToast('Gagal mengirim pesan ke CS.');
      }
    } catch (err) {
      console.error('Gagal mengirim pesan CS:', err);
    } finally {
      setIsSending(false);
    }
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
              <p className="text-sm font-bold leading-tight">
                {isAdmin ? 'Kotak Masuk Laporan CS' : 'Bantuan & Chat Admin CS'}
              </p>
              <p className="text-[11px] text-teal-100">
                {isAdmin ? 'Balas laporan pelanggan & moderasi' : 'Lapak CWE Support'}
              </p>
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

          {isAdmin && (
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
          )}

          {!isAdmin || activeTab === 'chat' ? (
            <>
              {isAdmin && conversations.length > 0 && (
                <div className="px-3 py-2 border-b border-gray-100 bg-gray-50/70 flex gap-1.5 overflow-x-auto">
                  {conversations.map((c) => {
                    const uid = c.id_user;
                    const active = Number(uid) === Number(selectedUserId);
                    return (
                      <button
                        key={uid}
                        type="button"
                        onClick={() => setSelectedUserId(uid)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                          active
                            ? 'bg-teal-700 text-white'
                            : 'bg-white text-gray-700 border border-gray-200'
                        }`}
                      >
                        {c.nama || `User #${uid}`}
                        {Number(c.unread_count || 0) > 0 ? ` (${c.unread_count})` : ''}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="p-3 space-y-2 max-h-64 overflow-y-auto text-xs bg-white">
                {!myUserId ? (
                  <p className="text-[11px] text-gray-500 py-6 text-center">
                    Silakan masuk terlebih dahulu untuk chat dengan Admin CS.
                  </p>
                ) : isLoadingChat ? (
                  <p className="text-[11px] text-gray-500 py-6 text-center">Memuat percakapan...</p>
                ) : messages.length === 0 ? (
                  <p className="text-[11px] text-gray-500 py-6 text-center">
                    Belum ada pesan. Kirim pesan ke Admin CS di bawah.
                  </p>
                ) : (
                  messages.map((m, idx) => {
                    const isMine = isAdmin
                      ? m.sender_role === 'admin'
                      : m.sender_role !== 'admin';
                    return (
                      <div
                        key={m.id_cs_msg ?? m.id ?? idx}
                        className={`rounded-xl px-3 py-2 max-w-[85%] ${
                          isMine
                            ? 'ml-auto bg-teal-600 text-white'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        <p>{m.pesan ?? m.message ?? ''}</p>
                        <p
                          className={`text-[10px] mt-1 ${
                            isMine ? 'text-teal-100' : 'text-gray-400'
                          }`}
                        >
                          {m.created_at ?? ''}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="p-2.5 border-t border-gray-200 flex gap-2 bg-gray-50">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={isAdmin ? 'Balas laporan pelanggan...' : 'Tulis pesan ke Admin CS...'}
                  disabled={!myUserId || (isAdmin && !selectedUserId)}
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-teal-500 disabled:bg-gray-100"
                />
                <button
                  type="submit"
                  disabled={!myUserId || isSending || (isAdmin && !selectedUserId)}
                  className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {isSending ? '...' : 'Kirim'}
                </button>
              </form>
            </>
          ) : (
            <div className="p-3 space-y-2.5 max-h-80 overflow-y-auto text-xs bg-white">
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
                <p className="text-[11px] text-gray-500 py-4 text-center">Belum ada laporan ulasan.</p>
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
