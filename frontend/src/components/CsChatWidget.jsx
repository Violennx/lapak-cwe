'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { uploadImageToSupabase } from '@/utils/supabaseClient';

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

export default function CsChatWidget({ currentUser, onReviewsChanged, onShowToast, onOpenProduct }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('customer');
  const [adminView, setAdminView] = useState('list'); // 'list' | 'room'

  const [conversations, setConversations] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [attachedImage, setAttachedImage] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [reviewReports, setReviewReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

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
      if (!isAdmin && typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      }
    }
  }, [isAdmin]);

  const markAsRead = useCallback(async (targetUserId) => {
    if (!targetUserId) return;
    try {
      await fetch('/api/cs-chat', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_user: targetUserId,
          reader_role: isAdmin ? 'admin' : 'user',
        }),
      });
    } catch (err) {
      console.error('Gagal menandai pesan dibaca:', err);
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
        if (typeof convData.unreadCount === 'number') {
          setUnreadCount(convData.unreadCount);
        }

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
      if (!isAdmin && myUserId) {
        markAsRead(myUserId).then(() => setUnreadCount(0));
      }
    } else if (activeTab === 'review' && isAdmin) {
      fetchReviewReports();
    }
  }, [isOpen, activeTab, isAdmin, myUserId, fetchChatData, fetchReviewReports, markAsRead]);

  useEffect(() => {
    if (!myUserId) {
      setUnreadCount(0);
      return;
    }
    const checkUnread = async () => {
      try {
        const url = isAdmin
          ? '/api/cs-chat?role=admin'
          : `/api/cs-chat?id_user=${encodeURIComponent(myUserId)}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
        if (isAdmin && Array.isArray(data.conversations)) {
          setConversations(data.conversations);
        }
        if (isAdmin) {
          const repRes = await fetch('/api/reviews?mode=reports', { cache: 'no-store' });
          if (repRes.ok) {
            const repData = await repRes.json();
            if (Array.isArray(repData.reports)) {
              setReviewReports(repData.reports);
            }
          }
        }
      } catch {}
    };
    checkUnread();
    const timer = setInterval(checkUnread, 10000);
    return () => clearInterval(timer);
  }, [myUserId, isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setActiveTab('customer');
      setAdminView('room');
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isOpen && activeTab === 'customer' && (!isAdmin || adminView === 'room')) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, activeTab, isAdmin, adminView]);

  const handleOpenCustomerRoom = async (userId) => {
    setSelectedUserId(userId);
    setAdminView('room');
    setIsLoadingChat(true);
    try {
      await markAsRead(userId);
      setConversations((prev) => {
        const updated = prev.map((c) =>
          Number(c.id_user) === Number(userId) ? { ...c, unread_count: 0 } : c
        );
        const total = updated.reduce((acc, c) => acc + Number(c.unread_count || 0), 0);
        setUnreadCount(total);
        return updated;
      });
      await fetchMessagesForUser(userId);
    } finally {
      setIsLoadingChat(false);
    }
  };

  const handlePickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      if (typeof onShowToast === 'function') onShowToast('Pilih file gambar (JPG/PNG/WEBP).');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      if (typeof onShowToast === 'function') onShowToast('Ukuran foto maksimal 2 MB.');
      e.target.value = '';
      return;
    }
    setAttachedFile(file);
    setAttachedImage(URL.createObjectURL(file));
    e.target.value = '';
  };
  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    const targetUserId = isAdmin ? selectedUserId : myUserId;
    let imgUrl = null;
    const hasImage = !isAdmin && Boolean(attachedFile);
    if ((!text && !hasImage) || !targetUserId || isSending) return;

    try {
      setIsSending(true);
      if (hasImage) {
        imgUrl = await uploadImageToSupabase(attachedFile, 'cs-reports');
      }
      const res = await fetch('/api/cs-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_user: targetUserId,
          sender_role: isAdmin ? 'admin' : 'user',
          pesan: text,
          gambar_url: imgUrl,
        }),
      });
      if (res.ok) {
        setDraft('');
        setAttachedImage(null);
        setAttachedFile(null);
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
    if (!window.confirm('Yakin ingin menghapus ulasan ini beserta laporannya?')) return;
    try {
      const res = await fetch(`/api/reviews?id_ulasan=${encodeURIComponent(idUlasan)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setReviewReports((prev) => prev.filter((x) => Number(x.id_ulasan) !== Number(idUlasan)));
        if (typeof onReviewsChanged === 'function') onReviewsChanged();
        if (typeof onShowToast === 'function') {
          onShowToast(data.message || 'Ulasan & laporannya berhasil dihapus.');
        }
      } else if (typeof onShowToast === 'function') {
        onShowToast(data.error || 'Gagal menghapus ulasan.');
      }
    } catch (err) {
      if (typeof onShowToast === 'function') {
        onShowToast('Gagal terhubung ke server: ' + err.message);
      }
    }
  };

  const handleDismissReport = async (rep) => {
    try {
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'dismiss_report',
          id_report: rep.id_report,
          id_ulasan: rep.id_ulasan,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setReviewReports((prev) =>
          prev.filter((x) => (x.id_report ?? x.id_ulasan) !== (rep.id_report ?? rep.id_ulasan))
        );
        if (typeof onReviewsChanged === 'function') onReviewsChanged();
        if (typeof onShowToast === 'function') {
          onShowToast(data.message || 'Laporan ditandai selesai/diabaikan.');
        }
      } else if (typeof onShowToast === 'function') {
        onShowToast(data.error || 'Gagal memperbarui status laporan.');
      }
    } catch (err) {
      if (typeof onShowToast === 'function') {
        onShowToast('Gagal terhubung ke server: ' + err.message);
      }
    }
  };

  const showRoom = !isAdmin || (activeTab === 'customer' && adminView === 'room');
  const totalBadge = isAdmin ? unreadCount + reviewReports.length : unreadCount;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-2.5">
      {isOpen && (
        <div className="w-[340px] sm:w-[380px] h-[470px] bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-4 py-3 bg-teal-600 text-white flex items-center justify-between shrink-0">
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">
                {isAdmin ? 'Kotak Masuk Laporan CS' : 'Bantuan & Chat Admin CS'}
              </p>
              <p className="text-[11px] text-teal-100 truncate">
                {isAdmin ? 'Balas laporan pelanggan & moderasi' : 'Lapak CWE Support'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer shrink-0"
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
                Customer{unreadCount > 0 ? ` (${unreadCount})` : ''}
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
                Review{reviewReports.length > 0 ? ` (${reviewReports.length})` : ''}
              </button>
            </div>
          )}

          {/* Konten */}
          {isAdmin && activeTab === 'review' ? (
            <div className="p-3 space-y-2.5 overflow-y-auto text-xs bg-white flex-1 min-h-0">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-gray-100">
                <span className="font-bold text-gray-900">
                  🚩 Laporan Ulasan{reviewReports.length > 0 ? ` (${reviewReports.length})` : ''}
                </span>
                <button
                  type="button"
                  onClick={fetchReviewReports}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer shrink-0"
                >
                  {isLoadingReports ? 'Memuat...' : 'Muat Ulang'}
                </button>
              </div>

              {reviewReports.length === 0 ? (
                <p className="text-[11px] text-gray-500 py-10 text-center">
                  Belum ada laporan ulasan pending.
                </p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {reviewReports.map((rep) => (
                    <div
                      key={rep.id_report || `${rep.id_ulasan}-${rep.reporter_id || rep.id_user}`}
                      className="py-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate">
                            📦 {rep.productName || `Produk #${rep.id_barang}`}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            Ulasan #{rep.id_ulasan} • {formatTimeLabel(rep.created_at)}
                          </p>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold shrink-0">
                          {rep.status || 'pending'}
                        </span>
                      </div>

                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 space-y-1 text-[11px]">
                        <p className="text-gray-700">
                          <span className="font-semibold">Pelapor:</span>{' '}
                          {rep.reporterName || 'Pengguna'}
                          {rep.reporterEmail ? (
                            <span className="text-gray-400"> ({rep.reporterEmail})</span>
                          ) : null}
                        </p>
                        <p className="text-gray-700">
                          <span className="font-semibold">Penulis ulasan:</span>{' '}
                          {rep.reviewerName || 'Mahasiswa CWE'}
                          {rep.rating ? (
                            <span className="text-amber-600 font-semibold"> • ★ {Number(rep.rating).toFixed(1)}</span>
                          ) : null}
                        </p>
                        <p className="text-gray-800 italic break-words bg-white border border-gray-100 rounded px-2 py-1">
                          &ldquo;{rep.comment || '(tanpa komentar)'}&rdquo;
                        </p>
                        {rep.media_url && (
                          <div className="pt-0.5">
                            {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(rep.media_url)) ? (
                              <span className="text-[10px] text-teal-700 font-semibold">🎬 Ulasan menyertakan video</span>
                            ) : (
                              <img
                                src={rep.media_url}
                                alt="Media ulasan dilaporkan"
                                className="w-20 h-20 object-cover rounded border border-gray-200"
                              />
                            )}
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-100 rounded-lg px-2 py-1 break-words">
                        <span className="font-semibold">Alasan:</span> {rep.alasan || '-'}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {rep.id_barang && typeof onOpenProduct === 'function' && (
                          <button
                            type="button"
                            onClick={() => {
                              const opened = onOpenProduct(rep.id_barang);
                              if (opened !== false) setIsOpen(false);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 font-semibold cursor-pointer"
                          >
                            Lihat Produk
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rep.id_ulasan)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                        >
                          Hapus Ulasan
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismissReport(rep)}
                          className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold cursor-pointer"
                        >
                          Abaikan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : isAdmin && adminView === 'list' ? (
            <div className="divide-y divide-gray-100 overflow-y-auto flex-1 min-h-0 bg-white">
              {!myUserId ? (
                <p className="text-xs text-gray-500 py-10 text-center px-4">
                  Silakan masuk sebagai Admin CS.
                </p>
              ) : isLoadingChat && conversations.length === 0 ? (
                <p className="text-xs text-gray-500 py-10 text-center">Memuat daftar pelanggan...</p>
              ) : conversations.length === 0 ? (
                <p className="text-xs text-gray-500 py-10 text-center px-4">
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
                      className="w-full h-16 px-3.5 flex items-center gap-3 text-left hover:bg-gray-50 cursor-pointer transition"
                    >
                      <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-gray-900 truncate">{name}</p>
                          <span className="text-[10px] text-gray-400 shrink-0 whitespace-nowrap">
                            {formatTimeLabel(c.last_time)}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">
                          {c.last_message || 'Belum ada pesan'}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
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
                <div className="h-10 px-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAdminView('list')}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    ← Kembali
                  </button>
                  <span className="text-xs font-bold text-gray-900 truncate">
                    {selectedConversation?.nama || `Pelanggan #${selectedUserId}`}
                  </span>
                  <span className="w-12 shrink-0" />
                </div>
              )}

              <div className="p-3 space-y-2.5 overflow-y-auto text-xs bg-gray-50/70 flex-1 min-h-0">
                {!myUserId ? (
                  <p className="text-[11px] text-gray-500 py-10 text-center">
                    Silakan masuk terlebih dahulu untuk chat dengan Admin CS.
                  </p>
                ) : isLoadingChat ? (
                  <p className="text-[11px] text-gray-500 py-10 text-center">Memuat percakapan...</p>
                ) : messages.length === 0 ? (
                  <p className="text-[11px] text-gray-500 py-10 text-center">
                    Belum ada pesan. Kirim pesan ke Admin CS di bawah.
                  </p>
                ) : (
                  messages.map((m, idx) => {
                    const isMine = isAdmin ? m.sender_role === 'admin' : m.sender_role !== 'admin';
                    const bodyText = (m.pesan ?? m.message ?? '').trim();
                    return (
                      <div
                        key={m.id_cs_msg ?? m.id ?? idx}
                        className={`rounded-2xl px-3 py-2 max-w-[78%] min-w-[116px] shadow-xs ${
                          isMine
                            ? 'ml-auto bg-teal-600 text-white'
                            : 'bg-white border border-gray-200 text-gray-800'
                        }`}
                      >
                        {m.gambar_url && (
                          <img
                            src={m.gambar_url}
                            alt="Lampiran laporan"
                            className="w-full max-h-36 object-cover rounded-lg mb-1.5"
                          />
                        )}
                        {bodyText && (
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {bodyText}
                          </p>
                        )}
                        <p
                          className={`text-[10px] mt-1 whitespace-nowrap ${
                            isMine ? 'text-teal-100' : 'text-gray-400'
                          }`}
                        >
                          {formatTimeLabel(m.created_at)}
                        </p>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {!isAdmin && attachedImage && (
                <div className="px-3 py-2 border-t border-gray-200 bg-gray-50 flex items-center gap-2 shrink-0">
                  <img src={attachedImage} alt="Preview lampiran" className="w-12 h-12 rounded-lg object-cover border border-gray-200 shrink-0" />
                  <span className="text-[11px] text-gray-600 flex-1 truncate">Foto siap dikirim ke Admin CS</span>
                  <button type="button" onClick={() => { setAttachedImage(null); setAttachedFile(null); }} className="text-xs font-bold text-rose-600 hover:text-rose-800 px-1.5 cursor-pointer shrink-0">✕</button>
                </div>
              )}
              <form
                onSubmit={handleSend}
                className="p-2.5 border-t border-gray-200 flex items-center gap-2 bg-white shrink-0"
              >
                                {!isAdmin && (
                  <>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePickImage} className="hidden" />
                    <button type="button" onClick={() => fileInputRef.current?.click()} disabled={!myUserId || isSending} className="w-9 h-9 rounded-xl border border-gray-300 bg-gray-50 hover:bg-gray-100 disabled:opacity-50 text-gray-700 flex items-center justify-center text-sm cursor-pointer shrink-0" title="Lampirkan foto laporan">📷</button>
                  </>
                )}
<input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={isAdmin ? 'Balas laporan pelanggan...' : 'Tulis pesan ke Admin CS...'}
                  disabled={!myUserId || (isAdmin && !selectedUserId)}
                  className="flex-1 min-w-0 h-9 text-xs px-3 rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-teal-500 disabled:bg-gray-100"
                />
                <button
                  type="submit"
                  disabled={!myUserId || isSending || (isAdmin && !selectedUserId) || (!draft.trim() && !attachedImage)}
                  className="h-9 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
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
        className="relative w-12 h-12 rounded-full bg-teal-600 hover:bg-teal-700 text-white shadow-lg flex items-center justify-center text-lg font-bold cursor-pointer transition shrink-0"
        aria-label="Buka panel CS"
      >
        {isOpen ? '✕' : '🎧'}
        {!isOpen && totalBadge > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow ring-2 ring-white">
            {totalBadge > 99 ? '99+' : totalBadge}
          </span>
        )}
      </button>
    </div>
  );
}
