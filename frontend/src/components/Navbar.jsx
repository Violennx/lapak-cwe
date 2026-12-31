'use client';

import {
  Menu,
  Search,
  X,
  Camera,
  Heart,
  ShoppingCart,
  MessageCircle,
  Plus,
  ShoppingBag,
} from 'lucide-react';

export default function Navbar({
  searchQuery,
  setSearchQuery,
  wishlistCount,
  cartCount,
  unreadChatCount,
  currentUser,
  onOpenAuth,
  onOpenMenu,
  onOpenWishlist,
  onOpenCart,
  onOpenChat,
  onOpenSell,
}) {
  const formatBadge = (count) => (count > 99 ? '99+' : count);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-[0_2px_16px_-6px_rgba(15,23,42,0.08)]">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2 md:py-0 md:h-16 flex flex-wrap md:flex-nowrap items-center gap-x-1.5 sm:gap-x-3 gap-y-2">
        {/* Tombol Menu */}
        <button
          type="button"
          onClick={onOpenMenu}
          className="order-1 p-1.5 sm:p-2 text-gray-700 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition active:scale-95 shrink-0 cursor-pointer"
          aria-label="Buka menu kategori"
        >
          <Menu className="w-5 h-5" strokeWidth={2.2} />
        </button>

        {/* Identitas Brand (Desktop/Tablet) */}
        <div className="order-2 flex items-center gap-2 md:gap-2.5 mr-auto md:mr-0 md:pr-1 shrink-0 select-none">
          <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-gradient-to-br from-red-600 via-orange-500 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-orange-500/25">
            <ShoppingBag className="w-4 h-4 md:w-5 md:h-5" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="text-sm md:text-[15px] font-extrabold tracking-tight text-gray-900 whitespace-nowrap">
              Lapak{' '}
              <span className="bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent">
                CWE
              </span>
            </div>
            <p className="text-[10px] font-medium text-gray-500 -mt-0.5 hidden lg:block">
              Marketplace Kampus
            </p>
          </div>
        </div>

        {/* Kolom Pencarian Kapsul */}
        <div className="order-4 md:order-3 w-full basis-full md:basis-auto md:w-auto md:flex-1 min-w-0 flex items-center bg-gray-100/90 hover:bg-gray-100 focus-within:bg-white border border-transparent focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-500/12 rounded-full pl-3.5 pr-1.5 sm:pr-2 py-1 sm:py-1.5 transition-all duration-200 group">
          <Search
            className="w-4 h-4 text-gray-400 group-focus-within:text-orange-500 mr-2 shrink-0 transition-colors"
            strokeWidth={2.2}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari buku, elektronik, makanan kos..."
            className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none py-0.5"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 rounded-full transition active:scale-90 shrink-0 cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSell}
            title="Pasang foto barang jualan"
            className="ml-0.5 sm:ml-1 p-1 sm:p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-full transition active:scale-90 shrink-0 cursor-pointer"
            aria-label="Pasang foto barang jualan"
          >
            <Camera className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Grup Aksi Kanan */}
        <div className="order-3 md:order-4 flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          {/* Wishlist */}
          <button
            type="button"
            onClick={onOpenWishlist}
            className="relative p-1.5 sm:p-2 text-gray-600 hover:text-red-600 hover:bg-orange-50 rounded-full transition active:scale-95 cursor-pointer"
            aria-label="Barang disukai"
            title="Barang disukai"
          >
            <Heart className="w-5 h-5" strokeWidth={2} />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 sm:top-0.5 sm:right-0.5 min-w-[16px] h-[16px] sm:min-w-[17px] sm:h-[17px] px-1 bg-gradient-to-r from-red-600 to-orange-500 text-white text-[9px] sm:text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs ring-2 ring-white leading-none">
                {formatBadge(wishlistCount)}
              </span>
            )}
          </button>

          {/* Keranjang */}
          <button
            type="button"
            onClick={onOpenCart}
            className="relative p-1.5 sm:p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-full transition active:scale-95 cursor-pointer"
            aria-label="Keranjang belanja"
            title="Keranjang"
          >
            <ShoppingCart className="w-5 h-5" strokeWidth={2} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 sm:top-0.5 sm:right-0.5 min-w-[16px] h-[16px] sm:min-w-[17px] sm:h-[17px] px-1 bg-gradient-to-r from-red-600 to-orange-500 text-white text-[9px] sm:text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs ring-2 ring-white leading-none">
                {formatBadge(cartCount)}
              </span>
            )}
          </button>

          {/* Chat */}
          <button
            type="button"
            onClick={onOpenChat}
            className="relative p-1.5 sm:p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-full transition active:scale-95 cursor-pointer"
            aria-label="Pesan chat"
            title="Pesan chat"
          >
            <MessageCircle className="w-5 h-5" strokeWidth={2} />
            {unreadChatCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 sm:top-0.5 sm:right-0.5 min-w-[16px] h-[16px] sm:min-w-[17px] sm:h-[17px] px-1 bg-red-600 text-white text-[9px] sm:text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs ring-2 ring-white leading-none animate-pulse">
                {formatBadge(unreadChatCount)}
              </span>
            )}
          </button>

          {/* Pemisah Tipis (Desktop) */}
          <div className="hidden md:block w-px h-6 bg-gray-200 mx-1" />

          {/* Profil / Masuk */}
          {currentUser ? (
            <button
              type="button"
              onClick={onOpenAuth}
              title={`Akun ${currentUser.name || 'Pengguna'}`}
              className="ml-1 sm:ml-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden shrink-0 ring-2 ring-orange-200 hover:ring-orange-500 transition active:scale-95 cursor-pointer"
            >
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name || 'Profil'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-bold text-xs flex items-center justify-center">
                  {(currentUser.name || 'U').charAt(0).toUpperCase()}
                </div>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="ml-1 sm:ml-0 bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full transition active:scale-95 shrink-0 cursor-pointer"
            >
              Masuk
            </button>
          )}

          {/* Tombol Utama + Jual Barang (Desktop) */}
          <button
            type="button"
            onClick={onOpenSell}
            className="hidden md:inline-flex items-center gap-1.5 ml-1 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-sm shadow-orange-500/25 hover:shadow-md hover:shadow-orange-500/30 transition-all active:scale-95 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.6} />
            <span>Jual Barang</span>
          </button>
        </div>
      </div>
    </header>
  );
}
