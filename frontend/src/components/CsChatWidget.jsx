'use client';
import { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';



export default function CsChatWidget({ currentUser, onReviewsChanged, onShowToast }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const [reviewReports, setReviewReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const fetchReviewReports = async () => {
    try {
      setIsLoadingReports(true);
      const res = await fetch('/api/reviews?mode=reports', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reports)) setReviewReports(data.reports);
    } catch (err) {
      console.error('Gagal memuat laporan ulasan:', err);
    } finally {
      setIsLoadingReports(false);
    }
  };
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isSending, setIsSending] = useState(false);
  const endRef = useRef(null);
  const fileInputRef = useRef(null);

  const isAdmin = currentUser?.role === 'admin';

  const fetchData = async () => {
    if (!currentUser?.id_user) return;
    try {
      if (isAdmin) {
        const res = await fetch('/api/cs-chat?role=admin');
        const data = await res.json();
        if (data.conversations) {
          setConversations(data.conversations);
          setUnreadCount(Number(data.unreadCount || 0));
        }
        if (selectedUserId) {
          const msgRes = await fetch('/api/cs-chat?role=admin&target_user_id=' + selectedUserId);
          const msgData = await msgRes.json();
          if (msgData.messages) setMessages(msgData.messages);
        }
      } else {
        const res = await fetch('/api/cs-chat?role=user&id_user=' + currentUser.id_user);
        const data = await res.json();
        if (data.messages) {
          setMessages(data.messages);
          setUnreadCount(Number(data.unreadCount || 0));
        }
      }
    } catch {}
  };

  useEffect(() => { if (activeTab === 'review') fetchReviewReports(); }, [activeTab]);
  useEffect(() => {
    if (!currentUser?.id_user) return;
    fetchData();
    const timer = setInterval(fetchData, 6000);
    return () => clearInterval(timer);
  }, [currentUser?.id_user, isAdmin, selectedUserId]);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (!isAdmin && currentUser?.id_user && unreadCount > 0) {
        fetch('/api/cs-chat', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_user: currentUser.id_user, reader_role: 'user' }),
        }).then(() => setUnreadCount(0));
      }
    }
  }, [isOpen, messages.length]);

  const handleOpenConversation = async (uid) => {
    setSelectedUserId(uid);
    const res = await fetch('/api/cs-chat?role=admin&target_user_id=' + uid);
    const data = await res.json();
    if (data.messages) setMessages(data.messages);

    await fetch('/api/cs-chat', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_user: uid, reader_role: 'admin' }),
    });
    fetchData();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const targetUid = isAdmin ? selectedUserId : currentUser?.id_user;
    if (!targetUid || (!text.trim() && !selectedFile)) return;

    setIsSending(true);
    try {
      let uploadedUrl = '';
      if (selectedFile) {
        const ext = selectedFile.name.split('.').pop() || 'jpg';
        const filePath = 'cs-reports/' + Date.now() + '-' + Math.random().toString(36).substring(2, 8) + '.' + ext;
        const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const sbKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (!sbUrl || !sbKey) throw new Error('Konfigurasi Supabase belum tersedia di server.');
        const supabase = createClient(sbUrl, sbKey);
        const { error: uploadErr } = await supabase.storage
          .from('product-images')
          .upload(filePath, selectedFile);
        if (uploadErr) throw new Error('Gagal mengunggah gambar: ' + uploadErr.message);
        const { data: pub } = supabase.storage.from('product-images').getPublicUrl(filePath);
        uploadedUrl = pub.publicUrl;
      }

      const res = await fetch('/api/cs-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_user: targetUid,
          sender_role: isAdmin ? 'admin' : 'user',
          pesan: text.trim(),
          gambar_url: uploadedUrl || null,
        }),
      });
      const data = await res.json();
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
        setText('');
        clearImage();
        fetchData();
      }
    } catch (err) {
      alert(err.message || 'Gagal mengirim pesan.');
    } finally {
      setIsSending(false);
    }
  };

  if (!currentUser) return null;

  const selectedConv = conversations.find((c) => Number(c.id_user) === Number(selectedUserId));

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="mb-3 w-[320px] sm:w-[360px] h-[440px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-teal-600 text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {isAdmin && selectedUserId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUserId(null);
                    setMessages([]);
                  }}
                  className="text-white/90 hover:text-white text-sm font-bold pr-1 cursor-pointer"
                >
                  ←
                </button>
              )}
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm shrink-0">
                🎧
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  {isAdmin
                    ? selectedConv
                      ? selectedConv.nama || 'Pengguna'
                      : 'Kotak Masuk Laporan CS'
                    : 'Customer Service Lapak CWE'}
                </p>
                <p className="text-[10px] text-teal-100 truncate">
                  {isAdmin ? 'Panel Admin CS' : 'Laporkan kendala atau produk terlarang'}
                </p>
              </div>
          <div className="flex gap-1.5 px-3 py-2 bg-gray-50 border-b border-gray-200 text-xs font-semibold">
            <button type="button" onClick={() => setActiveTab('chat')} className={`px-3 py-1 rounded-lg cursor-pointer ${activeTab === 'chat' ? 'bg-teal-600 text-white' : 'bg-white text-gray-700 border border-gray-200'}`}>Chat CS</button>
            <button type="button" onClick={() => setActiveTab('review')} className={`px-3 py-1 rounded-lg cursor-pointer ${activeTab === 'review' ? 'bg-rose-600 text-white' : 'bg-white text-gray-700 border border-gray-200'}`}>Review</button>
          </div>
      {activeTab === 'review' && (
        <div className="p-3 space-y-2.5 max-h-80 overflow-y-auto text-xs bg-white">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-gray-900">🚩 Laporan Ulasan</span>
            <button type="button" onClick={fetchReviewReports} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold cursor-pointer">
              {isLoadingReports ? 'Memuat...' : 'Muat Ulang'}
            </button>
          </div>
          {reviewReports.length === 0 ? (
            <p className="text-[11px] text-gray-500 py-4 text-center">Belum ada laporan ulasan.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {reviewReports.map((rep) => (
                <div key={rep.id_report || `${rep.id_ulasan}-${rep.id_user}`} className="py-2 space-y-1.5">
                  <p className="font-semibold text-gray-900">Ulasan #{rep.id_ulasan} • {rep.status || 'pending'}</p>
                  <p className="text-gray-600">Alasan: {rep.alasan || '-'}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={async () => {
                      const res = await fetch(`/api/reviews?id_ulasan=${rep.id_ulasan}`, { method: 'DELETE' });
                      if (res.ok) {
                        setReviewReports((prev) => prev.filter((x) => Number(x.id_ulasan) !== Number(rep.id_ulasan)));
                        if (typeof onReviewsChanged === 'function') onReviewsChanged();
                        if (typeof onShowToast === 'function') onShowToast('Ulasan & laporannya dihapus.');
                      }
                    }} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer">Hapus Ulasan</button>
                    <button type="button" onClick={() => setReviewReports((prev) => prev.filter((x) => (x.id_report ?? x.id_ulasan) !== (rep.id_report ?? rep.id_ulasan)))} className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-semibold cursor-pointer">Sembunyikan</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
{activeTab === 'review' ? (
  <div className="p-3 space-y-2.5 max-h-80 overflow-y-auto text-xs">
    <div className="flex items-center justify-between gap-2">
      <span className="font-bold text-gray-900">🚩 Laporan Ulasan</span>
      <button type="button" onClick={fetchReviewReports} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold cursor-pointer">
        {isLoadingReports ? 'Memuat...' : 'Muat Ulang'}
      </button>
    </div>
    {reviewReports.length === 0 ? (
      <p className="text-[11px] text-gray-500 py-4 text-center">Belum ada laporan ulasan.</p>
    ) : (
      <div className="divide-y divide-gray-100">
        {reviewReports.map((rep) => (
          <div key={rep.id_report || `${rep.id_ulasan}-${rep.id_user}`} className="py-2 space-y-1.5">
            <p className="font-semibold text-gray-900">Ulasan #{rep.id_ulasan} • {rep.status || 'pending'}</p>
            <p className="text-gray-600">Alasan: {rep.alasan || '-'}</p>
            <div className="flex gap-2">
              <button type="button" onClick={async () => {
                const res = await fetch(`/api/reviews?id_ulasan=${rep.id_ulasan}`, { method: 'DELETE' });
                if (res.ok) {
                  setReviewReports((prev) => prev.filter((x) => Number(x.id_ulasan) !== Number(rep.id_ulasan)));
                  if (typeof onReviewsChanged === 'function') onReviewsChanged();
                  if (typeof onShowToast === 'function') onShowToast('Ulasan & laporannya dihapus.');
                }
              }} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer">Hapus Ulasan</button>
              <button type="button" onClick={() => setReviewReports((prev) => prev.filter((x) => (x.id_report ?? x.id_ulasan) !== (rep.id_report ?? rep.id_ulasan)))} className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-semibold cursor-pointer">Sembunyikan</button>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
) : (
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white text-lg leading-none cursor-pointer"
            >
              ×
            </button>
          </div>

          {/* Body: Daftar Percakapan (Admin) atau Isi Pesan */}
          {isAdmin && !selectedUserId ? (
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100 bg-gray-50">
              {conversations.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 text-gray-500">
                  <span className="text-3xl mb-2">📭</span>
                  <p className="text-xs font-semibold">Belum ada laporan masuk</p>
                  <p className="text-[11px] mt-0.5">Pesan dari pengguna akan muncul di sini.</p>
                </div>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id_user}
                    type="button"
                    onClick={() => handleOpenConversation(c.id_user)}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-2.5 bg-white hover:bg-teal-50/50 text-left cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                        {c.foto_profil ? (
                          <img src={c.foto_profil} alt="" className="w-full h-full object-cover" />
                        ) : (
                          (c.nama || 'U').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">{c.nama || 'Pengguna'}</p>
                        <p className="text-[11px] text-gray-500 truncate">{c.last_message}</p>
                      </div>
                    </div>
                    {Number(c.unread_count) > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {c.unread_count}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-gray-50">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-6 text-gray-500">
                    <span className="text-3xl mb-2">💬</span>
                    <p className="text-xs font-semibold">Ada kendala atau laporan?</p>
                    <p className="text-[11px] mt-0.5">
                      Kirim pesan atau unggah tangkapan layar bukti untuk ditinjau Admin CS.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = (isAdmin && m.sender_role === 'admin') || (!isAdmin && m.sender_role === 'user');
                    return (
                      <div key={m.id_cs_msg} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs space-y-1.5 shadow-xs ${
                            isMine
                              ? 'bg-teal-600 text-white rounded-br-sm'
                              : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                          }`}
                        >
                          {m.gambar_url && (
                            <a href={m.gambar_url} target="_blank" rel="noreferrer">
                              <img
                                src={m.gambar_url}
                                alt="Lampiran bukti"
                                className="max-w-full max-h-44 rounded-lg object-contain bg-black/5"
                              />
                            </a>
                          )}
                          {m.pesan && <p className="whitespace-pre-wrap leading-relaxed">{m.pesan}</p>}
                          <p className={`text-[9px] text-right ${isMine ? 'text-teal-100' : 'text-gray-400'}`}>
                            {m.sender_role === 'admin' ? 'Admin CS • ' : ''}
                            {m.created_at
                              ? new Date(m.created_at).toLocaleTimeString('id-ID', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {/* Preview gambar sebelum kirim */}
              {previewUrl && (
                <div className="px-3 py-2 bg-white border-t border-gray-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <img src={previewUrl} alt="Preview" className="w-10 h-10 rounded-lg object-cover border border-gray-200" />
                    <span className="text-[11px] text-gray-600 truncate">{selectedFile?.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="text-red-500 text-xs font-bold px-1.5 cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              )}

              {/* Input bar */}
              <form onSubmit={handleSend} className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-1.5 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Lampirkan tangkapan layar"
                  className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-base shrink-0 cursor-pointer transition"
                >
                  📷
                </button>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Tulis laporan atau pesan..."
                  className="flex-1 bg-gray-100 rounded-full px-3.5 py-2 text-xs text-gray-800 outline-none focus:ring-2 focus:ring-teal-500/40"
                />
                <button
                  type="submit"
                  disabled={isSending || (!text.trim() && !selectedFile)}
                  className="px-3.5 py-2 rounded-full bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer transition"
                >
                  {isSending ? '...' : 'Kirim'}
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Tombol Bubble Mengambang */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="relative w-14 h-14 rounded-full bg-teal-600 hover:bg-teal-700 text-white shadow-lg flex items-center justify-center text-2xl cursor-pointer transition transform hover:scale-105"
        aria-label="Chat Customer Service"
      >
        <span>{isOpen ? '×' : '🎧'}</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-red-600 text-white text-[11px] font-extrabold flex items-center justify-center border-2 border-white shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    
  )}</div>
  );
}


