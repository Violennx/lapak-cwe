'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Ban,
  X,
  Check,
  CheckCircle2,
  ArrowLeft,
  MapPin,
  Crosshair,
  Search,
  Plus,
  Play,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  MoreVertical,
  RefreshCw,
  Tag,
  Handshake,
  Sparkles,
  Truck,
  Globe,
  Info,
  Clock,
  Package,
} from 'lucide-react';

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
    const imgs =
      Array.isArray(editProduct?.images) && editProduct.images.length > 0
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
      setGpsStatusMsg(
        'Perangkat tidak mendukung GPS. Silakan ketik alamat di kolom pencarian.'
      );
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
            currentSubtitle =
              addrParts.slice(1, 5).join(', ').trim() || currentSubtitle;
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
        showToast('Lokasi perangkat berhasil terdeteksi!');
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
    const MAX_VIDEO_BYTES = 15 * 1024 * 1024;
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
      showToast('Silakan login terlebih dahulu.');
      return;
    }

    const activePhotos = photoSlots.filter(Boolean);
    if (activePhotos.length === 0) {
      showToast('Tambahkan minimal 1 foto produk terlebih dahulu.');
      return;
    }

    if (!title.trim()) {
      showToast('Judul daftar produk wajib diisi.');
      return;
    }

    const finalPrice = priceMode === 'gratis' ? 0 : Number(priceDigits || 0);
    if (priceMode === 'dijual' && finalPrice <= 0) {
      showToast('Masukkan nominal harga jual atau pilih opsi Gratis.');
      return;
    }

    if (useCod && !selectedLocation) {
      showToast('Harap pilih setidaknya satu opsi lokasi COD.');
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
        showToast('Detail produk berhasil diperbarui!');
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
      showToast('Error: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================================================================
  // LAYAR 1: PERINGATAN SEBELUM UPLOAD PRODUK (FULL SCREEN)
  // =========================================================================
  if (step === 'rules') {
    return (
      <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col overflow-y-auto">
        <div className="relative overflow-hidden bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white px-4 py-5 shrink-0 shadow-md">
          <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/15 blur-2xl" />
          <div className="relative max-w-2xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-white" strokeWidth={2.2} />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold leading-tight tracking-tight">
                  Peringatan Sebelum Upload Produk
                </h1>
                <p className="text-xs text-orange-50 mt-0.5">
                  Pastikan produkmu mematuhi aturan transaksi aman Lapak CWE.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition active:scale-95 cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" strokeWidth={2.3} />
            </button>
          </div>
        </div>

        <div className="border-b border-gray-200 bg-white/95 backdrop-blur-md sticky top-0 z-10">
          <div className="max-w-2xl mx-auto px-4 flex gap-6">
            <button
              type="button"
              onClick={() => setRulesTab('aman')}
              className={`relative py-3.5 text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                rulesTab === 'aman'
                  ? 'text-orange-600'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" strokeWidth={2.2} />
              <span>Aturan Transaksi Aman</span>
              {rulesTab === 'aman' && (
                <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setRulesTab('terlarang')}
              className={`relative py-3.5 text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                rulesTab === 'terlarang'
                  ? 'text-red-600'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Ban className="w-4 h-4" strokeWidth={2.2} />
              <span>Barang Terlarang Dijual</span>
              {rulesTab === 'terlarang' && (
                <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-red-600" />
              )}
            </button>
          </div>
        </div>

        <div className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 space-y-3.5">
          {rulesTab === 'aman' ? (
            <>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/90 text-xs sm:text-sm text-amber-950 leading-relaxed flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" strokeWidth={2.2} />
                <p>
                  <b>Penting:</b> Demi mencegah penipuan di lingkungan kampus,{' '}
                  <b>
                    jangan memberikan nomor rekening, kode OTP, atau data pribadi ke
                    sembarang orang.
                  </b>
                </p>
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
                  desc: 'Periksa kondisi fisik, kelengkapan, dan fungsi barang secara langsung sebelum menyerahkan uang atau menyelesaikan transaksi.',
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
                  className="p-4 rounded-2xl bg-white border border-gray-200/80 shadow-2xs flex items-start gap-3.5"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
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
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900 flex items-start gap-3">
                <Ban className="w-5 h-5 text-red-600 shrink-0 mt-0.5" strokeWidth={2.2} />
                <p>
                  Akun yang mengunggah barang terlarang di bawah ini dapat ditindak
                  dan dihapus oleh Admin CS:
                </p>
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
                  className="p-3.5 rounded-2xl bg-white border border-gray-200/80 shadow-2xs flex items-center gap-3 text-xs sm:text-sm text-gray-800"
                >
                  <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <X className="w-3.5 h-3.5" strokeWidth={2.6} />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-4 py-4 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.08)]">
          <div className="max-w-2xl mx-auto space-y-3">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreedRules}
                onChange={(e) => setAgreedRules(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-orange-600 rounded cursor-pointer"
              />
              <span className="text-xs text-gray-700 leading-relaxed">
                Saya menjamin barang yang diunggah bukan termasuk{' '}
                <b>barang terlarang</b> dan setuju mematuhi{' '}
                <b>aturan keamanan Lapak CWE</b>.
              </span>
            </label>

            <button
              type="button"
              disabled={!agreedRules}
              onClick={() => setStep('form')}
              className={`w-full py-3.5 rounded-xl text-sm font-extrabold text-white transition active:scale-[0.99] ${
                agreedRules
                  ? 'bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 cursor-pointer shadow-md shadow-orange-500/20'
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
    const mapQueryTarget =
      activeMapPlace?.mapQuery ||
      (activeMapPlace?.lat != null && activeMapPlace?.lon != null
        ? `${activeMapPlace.lat},${activeMapPlace.lon}`
        : 'Indonesia');
    const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
      mapQueryTarget
    )}&z=17&output=embed`;

    return (
      <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col overflow-y-auto">
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]">
          <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="w-9 h-9 -ml-1.5 rounded-full hover:bg-orange-50 text-gray-800 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
              </button>
              <h1 className="text-base sm:text-lg font-extrabold text-gray-900">
                Lokasi pertemuan
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setIsGpsPromptOpen(true)}
              disabled={isLocatingGps}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1.5 rounded-full transition active:scale-95 cursor-pointer shrink-0 disabled:opacity-60"
            >
              {isLocatingGps ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" strokeWidth={2.3} />
              ) : (
                <Crosshair className="w-3.5 h-3.5" strokeWidth={2.3} />
              )}
              <span>{isLocatingGps ? 'Mendeteksi...' : 'Lokasi Saya'}</span>
            </button>
          </div>

          <div className="max-w-2xl mx-auto px-4 pb-3.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2.2}
              />
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="Cari alamat atau nama tempat (misal: Blok C Kampus / Grand Wisata)..."
                className="w-full bg-gray-100 border border-transparent focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 rounded-xl pl-10 pr-9 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none transition"
              />
              {locationQuery && (
                <button
                  type="button"
                  onClick={() => setLocationQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-300/80 hover:bg-gray-400 text-gray-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" strokeWidth={2.6} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-2xl w-full mx-auto px-4 py-4 space-y-4 flex-1 pb-10">
          {activeMapPlace ? (
            <div className="rounded-2xl overflow-hidden border border-gray-200/80 shadow-sm bg-white">
              <div className="relative h-52 sm:h-64 w-full bg-gray-200">
                <iframe
                  key={mapQueryTarget}
                  title="Peta Lokasi COD"
                  src={mapSrc}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 uppercase tracking-wide">
                    <MapPin className="w-3.5 h-3.5" strokeWidth={2.4} />
                    Titik Pin Terpilih
                  </p>
                  <p className="text-sm font-extrabold text-gray-900 truncate mt-0.5">
                    {activeMapPlace.title}
                  </p>
                  {activeMapPlace.subtitle && (
                    <p className="text-xs text-gray-500 truncate mt-0.5">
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
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-extrabold shadow-xs shrink-0 transition active:scale-95 cursor-pointer"
                >
                  Gunakan Lokasi Ini
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-7 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                <MapPin className="w-6 h-6" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">
                  Belum ada titik lokasi dipilih
                </p>
                <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 leading-relaxed">
                  Nyalakan lokasi perangkat untuk melihat saran titik COD terdekat secara
                  otomatis, atau ketik alamat pada kolom pencarian di atas.
                </p>
              </div>
              <button
                type="button"
                onClick={requestDeviceLocation}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-extrabold shadow-xs transition active:scale-95 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" strokeWidth={2.3} />
                Nyalakan Lokasi Perangkat
              </button>
            </div>
          )}

          {gpsStatusMsg && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900">
              <span>{gpsStatusMsg}</span>
              <button
                type="button"
                onClick={requestDeviceLocation}
                className="font-bold text-orange-700 hover:text-red-700 underline shrink-0 cursor-pointer"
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
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600">
                  <RefreshCw className="w-3 h-3 animate-spin" strokeWidth={2.4} />
                  Mencari...
                </span>
              )}
            </div>

            {searchResults.length > 0 && (
              <div className="divide-y divide-gray-100 border border-gray-200/80 rounded-2xl overflow-hidden bg-white shadow-2xs">
                {searchResults.map((place) => {
                  const isSelected = activeMapPlace?.id === place.id;
                  return (
                    <div
                      key={place.id}
                      onClick={() => setActiveMapPlace(place)}
                      className={`p-3.5 flex items-center justify-between gap-3 cursor-pointer transition ${
                        isSelected ? 'bg-orange-50/75' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {place.isCurrentDevice && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-bold shrink-0">
                              <Crosshair className="w-2.5 h-2.5" strokeWidth={2.5} />
                              GPS Anda
                            </span>
                          )}
                          {place.isGoogleDirect && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-bold shrink-0">
                              <Globe className="w-2.5 h-2.5" strokeWidth={2.5} />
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
                        className="text-xs font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1.5 rounded-xl shrink-0 transition active:scale-95 cursor-pointer"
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
          <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl border border-gray-100">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-orange-500 text-white flex items-center justify-center mx-auto shadow-md shadow-orange-500/25">
                <Crosshair className="w-7 h-7" strokeWidth={2.2} />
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
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs sm:text-sm font-extrabold shadow-sm transition active:scale-95 cursor-pointer"
                >
                  Nyalakan Lokasi Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => setIsGpsPromptOpen(false)}
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition cursor-pointer"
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
  // LAYAR 4: TAMPILAN "BERHASIL DIPASANG!"
  // =========================================================================
  if (step === 'success' && createdItem) {
    const isVideoCover = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(
      String(createdItem.image || '')
    );

    return (
      <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col justify-between overflow-y-auto">
        <div className="max-w-2xl w-full mx-auto px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 -ml-1.5 text-gray-700 hover:bg-gray-200/70 rounded-full flex items-center justify-center transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" strokeWidth={2.2} />
          </button>
          <MoreVertical className="w-5 h-5 text-gray-400" strokeWidth={2} />
        </div>

        <div className="max-w-md w-full mx-auto px-5 py-6 text-center space-y-6 my-auto">
          <div className="space-y-2">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-red-600 to-orange-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-orange-500/25">
              <CheckCircle2 className="w-9 h-9" strokeWidth={2.2} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight pt-1">
              Berhasil dipasang!
            </h1>
            <p className="text-sm text-gray-600">
              Jangkau lebih banyak mahasiswa, jual lebih cepat.
            </p>
          </div>

          <div className="max-w-[240px] mx-auto bg-white rounded-3xl border border-gray-200/80 shadow-md overflow-hidden text-left">
            <div className="aspect-square w-full bg-gray-100 overflow-hidden">
              {isVideoCover ? (
                <video
                  src={createdItem.image}
                  className="w-full h-full object-cover"
                  muted
                  playsInline
                />
              ) : (
                <img
                  src={createdItem.image}
                  alt={createdItem.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-3.5 space-y-1">
              <p className="text-sm font-bold text-gray-900 truncate">
                {createdItem.name}
              </p>
              <p className="text-base font-extrabold text-orange-600">
                {createdItem.price === 0
                  ? 'Gratis'
                  : `Rp ${Number(createdItem.price).toLocaleString('id-ID')}`}
              </p>
              <p className="inline-flex items-center gap-1 text-[11px] text-gray-500 truncate max-w-full">
                <MapPin className="w-3 h-3 text-orange-500 shrink-0" strokeWidth={2.2} />
                <span className="truncate">{createdItem.location}</span>
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                if (onGoToManageListings) {
                  onGoToManageListings(createdItem);
                } else {
                  onClose();
                }
              }}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-extrabold text-sm shadow-md shadow-orange-500/20 transition active:scale-[0.98] cursor-pointer"
            >
              Kelola daftar jualan
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-200/70 transition cursor-pointer"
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
    <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col overflow-y-auto">
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 -ml-1.5 rounded-full hover:bg-orange-50 text-gray-800 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" strokeWidth={2.3} />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-gray-900">
              {isEditMode ? 'Edit Produk Anda' : 'Tambahkan rincian'}
            </h1>
          </div>

          {!isEditMode && (
            <button
              type="button"
              onClick={() => setStep('rules')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-200 px-3 py-1.5 rounded-full transition active:scale-95 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" strokeWidth={2.3} />
              <span>Aturan</span>
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSubmitListing}
        className="max-w-2xl w-full mx-auto px-3.5 sm:px-4 py-5 pb-28 space-y-4"
      >
        {/* 1. Slot Upload Foto (3 Kotak) */}
        <section className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-extrabold text-gray-900">
              Foto / Video Produk
            </p>
            <span className="text-[11px] font-medium text-gray-400">
              Maks. 3 media (Video ≤ 15 MB)
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {photoSlots.map((slot, idx) => (
              <div
                key={idx}
                className={`relative aspect-square rounded-2xl overflow-hidden flex items-center justify-center transition ${
                  slot
                    ? 'border border-gray-200 bg-gray-100'
                    : 'border-2 border-dashed border-gray-300 bg-gray-50/60 hover:border-orange-400 hover:bg-orange-50/40'
                }`}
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
                        <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <Play className="w-6 h-6 text-white fill-white" strokeWidth={2} />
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
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 hover:bg-red-600 text-white flex items-center justify-center transition cursor-pointer"
                      title="Hapus media"
                      aria-label="Hapus media"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-bold shadow-xs">
                        Utama
                      </span>
                    )}
                  </>
                ) : (
                  <label className="w-full h-full flex flex-col items-center justify-center gap-1 cursor-pointer text-gray-500 hover:text-orange-600 transition">
                    <div className="w-10 h-10 rounded-full bg-white border border-gray-300 flex items-center justify-center shadow-2xs">
                      <Plus className="w-5 h-5" strokeWidth={2.3} />
                    </div>
                    <span className="text-[10px] font-semibold">
                      {idx === 0 ? 'Cover' : 'Tambah'}
                    </span>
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

          <p className="text-[11px] text-gray-500">
            Kurang cocok dengan gambarnya? Tekan ikon silang untuk mengganti media.
          </p>
        </section>

        {/* 2. Kategori, Judul & Kondisi */}
        <section className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-2xs space-y-4">
          <div className="space-y-1.5">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 uppercase tracking-wide">
              <Tag className="w-3.5 h-3.5 text-orange-500" strokeWidth={2.3} />
              Kategori
            </label>
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="w-full bg-gray-50 hover:bg-orange-50/50 border border-gray-200 hover:border-orange-300 rounded-xl px-4 py-3 flex items-center justify-between text-left cursor-pointer transition"
            >
              <span className="text-sm font-semibold text-gray-900 truncate pr-2">
                {selectedCategory.main}{' '}
                <span className="text-gray-400 font-normal">
                  · {selectedCategory.sub}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={2.3} />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
              Judul daftar
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Buku XAI / Kalkulator Scientific"
              className="w-full bg-gray-50 border border-gray-200 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 rounded-xl px-4 py-3 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 uppercase tracking-wide">
              <Package className="w-3.5 h-3.5 text-orange-500" strokeWidth={2.3} />
              Kondisi
            </label>
            <button
              type="button"
              onClick={() => setIsConditionModalOpen(true)}
              className="w-full bg-gray-50 hover:bg-orange-50/50 border border-gray-200 hover:border-orange-300 rounded-xl px-4 py-3 flex items-center justify-between text-left cursor-pointer transition"
            >
              <span className="text-sm font-semibold text-gray-900">{condition}</span>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={2.3} />
            </button>
          </div>
        </section>

        {/* 3. Harga & Saran Harga */}
        <section className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-extrabold text-gray-900">Harga</label>
            <div className="inline-flex items-center bg-gray-100 rounded-full p-1">
              <button
                type="button"
                onClick={() => setPriceMode('dijual')}
                className={`px-4 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  priceMode === 'dijual'
                    ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Dijual
              </button>
              <button
                type="button"
                onClick={() => setPriceMode('gratis')}
                className={`px-4 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  priceMode === 'gratis'
                    ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Gratis
              </button>
            </div>
          </div>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-extrabold text-gray-500">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              disabled={priceMode === 'gratis'}
              value={formattedPriceDisplay}
              onChange={handlePriceInputChange}
              placeholder="50.000"
              className="w-full bg-gray-50 border border-gray-200 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 rounded-xl pl-11 pr-4 py-3 text-base font-extrabold text-gray-900 placeholder:text-gray-400 focus:outline-none disabled:opacity-60 transition"
            />
          </div>

          {!isEditMode && priceMode === 'dijual' && (
            <div className="space-y-2.5 pt-1">
              <p className="inline-flex items-center gap-1.5 text-xs text-gray-700 flex-wrap">
                <Sparkles className="w-3.5 h-3.5 text-orange-500 shrink-0" strokeWidth={2.2} />
                <span className="font-bold text-orange-600">
                  Disarankan: Rp {suggestedPrice.toLocaleString('id-ID')}.
                </span>
                <span>Barang serupa di Lapak CWE:</span>
              </p>

              {fallbackSimilar.length > 0 && (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {fallbackSimilar.map((sim) => (
                    <button
                      type="button"
                      key={sim.id}
                      onClick={() => setPriceDigits(String(Number(sim.price || 0)))}
                      className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200 hover:border-orange-400 shrink-0 cursor-pointer group transition"
                      title="Klik untuk samakan harga"
                    >
                      <img
                        src={sim.image}
                        alt={sim.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-black/30 text-white text-[10px] font-bold px-1.5 py-1 truncate">
                        Rp{Number(sim.price || 0).toLocaleString('id-ID')}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4. Pra-pesan & Deskripsi */}
        <section className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-2xs space-y-4">
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-100">
            <div>
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-900">
                <Clock className="w-4 h-4 text-orange-500" strokeWidth={2.2} />
                Pra-pesan
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Iklankan sekarang, serahkan ke pembeli setelah barang tersedia.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsPreOrder((prev) => !prev)}
              aria-label="Toggle pra-pesan"
              className={`w-12 h-6 rounded-full transition p-0.5 shrink-0 cursor-pointer ${
                isPreOrder
                  ? 'bg-gradient-to-r from-red-600 to-orange-500'
                  : 'bg-gray-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  isPreOrder ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-gray-900">
              Deskripsi (Pilihan)
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan detail barang, minus pemakaian, atau kelengkapan..."
              className="w-full bg-gray-50 border border-gray-200 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 rounded-xl p-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none transition"
            />
          </div>
        </section>

        {/* 5. Bagian Opsional */}
        <section className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-gray-900">Opsional</h2>
            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-red-600 cursor-pointer"
            >
              <span>{showOptional ? 'Sembunyikan' : 'Tampilkan'}</span>
              {showOptional ? (
                <ChevronUp className="w-4 h-4" strokeWidth={2.3} />
              ) : (
                <ChevronDown className="w-4 h-4" strokeWidth={2.3} />
              )}
            </button>
          </div>

          {showOptional && (
            <div className="space-y-3.5 pt-1 border-t border-gray-100">
              <p className="text-xs text-gray-500 leading-relaxed pt-2">
                Dengan informasi ini, pembeli dapat menemukan produk Anda lebih cepat
                dan memahami ketersediaan stok dengan jelas.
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
                  className="mt-1 w-5 h-5 accent-orange-600 rounded cursor-pointer shrink-0"
                />
              </label>
            </div>
          )}
        </section>

        {/* 6. Metode Kesepakatan (COD & Maps) */}
        <section className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-2xs space-y-4">
          <div>
            <h2 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-gray-900">
              <Handshake className="w-4 h-4 text-orange-500" strokeWidth={2.2} />
              Metode kesepakatan
            </h2>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Utamakan pertemuan langsung (COD) di tempat umum yang ramai untuk
              mengecek kondisi barang bersama.
            </p>
          </div>

          <div className="space-y-2.5 pt-1 border-t border-gray-100">
            <label className="flex items-center justify-between pt-2 cursor-pointer">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-900">
                <MapPin className="w-4 h-4 text-orange-500" strokeWidth={2.2} />
                COD
              </span>
              <input
                type="checkbox"
                checked={useCod}
                onChange={(e) => setUseCod(e.target.checked)}
                className="w-5 h-5 accent-orange-600 rounded cursor-pointer"
              />
            </label>

            {useCod && (
              <>
                <button
                  type="button"
                  onClick={handleOpenLocationPicker}
                  className={`w-full rounded-xl px-4 py-3 flex items-center justify-between text-left border transition cursor-pointer ${
                    selectedLocation
                      ? 'bg-orange-50/40 border-orange-200 text-gray-900 hover:bg-orange-50/80'
                      : 'bg-red-50/40 border-red-300 text-gray-600 hover:bg-red-50/70'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-semibold truncate">
                      {selectedLocation ? selectedLocation.title : 'Tambahkan Lokasi COD'}
                    </p>
                    {selectedLocation?.subtitle && (
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">
                        {selectedLocation.subtitle}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={2.3} />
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

          <label className="flex items-center justify-between pt-3 border-t border-gray-100 cursor-pointer">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-900">
              <Truck className="w-4 h-4 text-gray-500" strokeWidth={2.2} />
              Opsi pengiriman
            </span>
            <input
              type="checkbox"
              checked={useShipping}
              onChange={(e) => setUseShipping(e.target.checked)}
              className="w-5 h-5 accent-orange-600 rounded cursor-pointer"
            />
          </label>
        </section>

        {/* Sticky Bottom Submit Button */}
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-4 py-3.5 z-30 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.08)]">
          <div className="max-w-2xl mx-auto">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 disabled:opacity-60 text-white font-extrabold text-sm shadow-md shadow-orange-500/20 inline-flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
            >
              {isSubmitting && (
                <RefreshCw className="w-4 h-4 animate-spin" strokeWidth={2.4} />
              )}
              <span>
                {isSubmitting
                  ? 'Menyimpan...'
                  : isEditMode
                  ? 'Simpan Detail'
                  : 'Daftarkan!'}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* BOTTOM-SHEET MODAL: PILIH KONDISI BARANG */}
      {isConditionModalOpen && (
        <div
          onClick={() => setIsConditionModalOpen(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-5 space-y-3 max-h-[85vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <button
                type="button"
                onClick={() => setIsConditionModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 text-gray-700 flex items-center justify-center cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
              <h3 className="text-base font-extrabold text-gray-900">Kondisi</h3>
              <span className="w-8" />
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
                    className={`w-full py-3.5 px-2 rounded-xl flex items-center justify-between gap-4 text-left cursor-pointer transition ${
                      active ? 'bg-orange-50/70' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-gray-900">{opt.value}</p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                        active ? 'border-orange-500' : 'border-gray-300'
                      }`}
                    >
                      {active && (
                        <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-red-600 to-orange-500" />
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
        <div
          onClick={() => setIsCategoryModalOpen(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-5 space-y-3 max-h-[85vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 text-gray-700 flex items-center justify-center cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
              <h3 className="text-base font-extrabold text-gray-900">
                Pilih Kategori
              </h3>
              <span className="w-8" />
            </div>

            <div className="divide-y divide-gray-100">
              {CATEGORY_OPTIONS.map((cat) => {
                const active = selectedCategory.main === cat.main;
                return (
                  <button
                    key={cat.main}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setIsCategoryModalOpen(false);
                    }}
                    className={`w-full py-3.5 px-2.5 rounded-xl flex items-center justify-between text-left transition cursor-pointer ${
                      active ? 'bg-orange-50/75' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-bold text-gray-900">{cat.main}</p>
                      <p className="text-xs text-gray-500 truncate">{cat.sub}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 px-2.5 py-1 rounded-full ${
                        active
                          ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white'
                          : 'text-orange-600 bg-orange-50'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" strokeWidth={2.8} />}
                      {active ? 'Dipilih' : 'Pilih'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
