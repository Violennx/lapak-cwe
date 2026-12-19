'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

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
  { main: 'Buku & Modul', sub: 'Buku Pelajaran, Diktat & Alat Tulis' },
  { main: 'Elektronik', sub: 'Laptop, HP, Gadget & Komponen' },
  { main: 'Fashion', sub: 'Pakaian, Tas, Sepatu & Aksesoris' },
  { main: 'Helm & Kendaraan', sub: 'Helm, Sparepart & Aksesoris Motor' },
  { main: 'Kos & Perabot', sub: 'Perabot, Alat Makan & Kebutuhan Kos' },
  { main: 'Kecantikan', sub: 'Skincare, Makeup & Perawatan Diri' },
  { main: 'Jasa & Print', sub: 'Jasa Desain, Print, Joki & Lainnya' },
  { main: 'Hobi & Olahraga', sub: 'Alat Musik, Olahraga & Koleksi' },
  { main: 'Makanan & Minuman', sub: 'Snack, Catering & Minuman' },
  { main: 'Kesehatan', sub: 'Obat, Vitamin & Alat Kesehatan' },
  { main: 'Perlengkapan Kuliah', sub: 'Alat Praktikum, Almamater & Kampus' },
  { main: 'Mainan & Game', sub: 'Board Game, Kartu & Aksesori Gaming' },
  { main: 'Lainnya', sub: 'Barang Kebutuhan Lainnya' },
];

function formatSmartPlaceQuery(raw) {
  return raw
    .replace(/grand\s*s?wisata/gi, 'Grand Wisata')
    .replace(/citra\s*widya/gi, 'Citra Widya')
    .replace(/harapan\s*indah/gi, 'Harapan Indah')
    .replace(/\s+/g, ' ')
    .trim();
}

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

  // Tahapan layar penuh: 'rules' | 'form' | 'location' | 'success'
  const [step, setStep] = useState(isEditMode ? 'form' : 'rules');
  const [rulesTab, setRulesTab] = useState('aman');
  const [agreedRules, setAgreedRules] = useState(isEditMode);

  // State foto (maksimal 3 slot)
  const [photoSlots, setPhotoSlots] = useState(() => {
    if (!isEditMode) return [null, null, null];
    const imgs = Array.isArray(editProduct?.images) && editProduct.images.length > 0
      ? editProduct.images
      : editProduct?.image
      ? [editProduct.image]
      : [];
    return [0, 1, 2].map((i) =>
      imgs[i] ? { file: null, previewUrl: imgs[i] } : null
    );
  });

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
      return {
        id: 'saved-loc',
        title: editProduct.location,
        subtitle: 'Lokasi pertemuan COD tersimpan',
        lat: null,
        lon: null,
        mapQuery: editProduct.location,
      };
    }
    return null;
  });

  // Sub-layar Pencarian Lokasi Pertemuan + GPS Perangkat
  const [isGpsPromptOpen, setIsGpsPromptOpen] = useState(false);
  const [deviceCoords, setDeviceCoords] = useState(null);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [locationQuery, setLocationQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchingLoc, setIsSearchingLoc] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState('');
  const [activeMapPlace, setActiveMapPlace] = useState(selectedLocation);
  const clientGeoCacheRef = useRef(new Map());

  // Submit & Layar Sukses
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdItem, setCreatedItem] = useState(null);

  const handleOpenLocationPicker = () => {
    setStep('location');
    if (!deviceCoords && !selectedLocation) {
      setIsGpsPromptOpen(true);
    }
  };

  // Ambil lokasi GPS perangkat + bangun daftar tempat terdekat otomatis
  const requestDeviceLocation = useCallback(() => {
    setIsGpsPromptOpen(false);
    if (!navigator.geolocation) {
      setGpsStatusMsg('Perangkat tidak mendukung GPS. Silakan ketik alamat di kolom pencarian.');
      return;
    }

    setIsLocatingGps(true);
    setGpsStatusMsg('Mengambil titik lokasi perangkat Anda...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setDeviceCoords({ lat: latitude, lon: longitude });

        let currentTitle = 'Titik Lokasi Saya Saat Ini';
        let currentSubtitle = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 3000);
          const revRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18`,
            { signal: controller.signal }
          );
          clearTimeout(tid);
          const revData = await revRes.json();
          if (revData?.display_name) {
            const addrParts = revData.display_name.split(',');
            currentTitle = addrParts[0]?.trim() || currentTitle;
            currentSubtitle = addrParts.slice(1, 5).join(', ').trim() || currentSubtitle;
          }
        } catch {}

        const currentPlace = {
          id: `gps-current-${Date.now()}`,
          title: currentTitle,
          subtitle: currentSubtitle,
          lat: latitude,
          lon: longitude,
          mapQuery: `${latitude},${longitude}`,
          isCurrentDevice: true,
        };

        let detectedNearby = [];
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 3000);
          const overpassQuery = `[out:json][timeout:3];(node(around:1200,${latitude},${longitude})["name"];way(around:1200,${latitude},${longitude})["name"];);out center 8;`;
          const nearRes = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: overpassQuery,
            signal: controller.signal,
          });
          clearTimeout(tid);

          const nearData = await nearRes.json();
          if (Array.isArray(nearData?.elements)) {
            const seenNames = new Set([currentTitle.toLowerCase()]);
            detectedNearby = nearData.elements
              .map((el, idx) => {
                const name = el.tags?.name?.trim();
                const elLat = el.lat ?? el.center?.lat;
                const elLon = el.lon ?? el.center?.lon;
                if (!name || !elLat || !elLon || seenNames.has(name.toLowerCase())) {
                  return null;
                }
                seenNames.add(name.toLowerCase());
                const categoryTag =
                  el.tags?.amenity ||
                  el.tags?.shop ||
                  el.tags?.building ||
                  'Titik COD Terdekat';

                return {
                  id: `nearby-${el.id || idx}`,
                  title: name,
                  subtitle: `${String(categoryTag).replace(/_/g, ' ')} • Sekitar lokasi Anda`,
                  lat: Number(elLat),
                  lon: Number(elLon),
                  mapQuery: `${elLat},${elLon}`,
                };
              })
              .filter(Boolean)
              .slice(0, 6);
          }
        } catch {}

        const combinedList = [currentPlace, ...detectedNearby];
        setNearbyPlaces(combinedList);
        if (!locationQuery.trim()) {
          setSearchResults(combinedList);
        }
        setActiveMapPlace(currentPlace);
        setGpsStatusMsg('');
        setIsLocatingGps(false);
        showToast('📍 Lokasi perangkat berhasil terdeteksi!');
      },
      () => {
        setIsLocatingGps(false);
        setGpsStatusMsg(
          'Izin lokasi perangkat ditolak atau GPS belum aktif. Nyalakan GPS atau ketik alamat manual di atas.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [locationQuery, showToast]);

  // Pencarian alamat cepat & presisi dengan Google Maps
  useEffect(() => {
    if (step !== 'location') return;

    const rawQ = locationQuery.trim();
    if (!rawQ) {
      setSearchResults(nearbyPlaces);
      setIsSearchingLoc(false);
      return;
    }

    const cleanedQ = formatSmartPlaceQuery(rawQ);
    const parts = cleanedQ.split(',');

    // Opsi utama: cari langsung nama tempat/alamat di database Google Maps
    const googleMapsDirectOption = {
      id: `gmaps-${cleanedQ.toLowerCase()}`,
      title: parts[0]?.trim() || cleanedQ,
      subtitle:
        parts.length > 1
          ? parts.slice(1).join(',').trim()
          : 'Titik lokasi langsung dari Google Maps',
      lat: null,
      lon: null,
      mapQuery: cleanedQ,
      isGoogleDirect: true,
    };

    const cached = clientGeoCacheRef.current.get(cleanedQ.toLowerCase());
    if (cached) {
      const mergedCached = [googleMapsDirectOption, ...cached];
      setSearchResults(mergedCached);
      const exactCandidate = cached.find((item) => item.isExactMatch);
      setActiveMapPlace(exactCandidate || googleMapsDirectOption);
      setIsSearchingLoc(false);
      return;
    }

    setSearchResults([googleMapsDirectOption]);
    setActiveMapPlace(googleMapsDirectOption);

    if (cleanedQ.length < 3) {
      setIsSearchingLoc(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearchingLoc(true);
      try {
        const params = new URLSearchParams({ q: cleanedQ });
        if (deviceCoords?.lat && deviceCoords?.lon) {
          params.set('lat', String(deviceCoords.lat));
          params.set('lon', String(deviceCoords.lon));
        }

        const res = await fetch(`/api/geocode?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();

        if (!controller.signal.aborted && Array.isArray(data.results)) {
          clientGeoCacheRef.current.set(cleanedQ.toLowerCase(), data.results);
          setSearchResults([googleMapsDirectOption, ...data.results]);

          // Hanya pindahkan pin otomatis jika kandidatnya benar-benar cocok dengan kata kunci;
          // jika tidak, pertahankan pencarian Google Maps langsung agar pin tidak meleset!
          const exactCandidate = data.results.find((item) => item.isExactMatch);
          setActiveMapPlace(exactCandidate || googleMapsDirectOption);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setSearchResults([googleMapsDirectOption]);
          setActiveMapPlace(googleMapsDirectOption);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingLoc(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [locationQuery, step, nearbyPlaces, deviceCoords]);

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

  const isVideoSlot = (slot) => {
    if (!slot) return false;
    if (slot.file && slot.file.type && slot.file.type.startsWith('video/')) return true;
    return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(slot.previewUrl || ''));
  };

  const handleSlotFileChange = (index, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type && file.type.startsWith('video/');
    const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB
    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      if (typeof showToast === 'function') {
        showToast('Ukuran video maksimal 15 MB.');
      } else {
        alert('Ukuran video maksimal 15 MB.');
      }
      e.target.value = '';
      return;
    }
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
      const uploadedImageUrls = [];
      for (const slot of activePhotos) {
        let url = slot.previewUrl;
        if (slot.file) {
          const ext = slot.file.name.split('.').pop() || 'jpg';
          const filePath = `products/${Date.now()}-${Math.random()
            .toString(36)
            .substring(2, 8)}.${ext}`;

          const { error: uploadErr } = await supabase.storage
            .from('product-images')
            .upload(filePath, slot.file);

          if (uploadErr) {
            throw new Error('Gagal mengunggah foto produk: ' + uploadErr.message);
          }

          const { data: pubUrl } = supabase.storage
            .from('product-images')
            .getPublicUrl(filePath);
          url = pubUrl.publicUrl;
        }
        if (url) uploadedImageUrls.push(url);
      }
      const uploadedImageUrl = uploadedImageUrls[0] || '';

      const finalLocationText = selectedLocation
        ? selectedLocation.title
        : currentUser.city || 'Lokasi COD Sesuai Kesepakatan';

      if (isEditMode) {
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
            imageUrls: uploadedImageUrls,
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
            images: uploadedImageUrls,
        };

        if (onSuccessEdited) {
          await onSuccessEdited(updatedObj);
        }
        showToast('✓ Detail produk berhasil diperbarui!');
        onClose();
        return;
      }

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
            imageUrls: uploadedImageUrls,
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
            images: uploadedImageUrls,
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
                  title: 'COD di Area Umum yang Ramai',
                  desc: 'Lakukan transaksi tatap muka di tempat umum yang terang dan ramai seperti area kampus, minimarket, atau stasiun.',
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
                Akun yang mengunggah barang terlarang di bawah ini akan otomatis diblokir oleh admin:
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
  // LAYAR 3: LOKASI PERTEMUAN COD (GPS PERANGKAT + GOOGLE MAPS PRESISI)
  // =========================================================================
  if (step === 'location') {
    // Prioritaskan mapQuery (alamat jalan lengkap / nama tempat Google Maps),
    // gunakan koordinat mentah hanya untuk titik GPS perangkat / titik Overpass terdekat
    const mapQueryTarget =
      activeMapPlace?.mapQuery ||
      (activeMapPlace?.lat != null && activeMapPlace?.lon != null
        ? `${activeMapPlace.lat},${activeMapPlace.lon}`
        : 'Indonesia');
    const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
      mapQueryTarget
    )}&z=17&output=embed`;

    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-y-auto">
        <div className="sticky top-0 z-20 bg-white border-b border-gray-100">
          <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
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

            <button
              type="button"
              onClick={() => setIsGpsPromptOpen(true)}
              disabled={isLocatingGps}
              className="text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 rounded-lg cursor-pointer shrink-0"
            >
              {isLocatingGps ? 'Mendeteksi...' : '📍 Lokasi Perangkat'}
            </button>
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
                placeholder="Cari alamat atau nama tempat (misal: Kampung Kecil Grand Wisata)..."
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

        <div className="max-w-2xl w-full mx-auto px-4 py-3 space-y-4 flex-1 pb-10">
          {activeMapPlace ? (
            <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-xs bg-gray-50">
              <div className="relative h-52 sm:h-60 w-full bg-gray-200">
                <iframe
                  key={mapQueryTarget}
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
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center space-y-2.5">
              <div className="text-2xl">📍</div>
              <p className="text-sm font-bold text-gray-900">
                Belum ada titik lokasi dipilih
              </p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Nyalakan lokasi perangkat untuk melihat saran titik COD terdekat secara
                otomatis, atau ketik alamat pada kolom pencarian di atas.
              </p>
              <button
                type="button"
                onClick={requestDeviceLocation}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Nyalakan Lokasi Perangkat
              </button>
            </div>
          )}

          {gpsStatusMsg && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900">
              <span>{gpsStatusMsg}</span>
              <button
                type="button"
                onClick={requestDeviceLocation}
                className="font-bold text-teal-700 underline shrink-0 cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-gray-500">
                {locationQuery.trim()
                  ? 'Hasil pencarian alamat (klik untuk mengarahkan pin peta):'
                  : searchResults.length > 0
                  ? 'Saran titik COD terdekat di sekitar lokasi perangkat Anda:'
                  : 'Ketik nama jalan/gedung atau nyalakan lokasi perangkat untuk memunculkan daftar.'}
              </p>
              {(isSearchingLoc || isLocatingGps) && (
                <span className="text-[11px] font-semibold text-teal-700 animate-pulse">
                  Mencari...
                </span>
              )}
            </div>

            {searchResults.length > 0 && (
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl overflow-hidden bg-white">
                {searchResults.map((place) => {
                  const isSelected = activeMapPlace?.id === place.id;
                  return (
                    <div
                      key={place.id}
                      onClick={() => setActiveMapPlace(place)}
                      className={`p-3.5 flex items-center justify-between gap-3 cursor-pointer transition ${
                        isSelected ? 'bg-teal-50/70' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {place.isCurrentDevice && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-600 text-white text-[10px] font-bold shrink-0">
                              GPS Anda
                            </span>
                          )}
                          {place.isGoogleDirect && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold shrink-0">
                              Google Maps
                            </span>
                          )}
                          <p className="text-sm font-bold text-gray-900 truncate">
                            {place.title}
                          </p>
                        </div>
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
                          setActiveMapPlace(place);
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
            )}
          </div>
        </div>

        {/* POPUP IZIN AKTIFKAN LOKASI PERANGKAT */}
        {isGpsPromptOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center text-3xl mx-auto">
                📍
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">
                  Nyalakan Lokasi Perangkat?
                </h2>
                <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                  Lapak CWE akan mengambil titik GPS perangkat Anda untuk menampilkan
                  saran lokasi pertemuan COD terdekat secara otomatis.
                </p>
              </div>
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={requestDeviceLocation}
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-xs"
                >
                  Nyalakan Lokasi Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => setIsGpsPromptOpen(false)}
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
                >
                  Cari Alamat Manual Saja
                </button>
              </div>
            </div>
          </div>
        )}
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
            Iklanmu otomatis tayang di beranda mahasiswa Lapak CWE.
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
                    {isVideoSlot(slot) ? (
                      <div className="relative w-full h-full bg-black">
                        <video
                          src={slot.previewUrl}
                          className="w-full h-full object-cover"
                          muted
                          playsInline
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white text-lg">
                          ▶
                        </span>
                      </div>
                    ) : (
                      <img
                        src={slot.previewUrl}
                        alt={`Foto ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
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
                      accept="image/*,video/mp4,video/webm,video/quicktime"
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
              Utamakan pertemuan langsung (COD) di tempat umum yang ramai untuk mengecek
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
                  onClick={handleOpenLocationPicker}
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
                  <div className="rounded-xl overflow-hidden border border-gray-200 h-36">
                    <iframe
                      title="Pratinjau Titik COD"
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(
                        selectedLocation.mapQuery ||
                          (selectedLocation.lat != null && selectedLocation.lon != null
                            ? `${selectedLocation.lat},${selectedLocation.lon}`
                            : selectedLocation.title)
                      )}&z=17&output=embed`}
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