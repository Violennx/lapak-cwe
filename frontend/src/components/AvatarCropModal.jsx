'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Crop,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  X,
  Check,
} from 'lucide-react';

const VIEW_SIZE = 260; // ukuran area preview 1:1 di layar (muat rapi di HP 320px+)
const OUTPUT_SIZE = 512; // resolusi hasil akhir foto profil 1:1
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

const clamp = (val, max) => Math.min(max, Math.max(-max, val));

const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    if (src && !src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar'));
    img.src = src;
  });

export default function AvatarCropModal({
  isOpen,
  imageSrc,
  fileName = 'foto_profil.jpg',
  onCancel,
  onConfirm,
}) {
  const [workingSrc, setWorkingSrc] = useState(imageSrc || '');
  const [natSize, setNatSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const viewportRef = useRef(null);
  const dragRef = useRef(null);
  const zoomRef = useRef(1);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setWorkingSrc(imageSrc);
    setNatSize({ w: 0, h: 0 });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setErrorMsg('');
    dragRef.current = null;
  }, [isOpen, imageSrc]);

  const ready = natSize.w > 0 && natSize.h > 0;
  const baseScale = ready
    ? Math.max(VIEW_SIZE / natSize.w, VIEW_SIZE / natSize.h)
    : 1;
  const displayScale = baseScale * zoom;
  const displayW = natSize.w * displayScale;
  const displayH = natSize.h * displayScale;
  const maxOffsetX = Math.max(0, (displayW - VIEW_SIZE) / 2);
  const maxOffsetY = Math.max(0, (displayH - VIEW_SIZE) / 2);
  const imgLeft = (VIEW_SIZE - displayW) / 2 + offset.x;
  const imgTop = (VIEW_SIZE - displayH) / 2 + offset.y;

  const applyZoom = useCallback(
    (rawZoom) => {
      if (!natSize.w || !natSize.h) return;
      const prevZoom = zoomRef.current;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(rawZoom)));
      if (nextZoom === prevZoom) return;

      const ratio = nextZoom / prevZoom;
      const nextBase = Math.max(VIEW_SIZE / natSize.w, VIEW_SIZE / natSize.h);
      const nextMaxX = Math.max(
        0,
        (natSize.w * nextBase * nextZoom - VIEW_SIZE) / 2
      );
      const nextMaxY = Math.max(
        0,
        (natSize.h * nextBase * nextZoom - VIEW_SIZE) / 2
      );

      zoomRef.current = nextZoom;
      setZoom(nextZoom);
      setOffset((prevOff) => ({
        x: clamp(prevOff.x * ratio, nextMaxX),
        y: clamp(prevOff.y * ratio, nextMaxY),
      }));
    },
    [natSize.w, natSize.h]
  );

  // Scroll wheel zoom tanpa peringatan passive listener di React 19
  useEffect(() => {
    const el = viewportRef.current;
    if (!isOpen || !el || !ready) return;

    const onWheel = (e) => {
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.12 : -0.12;
      applyZoom(zoomRef.current + step);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isOpen, ready, applyZoom]);

  const handleImgLoad = (e) => {
    setNatSize({
      w: e.currentTarget.naturalWidth,
      h: e.currentTarget.naturalHeight,
    });
    setErrorMsg('');
  };

  const handlePointerDown = (e) => {
    if (!ready) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({
      x: clamp(dragRef.current.originX + dx, maxOffsetX),
      y: clamp(dragRef.current.originY + dy, maxOffsetY),
    });
  };

  const handlePointerUp = (e) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const handleReset = () => {
    zoomRef.current = 1;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleRotate = async () => {
    if (!workingSrc || isRotating) return;
    setIsRotating(true);
    setErrorMsg('');
    try {
      const img = await loadImageElement(workingSrc);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalHeight;
      canvas.height = img.naturalWidth;
      const ctx = canvas.getContext('2d');
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

      const rotatedUrl = canvas.toDataURL('image/png');
      setNatSize({ w: 0, h: 0 });
      setWorkingSrc(rotatedUrl);
      zoomRef.current = 1;
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    } catch {
      setErrorMsg('Gagal memutar gambar. Coba pilih foto lain.');
    } finally {
      setIsRotating(false);
    }
  };

  const handleConfirm = async () => {
    if (!ready || isExporting) return;
    setIsExporting(true);
    setErrorMsg('');
    try {
      const img = await loadImageElement(workingSrc);
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');

      const sSize = Math.min(
        VIEW_SIZE / displayScale,
        img.naturalWidth,
        img.naturalHeight
      );
      const sxRaw = ((displayW - VIEW_SIZE) / 2 - offset.x) / displayScale;
      const syRaw = ((displayH - VIEW_SIZE) / 2 - offset.y) / displayScale;
      const sx = Math.max(0, Math.min(img.naturalWidth - sSize, sxRaw));
      const sy = Math.max(0, Math.min(img.naturalHeight - sSize, syRaw));

      // Isi background putih agar PNG transparan tidak jadi hitam saat disimpan JPEG
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img,
        sx,
        sy,
        sSize,
        sSize,
        0,
        0,
        OUTPUT_SIZE,
        OUTPUT_SIZE
      );

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) =>
            b ? resolve(b) : reject(new Error('Gagal membuat file gambar')),
          'image/jpeg',
          0.9
        );
      });

      const baseName = (fileName || 'foto_profil').replace(/\.[^/.]+$/, '');
      const safeFileName = `${baseName}.jpg`;
      const croppedFile = new File([blob], safeFileName, {
        type: 'image/jpeg',
      });
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

      onConfirm({
        file: croppedFile,
        dataUrl,
        fileName: safeFileName,
      });
    } catch {
      setErrorMsg('Gagal memproses hasil crop. Coba ulangi.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen || !imageSrc) return null;

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white text-gray-900 rounded-3xl w-full max-w-sm p-5 shadow-2xl border border-gray-200/80 space-y-4 animate-fade-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Crop className="w-4 h-4" strokeWidth={2.3} />
            </span>
            <div>
              <h3 className="font-extrabold text-sm text-gray-900">
                Crop Foto Profil (1:1)
              </h3>
              <p className="text-[11px] text-gray-500">
                Geser & atur zoom sesuai posisi terbaik
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup crop"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2.2} />
          </button>
        </div>

        {/* Viewport 1:1 */}
        <div className="flex flex-col items-center gap-2">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: VIEW_SIZE, height: VIEW_SIZE }}
            className={`relative overflow-hidden rounded-2xl bg-gray-900 border border-gray-200 select-none touch-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {workingSrc && (
              <img
                src={workingSrc}
                alt="Preview crop"
                draggable={false}
                onLoad={handleImgLoad}
                onError={() =>
                  setErrorMsg('Gambar tidak dapat dibuka. Pilih file lain.')
                }
                style={{
                  position: 'absolute',
                  left: ready ? `${imgLeft}px` : 0,
                  top: ready ? `${imgTop}px` : 0,
                  width: ready ? `${displayW}px` : 'auto',
                  height: ready ? `${displayH}px` : 'auto',
                  maxWidth: 'none',
                  maxHeight: 'none',
                }}
                className={`pointer-events-none select-none transition-opacity duration-150 ${
                  ready ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {/* Overlay lingkar preview profil + grid halus */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-r border-white/15" />
              <div className="border-r border-white/15" />
              <div />
            </div>
            <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.52)]" />

            {!ready && !errorMsg && (
              <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-white/80">
                Memuat foto...
              </div>
            )}
          </div>

          <span className="text-[11px] font-medium text-gray-500">
            Rasio tetap <b>1:1</b> · Hasil akhir <b>{OUTPUT_SIZE} × {OUTPUT_SIZE} px</b>
          </span>
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-center">
            {errorMsg}
          </p>
        )}

        {/* Kontrol Zoom & Aksi */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => applyZoom(zoom - 0.15)}
              disabled={!ready || zoom <= MIN_ZOOM}
              aria-label="Perkecil"
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-40 transition cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" strokeWidth={2.2} />
            </button>

            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              disabled={!ready}
              onChange={(e) => applyZoom(e.target.value)}
              className="flex-1 h-1.5 rounded-lg appearance-none bg-gray-200 accent-orange-500 cursor-pointer"
            />

            <button
              type="button"
              onClick={() => applyZoom(zoom + 0.15)}
              disabled={!ready || zoom >= MAX_ZOOM}
              aria-label="Perbesar"
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-40 transition cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" strokeWidth={2.2} />
            </button>

            <span className="text-[11px] font-bold text-gray-600 w-9 text-right tabular-nums">
              {zoom.toFixed(1)}×
            </span>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleRotate}
              disabled={!ready || isRotating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700 text-gray-700 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <RotateCw className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Putar 90°</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={!ready}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Reset Posisi</span>
            </button>
          </div>
        </div>

        {/* Tombol Bawah */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-bold transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!ready || isExporting}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold shadow-sm shadow-orange-500/25 transition active:scale-95 cursor-pointer disabled:opacity-60"
          >
            <Check className="w-4 h-4" strokeWidth={2.5} />
            <span>{isExporting ? 'Memproses...' : 'Terapkan Crop'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
