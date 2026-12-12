'use client';

import React, { useState, useEffect, useRef } from 'react';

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
  const [offerNote, setOfferNote] = useState('Bisa COD di Kantin Utama kampus hari ini?');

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

  const activeRoom = rooms.find((r) => Number(r.id_room) === Number(activeRoomId)) || null;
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
    ? (isBuyer ? activeRoom.kota_penjual : activeRoom.kota_pembeli) || 'Kampus CWE'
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

  // Tentukan badge status barang (DIPESAN / TERJUAL / TERSEDIA)
  const itemStatus =
    activeRoom?.status_tawaran === 'sold' || activeRoom?.status_barang === 'terjual'
      ? 'TERJUAL'
      : activeRoom?.status_tawaran === 'accepted' || activeRoom?.status_barang === 'dipesan'
      ? 'DIPESAN'
      : 'TERSEDIA';

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col md:flex-row text-gray-900">
      {/* ==================== PANEL KIRI: DAFTAR OBROLAN (INBOX) ==================== */}
      <div
        className={`${
          activeRoomId ? 'hidden md:flex' : 'flex'
        } w-full md:w-80 lg:w-96 border-r border-gray-200 flex-col h-full bg-white shrink-0`}
      >
        <div className="h-14 px-4 border-b border-gray-200 flex items-center gap-3 shrink-0">
          <button
            onClick={onClose}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-gray-100 text-gray-700 cursor-pointer"
            title="Kembali ke Beranda"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="font-bold text-base text-gray-900">Obrolan Transaksi</h2>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {rooms.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500 space-y-2">
              <p className="font-medium text-gray-700">Belum ada obrolan</p>
              <p className="text-xs">
                Klik tombol <strong>Chat</strong> pada barang yang kamu minati untuk mulai negosiasi COD.
              </p>
            </div>
          ) : (
            rooms.map((room) => {
              const roomIsBuyer = Number(currentUser?.id_user) === Number(room.id_pembeli);
              const otherName = roomIsBuyer ? room.nama_penjual : room.nama_pembeli;
              const otherAvatar = roomIsBuyer ? room.avatar_penjual : room.avatar_pembeli;
              const isSelected = Number(room.id_room) === Number(activeRoomId);

              return (
                <button
                  key={room.id_room}
                  onClick={() => setActiveRoomId(room.id_room)}
                  className={`w-full px-4 py-3 flex items-center gap-3 text-left transition cursor-pointer ${
                    isSelected ? 'bg-teal-50/70' : 'hover:bg-gray-50'
                  }`}
                >
                  {otherAvatar ? (
                    <img
                      src={otherAvatar}
                      alt={otherName}
                      className="w-11 h-11 rounded-full object-cover border border-gray-200 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center shrink-0">
                      {(otherName || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-gray-900 truncate">{otherName}</p>
                      <span className="text-[11px] text-gray-400 shrink-0">
                        {formatTime(room.last_time || room.updated_at)}
                      </span>
                    </div>
                    {room.nama_barang && (
                      <p className="text-[11px] font-medium text-teal-700 truncate">
                        {room.nama_barang}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-gray-500 truncate">
                        {room.last_message || 'Mulai obrolan...'}
                      </p>
                      {Number(room.unread_count) > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-teal-600 text-white rounded-full">
                          {room.unread_count}
                        </span>
                      )}
                    </div>
                  </div>

                  {room.foto_produk && (
                    <img
                      src={room.foto_produk}
                      alt={room.nama_barang}
                      className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ==================== PANEL KANAN: RUANG CHAT PENUH (MIRIP CAROUSELL) ==================== */}
      <div
        className={`${
          activeRoomId ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col h-full bg-white relative`}
      >
        {!activeRoom ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
            <p className="text-sm font-medium text-gray-600">Pilih obrolan untuk melihat pesan</p>
            <p className="text-xs mt-1">Semua riwayat negosiasi & penawaran harga tersimpan otomatis.</p>
          </div>
        ) : (
          <>
            {/* 1. HEADER ATAS (MIRIP REFERENSI GAMBAR 2) */}
            <div className="h-14 px-3 sm:px-5 border-b border-gray-200 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => {
                    // Di mobile kembali ke list obrolan; jika dibuka langsung dari produk bisa tutup
                    if (window.innerWidth < 768 && rooms.length > 1) {
                      setActiveRoomId(null);
                    } else {
                      onClose();
                    }
                  }}
                  className="p-1.5 -ml-1.5 rounded-full hover:bg-gray-100 text-gray-800 cursor-pointer"
                  title="Kembali"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                </button>

                <div
                  onClick={() => onSelectSellerProfile?.(partnerName)}
                  className="min-w-0 cursor-pointer"
                >
                  <h3 className="font-bold text-sm sm:text-base text-gray-900 truncate">
                    {partnerName}
                  </h3>
                  <p className="text-[11px] font-medium text-teal-600">
                    Aktif di Kampus CWE
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 relative">
                <button
                  onClick={onOpenRules}
                  className="p-2 rounded-full hover:bg-gray-100 text-gray-700 cursor-pointer"
                  title="Aturan & Keamanan COD"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </button>

                <button
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  className="p-2 rounded-full hover:bg-gray-100 text-gray-700 cursor-pointer"
                  title="Opsi Transaksi"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                  </svg>
                </button>

                {isMenuOpen && (
                  <div className="absolute right-0 top-11 w-48 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 z-30 text-xs">
                    {activeRoom.status_tawaran === 'accepted' && (
                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          handleAction({ action: 'cancel_offer' });
                        }}
                        className="w-full px-3.5 py-2 text-left text-red-600 hover:bg-red-50 font-medium cursor-pointer"
                      >
                        Batalkan COD / Pesanan
                      </button>
                    )}
                    {isSeller && activeRoom.status_tawaran === 'accepted' && (
                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          handleAction({ action: 'mark_sold' });
                        }}
                        className="w-full px-3.5 py-2 text-left text-teal-700 hover:bg-teal-50 font-medium cursor-pointer"
                      >
                        Tandai Terjual (Sold)
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onClose();
                      }}
                      className="w-full px-3.5 py-2 text-left text-gray-700 hover:bg-gray-50 cursor-pointer"
                    >
                      Tutup Halaman Chat
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2. BAR KARTU PRODUK & TOMBOL AKSI TRANSAKSI (MIRIP CAROUSELL) */}
            {activeRoom.id_barang && (
              <div className="px-4 py-3 border-b border-gray-200 bg-white shrink-0 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="relative w-13 h-13 rounded-lg overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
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
                          itemStatus === 'DIPESAN' ? 'bg-purple-700' : 'bg-gray-800'
                        }`}
                      >
                        {itemStatus}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {activeRoom.nama_barang}
                    </p>
                    <p className="text-sm font-bold text-gray-900">
                      Rp {Number(activeRoom.harga_tawaran || activeRoom.harga_produk || 0).toLocaleString('id-ID')}
                      {activeRoom.harga_tawaran &&
                        Number(activeRoom.harga_tawaran) !== Number(activeRoom.harga_produk) && (
                          <span className="ml-2 text-xs font-normal text-gray-400 line-through">
                            Rp {Number(activeRoom.harga_produk).toLocaleString('id-ID')}
                          </span>
                        )}
                    </p>
                  </div>
                </div>

                {/* TOMBOL DINAMIS SESUAI FLOWCHART TRANSAKSI */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* A. PEMBELI: BUAT PENAWARAN (MAKE OFFER) */}
                  {isBuyer &&
                    ['none', 'rejected', 'cancelled'].includes(activeRoom.status_tawaran) &&
                    itemStatus === 'TERSEDIA' && (
                      <button
                        onClick={openMakeOfferModal}
                        className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition"
                      >
                        Buat Penawaran
                      </button>
                    )}

                  {/* B. PEMBELI: PENAWARAN SEDANG MENUNGGU */}
                  {isBuyer && activeRoom.status_tawaran === 'pending' && (
                    <>
                      <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                        Menunggu konfirmasi penjual...
                      </span>
                      <button
                        onClick={openMakeOfferModal}
                        className="px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold cursor-pointer"
                      >
                        Ubah Tawaran
                      </button>
                    </>
                  )}

                  {/* C. PENJUAL: TERIMA / TOLAK PENAWARAN */}
                  {isSeller && activeRoom.status_tawaran === 'pending' && (
                    <>
                      <button
                        onClick={() => handleAction({ action: 'accept_offer' })}
                        className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition"
                      >
                        Terima Tawaran
                      </button>
                      <button
                        onClick={() => handleAction({ action: 'reject_offer' })}
                        className="px-4 py-1.5 rounded-lg border border-gray-300 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-gray-700 text-xs font-bold cursor-pointer transition"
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
                          onClick={() => handleAction({ action: 'mark_sold' })}
                          className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition"
                        >
                          Tandai Terjual
                        </button>
                      )}
                      <button
                        onClick={() => handleAction({ action: 'cancel_offer' })}
                        className="px-3.5 py-1.5 rounded-lg border border-gray-300 hover:bg-red-50 hover:text-red-600 text-gray-700 text-xs font-semibold cursor-pointer transition"
                      >
                        Batal COD
                      </button>
                    </>
                  )}

                  {/* E. STATUS TERJUAL (SOLD): TINGGALKAN ULASAN (KHUSUS PEMBELI) */}
                  {itemStatus === 'TERJUAL' && isBuyer && (
                    <button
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
                      className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition"
                    >
                      Tinggalkan Ulasan
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3. AREA PESAN & KARTU IDENTITAS LAWAN BICARA */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4 bg-white">
              {/* Kartu Info Profil Lawan Bicara di bagian atas chat (persis referensi Gambar 2) */}
              <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
                {partnerAvatar ? (
                  <img
                    src={partnerAvatar}
                    alt={partnerName}
                    className="w-16 h-16 rounded-full object-cover border border-gray-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-orange-600 text-white font-bold text-2xl flex items-center justify-center shrink-0">
                    {(partnerName || 'U').charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="space-y-0.5">
                  <h4 className="font-bold text-base text-gray-900">{partnerName}</h4>
                  <p className="text-xs text-gray-600 flex items-center gap-1">
                    <span>📍</span> {partnerCity}
                  </p>
                  <p className="text-xs font-semibold text-teal-600 flex items-center gap-1">
                    <span>⚡</span> Sangat Responsif
                  </p>
                  <p className="text-xs font-semibold text-gray-800">
                    5.0 <span className="text-teal-600">★★★★★</span>
                  </p>
                </div>
              </div>

              {/* Daftar Bubble Pesan */}
              {messages.map((msg) => {
                const isMine = Number(msg.id_pengirim) === Number(currentUser?.id_user);
                const isOfferType = [
                  'offer',
                  'accept_offer',
                  'reject_offer',
                  'cancel_offer',
                  'mark_sold',
                ].includes(msg.tipe_pesan);

                return (
                  <div
                    key={msg.id_pesan}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`flex items-end gap-2 max-w-[82%] sm:max-w-[65%] ${
                        isMine ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      {!isMine && (
                        partnerAvatar ? (
                          <img
                            src={partnerAvatar}
                            alt={partnerName}
                            className="w-6 h-6 rounded-full object-cover shrink-0 mb-1"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mb-1">
                            {(partnerName || 'U').charAt(0).toUpperCase()}
                          </div>
                        )
                      )}

                      {isOfferType ? (
                        <div
                          className={`px-4 py-3 rounded-2xl border ${
                            msg.tipe_pesan === 'accept_offer' || msg.tipe_pesan === 'mark_sold'
                              ? 'bg-teal-50/70 border-teal-200 text-gray-900'
                              : msg.tipe_pesan === 'reject_offer' || msg.tipe_pesan === 'cancel_offer'
                              ? 'bg-red-50/70 border-red-200 text-gray-900'
                              : 'bg-gray-100 border-gray-200 text-gray-900'
                          }`}
                        >
                          <p className="text-xs font-medium text-gray-700">
                            {msg.tipe_pesan === 'offer' && 'Membuat tawaran'}
                            {msg.tipe_pesan === 'accept_offer' && 'Menerima tawaran'}
                            {msg.tipe_pesan === 'reject_offer' && 'Menolak tawaran'}
                            {msg.tipe_pesan === 'cancel_offer' && 'Transaksi COD Dibatalkan'}
                            {msg.tipe_pesan === 'mark_sold' && 'Barang Terjual'}
                          </p>
                          {Number(msg.nominal_tawaran) > 0 && (
                            <p className="text-base font-extrabold text-gray-900 mt-0.5">
                              Rp {Number(msg.nominal_tawaran).toLocaleString('id-ID')}
                            </p>
                          )}
                          <p className="text-xs text-gray-600 mt-1">{msg.isi_pesan}</p>
                        </div>
                      ) : (
                        <div
                          className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMine
                              ? 'bg-gray-100 text-gray-900 rounded-br-sm'
                              : 'bg-white border border-gray-200 text-gray-900 rounded-bl-sm'
                          }`}
                        >
                          {msg.isi_pesan}
                        </div>
                      )}
                    </div>

                    <span className="text-[11px] text-gray-400 mt-1 px-1">
                      {isMine && Number(msg.dibaca) === 1 ? 'Terlihat · ' : ''}
                      {formatTime(msg.created_at)}
                    </span>
                  </div>
                );
              })}

              <div ref={messagesEndRef} />
            </div>

            {/* 4. QUICK REPLY & INPUT BAR BAWAH (PERSIS GAMBAR 2) */}
            <div className="bg-white border-t border-gray-100 px-3 sm:px-5 pt-2.5 pb-3 shrink-0 space-y-2.5">
              <p className="text-xs font-semibold text-gray-700">
                Pilih pesan atau ketik di bawah...
              </p>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {[
                  'Bagaimana cara saya bayarnya?',
                  'Di mana bisa bertemu?',
                  'Masih ready kak?',
                  'Bisa COD di kantin?',
                ].map((quick) => (
                  <button
                    key={quick}
                    onClick={() => handleSendText(quick)}
                    className="px-3.5 py-1.5 rounded-full border border-gray-300 hover:border-teal-600 hover:text-teal-700 text-xs text-gray-700 whitespace-nowrap cursor-pointer transition"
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
                  placeholder="Ketik pesan kamu disini"
                  className="flex-1 bg-gray-100 text-gray-900 placeholder-gray-400 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isSending}
                  className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 text-white text-sm font-bold cursor-pointer transition"
                >
                  Kirim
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
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitOffer}
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-gray-900">Buat Penawaran Harga</h3>
              <button
                type="button"
                onClick={() => setIsOfferModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Harga Penawaran (Rp)
              </label>
              <input
                type="number"
                required
                min="100"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-base font-bold text-gray-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Catatan Waktu & Titik Temu COD
              </label>
              <input
                type="text"
                value={offerNote}
                onChange={(e) => setOfferNote(e.target.value)}
                placeholder="Contoh: COD Kantin Utama jam 12 siang"
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-800 focus:outline-none focus:border-teal-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm cursor-pointer"
            >
              Kirim Penawaran
            </button>
          </form>
        </div>
      )}
    </div>
  );
}