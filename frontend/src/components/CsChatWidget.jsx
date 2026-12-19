'use client';

import { useState, useEffect, useCallback } from 'react';

function formatTimeLabel(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CsChatWidget({ currentUser, onReviewsChanged, onShowToast }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('customer');
  const [adminView, setAdminView] = useState('list'); // 'list' | 'room'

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

  const selectedConversation = conversations.find(
    (c) => Number(c.id_user) === Number(selectedUserId)
  );

  const fetchMessagesForUser = useCallback(async (userId) => {
    if (!userId) {
      setMessages([]);
      return;
    }
    const query = isAdmin
      ? `/api/cs-chat?role=admin&target_user_id=${encodeURIComponent(userId)}`
      : `/api/cs-chat?id_user=${encodeURIComponent(userId)}`;
    const res = await fetch(query, { cache: 'no-store' });
    const data = await res.json();
    if (res.ok && Array.isArray(data.messages)) {
      setMessages(data.messages);
    }
  }, [isAdmin]);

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

        if (selectedUserId) {
          await fetchMessagesForUser(selectedUserId);
        }
      } else {
        await fetchMessagesForUser(myUserId);
      }
    } catch (err) {
      console.error('Gagal memuat chat CS:', err);
    } finally {
      setIsLoadingChat(false);
    }
  }, [myUserId, isAdmin, selectedUserId, fetchMessagesForUser]);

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
    if (activeTab === 'customer') {
      fetchChatData();
    } else if (activeTab === 'review' && isAdmin) {
      fetchReviewReports();
    }
  }, [isOpen, activeTab, isAdmin, fetchChatData, fetchReviewReports]);

  useEffect(() => {
    if (!isAdmin) {
      setActiveTab('customer');
      setAdminView('room');
    }
  }, [isAdmin]);

  const handleOpenCustomerRoom = async (userId) => {
    setSelectedUserId(userId);
    setAdminView('room');
    setIsLoadingChat(true);
    try {
      await fetchMessagesForUser(userId);
    } finally {
      setIsLoadingChat(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    const targetUserId = isAdmin ? selectedUserId : myUserId;
    if (!text || !targetUserId || isSending) return;

    try {
      setIsSending(true);
      const res = await fetch('/api/cs-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_user: targetUserId,
          sender_role: isAdmin ? 'admin' : 'user',
          pesan: text,
          gambar_url: null,
        }),
      });
      if (res.ok) {
        setDraft('');
        await fetchMessagesForUser(targetUserId);
        if (isAdmin) {
          const convRes = await fetch('/api/cs-chat?role=admin', { cache: 'no-store' });
          const convData = await convRes.json();
          if (convRes.ok && Array.isArray(convData.conversations)) {
            setConversations(convData.conversations);
          }
        }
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

  const showRoom = !isAdmin || (activeTab === 'customer' && adminView === 'room');

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-2.5">
      {isOpen && (
        <div className="w-80 sm:w-96 bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[520px]">
          {/* Header */}
          <div className="px-4 py-3 bg-teal-600 text-white flex items-center justify-between shrink-0">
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

          {/* Tab paling atas khusus Admin: Customer | Review */}
          {isAdmin && (
            <div className="grid grid-cols-2 bg-gray-100 p-1 border-b border-gray-200 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('customer');
                  setAdminView('list');
                }}
                className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  activeTab === 'customer'
                    ? 'bg-white text-teal-700 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('review')}
                className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  activeTab === 'review'
                    ? 'bg-white text-rose-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Review
              </button>
            </div>
          )}

          {/* Konten */}
          {isAdmin && activeTab === 'review' ? (
            <div className="p-3 space-y-2.5 overflow-y-auto text-xs bg-white flex-1">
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
                <p className="text-[11px] text-gray-500 py-8 text-center">Belum ada laporan ulasan.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {reviewReports.map((rep) => (
                    <div
                      key={rep.id_report || `${rep.id_ulasan}-${rep.id_user}`}
                      className="py-2.5 space-y-1.5"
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
          ) : isAdmin && adminView === 'list' ? (
            <div className="divide-y divide-gray-100 overflow-y-auto flex-1 bg-white">
              {!myUserId ? (
                <p className="text-xs text-gray-500 py-8 text-center px-4">
                  Silakan masuk sebagai Admin CS.
                </p>
              ) : isLoadingChat && conversations.length === 0 ? (
                <p className="text-xs text-gray-500 py-8 text-center">Memuat daftar pelanggan...</p>
              ) : conversations.length === 0 ? (
                <p className="text-xs text-gray-500 py-8 text-center px-4">
                  Belum ada pelanggan yang melapor.
                </p>
              ) : (
                conversations.map((c) => {
                  const name = c.nama || `User #${c.id_user}`;
                  const initial = name.trim().charAt(0).toUpperCase() || 'U';
                  const unread = Number(c.unread_count || 0);
                  return (
                    <button
                      key={c.id_user}
                      type="button"
                      onClick={() => handleOpenCustomerRoom(c.id_user)}
                      className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-gray-50 cursor-pointer transition"
                    >
                      <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-gray-900 truncate">{name}</p>
                          <span className="text-[10px] text-gray-400 shrink-0">
                            {formatTimeLabel(c.last_time)}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">
                          {c.last_message || 'Belum ada pesan'}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold shrink-0">
                          {unread}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          ) : showRoom ? (
            <>
              {isAdmin && (
                <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAdminView('list')}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                  >
                    ← Kembali
                  </button>
                  <span className="text-xs font-bold text-gray-900 truncate">
                    {selectedConversation?.nama || `Pelanggan #${selectedUserId}`}
                  </span>
                  <span className="w-10" />
                </div>
              )}

              <div className="p-3 space-y-2 overflow-y-auto text-xs bg-gray-50/60 flex-1">
                {!myUserId ? (
                  <p className="text-[11px] text-gray-500 py-8 text-center">
                    Silakan masuk terlebih dahulu untuk chat dengan Admin CS.
                  </p>
                ) : isLoadingChat ? (
                  <p className="text-[11px] text-gray-500 py-8 text-center">Memuat percakapan...</p>
                ) : messages.length === 0 ? (
                  <p className="text-[11px] text-gray-500 py-8 text-center">
                    Belum ada pesan. Kirim pesan ke Admin CS di bawah.
                  </p>
                ) : (
                  messages.map((m, idx) => {
                    const isMine = isAdmin ? m.sender_role === 'admin' : m.sender_role !== 'admin';
                    const bodyText = (m.pesan ?? m.message ?? '').trim();
                    return (
                      <div
                        key={m.id_cs_msg ?? m.id ?? idx}
                        className={`rounded-2xl px-3 py-2 max-w-[82%] shadow-xs ${
                          isMine
                            ? 'ml-auto bg-teal-600 text-white'
                            : 'bg-white border border-gray-200 text-gray-800'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {bodyText || (m.gambar_url ? '[Lampiran gambar]' : '')}
                        </p>
                        <p
                          className={`text-[10px] mt-1 ${
                            isMine ? 'text-teal-100' : 'text-gray-400'
                          }`}
                        >
                          {formatTimeLabel(m.created_at)}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="p-2.5 border-t border-gray-200 flex gap-2 bg-white shrink-0"
              >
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
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {isSending ? '...' : 'Kirim'}
                </button>
              </form>
            </>
          ) : null}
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
