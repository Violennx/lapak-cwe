'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { uploadImageToSupabase } from '@/utils/supabaseClient';
import {
  Headphones,
  X,
  ArrowLeft,
  RefreshCw,
  Package,
  Star,
  Flag,
  Trash2,
  Camera,
  Send,
  ExternalLink,
  Play,
  AlertCircle,
} from 'lucide-react';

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

export default function CsChatWidget({
  currentUser,
  onReviewsChanged,
  onShowToast,
  onOpenProduct,
}) {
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
  const [uploadError, setUploadError] = useState('');

  const [reviewReports, setReviewReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  const isAdmin = currentUser?.role === 'admin';
  const myUserId = currentUser?.id_user ?? currentUser?.id ?? null;

  const selectedConversation = conversations.find(
    (c) => Number(c.id_user) === Number(selectedUserId)
  );

  const fetchMessagesForUser = useCallback(
    async (userId) => {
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
    },
    [isAdmin]
  );

  const markAsRead = useCallback(
    async (targetUserId) => {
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
    },
    [isAdmin]
  );

  const fetchChatData = useCallback(async () => {
    if (!myUserId) return;
    try {
      setIsLoadingChat(true);
      if (isAdmin) {
        const convRes = await fetch('/api/cs-chat?role=admin', {
          cache: 'no-store',
        });
        const convData = await convRes.json();
        if (!convRes.ok) return;
        const list = Array.isArray(convData.conversations)
          ? convData.conversations
          : [];
        setConversations(list);
        if (typeof convData.unreadCount === 'number') {
          setUnreadCount(convData.unreadCount);
        }

        if (selectedUserId) {
          await fetchMessagesForUser(selectedUserId);
        } else {
          setMessages([]);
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
  }, [
    isOpen,
    activeTab,
    isAdmin,
    myUserId,
    fetchChatData,
    fetchReviewReports,
    markAsRead,
  ]);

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
          const repRes = await fetch('/api/reviews?mode=reports', {
            cache: 'no-store',
          });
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
    setMessages([]);
    setSelectedUserId(null);
    setDraft('');
    setAttachedImage(null);
    setAttachedFile(null);
    setPreviewImageUrl(null);
    setUploadError('');
    if (isAdmin) {
      setConversations([]);
      setAdminView('list');
    } else {
      setActiveTab('customer');
      setAdminView('room');
    }
  }, [isAdmin, myUserId]);

  useEffect(() => {
    if (!previewImageUrl) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewImageUrl(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImageUrl]);

  useEffect(() => {
    if (
      isOpen &&
      activeTab === 'customer' &&
      (!isAdmin || adminView === 'room')
    ) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, activeTab, isAdmin, adminView]);

  const handleOpenCustomerRoom = async (userId) => {
    setSelectedUserId(userId);
    setMessages([]);
    setAdminView('room');
    setIsLoadingChat(true);
    try {
      await markAsRead(userId);
      setConversations((prev) => {
        const updated = prev.map((c) =>
          Number(c.id_user) === Number(userId) ? { ...c, unread_count: 0 } : c
        );
        const total = updated.reduce(
          (acc, c) => acc + Number(c.unread_count || 0),
          0
        );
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
    const hasValidExt = /\.(jpe?g|png|webp|gif)$/i.test(file.name || '');
    const hasValidMime = !file.type || file.type.startsWith('image/');
    if (!hasValidExt || !hasValidMime) {
      const msg =
        'Hanya file berekstensi gambar (.jpg, .jpeg, .png, .webp, .gif) yang dapat dikirim.';
      setAttachedFile(null);
      setAttachedImage(null);
      setUploadError(msg);
      if (typeof onShowToast === 'function') onShowToast(msg);
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      const rawMb = file.size / (1024 * 1024);
      const sizeLabel =
        rawMb >= 2.1 ? ` (${rawMb.toFixed(1).replace('.', ',')} MB)` : '';
      const msg = `Ukuran foto${sizeLabel} melebihi batas maksimal 2 MB.`;
      setAttachedFile(null);
      setAttachedImage(null);
      setUploadError(msg);
      if (typeof onShowToast === 'function') onShowToast(msg);
      e.target.value = '';
      return;
    }
    setUploadError('');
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
      setUploadError('');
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
          const convRes = await fetch('/api/cs-chat?role=admin', {
            cache: 'no-store',
          });
          const convData = await convRes.json();
          if (convRes.ok && Array.isArray(convData.conversations)) {
            setConversations(convData.conversations);
          }
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        const msg = errData.error || 'Gagal mengirim pesan ke CS.';
        setUploadError(msg);
        if (typeof onShowToast === 'function') onShowToast(msg);
      }
    } catch (err) {
      console.error('Gagal mengirim pesan CS:', err);
      const msg = err?.message
        ? 'Gagal mengirim: ' + err.message
        : 'Gagal mengunggah foto ke CS.';
      setUploadError(msg);
      if (typeof onShowToast === 'function') onShowToast(msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteReview = async (idUlasan) => {
    if (!window.confirm('Yakin ingin menghapus ulasan ini beserta laporannya?'))
      return;
    try {
      const res = await fetch(
        `/api/reviews?id_ulasan=${encodeURIComponent(idUlasan)}`,
        {
          method: 'DELETE',
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setReviewReports((prev) =>
          prev.filter((x) => Number(x.id_ulasan) !== Number(idUlasan))
        );
        if (typeof onReviewsChanged === 'function') onReviewsChanged();
        if (typeof onShowToast === 'function') {
          onShowToast(
            data.message || 'Ulasan & laporannya berhasil dihapus.'
          );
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
          prev.filter(
            (x) => (x.id_report ?? x.id_ulasan) !== (rep.id_report ?? rep.id_ulasan)
          )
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

  const showRoom =
    !isAdmin ||
    (activeTab === 'customer' && adminView === 'room' && Boolean(selectedUserId));
  const totalBadge = isAdmin ? unreadCount + reviewReports.length : unreadCount;

  return (
    <>
    <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:bottom-6 right-3 md:right-4 z-50 flex flex-col items-end gap-2 md:gap-2.5">
      {isOpen && (
        <div className="w-[calc(100vw-24px)] max-w-[380px] h-[min(470px,calc(100dvh-180px))] md:h-[470px] bg-white border border-gray-200/90 rounded-2xl shadow-2xl shadow-slate-900/15 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4 text-white" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-tight truncate">
                  {isAdmin ? 'Kotak Masuk Laporan CS' : 'Bantuan & Admin CS'}
                </p>
                <p className="text-[11px] text-orange-50 truncate">
                  {isAdmin
                    ? 'Balas laporan pelanggan & moderasi'
                    : 'Lapak CWE Support'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-lg bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
              aria-label="Tutup panel CS"
            >
              <X className="w-4 h-4" strokeWidth={2.4} />
            </button>
          </div>

          {/* Tab khusus Admin: Customer | Review */}
          {isAdmin && (
            <div className="grid grid-cols-2 gap-1 bg-gray-100 p-1 border-b border-gray-200/80 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('customer');
                  setAdminView('list');
                  setSelectedUserId(null);
                  setMessages([]);
                }}
                className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  activeTab === 'customer'
                    ? 'bg-white text-orange-600 shadow-2xs'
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
                    ? 'bg-white text-red-600 shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Review
                {reviewReports.length > 0 ? ` (${reviewReports.length})` : ''}
              </button>
            </div>
          )}

          {/* Konten */}
          {isAdmin && activeTab === 'review' ? (
            <div className="p-3 space-y-2.5 overflow-y-auto text-xs bg-white flex-1 min-h-0">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                <span className="inline-flex items-center gap-1.5 font-bold text-gray-900">
                  <Flag className="w-3.5 h-3.5 text-red-500" strokeWidth={2.3} />
                  Laporan Ulasan
                  {reviewReports.length > 0 ? ` (${reviewReports.length})` : ''}
                </span>
                <button
                  type="button"
                  onClick={fetchReviewReports}
                  disabled={isLoadingReports}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-semibold cursor-pointer shrink-0 transition disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isLoadingReports ? 'animate-spin' : ''}`}
                    strokeWidth={2.3}
                  />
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
                      key={
                        rep.id_report ||
                        `${rep.id_ulasan}-${rep.reporter_id || rep.id_user}`
                      }
                      className="py-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="inline-flex items-center gap-1 font-bold text-gray-900 max-w-full">
                            <Package
                              className="w-3.5 h-3.5 text-orange-500 shrink-0"
                              strokeWidth={2.2}
                            />
                            <span className="truncate">
                              {rep.productName || `Produk #${rep.id_barang}`}
                            </span>
                          </p>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            Ulasan #{rep.id_ulasan} •{' '}
                            {formatTimeLabel(rep.created_at)}
                          </p>
                        </div>
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                          {rep.status || 'pending'}
                        </span>
                      </div>

                      <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 space-y-1 text-[11px]">
                        <p className="text-gray-700">
                          <span className="font-semibold">Pelapor:</span>{' '}
                          {rep.reporterName || 'Pengguna'}
                          {rep.reporterEmail ? (
                            <span className="text-gray-400">
                              {' '}
                              ({rep.reporterEmail})
                            </span>
                          ) : null}
                        </p>
                        <p className="text-gray-700 flex items-center flex-wrap gap-1">
                          <span>
                            <span className="font-semibold">Penulis:</span>{' '}
                            {rep.reviewerName || 'Mahasiswa CWE'}
                          </span>
                          {rep.rating ? (
                            <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                              •
                              <Star
                                className="w-3 h-3 fill-amber-400 text-amber-400"
                                strokeWidth={2}
                              />
                              {Number(rep.rating).toFixed(1)}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-gray-800 italic break-words bg-white border border-gray-100 rounded-lg px-2 py-1.5">
                          &ldquo;{rep.comment || '(tanpa komentar)'}&rdquo;
                        </p>
                        {rep.media_url && (
                          <div className="pt-0.5">
                            {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(
                              String(rep.media_url)
                            ) ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-orange-700 font-semibold">
                                <Play className="w-3 h-3" strokeWidth={2.3} />
                                Ulasan menyertakan video
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPreviewImageUrl(rep.media_url)}
                                className="block rounded-lg overflow-hidden border border-gray-200 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-orange-400"
                                title="Klik untuk lihat pratinjau penuh"
                                aria-label="Lihat pratinjau penuh media ulasan"
                              >
                                <img
                                  src={rep.media_url}
                                  alt="Media ulasan dilaporkan"
                                  className="w-20 h-20 object-cover hover:brightness-95 transition"
                                />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] text-red-700 bg-red-50 border border-red-100 rounded-xl px-2.5 py-1.5 break-words">
                        <span className="font-semibold">Alasan:</span>{' '}
                        {rep.alasan || '-'}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {rep.id_barang && typeof onOpenProduct === 'function' && (
                          <button
                            type="button"
                            onClick={() => {
                              const opened = onOpenProduct(rep.id_barang);
                              if (opened !== false) setIsOpen(false);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-semibold cursor-pointer transition"
                          >
                            <ExternalLink className="w-3 h-3" strokeWidth={2.3} />
                            Lihat Produk
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rep.id_ulasan)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer transition"
                        >
                          <Trash2 className="w-3 h-3" strokeWidth={2.3} />
                          Hapus Ulasan
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismissReport(rep)}
                          className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold cursor-pointer transition"
                        >
                          Abaikan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : isAdmin && (adminView === 'list' || !selectedUserId) ? (
            <div className="divide-y divide-gray-100 overflow-y-auto flex-1 min-h-0 bg-white">
              {!myUserId ? (
                <p className="text-xs text-gray-500 py-10 text-center px-4">
                  Silakan masuk sebagai Admin CS.
                </p>
              ) : isLoadingChat && conversations.length === 0 ? (
                <p className="text-xs text-gray-500 py-10 text-center">
                  Memuat daftar pelanggan...
                </p>
              ) : conversations.length === 0 ? (
                <p className="text-xs text-gray-500 py-10 text-center px-4">
                  Belum ada pelanggan yang melapor.
                </p>
              ) : (
                conversations.map((c) => {
                  const emailLabel = c.email?.trim() || `User #${c.id_user}`;
                  const initial = emailLabel.charAt(0).toUpperCase() || 'U';
                  const unread = Number(c.unread_count || 0);
                  return (
                    <button
                      key={c.id_user}
                      type="button"
                      onClick={() => handleOpenCustomerRoom(c.id_user)}
                      className="w-full h-16 px-3.5 flex items-center gap-3 text-left hover:bg-orange-50/50 cursor-pointer transition"
                    >
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className="text-xs font-bold text-gray-900 truncate"
                            title={emailLabel}
                          >
                            {emailLabel}
                          </p>
                          <span className="text-[10px] text-gray-400 shrink-0 whitespace-nowrap">
                            {formatTimeLabel(c.last_time)}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">
                          {c.last_message || 'Belum ada pesan'}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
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
                <div className="h-10 px-3 border-b border-gray-200/80 bg-gray-50 flex items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminView('list');
                      setSelectedUserId(null);
                      setMessages([]);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-red-600 cursor-pointer shrink-0 whitespace-nowrap transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.4} />
                    Kembali
                  </button>
                  <span
                    className="text-xs font-bold text-gray-900 truncate flex-1 text-right"
                    title={selectedConversation?.email || undefined}
                  >
                    {selectedConversation?.email?.trim() ||
                      (selectedUserId ? `User #${selectedUserId}` : 'Pilih Pelanggan')}
                  </span>
                </div>
              )}

              <div className="p-3 space-y-2.5 overflow-y-auto text-xs bg-gray-50/70 flex-1 min-h-0">
                {!myUserId ? (
                  <p className="text-[11px] text-gray-500 py-10 text-center">
                    Silakan masuk terlebih dahulu untuk chat dengan Admin CS.
                  </p>
                ) : isLoadingChat ? (
                  <p className="text-[11px] text-gray-500 py-10 text-center">
                    Memuat percakapan...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="text-[11px] text-gray-500 py-10 text-center">
                    Belum ada pesan. Kirim pesan ke Admin CS di bawah.
                  </p>
                ) : (
                  messages.map((m, idx) => {
                    const isMine = isAdmin
                      ? m.sender_role === 'admin'
                      : m.sender_role !== 'admin';
                    const bodyText = (m.pesan ?? m.message ?? '').trim();
                    return (
                      <div
                        key={m.id_cs_msg ?? m.id ?? idx}
                        className={`rounded-2xl px-3 py-2 max-w-[78%] min-w-[116px] shadow-2xs ${
                          isMine
                            ? 'ml-auto bg-gradient-to-br from-red-600 to-orange-500 text-white rounded-br-sm'
                            : 'bg-white border border-gray-200/90 text-gray-800 rounded-bl-sm'
                        }`}
                      >
                        {m.gambar_url && (
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(m.gambar_url)}
                            className="block w-full mb-1.5 rounded-lg overflow-hidden cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-white/70"
                            title="Klik untuk lihat pratinjau penuh"
                            aria-label="Lihat pratinjau penuh gambar"
                          >
                            <img
                              src={m.gambar_url}
                              alt="Lampiran laporan"
                              className="w-full max-h-36 object-cover hover:brightness-95 transition"
                            />
                          </button>
                        )}
                        {bodyText && (
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {bodyText}
                          </p>
                        )}
                        <p
                          className={`text-[10px] mt-1 whitespace-nowrap ${
                            isMine ? 'text-orange-100' : 'text-gray-400'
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

              {uploadError ? (
                <div className="px-3 py-2 border-t border-red-200 bg-red-50/90 flex items-center gap-2 shrink-0">
                  <div className="w-10 h-10 rounded-lg bg-red-100 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" strokeWidth={2.2} />
                  </div>
                  <span className="text-[11px] font-semibold text-red-700 flex-1 leading-snug break-words">
                    {uploadError}
                  </span>
                  <button
                    type="button"
                    onClick={() => setUploadError('')}
                    className="w-6 h-6 rounded-full hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Tutup peringatan"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </button>
                </div>
              ) : !isAdmin && attachedImage ? (
                <div className="px-3 py-2 border-t border-gray-200/80 bg-orange-50/50 flex items-center gap-2 shrink-0">
                  <img
                    src={attachedImage}
                    alt="Preview lampiran"
                    className="w-12 h-12 rounded-lg object-cover border border-orange-200 shrink-0"
                  />
                  <span className="text-[11px] font-medium text-gray-700 flex-1 truncate">
                    Foto siap dikirim ke Admin CS
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachedImage(null);
                      setAttachedFile(null);
                    }}
                    className="w-6 h-6 rounded-full hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Hapus lampiran"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </button>
                </div>
              ) : null}

              <form
                onSubmit={handleSend}
                className="p-2.5 border-t border-gray-200/80 flex items-center gap-2 bg-white shrink-0"
              >
                {!isAdmin && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePickImage}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={!myUserId || isSending}
                      className="w-9 h-9 rounded-xl border border-gray-200 bg-gray-50 hover:bg-orange-50 hover:border-orange-300 hover:text-orange-600 disabled:opacity-50 text-gray-600 flex items-center justify-center cursor-pointer shrink-0 transition"
                      title="Lampirkan foto laporan"
                      aria-label="Lampirkan foto laporan"
                    >
                      <Camera className="w-4 h-4" strokeWidth={2.1} />
                    </button>
                  </>
                )}
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    isAdmin
                      ? 'Balas laporan pelanggan...'
                      : 'Tulis pesan ke Admin CS...'
                  }
                  disabled={!myUserId || (isAdmin && !selectedUserId)}
                  className="flex-1 min-w-0 h-9 text-xs px-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 disabled:bg-gray-100 transition"
                />
                <button
                  type="submit"
                  disabled={
                    !myUserId ||
                    isSending ||
                    (isAdmin && !selectedUserId) ||
                    (!draft.trim() && !attachedImage)
                  }
                  className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap transition active:scale-95"
                >
                  {isSending ? (
                    <RefreshCw
                      className="w-3.5 h-3.5 animate-spin"
                      strokeWidth={2.4}
                    />
                  ) : (
                    <Send className="w-3.5 h-3.5" strokeWidth={2.2} />
                  )}
                  <span>{isSending ? '' : 'Kirim'}</span>
                </button>
              </form>
            </>
          ) : null}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          if (!isOpen && isAdmin) {
            setActiveTab('customer');
            setAdminView('list');
            setSelectedUserId(null);
            setMessages([]);
          }
          setIsOpen((prev) => !prev);
        }}
        className="relative w-11 h-11 md:w-12 md:h-12 rounded-full bg-gradient-to-br from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white shadow-md shadow-orange-500/30 md:shadow-lg md:shadow-orange-500/35 ring-2 ring-white/90 md:ring-0 flex items-center justify-center cursor-pointer transition active:scale-95 shrink-0"
        aria-label="Buka panel CS"
      >
        {isOpen ? (
          <X className="w-[19px] h-[19px] md:w-5 md:h-5" strokeWidth={2.5} />
        ) : (
          <Headphones className="w-[19px] h-[19px] md:w-5 md:h-5" strokeWidth={2.2} />
        )}
        {!isOpen && totalBadge > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] md:min-w-5 md:h-5 px-1 rounded-full bg-gray-900 text-white text-[9px] md:text-[10px] font-bold flex items-center justify-center shadow ring-2 ring-white">
            {totalBadge > 99 ? '99+' : totalBadge}
          </span>
        )}
      </button>
    </div>

    {previewImageUrl && (
      <div
        onClick={() => setPreviewImageUrl(null)}
        className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Pratinjau penuh gambar"
      >
        <div className="fixed top-4 right-4 flex items-center gap-2 z-10">
          {/^https?:\/\//i.test(previewImageUrl) && (
            <a
              href={previewImageUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold border border-white/20 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={2.2} />
              Buka Asli
            </a>
          )}
          <button
            type="button"
            onClick={() => setPreviewImageUrl(null)}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center cursor-pointer transition"
            aria-label="Tutup pratinjau gambar"
          >
            <X className="w-4 h-4" strokeWidth={2.4} />
          </button>
        </div>
        <img
          src={previewImageUrl}
          alt="Pratinjau penuh lampiran laporan"
          onClick={(e) => e.stopPropagation()}
          className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl select-none"
        />
      </div>
    )}
    </>
  );
}
