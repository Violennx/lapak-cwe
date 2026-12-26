'use client';

import { useEffect, useState } from 'react';
import { Heart, MapPin, Clock } from 'lucide-react';

const formatShortLocation = (loc) => {
  if (!loc) return 'Kampus CWE';
  const lower = String(loc).toLowerCase();

  if (lower.includes('perhubungan darat c') || lower.includes('blok c')) return 'Blok C';
  if (lower.includes('perhubungan darat b') || lower.includes('blok b')) return 'Blok B';
  if (lower.includes('perhubungan darat a') || lower.includes('blok a')) return 'Blok A';
  if (lower.includes('grand wisata')) return 'Grand Wisata';
  if (lower.includes('asrama')) return 'Asrama';
  if (lower.includes('citra widya') || lower.includes('kampus cwe')) return 'Kampus CWE';

  return loc.length > 18 ? loc.slice(0, 18) + '...' : loc;
};

export default function ProductCard({ product, isLiked, onToggleLike, onSelectProduct }) {
  const [isPopping, setIsPopping] = useState(false);

  const statusLower = String(product.status || '').toLowerCase();
  const isSold = statusLower === 'terjual';
  const isReserved = statusLower === 'dipesan';

  useEffect(() => {
    if (!product?.id || String(product.id).startsWith('dummy')) return;
    const sessionKey = `imp_prod_${product.id}`;
    if (typeof window !== 'undefined' && !sessionStorage.getItem(sessionKey)) {
      sessionStorage.setItem(sessionKey, '1');
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_barang: product.id,
          event_type: 'impression',
        }),
      }).catch(() => {});
    }
  }, [product?.id]);

  const handleLikeClick = (e) => {
    e.stopPropagation();
    if (!isLiked) {
      setIsPopping(true);
    }
    onToggleLike(product.id);
  };

  return (
    <article
      onClick={() => onSelectProduct(product)}
      className="h-full bg-white rounded-2xl border border-gray-200/80 overflow-hidden flex flex-col cursor-pointer group transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-500/10 hover:border-orange-300/70"
    >
      {/* Foto Produk Persegi */}
      <div className="relative aspect-square w-full overflow-hidden bg-gray-100">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
            isSold ? 'opacity-60 grayscale-[45%]' : ''
          }`}
        />

        {/* Scrim tipis ketika TERJUAL agar kontras badge kuat */}
        {isSold && <div className="absolute inset-0 bg-black/20" />}

        {/* Pill Waktu Unggah */}
        {product.timeAgo && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded-full">
            <Clock className="w-2.5 h-2.5 shrink-0" strokeWidth={2.4} />
            <span>{product.timeAgo}</span>
          </span>
        )}

        {/* Tombol Suka Mengambang */}
        <button
          type="button"
          onClick={handleLikeClick}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 hover:bg-white backdrop-blur-sm shadow-sm flex items-center justify-center transition active:scale-90 cursor-pointer"
          aria-label={isLiked ? 'Hapus dari disukai' : 'Sukai produk'}
        >
          <Heart
            onAnimationEnd={() => setIsPopping(false)}
            className={`w-4 h-4 transition-colors ${
              isLiked
                ? 'text-red-500 fill-red-500'
                : 'text-gray-500 hover:text-red-500'
            } ${isPopping ? 'animate-heart-pop' : ''}`}
            strokeWidth={2.2}
          />
        </button>

        {/* Badge Status Barang */}
        {isSold && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="bg-gray-900/90 backdrop-blur-xs text-white text-[11px] font-extrabold tracking-widest uppercase px-4 py-1.5 rounded-full shadow-md border border-white/15">
              TERJUAL
            </span>
          </div>
        )}

        {!isSold && isReserved && (
          <div className="absolute bottom-0 inset-x-0 py-1.5 text-center text-[10px] font-extrabold tracking-widest text-white uppercase bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm">
            DIPESAN
          </div>
        )}
      </div>

      {/* Konten Info Produk */}
      <div className="p-2.5 sm:p-3 flex flex-col flex-1">
        {/* Judul */}
        <h3 className="text-[13px] sm:text-sm font-medium text-gray-800 group-hover:text-orange-700 transition-colors line-clamp-2 leading-snug min-h-[2.3rem]">
          {product.name}
        </h3>

        {/* Harga */}
        <p
          className={`text-sm sm:text-[15px] font-extrabold tracking-tight mt-1.5 truncate ${
            isSold ? 'text-gray-500' : 'text-gray-900'
          }`}
        >
          Rp {Number(product.price || 0).toLocaleString('id-ID')}
        </p>

        {/* Pill Kondisi */}
        {product.condition && (
          <span className="mt-1.5 inline-flex w-fit max-w-full items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[10px] font-medium truncate">
            {product.condition}
          </span>
        )}

        {/* Footer: Penjual & Titik COD */}
        <div className="mt-auto pt-2.5 mt-2.5 border-t border-gray-100 space-y-1">
          <div className="flex items-center gap-1.5 min-w-0">
            {product.sellerAvatar ? (
              <img
                src={product.sellerAvatar}
                alt={product.store}
                className="w-4 h-4 rounded-full object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-4 h-4 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                {(product.store || 'L').charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-[11px] font-medium text-gray-600 truncate">
              {product.store}
            </span>
          </div>

          <div className="flex items-center gap-1 text-[11px] text-gray-500 min-w-0">
            <MapPin className="w-3 h-3 text-orange-500 shrink-0" strokeWidth={2.3} />
            <span className="truncate">{formatShortLocation(product.location)}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
