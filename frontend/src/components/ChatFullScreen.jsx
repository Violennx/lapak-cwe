'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ShieldAlert,
  MoreVertical,
  MessageCircle,
  MapPin,
  Zap,
  Star,
  Check,
  CheckCheck,
  CheckCircle2,
  X,
  Tag,
  Ban,
  Send,
} from 'lucide-react';

export default function ChatFullScreen({
  isOpen,
  onClose,
  currentUser,
  initialRoomId = null,
  onRefreshProducts,
  onOpenRules,
  onOpenReview,
  onSelectSellerProfile,
  showToast,
}) {
  const [rooms, setRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(initialRoomId);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Modal input penawaran harga (Make Offer)
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerNote, setOfferNote] = useState(
    'Bisa COD di Kantin Utama kampus hari ini?'
  );

  // Menu titik tiga (Batalkan COD / Tandai Terjual)
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (initialRoomId) {
      setActiveRoomId(initialRoomId);
    }
  }, [initialRoomId]);

  const fetchChatData = async () => {
    if (!isOpen || !currentUser?.id_user) return;
    try {
      const url = activeRoomId
        ? `/api/chat?id_user=${currentUser.id_user}&id_room=${activeRoomId}`
        : `/api/chat?id_user=${currentUser.id_user}`;
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setRooms(data.rooms || []);
        if (activeRoomId) {
          setMessages(data.messages || []);
        }
      }
    } catch (err) {
      console.error('Gagal memuat chat:', err);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    fetchChatData();
    const interval = setInterval(fetchChatData, 3000);
    return () => clearInterval(interval);
  }, [isOpen, activeRoomId, currentUser?.id_user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!isOpen) return null;

  const activeRoom =
    rooms.find((r) => Number(r.id_room) === Number(activeRoomId)) || null;
  const isBuyer = activeRoom
    ? Number(currentUser?.id_user) === Number(activeRoom.id_pembeli)
    : false;
  const isSeller = activeRoom
    ? Number(currentUser?.id_user) === Number(activeRoom.id_penjual)
    : false;

  const partnerName = activeRoom
    ? isBuyer
      ? activeRoom.nama_penjual
      : activeRoom.nama_pembeli
    : '';
  const partnerAvatar = activeRoom
    ? isBuyer
      ? activeRoom.avatar_penjual
      : activeRoom.avatar_pembeli
    : '';
  const partnerCity = activeRoom
    ? (isBuyer ? activeRoom.kota_penjual : activeRoom.kota_pembeli) ||
      'Kampus CWE'
    : 'Kampus CWE';

  const handleAction = async (payload) => {
    if (!activeRoomId || !currentUser?.id_user || isSending) return;
    setIsSending(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_room: activeRoomId,
          id_pengirim: currentUser.id_user,
          ...payload,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await fetchChatData();
        if (
          ['accept_offer', 'cancel_offer', 'mark_sold'].includes(payload.action) &&
          onRefreshProducts
        ) {
          onRefreshProducts();
        }
      } else {
        showToast?.(data.error || 'Gagal memproses aksi chat');
      }
    } catch (err) {
      showToast?.('Terjadi kesalahan jaringan');
    } finally {
      setIsSending(false);
    }
  };

  const handleSendText = async (customText) => {
    const text = (customText ?? inputText).trim();
    if (!text) return;
    if (!customText) setInputText('');
    await handleAction({ action: 'send_message', isi_pesan: text });
  };

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    const numericPrice = Number(String(offerPrice).replace(/\D/g, ''));
    if (!numericPrice || numericPrice <= 0) {
      showToast?.('Masukkan nominal penawaran yang valid');
      return;
    }
    setIsOfferModalOpen(false);
    await handleAction({
      action: 'make_offer',
      nominal_tawaran: numericPrice,
      isi_pesan: offerNote.trim()
        ? `Membuat tawaran Rp ${numericPrice.toLocaleString('id-ID')} (${offerNote.trim()})`
        : `Membuat tawaran Rp ${numericPrice.toLocaleString('id-ID')}`,
    });
    showToast?.('Penawaran berhasil dikirim ke penjual');
  };

  const openMakeOfferModal = () => {
    setOfferPrice(String(Math.round(Number(activeRoom?.harga_produk || 0))));
    setIsOfferModalOpen(true);
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  const itemStatus =
    activeRoom?.status_tawaran === 'sold' ||
    activeRoom?.status_barang === 'terjual'
      ? 'TERJUAL'
      : activeRoom?.status_tawaran === 'accepted' ||
        activeRoom?.status_barang === 'dipesan'
      ? 'DIPESAN'
      : 'TERSEDIA';

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col md:flex-row text-gray-900">
      {/* ==================== PANEL KIRI: DAFTAR OBROLAN (INBOX) ==================== */}
      <div
        className={`${
          activeRoomId ? 'hidden md:flex' : 'flex'
        } w-full md:w-80 lg:w-96 border-r border-gray-200/80 flex-col h-full bg-white shrink-0`}
      >
        <div className="h-16 px-4 border-b border-gray-200/80 flex items-center gap-2.5 shrink-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 -ml-1.5 rounded-full hover:bg-orange-50 text-gray-700 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
            title="Kembali ke Beranda"
            aria-label="Kembali ke Beranda"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
          </button>
          <div className="min-w-0">
            <h2 className="font-extrabold text-base text-gray-900 leading-tight">
              Obrolan Transaksi
            </h2>
            <p className="text-[11px] text-gray-500">Negosiasi & jadwal COD</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {rooms.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500 space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                <MessageCircle className="w-6 h-6" strokeWidth={2} />
              </div>
              <p className="font-bold text-gray-800">Belum ada obrolan</p>
              <p className="text-xs leading-relaxed">
                Klik tombol <strong>Chat</strong> pada barang yang kamu minati
                untuk mulai negosiasi COD.
              </p>
            </div>
          ) : (
            rooms.map((room) => {
              const roomIsBuyer =
                Number(currentUser?.id_user) === Number(room.id_pembeli);
              const otherName = roomIsBuyer
                ? room.nama_penjual
                : room.nama_pembeli;
              const otherAvatar = roomIsBuyer
                ? room.avatar_penjual
                : room.avatar_pembeli;
              const isSelected = Number(room.id_room) === Number(activeRoomId);

              return (
                <button
                  key={room.id_room}
                  type="button"
                  onClick={() => setActiveRoomId(room.id_room)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3 text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50/80 border-l-[3px] border-l-orange-500'
                      : 'hover:bg-gray-50 border-l-[3px] border-l-transparent'
                  }`}
                >
                  {otherAvatar ? (
                    <img
                      src={otherAvatar}
                      alt={otherName}
                      className="w-11 h-11 rounded-full object-cover border border-gray-200 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-extrabold flex items-center justify-center shrink-0 shadow-2xs">
                      {(otherName || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-gray-900 truncate">
                        {otherName}
                      </p>
                      <span className="text-[11px] text-gray-400 shrink-0">
                        {formatTime(room.last_time || room.updated_at)}
                      </span>
                    </div>
                    {room.nama_barang && (
                      <p className="text-[11px] font-semibold text-orange-600 truncate">
                        {room.nama_barang}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-gray-500 truncate">
                        {room.last_message || 'Mulai obrolan...'}
                      </p>
                      {Number(room.unread_count) > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-gradient-to-r from-red-600 to-orange-500 text-white rounded-full inline-flex items-center justify-center shrink-0">
                          {room.unread_count}
                        </span>
                      )}
                    </div>
                  </div>

                  {room.foto_produk && (
                    <img
                      src={room.foto_produk}
                      alt={room.nama_barang}
                      className="w-11 h-11 rounded-xl object-cover border border-gray-200 shrink-0"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ==================== PANEL KANAN: RUANG CHAT PENUH ==================== */}
      <div
        className={`${
          activeRoomId ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col h-full bg-gray-50/70 relative min-w-0`}
      >
        {!activeRoom ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center space-y-2">
            <div className="w-14 h-14 rounded-3xl bg-white border border-gray-200 text-orange-500 flex items-center justify-center shadow-2xs mb-1">
              <MessageCircle className="w-7 h-7" strokeWidth={1.9} />
            </div>
            <p className="text-sm font-bold text-gray-700">
              Pilih obrolan untuk melihat pesan
            </p>
            <p className="text-xs text-gray-500 max-w-xs">
              Semua riwayat negosiasi & penawaran harga COD tersimpan otomatis.
            </p>
          </div>
        ) : (
          <>
            {/* 1. HEADER ATAS */}
            <div className="h-16 px-3 sm:px-5 border-b border-gray-200/80 flex items-center justify-between bg-white/95 backdrop-blur-md shrink-0 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 768 && rooms.length > 1) {
                      setActiveRoomId(null);
                    } else {
                      onClose();
                    }
                  }}
                  className="w-9 h-9 -ml-1.5 rounded-full hover:bg-orange-50 text-gray-800 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
                  title="Kembali"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
                </button>

                <div
                  onClick={() => onSelectSellerProfile?.(partnerName)}
                  className="min-w-0 cursor-pointer group"
                >
                  <h3 className="font-bold text-sm sm:text-base text-gray-900 group-hover:text-orange-600 truncate transition-colors leading-tight">
                    {partnerName}
                  </h3>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-orange-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    Aktif di Kampus CWE
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 relative shrink-0">
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="w-9 h-9 rounded-full hover:bg-amber-50 text-gray-700 hover:text-amber-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
                  title="Aturan & Keamanan COD"
                  aria-label="Aturan & Keamanan COD"
                >
                  <ShieldAlert className="w-5 h-5" strokeWidth={2} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  className="w-9 h-9 rounded-full hover:bg-orange-50 text-gray-700 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
                  title="Opsi Transaksi"
                  aria-label="Opsi Transaksi"
                >
                  <MoreVertical className="w-5 h-5" strokeWidth={2.1} />
                </button>

                {isMenuOpen && (
                  <div className="absolute right-0 top-11 w-52 bg-white border border-gray-200 rounded-2xl shadow-xl py-1.5 z-30 text-xs">
                    {activeRoom.status_tawaran === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuOpen(false);
                          handleAction({ action: 'cancel_offer' });
                        }}
                        className="w-full px-4 py-2.5 text-left text-red-600 hover:bg-red-50 font-semibold cursor-pointer"
                      >
                        Batalkan COD / Pesanan
                      </button>
                    )}
                    {isSeller && activeRoom.status_tawaran === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuOpen(false);
                          handleAction({ action: 'mark_sold' });
                        }}
                        className="w-full px-4 py-2.5 text-left text-orange-700 hover:bg-orange-50 font-semibold cursor-pointer"
                      >
                        Tandai Terjual (Sold)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onClose();
                      }}
                      className="w-full px-4 py-2.5 text-left text-gray-700 hover:bg-gray-50 font-medium cursor-pointer"
                    >
                      Tutup Halaman Chat
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2. BAR KARTU PRODUK & TOMBOL AKSI TRANSAKSI */}
            {activeRoom.id_barang && (
              <div className="px-4 py-3 border-b border-gray-200/80 bg-white shrink-0 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
                    <img
                      src={
                        activeRoom.foto_produk ||
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&q=80'
                      }
                      alt={activeRoom.nama_barang}
                      className="w-full h-full object-cover"
                    />
                    {itemStatus !== 'TERSEDIA' && (
                      <span
                        className={`absolute bottom-0 inset-x-0 text-[9px] font-extrabold text-white text-center py-0.5 tracking-wider ${
                          itemStatus === 'DIPESAN'
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                            : 'bg-gray-900/90'
                        }`}
                      >
                        {itemStatus}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {activeRoom.nama_barang}
                    </p>
                    <p className="text-sm font-extrabold text-gray-900 mt-0.5">
                      Rp{' '}
                      {Number(
                        activeRoom.harga_tawaran || activeRoom.harga_produk || 0
                      ).toLocaleString('id-ID')}
                      {activeRoom.harga_tawaran &&
                        Number(activeRoom.harga_tawaran) !==
                          Number(activeRoom.harga_produk) && (
                          <span className="ml-2 text-xs font-normal text-gray-400 line-through">
                            Rp{' '}
                            {Number(activeRoom.harga_produk).toLocaleString(
                              'id-ID'
                            )}
                          </span>
                        )}
                    </p>
                  </div>
                </div>

                {/* TOMBOL DINAMIS SESUAI FLOWCHART TRANSAKSI */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* A. PEMBELI: BUAT PENAWARAN */}
                  {isBuyer &&
                    ['none', 'rejected', 'cancelled'].includes(
                      activeRoom.status_tawaran
                    ) &&
                    itemStatus === 'TERSEDIA' && (
                      <button
                        type="button"
                        onClick={openMakeOfferModal}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95"
                      >
                        <Tag className="w-3.5 h-3.5" strokeWidth={2.3} />
                        Buat Penawaran
                      </button>
                    )}

                  {/* B. PEMBELI: PENAWARAN SEDANG MENUNGGU */}
                  {isBuyer && activeRoom.status_tawaran === 'pending' && (
                    <>
                      <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                        Menunggu konfirmasi penjual...
                      </span>
                      <button
                        type="button"
                        onClick={openMakeOfferModal}
                        className="px-3 py-1.5 rounded-xl border border-gray-300 bg-white hover:bg-orange-50 hover:border-orange-300 hover:text-orange-700 text-gray-700 text-xs font-semibold cursor-pointer transition"
                      >
                        Ubah Tawaran
                      </button>
                    </>
                  )}

                  {/* C. PENJUAL: TERIMA / TOLAK PENAWARAN */}
                  {isSeller && activeRoom.status_tawaran === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAction({ action: 'accept_offer' })}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95"
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                        Terima Tawaran
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction({ action: 'reject_offer' })}
                        className="px-4 py-1.5 rounded-xl border border-gray-300 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-gray-700 text-xs font-bold cursor-pointer transition"
                      >
                        Tolak
                      </button>
                    </>
                  )}

                  {/* D. STATUS DIPESAN (RESERVED): TANDAI TERJUAL / BATAL COD */}
                  {activeRoom.status_tawaran === 'accepted' && (
                    <>
                      {isSeller && (
                        <button
                          type="button"
                          onClick={() => handleAction({ action: 'mark_sold' })}
                          className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.4} />
                          Tandai Terjual
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAction({ action: 'cancel_offer' })}
                        className="px-3.5 py-1.5 rounded-xl border border-gray-300 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-gray-700 text-xs font-semibold cursor-pointer transition"
                      >
                        Batal COD
                      </button>
                    </>
                  )}

                  {/* E. STATUS TERJUAL (SOLD): TINGGALKAN ULASAN (KHUSUS PEMBELI) */}
                  {itemStatus === 'TERJUAL' && isBuyer && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenReview?.(
                          {
                            id: activeRoom.id_barang,
                            name: activeRoom.nama_barang,
                            store: activeRoom.nama_penjual,
                          },
                          partnerName
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95"
                    >
                      <Star className="w-3.5 h-3.5 fill-white" strokeWidth={2} />
                      Tinggalkan Ulasan
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3. AREA PESAN & KARTU IDENTITAS LAWAN BICARA */}
            <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-4 space-y-4">
              {/* Kartu Info Profil Lawan Bicara */}
              <div
                onClick={() => onSelectSellerProfile?.(partnerName)}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-gray-200/80 shadow-2xs cursor-pointer hover:border-orange-300 transition"
              >
                {partnerAvatar ? (
                  <img
                    src={partnerAvatar}
                    alt={partnerName}
                    className="w-14 h-14 rounded-full object-cover border-2 border-orange-100 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-xs">
                    {(partnerName || 'U').charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="space-y-0.5 min-w-0">
                  <h4 className="font-bold text-sm sm:text-base text-gray-900 truncate">
                    {partnerName}
                  </h4>
                  <p className="text-xs text-gray-600 flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" strokeWidth={2.2} />
                    {partnerCity}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full">
                      <Zap className="w-3 h-3" strokeWidth={2.3} />
                      Sangat Responsif
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-full">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" strokeWidth={2} />
                      5.0
                    </span>
                  </div>
                </div>
              </div>

              {/* Daftar Bubble Pesan */}
              {messages.map((msg) => {
                const isMine =
                  Number(msg.id_pengirim) === Number(currentUser?.id_user);
                const isOfferType = [
                  'offer',
                  'accept_offer',
                  'reject_offer',
                  'cancel_offer',
                  'mark_sold',
                ].includes(msg.tipe_pesan);

                const offerCardStyle =
                  msg.tipe_pesan === 'accept_offer'
                    ? 'bg-emerald-50 border-emerald-200 text-gray-900'
                    : msg.tipe_pesan === 'mark_sold'
                    ? 'bg-gray-900 border-gray-800 text-white'
                    : msg.tipe_pesan === 'reject_offer' ||
                      msg.tipe_pesan === 'cancel_offer'
                    ? 'bg-red-50 border-red-200 text-gray-900'
                    : 'bg-orange-50/90 border-orange-200 text-gray-900';

                return (
                  <div
                    key={msg.id_pesan}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`flex items-end gap-2 max-w-[84%] sm:max-w-[66%] ${
                        isMine ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      {!isMine &&
                        (partnerAvatar ? (
                          <img
                            src={partnerAvatar}
                            alt={partnerName}
                            className="w-6 h-6 rounded-full object-cover shrink-0 mb-1 border border-gray-200"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mb-1">
                            {(partnerName || 'U').charAt(0).toUpperCase()}
                          </div>
                        ))}

                      {isOfferType ? (
                        <div
                          className={`px-4 py-3 rounded-2xl border shadow-2xs space-y-1 ${offerCardStyle}`}
                        >
                          <p
                            className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                              msg.tipe_pesan === 'mark_sold'
                                ? 'text-amber-300'
                                : msg.tipe_pesan === 'accept_offer'
                                ? 'text-emerald-700'
                                : msg.tipe_pesan === 'reject_offer' ||
                                  msg.tipe_pesan === 'cancel_offer'
                                ? 'text-red-700'
                                : 'text-orange-700'
                            }`}
                          >
                            {msg.tipe_pesan === 'offer' && (
                              <>
                                <Tag className="w-3.5 h-3.5" strokeWidth={2.3} />
                                Membuat tawaran
                              </>
                            )}
                            {msg.tipe_pesan === 'accept_offer' && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.3} />
                                Menerima tawaran
                              </>
                            )}
                            {msg.tipe_pesan === 'reject_offer' && (
                              <>
                                <Ban className="w-3.5 h-3.5" strokeWidth={2.3} />
                                Menolak tawaran
                              </>
                            )}
                            {msg.tipe_pesan === 'cancel_offer' && (
                              <>
                                <Ban className="w-3.5 h-3.5" strokeWidth={2.3} />
                                Transaksi COD Dibatalkan
                              </>
                            )}
                            {msg.tipe_pesan === 'mark_sold' && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.3} />
                                Barang Terjual
                              </>
                            )}
                          </p>
                          {Number(msg.nominal_tawaran) > 0 && (
                            <p className="text-base font-extrabold tracking-tight">
                              Rp{' '}
                              {Number(msg.nominal_tawaran).toLocaleString(
                                'id-ID'
                              )}
                            </p>
                          )}
                          <p
                            className={`text-xs leading-relaxed ${
                              msg.tipe_pesan === 'mark_sold'
                                ? 'text-gray-300'
                                : 'text-gray-600'
                            }`}
                          >
                            {msg.isi_pesan}
                          </p>
                        </div>
                      ) : (
                        <div
                          className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed shadow-2xs ${
                            isMine
                              ? 'bg-gradient-to-br from-red-600 to-orange-500 text-white rounded-br-sm'
                              : 'bg-white border border-gray-200/90 text-gray-900 rounded-bl-sm'
                          }`}
                        >
                          {msg.isi_pesan}
                        </div>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-[10px] text-gray-400 mt-1 px-1">
                      {isMine && Number(msg.dibaca) === 1 && (
                        <>
                          <CheckCheck
                            className="w-3.5 h-3.5 text-orange-500"
                            strokeWidth={2.2}
                          />
                          <span>Terlihat ·</span>
                        </>
                      )}
                      {formatTime(msg.created_at)}
                    </span>
                  </div>
                );
              })}

              <div ref={messagesEndRef} />
            </div>

            {/* 4. QUICK REPLY & INPUT BAR BAWAH */}
            <div className="bg-white border-t border-gray-200/80 px-3 sm:px-5 pt-2.5 pb-3 shrink-0 space-y-2.5">
              <p className="text-[11px] font-semibold text-gray-500">
                Pilih pesan cepat atau ketik di bawah...
              </p>

              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {[
                  'Bagaimana cara saya bayarnya?',
                  'Di mana bisa bertemu?',
                  'Masih ready kak?',
                  'Bisa COD di kantin?',
                ].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => handleSendText(quick)}
                    className="px-3.5 py-1.5 rounded-full border border-gray-200 bg-gray-50 hover:border-orange-400 hover:bg-orange-50 hover:text-orange-700 text-xs font-medium text-gray-700 whitespace-nowrap cursor-pointer transition active:scale-95"
                  >
                    {quick}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendText();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Ketik pesan kamu disini..."
                  className="flex-1 min-w-0 bg-gray-100 border border-transparent focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 text-gray-900 placeholder-gray-400 rounded-xl px-4 py-2.5 text-sm focus:outline-none transition"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isSending}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 disabled:opacity-50 text-white text-sm font-bold shadow-xs cursor-pointer transition active:scale-95 shrink-0"
                >
                  <Send className="w-4 h-4" strokeWidth={2.2} />
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </form>
            </div>
          </>
        )}
      </div>

      {/* ==================== MODAL BUAT PENAWARAN (MAKE OFFER) ==================== */}
      {isOfferModalOpen && (
        <div
          onClick={() => setIsOfferModalOpen(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitOffer}
            className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl border border-gray-100"
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Tag className="w-4 h-4" strokeWidth={2.3} />
                </span>
                <h3 className="font-extrabold text-base text-gray-900">
                  Buat Penawaran Harga
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOfferModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 text-gray-500 flex items-center justify-center cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" strokeWidth={2.3} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Harga Penawaran (Rp)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-500">
                  Rp
                </span>
                <input
                  type="number"
                  required
                  min="100"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 rounded-xl pl-10 pr-3.5 py-2.5 text-base font-extrabold text-gray-900 focus:outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Catatan Waktu & Titik Temu COD
              </label>
              <input
                type="text"
                value={offerNote}
                onChange={(e) => setOfferNote(e.target.value)}
                placeholder="Contoh: COD Kantin Utama jam 12 siang"
                className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none transition"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-extrabold text-sm shadow-sm transition active:scale-[0.98] cursor-pointer"
            >
              Kirim Penawaran
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
