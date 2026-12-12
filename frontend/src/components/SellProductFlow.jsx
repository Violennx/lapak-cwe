'use client';

import { useState, useEffect } from 'react';

const CONDITION_OPTIONS = [
  {
    value: 'Barang baru',
    desc: 'Tidak pernah dipakai. Mungkin akan datang dengan kemasan asli atau tag.',
  },
  {
    value: 'Seperti baru',
    desc: 'Digunakan satu atau dua kali. Bagus seperti baru.',
  },
  {
    value: 'Tidak terlalu sering digunakan',
    desc: 'Digunakan dengan hati-hati. Jika ada kekurangan, hampir tidak terlihat.',
  },
  {
    value: 'Digunakan dengan baik',
    desc: 'Ada sedikit kekurangan atau kecacatan.',
  },
  {
    value: 'Sering digunakan',
    desc: 'Terlihat sudah terpakai lama dan ada kekurangan.',
  },
];

const CATEGORY_OPTIONS = [
  { main: 'Buku & Alat Tulis', sub: 'Buku Pelajaran & Modul' },
  { main: 'Elektronik & Gadget', sub: 'Laptop, Aksesoris & Komponen' },
  { main: 'Fashion & Aksesoris', sub: 'Pakaian, Tas & Sepatu' },
  { main: 'Perlengkapan Kos', sub: 'Perabotan & Alat Makan' },
  { main: 'Otomotif & Kendaraan', sub: 'Helm, Sparepart & Aksesoris' },
  { main: 'Hobi & Olahraga', sub: 'Alat Musik, Game & Olahraga' },
  { main: 'Jasa & Lainnya', sub: 'Jasa Desain, Print & Kebutuhan Kampus' },
];

const CAMPUS_PRESET_LOCATIONS = [
  {
    id: 'cwe-main',
    title: 'Politeknik Citra Widya Edukasi',
    subtitle: 'Jl. Gapura No.8, Rawa Banteng, Cibitung / Tambun Selatan, Bekasi',
    lat: -6.26548,
    lon: 107.06214,
  },
  {
    id: 'cwe-kantin',
    title: 'Kantin Utama Kampus CWE',
    subtitle: 'Area Kantin Politeknik Citra Widya Edukasi, Bekasi',
    lat: -6.2653,
    lon: 107.0624,
  },
  {
    id: 'cwe-parkiran',
    title: 'Parkiran Motor Politeknik CWE',
    subtitle: 'Area Parkir Mahasiswa Politeknik Citra Widya Edukasi, Bekasi',
    lat: -6.26575,
    lon: 107.0619,
  },
  {
    id: 'cwe-perpus',
    title: 'Perpustakaan & Lobi Gedung Utama CWE',
    subtitle: 'Gedung Utama Politeknik Citra Widya Edukasi, Bekasi',
    lat: -6.2654,
    lon: 107.06205,
  },
  {
    id: 'tambun-stasiun',
    title: 'Stasiun Tambun',
    subtitle: 'Jl. Stasiun Tambun, Mekarsari, Tambun Selatan, Bekasi',
    lat: -6.25695,
    lon: 107.0566,
  },
  {
    id: 'tambun-metland',
    title: 'Metland Tambun',
    subtitle: 'Jl. Sultan Hasanudin, Tambun Selatan, Bekasi',
    lat: -6.2618,
    lon: 107.0652,
  },
];

export default function SellProductFlow({
  currentUser,
  supabase,
  productList = [],
  editProduct = null,
  onClose,
  onSuccessCreated,
  onSuccessEdited,
  onGoToManageListings,
  showToast,
}) {
  const isEditMode = Boolean(editProduct?.id);

  // Jika mode edit, langsung buka 'form'; jika produk baru, mulai dari 'rules'
  const [step, setStep] = useState(isEditMode ? 'form' : 'rules');
  const [rulesTab, setRulesTab] = useState('aman');
  const [agreedRules, setAgreedRules] = useState(isEditMode);

  // State foto (maksimal 3 slot)
  const [photoSlots, setPhotoSlots] = useState(() =>
    isEditMode && editProduct?.image
      ? [{ file: null, previewUrl: editProduct.image }, null, null]
      : [null, null, null]
  );

  // State form rincian produk
  const [selectedCategory, setSelectedCategory] = useState(() => {
    if (isEditMode && editProduct?.category) {
      const found = CATEGORY_OPTIONS.find(
        (c) => c.main.toLowerCase() === String(editProduct.category).toLowerCase()
      );
      return found || { main: editProduct.category, sub: 'Umum' };
    }
    return CATEGORY_OPTIONS[0];
  });
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [title, setTitle] = useState(isEditMode ? editProduct?.name || '' : '');
  const [condition, setCondition] = useState(
    isEditMode ? editProduct?.condition || 'Barang baru' : 'Barang baru'
  );
  const [isConditionModalOpen, setIsConditionModalOpen] = useState(false);

  // Harga
  const [priceMode, setPriceMode] = useState(() =>
    isEditMode && Number(editProduct?.price || 0) === 0 ? 'gratis' : 'dijual'
  );
  const [priceDigits, setPriceDigits] = useState(() =>
    isEditMode && Number(editProduct?.price || 0) > 0
      ? String(Number(editProduct.price))
      : ''
  );

  // Tambahan & Opsional
  const [isPreOrder, setIsPreOrder] = useState(false);
  const [description, setDescription] = useState(
    isEditMode ? editProduct?.description || '' : ''
  );
  const [showOptional, setShowOptional] = useState(true);
  const [hasMultipleStock, setHasMultipleStock] = useState(false);

  // Metode Kesepakatan (COD & Pengiriman)
  const [useCod, setUseCod] = useState(true);
  const [useShipping, setUseShipping] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(() => {
    if (isEditMode && editProduct?.location) {
      const matched = CAMPUS_PRESET_LOCATIONS.find(
        (loc) => loc.title.toLowerCase() === String(editProduct.location).toLowerCase()
      );
      return (
        matched || {
          id: 'saved-loc',
          title: editProduct.location,
          subtitle: 'Lokasi pertemuan COD tersimpan',
          lat: -6.26548,
          lon: 107.06214,
        }
      );
    }
    return null;
  });

  // Sub-layar Pencarian Lokasi Pertemuan + Maps
  const [locationQuery, setLocationQuery] = useState('');
  const [searchResults, setSearchResults] = useState(CAMPUS_PRESET_LOCATIONS);
  const [isSearchingLoc, setIsSearchingLoc] = useState(false);
  const [activeMapPlace, setActiveMapPlace] = useState(
    selectedLocation || CAMPUS_PRESET_LOCATIONS[0]
  );

  // Submit & Layar Sukses
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdItem, setCreatedItem] = useState(null);

  // Pencarian alamat otomatis via OpenStreetMap Nominatim + Preset Kampus CWE
  useEffect(() => {
    if (step !== 'location') return;

    const q = locationQuery.trim();
    if (!q) {
      setSearchResults(CAMPUS_PRESET_LOCATIONS);
      return;
    }

    const localMatches = CAMPUS_PRESET_LOCATIONS.filter(
      (loc) =>
        loc.title.toLowerCase().includes(q.toLowerCase()) ||
        loc.subtitle.toLowerCase().includes(q.toLowerCase())
    );

    const timer = setTimeout(async () => {
      setIsSearchingLoc(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            q
          )}&countrycodes=id&limit=6`
        );
        const data = await res.json();
        const apiLocations = Array.isArray(data)
          ? data.map((item) => {
              const parts = String(item.display_name || '').split(',');
              return {
                id: `osm-${item.place_id}`,
                title: parts[0]?.trim() || q,
                subtitle: parts.slice(1, 4).join(', ').trim(),
                lat: parseFloat(item.lat),
                lon: parseFloat(item.lon),
              };
            })
          : [];

        const merged = [...localMatches, ...apiLocations];
        setSearchResults(merged.length > 0 ? merged : localMatches);
        if (merged.length > 0) {
          setActiveMapPlace(merged[0]);
        }
      } catch {
        setSearchResults(localMatches);
      } finally {
        setIsSearchingLoc(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [locationQuery, step]);

  // Hitung saran harga & produk serupa dari katalog
  const similarProducts = productList
    .filter((p) => p.category === selectedCategory.main)
    .slice(0, 4);
  const fallbackSimilar =
    similarProducts.length > 0 ? similarProducts : productList.slice(0, 4);
  const suggestedPrice =
    fallbackSimilar.length > 0
      ? Math.round(
          fallbackSimilar.reduce((acc, item) => acc + Number(item.price || 0), 0) /
            fallbackSimilar.length
        )
      : 50000;

  const handleSlotFileChange = (index, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setPhotoSlots((prev) => {
      const updated = [...prev];
      updated[index] = { file, previewUrl };
      return updated;
    });
  };

  const handleRemoveSlot = (index) => {
    setPhotoSlots((prev) => {
      const updated = [...prev];
      updated[index] = null;
      return updated;
    });
  };

  const handlePriceInputChange = (e) => {
    const numericOnly = e.target.value.replace(/\D/g, '');
    setPriceDigits(numericOnly);
  };

  const formattedPriceDisplay =
    priceMode === 'gratis'
      ? '0'
      : priceDigits
      ? Number(priceDigits).toLocaleString('id-ID')
      : '';

  const handleSubmitListing = async (e) => {
    e.preventDefault();

    if (!currentUser?.id_user) {
      showToast('⚠️ Silakan login terlebih dahulu.');
      return;
    }

    const activePhotos = photoSlots.filter(Boolean);
    if (activePhotos.length === 0) {
      showToast('⚠️ Tambahkan minimal 1 foto produk terlebih dahulu.');
      return;
    }

    if (!title.trim()) {
      showToast('⚠️ Judul daftar produk wajib diisi.');
      return;
    }

    const finalPrice = priceMode === 'gratis' ? 0 : Number(priceDigits || 0);
    if (priceMode === 'dijual' && finalPrice <= 0) {
      showToast('⚠️ Masukkan nominal harga jual atau pilih opsi Gratis.');
      return;
    }

    if (useCod && !selectedLocation) {
      showToast('⚠️ Harap pilih setidaknya satu opsi lokasi COD.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Jika ada file foto baru, upload ke Supabase Storage; jika edit & tidak ganti foto, pakai URL lama
      const coverSlot = activePhotos[0];
      let uploadedImageUrl = coverSlot.previewUrl;

      if (coverSlot.file) {
        const ext = coverSlot.file.name.split('.').pop() || 'jpg';
        const filePath = `products/${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 8)}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from('product-images')
          .upload(filePath, coverSlot.file);

        if (uploadErr) {
          throw new Error('Gagal mengunggah foto produk: ' + uploadErr.message);
        }

        const { data: pubUrl } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);
        uploadedImageUrl = pubUrl.publicUrl;
      }

      const finalLocationText = selectedLocation
        ? selectedLocation.title
        : currentUser.city || 'Politeknik Citra Widya Edukasi';

      if (isEditMode) {
        // MODE EDIT PRODUK (PUT /api/products)
        const res = await fetch('/api/products', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_barang: editProduct.id,
            id_user: currentUser.id_user,
            name: title.trim(),
            price: finalPrice,
            condition,
            category: selectedCategory.main,
            description: description.trim(),
            location: finalLocationText,
            imageUrl: uploadedImageUrl,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal menyimpan perubahan produk.');
        }

        const updatedObj = {
          ...editProduct,
          name: title.trim(),
          price: finalPrice,
          condition,
          category: selectedCategory.main,
          description: description.trim(),
          location: finalLocationText,
          image: uploadedImageUrl,
        };

        if (onSuccessEdited) {
          await onSuccessEdited(updatedObj);
        }
        showToast('✓ Detail produk berhasil diperbarui!');
        onClose();
        return;
      }

      // MODE BUAT PRODUK BARU (POST /api/products)
      const extraNotes = [];
      if (isPreOrder) extraNotes.push('Status: Pra-pesan (Pre-Order)');
      if (hasMultipleStock) extraNotes.push('Stok tersedia lebih dari satu');
      if (useCod && selectedLocation) {
        extraNotes.push(`Titik COD: ${selectedLocation.title}`);
      }
      if (useShipping) extraNotes.push('Mendukung opsi pengiriman');

      const finalDescription = [description.trim(), extraNotes.join(' • ')]
        .filter(Boolean)
        .join('\n\n');

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_user: currentUser.id_user,
          name: title.trim(),
          price: finalPrice,
          condition,
          category: selectedCategory.main,
          description: finalDescription,
          location: finalLocationText,
          imageUrl: uploadedImageUrl,
          qrisImageUrl: '',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan produk ke database.');
      }

      if (onSuccessCreated) {
        await onSuccessCreated(title.trim());
      }

      setCreatedItem({
        id: data.id_barang,
        id_user: currentUser.id_user,
        name: title.trim(),
        price: finalPrice,
        image: uploadedImageUrl,
        location: finalLocationText,
        condition,
        category: selectedCategory.main,
        description: finalDescription,
        status: 'tersedia',
      });
      setStep('success');
    } catch (err) {
      showToast('❌ ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================================================================
  // LAYAR 1: PERINGATAN SEBELUM UPLOAD PRODUK (FULL SCREEN)
  // =========================================================================
  if (step === 'rules') {
    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-y-auto">
        <div className="bg-gradient-to-r from-red-600 to-orange-500 text-white px-4 py-4 sm:py-5 shrink-0">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl shrink-0">
                ⚠️
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold leading-tight">
                  Peringatan Sebelum Upload Produk
                </h1>
                <p className="text-xs text-red-50 mt-0.5">
                  Pastikan produkmu tidak melanggar aturan sebelum ditayangkan.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white font-bold cursor-pointer"
              aria-label="Tutup"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="border-b border-gray-200 bg-white sticky top-0 z-10">
          <div className="max-w-2xl mx-auto px-4 flex gap-6">
            <button
              type="button"
              onClick={() => setRulesTab('aman')}
              className={`py-3.5 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                rulesTab === 'aman'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <span>🛡️</span>
              <span>Aturan Transaksi Aman</span>
            </button>
            <button
              type="button"
              onClick={() => setRulesTab('terlarang')}
              className={`py-3.5 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                rulesTab === 'terlarang'
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <span>🚫</span>
              <span>Barang Terlarang Dijual</span>
            </button>
          </div>
        </div>

        <div className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 space-y-3.5">
          {rulesTab === 'aman' ? (
            <>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 leading-relaxed">
                <b>Penting:</b> Demi mencegah penipuan di lingkungan kampus,{' '}
                <b>jangan memberikan nomor rekening, kode OTP, atau data pribadi ke sembarang orang.</b>
              </div>

              {[
                {
                  no: 1,
                  title: 'COD di Area Kampus yang Ramai',
                  desc: 'Lakukan transaksi tatap muka di tempat umum yang terang dan ramai seperti Kantin Utama, Perpustakaan, atau Lobi Gedung.',
                },
                {
                  no: 2,
                  title: 'Cek Barang Sebelum Bayar',
                  desc: 'Periksa kondisi fisik, kelengkapan, dan fungsi barang secara langsung sebelum menyerahkan uang atau melakukan transfer.',
                },
                {
                  no: 3,
                  title: 'Jaga Kerahasiaan Data Pribadi',
                  desc: 'Jangan pernah membagikan kode OTP, PIN, kata sandi, atau foto kartu identitas sensitif melalui chat.',
                },
                {
                  no: 4,
                  title: 'Gunakan Fitur Chat & Tawaran Resmi',
                  desc: 'Seluruh kesepakatan harga dan status pemesanan wajib tercatat di ruang obrolan Lapak CWE agar riwayat transaksi aman.',
                },
              ].map((rule) => (
                <div
                  key={rule.no}
                  className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-start gap-3.5"
                >
                  <div className="w-7 h-7 rounded-full bg-teal-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    {rule.no}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{rule.title}</h3>
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                      {rule.desc}
                    </p>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900">
                Akun yang mengunggah barang terlarang di bawah ini akan otomatis diblokir oleh admin kampus:
              </div>
              {[
                'Senjata tajam, bahan peledak, atau benda berbahaya lainnya.',
                'Obat-obatan terlarang, minuman keras, rokok ilegal, dan zat adiktif.',
                'Barang hasil curian, barang bajakan, atau produk palsu.',
                'Jasa joki tugas/skripsi ilegal maupun pemalsuan dokumen akademik.',
                'Hewan yang dilindungi undang-undang.',
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center gap-3 text-xs sm:text-sm text-gray-800"
                >
                  <span className="text-red-600 font-bold">✕</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-4">
          <div className="max-w-2xl mx-auto space-y-3">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreedRules}
                onChange={(e) => setAgreedRules(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-teal-600 rounded cursor-pointer"
              />
              <span className="text-xs text-gray-700 leading-relaxed">
                Saya menjamin barang yang diunggah bukan termasuk <b>barang terlarang</b> dan
                setuju mematuhi <b>aturan keamanan Lapak CWE</b>.
              </span>
            </label>

            <button
              type="button"
              disabled={!agreedRules}
              onClick={() => setStep('form')}
              className={`w-full py-3.5 rounded-xl text-sm font-extrabold text-white transition ${
                agreedRules
                  ? 'bg-teal-600 hover:bg-teal-700 cursor-pointer shadow-xs'
                  : 'bg-gray-300 cursor-not-allowed'
              }`}
            >
              Saya Mengerti &amp; Lanjut Upload Produk
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYAR 3: LOKASI PERTEMUAN COD + PENCARIAN ALAMAT & PIN MAPS OTOMATIS
  // =========================================================================
  if (step === 'location') {
    const mapSrc = `https://maps.google.com/maps?q=${activeMapPlace.lat},${activeMapPlace.lon}&z=16&output=embed`;

    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-y-auto">
        <div className="sticky top-0 z-20 bg-white border-b border-gray-100">
          <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="p-1.5 -ml-1.5 rounded-full hover:bg-gray-100 text-gray-800 cursor-pointer"
              aria-label="Kembali"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-lg font-extrabold text-gray-900">Lokasi pertemuan</h1>
          </div>

          <div className="max-w-2xl mx-auto px-4 pb-3">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                🔍
              </span>
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="Cari alamat (misal: Politeknik Citra Widya Edukasi)..."
                className="w-full bg-gray-100 rounded-xl pl-10 pr-9 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              {locationQuery && (
                <button
                  type="button"
                  onClick={() => setLocationQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-2xl w-full mx-auto px-4 py-3 space-y-4 flex-1">
          <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-xs bg-gray-50">
            <div className="relative h-48 sm:h-56 w-full bg-gray-200">
              <iframe
                key={`${activeMapPlace.lat}-${activeMapPlace.lon}`}
                title="Peta Lokasi COD"
                src={mapSrc}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-teal-700 uppercase tracking-wide">
                  📍 Titik Pin Terpilih
                </p>
                <p className="text-sm font-extrabold text-gray-900 truncate mt-0.5">
                  {activeMapPlace.title}
                </p>
                {activeMapPlace.subtitle && (
                  <p className="text-xs text-gray-500 truncate">
                    {activeMapPlace.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedLocation(activeMapPlace);
                  setStep('form');
                }}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shrink-0 cursor-pointer"
              >
                Gunakan Lokasi Ini
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-gray-500 mb-2">
              {isSearchingLoc
                ? 'Mencari titik lokasi di peta...'
                : 'Pilih titik pertemuan dari daftar di bawah (klik untuk mengarahkan peta):'}
            </p>

            <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl overflow-hidden bg-white">
              {searchResults.map((place) => {
                const isSelected = activeMapPlace.id === place.id;
                return (
                  <div
                    key={place.id}
                    onClick={() => setActiveMapPlace(place)}
                    className={`p-3.5 flex items-center justify-between gap-3 cursor-pointer transition ${
                      isSelected ? 'bg-teal-50/70' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">
                        {place.title}
                      </p>
                      {place.subtitle && (
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {place.subtitle}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLocation(place);
                        setStep('form');
                      }}
                      className="text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 rounded-lg shrink-0 cursor-pointer"
                    >
                      Pilih
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYAR 4: TAMPILAN IKONIK "BERHASIL DIPASANG!"
  // =========================================================================
  if (step === 'success' && createdItem) {
    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col justify-between overflow-y-auto">
        <div className="max-w-2xl w-full mx-auto px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="p-2 -ml-2 text-gray-700 hover:bg-gray-100 rounded-full cursor-pointer"
            aria-label="Tutup"
          >
            ✕
          </button>
          <span className="text-gray-400 font-bold text-lg">⋮</span>
        </div>

        <div className="max-w-md w-full mx-auto px-5 py-6 text-center space-y-6 my-auto">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              Berhasil dipasang!
            </h1>
            <p className="text-sm text-gray-600 mt-1.5">
              Jangkau lebih banyak orang, jual lebih cepat.
            </p>
          </div>

          <div className="max-w-[230px] mx-auto bg-white rounded-2xl border border-gray-200 shadow-md overflow-hidden text-left">
            <div className="aspect-square w-full bg-gray-100 overflow-hidden">
              <img
                src={createdItem.image}
                alt={createdItem.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3.5">
              <p className="text-sm font-bold text-gray-900 truncate">
                {createdItem.name}
              </p>
              <p className="text-base font-extrabold text-gray-900 mt-0.5">
                {createdItem.price === 0
                  ? 'Gratis'
                  : `Rp ${Number(createdItem.price).toLocaleString('id-ID')}`}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (onGoToManageListings) {
                  onGoToManageListings(createdItem);
                } else {
                  onClose();
                }
              }}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-xs cursor-pointer transition"
            >
              Kelola daftar jualan
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
            >
              Kembali ke Beranda Jelajahi
            </button>
          </div>
        </div>

        <div className="max-w-md w-full mx-auto px-5 pb-8 text-center">
          <p className="text-xs text-gray-500 leading-relaxed">
            Iklanmu otomatis tayang di beranda mahasiswa Politeknik Citra Widya Edukasi.
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYAR 2: FORM TAMBAHKAN RINCIAN / EDIT PRODUK ANDA
  // =========================================================================
  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-y-auto">
      <div className="sticky top-0 z-20 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 -ml-1.5 rounded-full hover:bg-gray-100 text-gray-800 font-bold cursor-pointer"
              aria-label="Tutup"
            >
              ✕
            </button>
            <h1 className="text-lg font-extrabold text-gray-900">
              {isEditMode ? 'Edit Produk Anda' : 'Tambahkan rincian'}
            </h1>
          </div>

          {!isEditMode && (
            <button
              type="button"
              onClick={() => setStep('rules')}
              className="text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              ⚠️ Aturan
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSubmitListing}
        className="max-w-2xl w-full mx-auto px-4 py-5 pb-28 space-y-6"
      >
        {/* 1. Slot Upload Foto (3 Kotak) */}
        <div>
          <div className="grid grid-cols-3 gap-3">
            {photoSlots.map((slot, idx) => (
              <div
                key={idx}
                className="relative aspect-square rounded-xl border border-gray-300 bg-white overflow-hidden flex items-center justify-center group"
              >
                {slot ? (
                  <>
                    <img
                      src={slot.previewUrl}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(idx)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white text-xs flex items-center justify-center cursor-pointer"
                      title="Hapus foto"
                    >
                      ✕
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-bold">
                        Utama
                      </span>
                    )}
                  </>
                ) : (
                  <label className="w-full h-full flex items-center justify-center cursor-pointer hover:bg-gray-50 transition">
                    <div className="w-11 h-11 rounded-full border-2 border-gray-600 flex items-center justify-center text-gray-700 text-2xl font-light">
                      +
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleSlotFileChange(idx, e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Ga suka gambarnya? Klik ikon silang untuk mengganti atau unggah foto baru.
          </p>
        </div>

        {/* 2. Kategori */}
        <div className="space-y-2">
          <label className="block text-sm font-bold text-gray-900">Kategori</label>
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="w-full bg-gray-100 hover:bg-gray-200/70 rounded-xl px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition"
          >
            <span className="text-sm font-medium text-gray-900">
              {selectedCategory.main} &gt;&gt; {selectedCategory.sub}
            </span>
            <span className="text-gray-500 font-bold">&rsaquo;</span>
          </button>
        </div>

        {/* 3. Judul Daftar */}
        <div className="space-y-2">
          <label className="block text-sm font-bold text-gray-900">
            Judul daftar
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Buku XAI / Kalkulator Scientific"
            className="w-full bg-gray-100 rounded-xl px-4 py-3.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        {/* 4. Kondisi */}
        <div className="space-y-2">
          <label className="block text-sm font-bold text-gray-900">Kondisi</label>
          <button
            type="button"
            onClick={() => setIsConditionModalOpen(true)}
            className="w-full bg-gray-100 hover:bg-gray-200/70 rounded-xl px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition"
          >
            <span className="text-sm font-medium text-gray-900">{condition}</span>
            <span className="text-gray-500 font-bold">&rsaquo;</span>
          </button>
        </div>

        {/* 5. Harga */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-gray-900">Harga</label>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPriceMode('dijual')}
              className={`px-5 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                priceMode === 'dijual'
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-gray-300 bg-white text-gray-700'
              }`}
            >
              Dijual
            </button>
            <button
              type="button"
              onClick={() => setPriceMode('gratis')}
              className={`px-5 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                priceMode === 'gratis'
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-gray-300 bg-white text-gray-700'
              }`}
            >
              Gratis
            </button>
          </div>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-700">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              disabled={priceMode === 'gratis'}
              value={formattedPriceDisplay}
              onChange={handlePriceInputChange}
              placeholder="50.000"
              className="w-full bg-gray-100 rounded-xl pl-11 pr-4 py-3.5 text-sm font-bold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
            />
          </div>

          {!isEditMode && priceMode === 'dijual' && (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs text-gray-700">
                <span className="font-bold text-teal-700">
                  Disarankan: Rp {suggestedPrice.toLocaleString('id-ID')}.
                </span>{' '}
                Barang serupa di Lapak CWE:
              </p>

              {fallbackSimilar.length > 0 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {fallbackSimilar.map((sim) => (
                    <div
                      key={sim.id}
                      onClick={() => setPriceDigits(String(Number(sim.price || 0)))}
                      className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200 shrink-0 cursor-pointer group"
                      title="Klik untuk samakan harga"
                    >
                      <img
                        src={sim.image}
                        alt={sim.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-black/75 text-white text-[10px] font-bold px-1.5 py-1 truncate">
                        Rp{Number(sim.price || 0).toLocaleString('id-ID')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 6. Pra-pesan Toggle */}
        <div className="pt-2 border-t border-gray-100 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-gray-900">Pra-pesan</p>
            <p className="text-xs text-gray-500 mt-1">
              Iklankan sekarang, kirim ke pembeli setelah barang tersedia.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsPreOrder((prev) => !prev)}
            className={`w-12 h-6 rounded-full transition p-0.5 shrink-0 cursor-pointer ${
              isPreOrder ? 'bg-teal-600' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                isPreOrder ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 7. Deskripsi (Pilihan) */}
        <div className="space-y-2">
          <label className="block text-sm font-bold text-gray-900">
            Deskripsi (Pilihan)
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ceritakan detail barang, minus pemakaian, atau kelengkapan..."
            className="w-full bg-gray-100 rounded-xl p-4 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        {/* 8. Bagian Opsional */}
        <div className="pt-3 border-t border-gray-100 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-gray-900">Opsional</h2>
            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              className="text-xs font-bold text-teal-700 cursor-pointer"
            >
              {showOptional ? 'Menyembunyikan ▲' : 'Tampilkan ▼'}
            </button>
          </div>

          {showOptional && (
            <div className="space-y-4">
              <p className="text-xs text-gray-500 leading-relaxed">
                Dengan informasi ini, pembeli dapat menemukan produk Anda lebih cepat dan
                mengetahui detail produk dengan jelas.
              </p>

              <label className="flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-gray-900">
                    Item ini memiliki jumlah lebih dari satu
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Buat listing kamu tetap aktif bahkan setelah buyer membuat pesanan.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={hasMultipleStock}
                  onChange={(e) => setHasMultipleStock(e.target.checked)}
                  className="mt-1 w-5 h-5 accent-teal-600 rounded-full cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>

        {/* 9. Metode Kesepakatan (COD & Maps) */}
        <div className="pt-3 border-t border-gray-100 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-gray-900">
              Metode kesepakatan
            </h2>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Utamakan pertemuan langsung (COD) di area kampus yang ramai untuk mengecek
              kondisi barang bersama.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900">COD</span>
              <input
                type="checkbox"
                checked={useCod}
                onChange={(e) => setUseCod(e.target.checked)}
                className="w-5 h-5 accent-teal-600 rounded cursor-pointer"
              />
            </div>

            {useCod && (
              <>
                <button
                  type="button"
                  onClick={() => setStep('location')}
                  className={`w-full rounded-xl px-4 py-3.5 flex items-center justify-between text-left border transition cursor-pointer ${
                    selectedLocation
                      ? 'bg-gray-100 border-gray-200 text-gray-900'
                      : 'bg-gray-50 border-red-400 text-gray-500'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {selectedLocation ? selectedLocation.title : 'Tambahkan Lokasi'}
                    </p>
                    {selectedLocation?.subtitle && (
                      <p className="text-[11px] text-gray-500 truncate">
                        {selectedLocation.subtitle}
                      </p>
                    )}
                  </div>
                  <span className="text-gray-500 font-bold ml-2">&rsaquo;</span>
                </button>

                {selectedLocation ? (
                  <div className="rounded-xl overflow-hidden border border-gray-200 h-32">
                    <iframe
                      title="Pratinjau Titik COD"
                      src={`https://maps.google.com/maps?q=${selectedLocation.lat},${selectedLocation.lon}&z=16&output=embed`}
                      className="w-full h-full border-0"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-red-600 font-medium">
                    Harap pilih setidaknya satu opsi lokasi COD
                  </p>
                )}
              </>
            )}
          </div>

          <label className="flex items-center justify-between pt-2 cursor-pointer">
            <span className="text-sm font-bold text-gray-900">Opsi pengiriman</span>
            <input
              type="checkbox"
              checked={useShipping}
              onChange={(e) => setUseShipping(e.target.checked)}
              className="w-5 h-5 accent-teal-600 rounded cursor-pointer"
            />
          </label>
        </div>

        {/* Sticky Bottom Submit Button */}
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 px-4 py-3.5 z-30">
          <div className="max-w-2xl mx-auto">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-extrabold text-sm shadow-xs cursor-pointer transition"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : isEditMode
                ? 'Simpan Detail'
                : 'Daftarkan!'}
            </button>
          </div>
        </div>
      </form>

      {/* BOTTOM-SHEET MODAL: PILIH KONDISI BARANG */}
      {isConditionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <button
                type="button"
                onClick={() => setIsConditionModalOpen(false)}
                className="p-1 text-gray-700 font-bold cursor-pointer"
              >
                ✕
              </button>
              <h3 className="text-base font-extrabold text-gray-900">Kondisi</h3>
              <span className="w-6" />
            </div>

            <div className="divide-y divide-gray-100">
              {CONDITION_OPTIONS.map((opt) => {
                const active = condition === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setCondition(opt.value);
                      setIsConditionModalOpen(false);
                    }}
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-gray-50 px-1 rounded-lg"
                  >
                    <div>
                      <p className="text-sm font-bold text-gray-900">{opt.value}</p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        active ? 'border-teal-600' : 'border-gray-400'
                      }`}
                    >
                      {active && (
                        <div className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-SHEET MODAL: PILIH KATEGORI */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1 text-gray-700 font-bold cursor-pointer"
              >
                ✕
              </button>
              <h3 className="text-base font-extrabold text-gray-900">Pilih Kategori</h3>
              <span className="w-6" />
            </div>

            <div className="divide-y divide-gray-100">
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.main}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setIsCategoryModalOpen(false);
                  }}
                  className="w-full py-3.5 flex items-center justify-between text-left hover:bg-gray-50 px-1 rounded-lg cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold text-gray-900">{cat.main}</p>
                    <p className="text-xs text-gray-500">{cat.sub}</p>
                  </div>
                  <span className="text-teal-700 font-bold text-xs">Pilih</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}