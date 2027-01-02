'use client';
import CsChatWidget from '@/components/CsChatWidget';


import { supabase } from '../utils/supabaseClient';
import AvatarCropModal from '../components/AvatarCropModal';
import ProductStatsModal from '@/components/ProductStatsModal';
import SellProductFlow from '@/components/SellProductFlow';
import Navbar from '../components/Navbar';
import ProductCard from '../components/ProductCard';
import AuthModal from '../components/AuthModal';
import ChatFullScreen from '@/components/ChatFullScreen';
import RulesModal from '../components/RulesModal';
import { useState, useEffect, useRef } from 'react';
import {
  Compass,
  ShoppingBag,
  Plus,
  Bell,
  User,
  Star,
  BookOpen,
  Laptop,
  Shirt,
  Bike,
  Armchair,
  Sparkles,
  Printer,
  Dumbbell,
  UtensilsCrossed,
  HeartPulse,
  Backpack,
  Gamepad2,
  Package,
  ShieldAlert,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  X,
  LayoutGrid,
  MapPin,
  RotateCcw,
  Clock,
  Search,
  MessageCircle,
  CheckCircle2,
  ArrowLeft,
  Share2,
  MoreVertical,
  ShoppingCart,
  Heart,
  Tag,
  AlignLeft,
  Shield,
  Trash2,
  Users,
  Zap,
  Check,
  Flag,
  ThumbsUp,
  BarChart3,
  Crown,
  Award,
  BadgeCheck,
  Play,
  Mail,
  Handshake,
  Lightbulb,
  ScanSearch,
  RefreshCw,
  Edit3,
  AlertTriangle,
  FileText,
  Settings,
  LogOut,
  UserCheck,
  QrCode,
  Camera,
} from 'lucide-react';



import {
  categories,
  updates as initialUpdates,
} from '../utils/dummyData';

const CATEGORY_ICON_MAP = {
  Star,
  BookOpen,
  Laptop,
  Shirt,
  Bike,
  Armchair,
  Sparkles,
  Printer,
  Dumbbell,
  UtensilsCrossed,
  HeartPulse,
  Backpack,
  Gamepad2,
  Package,
};

function CategoryIcon({ cat, className = 'w-5 h-5' }) {
  const Icon = CATEGORY_ICON_MAP[cat?.iconName] || Package;
  return (
    <Icon
      className={`${className} ${cat?.iconColor || 'text-gray-600'}`}
      strokeWidth={2}
    />
  );
}


// Data Profil Penjual Bawaan
const defaultSellerProfiles = {
  'shinewithme_': {
    responseStatus: 'Sangat Responsif',
    joinedText: 'Bergabung pada 1 tahun lalu',
    verified: true,
    campusInfo: 'Mahasiswa Aktif · Kampus CWE',
    bio: 'Jual perlengkapan kuliah, skincare baru segel, dan barang preloved terawat. Bisa COD di Kantin atau Gedung Utama.',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80',
  },
  'garasi_mahasiswa': {
    responseStatus: 'Sangat Responsif',
    joinedText: 'Bergabung pada 2 tahun lalu',
    verified: true,
    campusInfo: 'Teknik · Kampus CWE',
    bio: 'Lapak barang kebutuhan anak kost & mahasiswa teknik. Barang dicek normal sebelum COD di parkiran kampus.',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
  },
  'Anak Kost CWE': {
    responseStatus: 'Responsif (< 10 mnt)',
    joinedText: 'Bergabung pada 8 bulan lalu',
    verified: true,
    campusInfo: 'Asrama & Kost CWE',
    bio: 'Menjual perlengkapan kost, lampu belajar, dan alat tulis hemat untuk mahasiswa.',
    avatar: '',
  },
  'Toko Alat Tulis': {
    responseStatus: 'Sangat Responsif',
    joinedText: 'Bergabung pada 1 tahun lalu',
    verified: true,
    campusInfo: 'Mitra Mahasiswa · Kampus CWE',
    bio: 'Sedia kalkulator ilmiah, buku catatan, dan kebutuhan praktikum mahasiswa.',
    avatar: '',
  },
  'Koperasi Mahasiswa': {
    responseStatus: 'Aktif Setiap Hari',
    joinedText: 'Bergabung pada 3 tahun lalu',
    verified: true,
    campusInfo: 'Unit Usaha Resmi Kampus',
    bio: 'Unit usaha resmi mahasiswa Kampus CWE. Melayani pembelian satuan maupun kebutuhan acara kampus.',
    avatar: '',
  },
  'Thrift Anak Teknik': {
    responseStatus: 'Responsif',
    joinedText: 'Bergabung pada 1 tahun lalu',
    verified: true,
    campusInfo: 'Fakultas Teknik · Kampus CWE',
    bio: 'Koleksi pakaian, tas kuliah, dan perlengkapan kampus kondisi layak pakai & terawat.',
    avatar: '',
  },
};

// Jumlah Pengikut Awal per Penjual
const initialSellerFollowers = {
  'shinewithme_': 48,
  'garasi_mahasiswa': 124,
  'Anak Kost CWE': 35,
  'Toko Alat Tulis': 62,
  'Koperasi Mahasiswa': 215,
  'Thrift Anak Teknik': 89,
};

// Data Ulasan & Review Bintang Bawaan per Produk
const initialReviewsByProduct = {
  1: [
    {
      id: 101,
      user: 'dimas.pratama',
      rating: 5,
      comment: 'Helm masih mulus banget sesuai foto, busa wangi dan kaca bening. COD lancar di parkiran kampus!',
      time: '2 hari lalu',
    },
    {
      id: 102,
      user: 'arief_kurniawan',
      rating: 5,
      comment: 'Penjual ramah dan tepat waktu pas ketemuan di kantin.',
      time: '1 minggu lalu',
    },
  ],
  2: [
    {
      id: 201,
      user: 'salsabila.putri',
      rating: 5,
      comment: 'Lampunya terang banget buat nugas malam di kost, baterai juga awet.',
      time: '3 hari lalu',
    },
  ],
  3: [
    {
      id: 301,
      user: 'rafli_sipil',
      rating: 5,
      comment: 'Kalkulator original Casio, semua tombol normal. Sangat membantu buat ujian kalkulus.',
      time: '5 hari lalu',
    },
  ],
  4: [
    {
      id: 401,
      user: 'nabila.azzahra',
      rating: 5,
      comment: 'Tote bag kanvasnya tebal, muat laptop 14 inch. Harga mahasiswa banget!',
      time: '4 hari lalu',
    },
  ],
  5: [
    {
      id: 501,
      user: 'prelovedddyuu',
      rating: 5,
      comment: 'Barang masih segel baru dan exp masih lama sesuai deskripsi. Seller ramah banget!',
      time: '2 hari lalu',
    },
    {
      id: 502,
      user: 'clarissa.m',
      rating: 5,
      comment: 'Fast respon, COD di lobi gedung utama langsung beres. Makasih kak!',
      time: '5 hari lalu',
    },
  ],
  6: [
    {
      id: 601,
      user: 'fajar.informatika',
      rating: 5,
      comment: 'Modulnya bersih dan bonus ringkasan materinya lengkap banget buat persiapan UTS.',
      time: '6 hari lalu',
    },
  ],
};

// Komponen Tampilan Barcode QRIS Penjual saat Pembeli Checkout
function QrisBarcodeCard({ product, amount }) {
  return (
      <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3.5 space-y-2.5 text-center">
        <div className="flex items-center justify-between text-xs border-b border-orange-200/80 pb-2">
        <span className="inline-flex items-center gap-1 font-extrabold tracking-wide text-orange-900">
          <QrCode className="w-3.5 h-3.5" strokeWidth={2.2} />
          QRIS PEMBAYARAN
        </span>
        <span className="text-[11px] font-semibold text-orange-700">
          Penjual: {product.store}
        </span>
      </div>

      {product.qrisLabel && (
        <p className="text-xs font-semibold text-gray-800">
          {product.qrisLabel}
        </p>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-3 inline-flex flex-col items-center justify-center shadow-2xs mx-auto">
        {product.qrisImage ? (
          <img
            src={product.qrisImage}
            alt={`QRIS ${product.store}`}
            className="w-44 h-44 object-contain rounded-lg"
          />
        ) : (
          <svg
            viewBox="0 0 120 120"
            className="w-40 h-40 text-gray-900"
            aria-label="Barcode QRIS Penjual"
          >
            <rect width="120" height="120" fill="#ffffff" />
            <rect x="10" y="10" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="6" />
            <rect x="18" y="18" width="14" height="14" fill="currentColor" />
            <rect x="80" y="10" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="6" />
            <rect x="88" y="18" width="14" height="14" fill="currentColor" />
            <rect x="10" y="80" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="6" />
            <rect x="18" y="88" width="14" height="14" fill="currentColor" />
            <rect x="50" y="12" width="8" height="8" fill="currentColor" />
            <rect x="64" y="12" width="8" height="16" fill="currentColor" />
            <rect x="50" y="28" width="10" height="10" fill="currentColor" />
            <rect x="12" y="50" width="14" height="8" fill="currentColor" />
            <rect x="34" y="48" width="10" height="14" fill="currentColor" />
            <rect x="52" y="52" width="16" height="16" fill="currentColor" />
            <rect x="76" y="48" width="12" height="8" fill="currentColor" />
            <rect x="96" y="50" width="14" height="14" fill="currentColor" />
            <rect x="50" y="76" width="8" height="14" fill="currentColor" />
            <rect x="66" y="80" width="14" height="8" fill="currentColor" />
            <rect x="88" y="76" width="10" height="10" fill="currentColor" />
            <rect x="50" y="98" width="18" height="10" fill="currentColor" />
            <rect x="76" y="96" width="12" height="12" fill="currentColor" />
            <rect x="96" y="94" width="14" height="14" fill="currentColor" />
          </svg>
        )}
        <span className="text-[10px] font-bold text-gray-500 mt-1.5 tracking-wider uppercase">
          Scan QRIS · Gopay / OVO / DANA / ShopeePay / M-Banking
        </span>
      </div>

      <p className="text-xs text-gray-700">
        Nominal Transfer:{' '}
        <span className="font-bold text-red-600">
          Rp {amount.toLocaleString('id-ID')}
        </span>
      </p>
    </div>
  );
}

export default function Home() {
    const getSellerTierBadge = (soldCount) => {
    if (soldCount >= 100) {
      return {
        label: '👑 Gold Seller',
        name: 'Gold Seller',
        tier: 'gold',
        cls: 'bg-amber-100 text-amber-900 border border-amber-300',
      };
    }
    if (soldCount >= 50) {
      return {
        label: '⭐ Star Seller',
        name: 'Star Seller',
        tier: 'star',
        cls: 'bg-red-50 text-red-700 border border-red-200',
      };
    }
    if (soldCount >= 10) {
      return {
        label: '✓ Verified Seller',
        name: 'Verified Seller',
        tier: 'verified',
        cls: 'bg-orange-50 text-orange-700 border border-orange-200',
      };
    }
    return null;
  };

  // Status Login Pengguna
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
      // Tangkap sesi login Google dari Supabase & sinkronkan ke TiDB Cloud
    useEffect(() => {
      const syncGoogleSession = async (session) => {
        if (!session?.user) return;
        const meta = session.user.user_metadata || {};
        try {
          const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'google',
              name: meta.full_name || meta.name || session.user.email.split('@')[0],
              email: session.user.email,
              avatar: meta.avatar_url || meta.picture || '',
            }),
          });
          const data = await res.json();
          if (res.ok && data.user) {
            setCurrentUser(data.user);
          }
        } catch (err) {
          console.error('Gagal sinkronisasi Google ke TiDB:', err);
        }
      };

      

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) syncGoogleSession(session);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session) {
          syncGoogleSession(session);
          // showToast('✓ Berhasil masuk dengan akun Google!');
        }
      });

      

      return () => subscription.unsubscribe();
    }, []);

    // Muat keranjang & riwayat transaksi dari TiDB saat user login
  const fetchUserCartAndOrders = async (userId) => {
    if (!userId) return;
    try {
      const [cartRes, orderRes] = await Promise.all([
        fetch(`/api/cart?id_user=${userId}`),
        fetch(`/api/orders?id_user=${userId}`),
      ]);
      const cartData = await cartRes.json();
      const orderData = await orderRes.json();
      if (cartRes.ok && Array.isArray(cartData.cart)) setCart(cartData.cart);
      if (orderRes.ok && Array.isArray(orderData.orders)) setOrders(orderData.orders);
    } catch (err) {
      console.error('Gagal memuat keranjang/pesanan:', err);
    }
  };

  useEffect(() => {
      if (currentUser?.id_user) {
        fetchUserCartAndOrders(currentUser.id_user);
      } else {
        setCart([]);
        setOrders([]);
      }
    }, [currentUser]);
  

  // Pop-up Pemberitahuan Barang Terlarang & Aturan
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [pendingSellAfterRules, setPendingSellAfterRules] = useState(false);

  // Data Dinamis
  const [productList, setProductList] = useState([]);
  const [updateList, setUpdateList] = useState(initialUpdates);
  const [orders, setOrders] = useState([]);

  // State Follow Penjual, Jumlah Pengikut, Halaman Profil Penjual & Ulasan Produk
  const [followedSellers, setFollowedSellers] = useState([]);
  const [sellerFollowers, setSellerFollowers] = useState(initialSellerFollowers);
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isOwnerMenuOpen, setIsOwnerMenuOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [statsTargetProduct, setStatsTargetProduct] = useState(null);

  const handleUpdateProductStatus = async (product, newStatus) => {
    if (!currentUser?.id_user || !product?.id) return;
    setIsOwnerMenuOpen(false);
    try {
      const res = await fetch('/api/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_barang: product.id,
          id_user: currentUser.id_user,
          status_barang: newStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status');

      setSelectedProduct((prev) =>
        prev
          ? {
              ...prev,
              status: data.status_barang || newStatus,
              stock: data.stock !== undefined ? Number(data.stock) : prev.stock,
              soldCount:
                data.soldCount !== undefined
                  ? Number(data.soldCount)
                  : prev.soldCount,
            }
          : prev
      );
      await fetchProductsFromDB();
      showToast(`✓ Status produk diubah menjadi ${newStatus.toUpperCase()}`);
    } catch (err) {
      showToast('❌ ' + err.message);
    }
  };

  const handleDeleteProductPermanent = async (product) => {
    if (!currentUser?.id_user || !product?.id) return;
    setIsOwnerMenuOpen(false);
    const confirmed = window.confirm(
      `Yakin ingin menghapus "${product.name}" secara permanen? Seluruh data produk akan dihapus.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(
        `/api/products?id_barang=${product.id}&id_user=${currentUser.id_user}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus produk');

      setSelectedProduct(null);
    setActiveProductImageIdx(0);
      await fetchProductsFromDB();
      showToast(`🗑️ "${product.name}" dan seluruh datanya telah dihapus.`);
    } catch (err) {
      showToast('❌ ' + err.message);
    }
  };
  const [sellerPageTab, setSellerPageTab] = useState('produk');
  const [productReviews, setProductReviews] = useState(initialReviewsByProduct);
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [reviewReports, setReviewReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewTags, setNewReviewTags] = useState([]);
  const [newReviewMediaFile, setNewReviewMediaFile] = useState(null);
  const [newReviewMediaPreview, setNewReviewMediaPreview] = useState('');
  const [isUploadingReviewMedia, setIsUploadingReviewMedia] = useState(false);

  // State Draft Upload Produk & Konfirmasi Batal
  const [draftList, setDraftList] = useState([]);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);

  // State Keranjang Belanja (Halaman Penuh)
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartOrderSuccess, setCartOrderSuccess] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Navigasi & Filter Beranda ('Jelajahi' | 'Untuk Anda' | 'Jual' | 'Pembaruan' | 'Saya')
  const [activeNav, setActiveNav] = useState('Jelajahi');
  const [activeTab, setActiveTab] = useState('Pilihan teratas');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [notifFilter, setNotifFilter] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [likedIds, setLikedIds] = useState([]);

  // State Khusus Tab Profil
  const [profileSearch, setProfileSearch] = useState('');
  const [profileConditionFilter, setProfileConditionFilter] = useState('Semua');
  const [profileCategoryFilter, setProfileCategoryFilter] = useState('Semua');
  const [profilePriceSort, setProfilePriceSort] = useState('Default');
  const [isAccountDetailOpen, setIsAccountDetailOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // Modal edit profil pengguna
  const [avatarCropSource, setAvatarCropSource] = useState(null); // { src, fileName }
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarFileName, setAvatarFileName] = useState('');

  // Bersihkan preview sementara saat halaman Edit Profil ditutup
  useEffect(() => {
    if (!isEditProfileOpen) {
      setAvatarCropSource(null);
      setAvatarPreview('');
      setAvatarFileName('');
      setAvatarFile(null);
    }
  }, [isEditProfileOpen]);


  // Bebaskan memori blob URL saat berubah atau unmount
  useEffect(() => {
    if (!avatarCropSource?.src?.startsWith('blob:')) return;
    const url = avatarCropSource.src;
    return () => URL.revokeObjectURL(url);
  }, [avatarCropSource?.src]);

  const handleSelectAvatarForCrop = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Pilih file gambar (JPG, PNG, atau WebP)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('Ukuran foto maksimal 10 MB');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setAvatarCropSource({
      src: objectUrl,
      fileName: file.name || 'foto_profil.jpg',
    });
  };

  const handleConfirmAvatarCrop = async ({ file, dataUrl, fileName }) => {
    setAvatarPreview(dataUrl);
    setAvatarFileName(fileName);
    setAvatarCropSource(null);
    await handleAvatarFileChange({ target: { files: [file], value: '' } });
    showToast('Foto profil berhasil di-crop (1:1)');
  };

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsSubView, setSettingsSubView] = useState('menu');
  const [editProfileForm, setEditProfileForm] = useState({
    name: '',
    phone: '',
    city: '',
    bio: '',
    avatar: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);

  // Modal / Page States
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const catScrollRef = useRef(null);
  const newestScrollRef = useRef(null);
  const nearCampusScrollRef = useRef(null);

  const scrollHorizontal = (ref, direction) => {
    if (!ref?.current) return;
    ref.current.scrollBy({
      left: direction === 'left' ? -380 : 380,
      behavior: 'smooth',
    });
  };

  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeProductImageIdx, setActiveProductImageIdx] = useState(0);
  const [checkoutProduct, setCheckoutProduct] = useState(null);

  // State Checkout
  const [selectedPayment, setSelectedPayment] = useState('COD Kampus');
  const [codLocation, setCodLocation] = useState('Kantin Utama Kampus');
  const [orderSuccess, setOrderSuccess] = useState(null);

  // State Live Chat
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatRoomId, setActiveChatRoomId] = useState(null);
  // const [isChatOpen, setIsChatOpen] = useState(false);
  // const [activeChatSeller, setActiveChatSeller] = useState('Thrift Anak Teknik');
  // const [chatInput, setChatInput] = useState('');
  // const [chatHistory, setChatHistory] = useState({
  //   'Thrift Anak Teknik': [
  //     { sender: 'seller', text: 'Halo kak! Barang masih ready ya, bisa COD di kampus hari ini.' },
  //   ],
  //   'Koperasi Mahasiswa': [
  //     { sender: 'seller', text: 'Selamat datang di Koperasi Mahasiswa, silakan tanya stok.' },
  //   ],
  // });

  // State Form Jual / Upload Barang (Halaman Penuh)
  const paymentOptions = [
    { id: 'COD Kampus', label: 'COD Kampus', desc: 'Bayar tunai saat ketemuan di area kampus' },
    { id: 'QRIS', label: 'QRIS', desc: 'Scan QRIS semua e-wallet & mobile banking' },
    { id: 'Transfer Bank', label: 'Transfer Bank', desc: 'Transfer antar rekening bank' },
    { id: 'Tunai', label: 'Tunai / Cash', desc: 'Pembayaran tunai langsung di tempat' },
  ];

  const defaultNewItem = {
    name: '',
    price: '',
    condition: 'Seperti baru',
    category: 'Buku & Modul',
    description: '',
    payment: ['COD Kampus', 'QRIS'],
    qrisImage: '',
    qrisLabel: '',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80',
  };

  const [newItem, setNewItem] = useState(defaultNewItem);

  const [newItemFile, setNewItemFile] = useState(null);
  const [newQrisFile, setNewQrisFile] = useState(null);
  const [isUploadingProduct, setIsUploadingProduct] = useState(false);

  const fetchProductsFromDB = async () => {
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.products)) {
        setProductList(data.products);

        // Sinkronkan jumlah pengikut tiap penjual dari TiDB Cloud
        const followersMap = {};
        data.products.forEach((p) => {
          if (p.store) {
            followersMap[p.store] = Number(p.sellerFollowers || 0);
          }
        });
        setSellerFollowers((prev) => ({ ...prev, ...followersMap }));
      }
    } catch (err) {
      console.error('Gagal mengambil produk dari TiDB:', err);
    }
  };

  const fetchReviewReports = async () => {
    try {
      setIsLoadingReports(true);
      const res = await fetch('/api/reviews?mode=reports', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reports)) {
        setReviewReports(data.reports);
      }
    } catch (err) {
      console.error('Gagal mengambil laporan ulasan:', err);
    } finally {
      setIsLoadingReports(false);
    }
  };
  const normalizeReviewId = (raw) => {
    const cleaned = String(raw ?? '').trim().replace(/^db-rev-/i, '');
    return /^\d+$/.test(cleaned) ? Number(cleaned) : null;
  };

  const handleReportReview = async (idUlasan) => {
    if (!currentUser?.id_user) {
      if (typeof showToast === 'function') showToast('Silakan masuk untuk melaporkan ulasan.');
      return;
    }
    const cleanId = normalizeReviewId(idUlasan);
    if (!cleanId) {
      if (typeof showToast === 'function') showToast('Ulasan ini belum tersimpan di database atau tidak valid.');
      return;
    }
    const alasanRaw = window.prompt(
      'Alasan melaporkan ulasan ini (misal: kata-kata kasar):',
      'Mengandung kata-kata kasar'
    );
    if (!alasanRaw || !alasanRaw.trim()) return;
    try {
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'report',
          id_ulasan: cleanId,
          id_user: currentUser.id_user,
          alasan: alasanRaw.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (typeof showToast === 'function') showToast(data.message || 'Laporan ulasan terkirim ke admin.');
        else alert(data.message || 'Laporan ulasan terkirim ke admin.');
        if (currentUser?.role === 'admin' && typeof fetchReviewReports === 'function') {
          fetchReviewReports();
        }
      } else {
        const msg = data.error || 'Gagal mengirim laporan ulasan.';
        if (typeof showToast === 'function') showToast(msg);
        else alert(msg);
      }
    } catch (err) {
      const msg = 'Gagal terhubung ke server: ' + err.message;
      if (typeof showToast === 'function') showToast(msg);
      else alert(msg);
    }
  };

  const handleAdminDeleteReview = async (idUlasan) => {
    const cleanId = normalizeReviewId(idUlasan);
    if (!cleanId) {
      if (typeof showToast === 'function') showToast('ID ulasan tidak valid.');
      return;
    }
    if (!window.confirm('Yakin ingin menghapus ulasan ini?')) return;
    try {
      const res = await fetch(`/api/reviews?id_ulasan=${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setReviewReports((prev) => prev.filter((x) => Number(x.id_ulasan) !== Number(cleanId)));
        setProductReviews((prev) => {
          if (!prev || typeof prev !== 'object' || Array.isArray(prev)) return prev;
          const next = {};
          for (const [k, list] of Object.entries(prev)) {
            next[k] = Array.isArray(list)
              ? list.filter((r) => normalizeReviewId(r.id_ulasan ?? r.id) !== cleanId)
              : list;
          }
          return next;
        });
        if (typeof fetchReviewsFromDB === 'function') fetchReviewsFromDB();
        if (typeof showToast === 'function') showToast(data.message || 'Ulasan berhasil dihapus.');
      } else if (typeof showToast === 'function') {
        showToast(data.error || 'Gagal menghapus ulasan.');
      }
    } catch (err) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server: ' + err.message);
    }
  };

  const handleAdminDismissReport = async (rep) => {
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
          prev.filter((x) => (x.id_report ?? x.id_ulasan) !== (rep.id_report ?? rep.id_ulasan))
        );
        if (typeof fetchReviewsFromDB === 'function') fetchReviewsFromDB();
        if (typeof showToast === 'function') showToast(data.message || 'Laporan ditandai selesai/diabaikan.');
      } else if (typeof showToast === 'function') {
        showToast(data.error || 'Gagal memperbarui status laporan.');
      }
    } catch (err) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server: ' + err.message);
    }
  };

  const fetchReviewsFromDB = async () => {
    try {
    const res = await fetch('/api/reviews', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reviews)) {
        const grouped = {};
        data.reviews.forEach((r) => {
          const prodId = r.id_barang;
          if (!prodId) return;
          if (!grouped[prodId]) grouped[prodId] = [];
                    let parsedTags = [];
          if (Array.isArray(r.tags)) {
            parsedTags = r.tags;
          } else if (typeof r.tags === 'string' && r.tags.trim()) {
            try {
              const parsed = JSON.parse(r.tags);
              parsedTags = Array.isArray(parsed) ? parsed : [];
            } catch {
              parsedTags = [];
            }
          }

          grouped[prodId].push({
            id: `db-rev-${r.id}`,
            id_ulasan: r.id,
            id_user: r.id_user ?? r.user_id ?? null,
            user: r.reviewerName || 'Mahasiswa CWE',
            time: r.date || 'Baru saja',
            rating: Number(r.rating || 5),
            comment: r.komentar || r.comment || '',
            media_url: r.media_url || r.foto_url || null,
            tags: parsedTags,
            likesCount: Number(r.likes_count ?? r.likesCount ?? 0),
            isLiked: Boolean(r.is_liked ?? r.isLiked ?? false),
          });

        });

        setProductReviews(() => {
          const merged = { ...initialReviewsByProduct };
          Object.keys(grouped).forEach((prodId) => {
            merged[prodId] = [
              ...grouped[prodId],
              ...(initialReviewsByProduct[prodId] || []),
            ];
          });
          return merged;
        });
      }
    } catch (err) {
      console.error('Gagal mengambil ulasan dari TiDB:', err);
    }
  };

  useEffect(() => {
    fetchProductsFromDB();
    fetchReviewsFromDB();
    const syncInterval = setInterval(() => {
      fetchProductsFromDB();
      fetchReviewsFromDB();
    }, 5000);
    return () => clearInterval(syncInterval);
  }, []);

  const requireLogin = (actionCallback) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }
    actionCallback();
  };

  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [liveUpdateList, setLiveUpdateList] = useState([]);

  // Sinkronkan jumlah pesan masuk (Navbar atas) & Pembaruan transaksi (Navbar bawah) dari TiDB
  useEffect(() => {
    if (!currentUser?.id_user) {
      setUnreadChatCount(0);
      setLiveUpdateList([]);
      return;
    }

    const fetchChatAndUpdates = async () => {
      try {
        const res = await fetch(`/api/chat?id_user=${currentUser.id_user}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.rooms)) {
          // 1. Hitung total pesan belum dibaca untuk ikon chat di Navbar atas
          const totalUnread = data.rooms.reduce(
            (sum, room) => sum + Number(room.unread_count || 0),
            0
          );
          setUnreadChatCount(totalUnread);

          // 2. Susun daftar Pembaruan transaksi nyata dari chat_rooms
          const generatedUpdates = data.rooms.map((room) => {
            const isSeller = Number(room.id_penjual) === Number(currentUser.id_user);
            const partnerName = isSeller
              ? room.nama_pembeli || 'Calon Pembeli'
              : room.nama_penjual || 'Penjual';
            const partnerAvatar = isSeller
              ? room.avatar_pembeli || ''
              : room.avatar_penjual || '';
            const itemName = room.nama_barang || 'Produk Lapak CWE';
            const offerFormatted = Number(room.harga_tawaran || 0).toLocaleString('id-ID');
            const status = String(room.status_tawaran || 'none').toLowerCase();
            const hasUnread = Number(room.unread_count || 0) > 0;

            let actionText = `mengirim pesan baru tentang "${itemName}": "${room.last_message || 'Halo kak'}"`;
            let category = 'Aktivitas';
            let needsAction = hasUnread;

            if (status === 'pending' && isSeller) {
              actionText = `mengajukan penawaran Rp ${offerFormatted} untuk "${itemName}" — menunggu konfirmasi Anda.`;
              category = 'Untuk tindakan';
              needsAction = true;
            } else if (status === 'pending' && !isSeller) {
              actionText = `sedang meninjau penawaran Rp ${offerFormatted} Anda untuk "${itemName}".`;
              category = 'Aktivitas';
            } else if (status === 'accepted') {
              actionText = isSeller
                ? `Anda menerima tawaran Rp ${offerFormatted} untuk "${itemName}" (Status: DIPESAN / COD).`
                : `menerima tawaran Rp ${offerFormatted} Anda untuk "${itemName}"! Segera atur jadwal COD.`;
              category = 'Untuk tindakan';
              needsAction = true;
            } else if (status === 'rejected') {
              actionText = isSeller
                ? `Anda menolak tawaran pada "${itemName}".`
                : `menolak tawaran Rp ${offerFormatted} Anda untuk "${itemName}". Ajukan harga baru di chat.`;
              category = 'Aktivitas';
            } else if (status === 'sold') {
              actionText = isSeller
                ? `Transaksi selesai! "${itemName}" telah ditandai TERJUAL kepada ${partnerName}.`
                : `menandai "${itemName}" telah TERJUAL kepada Anda. Yuk beri ulasan!`;
              category = !isSeller ? 'Untuk tindakan' : 'Aktivitas';
              needsAction = !isSeller;
            }

            const timeFormatted = room.last_time
              ? new Date(room.last_time).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Baru saja';

            return {
              id: `room-notif-${room.id_room}`,
              roomId: room.id_room,
              partnerName,
              partnerAvatar,
              itemName,
              user: partnerName,
              text: actionText,
              time: timeFormatted,
              category,
              needsAction,
              unreadCount: Number(room.unread_count || 0),
              isPromo: false,
            };
          });

          setLiveUpdateList(generatedUpdates);
        }
      } catch (err) {
        console.error('Gagal memuat notifikasi chat & pembaruan:', err);
      }
    };

    fetchChatAndUpdates();
    const interval = setInterval(fetchChatAndUpdates, 5000);
    return () => clearInterval(interval);
  }, [currentUser?.id_user]);

  // Sinkronkan profil user & daftar mengikuti (followers) dari TiDB saat user login
  useEffect(() => {
    const loadUserDataFromDB = async () => {
      if (!currentUser?.id_user) {
        setFollowedSellers([]);
        return;
      }
      try {
        // 1. Ambil profil terbaru dari tabel users TiDB
        const userRes = await fetch(`/api/users?id_user=${currentUser.id_user}`);
        const userData = await userRes.json();
        if (userRes.ok && userData.user) {
          const dbUser = userData.user;
          setCurrentUser((prev) => {
            const merged = {
              ...prev,
              name: dbUser.nama,
              email: dbUser.email,
              phone: dbUser.no_hp || '',
              city: dbUser.alamat || 'Kampus CWE',
              bio: dbUser.bio || '',
              avatar: dbUser.foto_profil || prev?.avatar || '',
              status_akun: dbUser.status_akun || 'aktif',
              jumlah_pengikut: dbUser.jumlah_pengikut ?? 0,
              tanggal_daftar: dbUser.tanggal_daftar,
            };
            if (typeof window !== 'undefined') {
              localStorage.setItem('lapak_cwe_user', JSON.stringify(merged));
            }
            return merged;
          });
        }

        // 2. Ambil daftar akun yang diikuti dari tabel followers
        const followRes = await fetch(`/api/followers?id_user=${currentUser.id_user}`);
        const followData = await followRes.json();
        if (followRes.ok && Array.isArray(followData.following)) {
          setFollowedSellers(followData.following.map((f) => f.nama));
        }
      } catch (err) {
        console.error('Gagal memuat data user dari TiDB:', err);
      }
    };

    loadUserDataFromDB();
  }, [currentUser?.id_user]);

  const showToast = () => {
    // Semua notifikasi toast sementara dinonaktifkan
    // setToastMessage(msg);
    // setTimeout(() => {
    //   setToastMessage('');
    // }, 2800);
  };

  // Pilih produk dan gulir layar ke atas
  const handleSelectProductDetail = (prod) => {
    setSelectedProduct(prod);
    setActiveProductImageIdx(0);
    setIsReviewFormOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Catat klik ke TiDB Cloud
    if (prod?.id) {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_barang: prod.id,
          id_viewer: currentUser?.id_user || null,
          event_type: 'click',
        }),
      }).catch(() => {});
    }
  };

  // Buka Halaman Profil Penjual saat nama/foto/kartu penjual diklik
  const handleOpenSellerProfile = (sellerName) => {
    if (!sellerName) return;
    setSelectedSeller(sellerName);
    setSellerPageTab('produk');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Toggle Ikuti Penjual & Perbarui Jumlah Pengikut
  const toggleFollowSeller = async (sellerName) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }

    setFollowedSellers((prev) =>
      prev.includes(sellerName)
        ? prev.filter((s) => s !== sellerName)
        : [...prev, sellerName]
    );

    const targetProd = productList.find((p) => p.store === sellerName && p.id_user);
    if (
      currentUser.id_user &&
      targetProd?.id_user &&
      Number(currentUser.id_user) !== Number(targetProd.id_user)
    ) {
      try {
        const res = await fetch('/api/followers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_user: currentUser.id_user,
            id_user_diikuti: targetProd.id_user,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setSellerFollowers((prev) => ({
            ...prev,
            [sellerName]: Math.max(0, (prev[sellerName] ?? 0) + (data.isFollowing ? 1 : -1)),
          }));
          showToast(
            data.isFollowing
              ? `✓ Kamu mulai mengikuti ${sellerName}`
              : `Berhenti mengikuti ${sellerName}`
          );
        }
      } catch (err) {
        console.error('Gagal memproses follow:', err);
      }
    }
  };

    

  // Tambah Ulasan & Review Bintang pada Produk
  const handleSubmitProductReview = async (e) => {
      e.preventDefault();
      if (!selectedProduct || !newReviewComment.trim()) return;
        const alreadyReviewed = currentProductReviews.some(

        (r) => (currentUser?.id_user && Number(r.id_user) === Number(currentUser.id_user)) || (currentUser?.name && r.user === currentUser.name)
      );
      if (alreadyReviewed) {
        if (typeof showToast === 'function') showToast('Anda sudah memberikan ulasan untuk produk ini.');
        setIsReviewFormOpen(false);
        return;
      }

      if (!currentUser?.id_user) {
        setIsAuthOpen(true);
        return;
      }

      if (selectedProduct?.id) {
        let uploadedMediaUrl = null;
      if (newReviewMediaFile && typeof supabase !== 'undefined' && supabase) {
        try {
          setIsUploadingReviewMedia(true);
          const safeName = String(newReviewMediaFile.name || 'media').replace(/[^a-zA-Z0-9._-]/g, '_');
          const path = `review/${Date.now()}-${safeName}`;
          const { error: upErr } = await supabase.storage.from('product-images').upload(path, newReviewMediaFile);
          if (!upErr) {
            const { data: pub } = supabase.storage.from('product-images').getPublicUrl(path);
            uploadedMediaUrl = pub?.publicUrl || null;
          }
        } catch (err) {
          console.error('Upload media ulasan gagal:', err);
        } finally {
          setIsUploadingReviewMedia(false);
        }
      }
      const res = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_user: currentUser.id_user,
            id_barang: selectedProduct.id,
            rating: newReviewRating,
            komentar: newReviewComment.trim(), media_url: uploadedMediaUrl, tags: newReviewTags,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast('❌ ' + (data.error || 'Gagal mengirim ulasan'));
          return;
        }
      }

      const reviewerName = currentUser ? currentUser.name : 'mahasiswa_cwe';
      const createdReview = {
        id: Date.now(),
        id_user: currentUser?.id_user ?? null,
        user: reviewerName,
        rating: newReviewRating,
        comment: newReviewComment.trim(),
        time: 'Baru saja',
      };

      setProductReviews((prev) => ({
        ...prev,
        [selectedProduct.id]: [createdReview, ...(prev[selectedProduct.id] || [])],
      }));

      setNewReviewComment(''); setNewReviewTags([]); setNewReviewMediaFile(null); setNewReviewMediaPreview('');
      setNewReviewRating(5);
      setIsReviewFormOpen(false);
      showToast('★ Ulasan & rating berhasil dikirim!');
      if (typeof fetchReviewsFromDB === 'function') fetchReviewsFromDB();
    };

  // Toggle pilihan metode pembayaran saat upload produk
  const toggleNewItemPayment = (method) => {
    setNewItem((prev) => {
      const exists = prev.payment.includes(method);
      if (exists && prev.payment.length === 1) return prev;
      return {
        ...prev,
        payment: exists
          ? prev.payment.filter((m) => m !== method)
          : [...prev.payment, method],
      };
    });
  };

  // Handler Upload Foto Produk & Barcode QRIS Penjual
  const handleImageFileChange = (e) => {
  const file = e.target.files?.[0];
    if (file) {
      setNewItemFile(file);
      const previewUrl = URL.createObjectURL(file);
      setNewItem((prev) => ({ ...prev, image: previewUrl }));
    }
  };

  const handleQrisFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewQrisFile(file);
      const previewUrl = URL.createObjectURL(file);
      setNewItem((prev) => ({ ...prev, qrisImage: previewUrl }));
      showToast('✓ Barcode QRIS siap diunggah');
    }
  };

  // Handler Konfirmasi Batal: Simpan Draft atau Jangan Simpan
  const handleSaveDraft = () => {
    const draftEntry = {
      ...newItem,
      id: Date.now(),
      name: newItem.name.trim() || 'Draft Produk Tanpa Nama',
      savedAt: 'Baru saja',
    };
    setDraftList((prev) => [draftEntry, ...prev]);
    setNewItem(defaultNewItem);
    setIsCancelConfirmOpen(false);
    setActiveNav('Jelajahi');
    showToast('📝 Draft produk berhasil disimpan');
  };

  const handleDiscardDraft = () => {
    setNewItem(defaultNewItem);
    setIsCancelConfirmOpen(false);
    setActiveNav('Jelajahi');
    showToast('Perubahan dibatalkan & tidak disimpan');
  };

  const handleLoadDraft = (draft) => {
    setNewItem({
      name: draft.name === 'Draft Produk Tanpa Nama' ? '' : draft.name,
      price: draft.price || '',
      condition: draft.condition || 'Seperti baru',
      category: draft.category || 'Buku & Modul',
      description: draft.description || '',
      payment: draft.payment?.length ? draft.payment : ['COD Kampus', 'QRIS'],
      qrisImage: draft.qrisImage || '',
      qrisLabel: draft.qrisLabel || '',
      image: draft.image || defaultNewItem.image,
    });
    setDraftList((prev) => prev.filter((d) => d.id !== draft.id));
    setIsDraftModalOpen(false);
    setActiveNav('Jual');
    showToast('📄 Draft dimuat ke formulir');
  };

  const handleDeleteDraft = (draftId) => {
    setDraftList((prev) => prev.filter((d) => d.id !== draftId));
    showToast('🗑️ Draft dihapus');
  };

  // Handler Profil
  const openEditProfile = () => {
    if (!currentUser) return;
    setEditProfileForm({
      name: currentUser.name || '',
      phone: currentUser.phone || '',
      city: currentUser.city || '',
      bio: currentUser.bio || '',
      avatar: currentUser.avatar || '',
    });
    setIsEditProfileOpen(true);
  };

  const handleAvatarFileChange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  setAvatarFile(file);
  const previewUrl = URL.createObjectURL(file);
  setEditProfileForm((prev) => ({ ...prev, avatar: previewUrl }));
};

const handleSaveProfile = async (e) => {
  e.preventDefault();
  if (!editProfileForm.name.trim()) return;

  let finalAvatarUrl = editProfileForm.avatar || '';

  // 1. Jika user memilih file foto profil baru, upload dulu ke Supabase Storage
  if (avatarFile) {
    const fileExt = avatarFile.name.split('.').pop();
    const fileName = `avatar_${currentUser?.id_user || Date.now()}_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('product-images') // <-- pastikan nama bucket sama dengan yang dipakai upload produk
      .upload(fileName, avatarFile, { upsert: true });

    if (uploadError) {
      showToast('❌ Gagal upload foto ke Supabase: ' + uploadError.message);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(fileName);

    finalAvatarUrl = publicUrlData.publicUrl;
  }

  // 2. Simpan perubahan profil & URL avatar permanen ke TiDB Cloud
  if (currentUser?.id_user) {
    const res = await fetch('/api/users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_user: currentUser.id_user,
        nama: editProfileForm.name.trim(),
        no_hp: editProfileForm.phone.trim(),
        alamat: editProfileForm.city.trim(),
        bio: (editProfileForm.bio || '').trim(),
        foto_profil: finalAvatarUrl.startsWith('blob:') ? '' : finalAvatarUrl,
        foto_qris: currentUser.qrisImage || '',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast('❌ ' + (data.error || 'Gagal menyimpan profil'));
      return;
    }
  }

  setCurrentUser((prev) => {
    const updated = {
      ...prev,
      name: editProfileForm.name.trim(),
      phone: editProfileForm.phone.trim(),
      city: editProfileForm.city.trim(),
      bio: (editProfileForm.bio || '').trim(),
      avatar: finalAvatarUrl || prev?.avatar,
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('lapak_cwe_user', JSON.stringify(updated));
    }
    return updated;
  });

  setAvatarFile(null);
  setIsEditProfileOpen(false);
  showToast('✓ Profil & foto berhasil diperbarui');
};

  const handleShareProfile = () => {
    const slug = (currentUser?.name || 'mahasiswa')
      .toLowerCase()
      .replace(/\s+/g, '_');
    const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://lapakcwe.ac.id'}/profil/${slug}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    showToast(`🔗 Link profil disalin: /profil/${slug}`);
  };

  const handleShareSeller = (sellerName) => {
    const slug = sellerName.toLowerCase().replace(/\s+/g, '_');
    const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://lapakcwe.ac.id'}/penjual/${slug}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    showToast(`🔗 Link lapak "${sellerName}" disalin`);
  };

  const handleShareProduct = (product) => {
    const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://lapakcwe.ac.id'}/produk/${product.id}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    showToast(`🔗 Link "${product.name}" disalin`);
  };

  // Buka Halaman Detail Produk dari Menu Keranjang
  const handleOpenProductFromCart = (product) => {
    const targetProduct =
      productList.find((item) => item.id === product.id) || product;
    setIsCartOpen(false);
    handleSelectProductDetail(targetProduct);
  };

  // Buka Halaman Detail Produk dari Laporan Review Admin CS
  const handleOpenProductById = (idBarang) => {
    const targetProduct = productList.find((item) => Number(item.id) === Number(idBarang));
    if (!targetProduct) {
      showToast('Produk tidak ditemukan atau mungkin sudah dihapus.');
      return false;
    }
    setSelectedSeller(null);
    setIsCartOpen(false);
    handleSelectProductDetail(targetProduct);
    return true;
  };

  // Fungsi Keranjang Belanja
  // Fungsi Keranjang Belanja (Sinkron TiDB Cloud)
      const handleAddToCart = async (product) => {

        setCart((prev) => {
          const existing = prev.find((item) => item.product.id === product.id);
          if (existing) {
            return prev.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            );
          }
          return [...prev, { product, quantity: 1 }];
        });
        showToast(`✓ "${product.name}" masuk ke keranjang`);

        if (currentUser?.id_user) {
          await fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id_user: currentUser.id_user,
              id_barang: product.id,
              jumlah: 1,
            }),
          });
        }
      };

      const handleUpdateCartQty = async (productId, delta) => {
        const target = cart.find((item) => item.product.id === productId);
        if (!target) return;
        const nextQty = target.quantity + delta;

        setCart((prev) =>
          prev
            .map((item) =>
              item.product.id === productId ? { ...item, quantity: nextQty } : item
            )
            .filter((item) => item.quantity > 0)
        );
        if (currentUser?.id_user) {
          await fetch('/api/cart', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id_user: currentUser.id_user,
              id_barang: productId,
              jumlah: nextQty,
            }),
          });
        }
      };

    const handleRemoveFromCart = async (productId) => {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      if (currentUser?.id_user) {
        await fetch(`/api/cart?id_user=${currentUser.id_user}&id_barang=${productId}`, {
          method: 'DELETE',
        });
      }
    };

    const handleCheckoutCart = async (e) => {
      e.preventDefault();
      if (cart.length === 0) return;

      if (!currentUser) {
        setIsAuthOpen(true);
        return;
      }

      const dbItems = cart
        .filter((item) => Boolean(item.product?.id))
        .map((item) => ({
          id_barang: item.product.id,
          price: item.product.price,
          quantity: item.quantity,
        }));

      if (currentUser.id_user && dbItems.length > 0) {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_user: currentUser.id_user,
            items: dbItems,
            payment: selectedPayment,
            location: codLocation,
            fromCart: true,
          }),
        });
        if (!res.ok) {
          const errData = await res.json();
          showToast('❌ ' + (errData.error || 'Gagal checkout keranjang'));
          return;
        }
        await fetchUserCartAndOrders(currentUser.id_user);
      } else {
        const newOrders = cart.map((item, idx) => ({
          id: Date.now() + idx,
          product: {
            ...item.product,
            name: item.quantity > 1 ? `${item.product.name} (${item.quantity}x)` : item.product.name,
            price: item.product.price * item.quantity,
          },
          payment: selectedPayment,
          location: codLocation,
          date: 'Baru saja',
        }));
        setOrders((prev) => [...newOrders, ...prev]);
      }

        setUpdateList((prev) => [
          {
            id: Date.now(),
            user: 'Checkout Keranjang Berhasil',
            text: `Kamu memesan ${cart.length} jenis barang (${selectedPayment} - ${codLocation}).`,
            time: 'Baru saja',
            isPromo: false,
          },
        ...prev,
        ]);
        setCart([]);
        setCartOrderSuccess(true);
      
      };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartPrice = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  // Alur Jual Produk -> Konfirmasi Aturan -> Halaman Penuh Upload Produk
  // Alur Jual Produk -> Layar Penuh Peringatan & Upload Produk
  const triggerSellFlow = () => {
    setSelectedSeller(null);
    setSelectedProduct(null);
    setActiveProductImageIdx(0);
    setIsCartOpen(false);
    requireLogin(() => {
      setActiveNav('Jual');
    });
  };

  const openRulesInfoOnly = () => {
    setPendingSellAfterRules(false);
    setIsRulesOpen(true);
  };

  const handleRulesConfirmed = () => {
    setIsRulesOpen(false);
    if (pendingSellAfterRules) {
      setPendingSellAfterRules(false);
      setActiveNav('Jual');
    }
  };

  const handleRulesClosed = () => {
    setIsRulesOpen(false);
    setPendingSellAfterRules(false);
  };

  const toggleLike = (id) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openChatWithSeller = (sellerName, productName = '') => {
    requireLogin(async () => {
      const targetProd =
        (productName
          ? productList.find((p) => p.store === sellerName && p.name === productName && p.id_user)
          : null) || productList.find((p) => p.store === sellerName && p.id_user);

      if (!targetProd?.id_user) {
        showToast('Penjual produk contoh ini tidak terdaftar di database. Coba chat barang mahasiswa asli.');
        return;
      }

      if (Number(targetProd.id_user) === Number(currentUser?.id_user)) {
        showToast('Tidak dapat mengirim chat ke lapak sendiri');
        return;
      }

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'init_room',
            id_pembeli: currentUser.id_user,
            id_penjual: targetProd.id_user,
            id_barang: targetProd.id || null,
            initial_text: productName
              ? `Halo kak, apakah "${productName}" masih tersedia?`
              : '',
          }),
        });
        const data = await res.json();
        if (res.ok && data.id_room) {
          setActiveChatRoomId(data.id_room);
          setIsChatOpen(true);
        } else {
          showToast(data.error || 'Gagal membuka ruang chat');
        }
      } catch (err) {
        console.error('Gagal init chat:', err);
        showToast('Terjadi kesalahan saat membuka chat');
      }
    });
  };

  // const handleSendMessage = (customText) => {
  //   const textToSend = (customText || chatInput).trim();
  //   if (!textToSend) return;

  //   setChatHistory((prev) => ({
  //     ...prev,
  //     [activeChatSeller]: [
  //       ...(prev[activeChatSeller] || []),
  //       { sender: 'me', text: textToSend },
  //     ],
  //   }));
  //   if (!customText) setChatInput('');

  //   setTimeout(() => {
  //     setChatHistory((prev) => ({
  //       ...prev,
  //       [activeChatSeller]: [
  //         ...(prev[activeChatSeller] || []),
  //         {
  //           sender: 'seller',
  //           text: 'Siap kak, masih tersedia! Mau ketemuan COD jam berapa di kantin atau bayar via QRIS?',
  //         },
  //       ],
  //     }));
  //   }, 600);
  // };

  const startDirectCheckout = (product) => {
    requireLogin(() => {
      setCheckoutProduct(product);
      setSelectedPayment(product.payment?.[0] || 'COD Kampus');
      setOrderSuccess(null);
    });
  };

  const confirmOrder = (e) => {
    e.preventDefault();
    const newOrder = {
      id: Date.now(),
      product: checkoutProduct,
      payment: selectedPayment,
      location: codLocation,
      date: 'Baru saja',
    };
    setOrders((prev) => [newOrder, ...prev]);
    setUpdateList((prev) => [
      {
        id: Date.now(),
        user: 'Pesanan Berhasil',
        text: `Kamu membeli "${checkoutProduct.name}" (${selectedPayment} - ${codLocation}).`,
        time: 'Baru saja',
        isPromo: false,
      },
      ...prev,
    ]);
    setOrderSuccess(newOrder);
  };

  const handleCreateListing = async (e) => {
  e.preventDefault();
  if (!newItem.name || !newItem.price) return;

  if (!currentUser?.id_user) {
    showToast('⚠️ Silakan login ulang agar akun tersinkronisasi dengan database');
    setIsAuthOpen(true);
    return;
  }

  if (newItem.payment.includes('QRIS') && !newItem.qrisImage) {
    showToast('⚠️ Silahkan upload QRIS rekening / e-wallet Anda terlebih dahulu');
    return;
  }

  setIsUploadingProduct(true);
  showToast('⏳ Mengunggah foto & menyimpan produk...');

  try {
    let uploadedImageUrl = newItem.image;
    let uploadedQrisUrl = newItem.qrisImage || '';

    // A. Upload Foto Produk ke Supabase Storage (bucket: product-images, folder: products/)
    if (newItemFile) {
      const ext = newItemFile.name.split('.').pop();
      const filePath = `products/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('product-images')
        .upload(filePath, newItemFile);

      if (uploadErr) throw new Error('Gagal upload foto produk: ' + uploadErr.message);

      const { data: pubUrl } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath);
      uploadedImageUrl = pubUrl.publicUrl;
    }

    // B. Upload Foto Barcode QRIS ke Supabase Storage (jika dipilih)
    if (newItem.payment.includes('QRIS') && newQrisFile) {
      const qrisExt = newQrisFile.name.split('.').pop();
      const qrisPath = `products/qris-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${qrisExt}`;
      const { error: qrisErr } = await supabase.storage
        .from('product-images')
        .upload(qrisPath, newQrisFile);

      if (qrisErr) throw new Error('Gagal upload foto QRIS: ' + qrisErr.message);

      const { data: qrisPub } = supabase.storage
        .from('product-images')
        .getPublicUrl(qrisPath);
      uploadedQrisUrl = qrisPub.publicUrl;
    }

    // C. Simpan data produk ke TiDB Cloud via /api/products
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_user: currentUser.id_user,
        name: newItem.name,
        price: Number(newItem.price),
        condition: newItem.condition,
        category: newItem.category,
        description: newItem.description.trim(),
        location: currentUser.city || 'Kampus CWE',
        imageUrl: uploadedImageUrl,
        imageUrls: uploadedImageUrl ? [uploadedImageUrl] : [],
 // array semua URL foto
        qrisImageUrl: uploadedQrisUrl,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal menyimpan produk');

    await fetchProductsFromDB();

    setUpdateList((prev) => [
      {
        id: Date.now(),
        user: 'Iklan Tayang',
        text: `Barang "${newItem.name}" berhasil dipajang di Lapak CWE!`,
        time: 'Baru saja',
        isPromo: true,
      },
      ...prev,
    ]);

    setNewItem(defaultNewItem);
    setNewItemFile(null);
    setNewQrisFile(null);
    showToast(`✓ "${newItem.name}" berhasil ditayangkan ke database!`);
    setActiveNav('Saya');
      } catch (err) {
        showToast('❌ ' + err.message);
      } finally {
        setIsUploadingProduct(false);
      }
  };

  // Filter Produk Beranda
  const filteredProducts = productList
    .filter((item) => {
      const matchSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory =
              selectedCategory === 'Semua' ||
              (selectedCategory === 'Mengikuti' && Array.isArray(followedSellers) && followedSellers.includes(item.store)) ||
              (() => {
                const catSelected = String(selectedCategory || '').toLowerCase();
                const catItem = String(item.category || '').toLowerCase();
                if (catItem === catSelected) return true;
                if (catItem.includes(catSelected) || catSelected.includes(catItem)) return true;
                const mainWord = catSelected.split('&')[0].trim();
                return mainWord ? catItem.includes(mainWord) : false;
              })();

      return matchSearch && matchCategory;
    })
    .sort((a, b) => (activeTab === 'Terbaru' ? b.id - a.id : 0));

  // Filter Katalog Barang di Tab Profil
  const profileCatalogProducts = productList
    .filter((item) => {
      const matchSearch = item.name.toLowerCase().includes(profileSearch.toLowerCase());
      const matchCondition =
        profileConditionFilter === 'Semua' || item.condition === profileConditionFilter;
      const matchCategory =
        profileCategoryFilter === 'Semua' || item.category === profileCategoryFilter;
      return matchSearch && matchCondition && matchCategory;
    })
    .sort((a, b) => {
      if (profilePriceSort === 'Termurah') return a.price - b.price;
      if (profilePriceSort === 'Termahal') return b.price - a.price;
      return 0;
    });

  const likedProducts = productList.filter((p) => likedIds.includes(p.id));
  const sellableCategories = categories.filter((c) => c.name !== 'Mengikuti');

  // Helper Ambil Info Profil Penjual
  const getSellerInfo = (sellerName) => {
    const sellerProd = productList.find(
      (p) => p.store === sellerName && p.sellerAvatar
    );
    const isCurrentSeller =
      Boolean(currentUser && currentUser.name === sellerName) &&
      (!sellerProd?.id_user || Number(sellerProd.id_user) === Number(currentUser.id_user));
    const dbBio = isCurrentSeller
      ? currentUser.bio || ''
      : sellerProd?.sellerBio || '';
    const hasDbRecord = Boolean(sellerProd || isCurrentSeller);
    const dbAvatar =
      sellerProd?.sellerAvatar ||
      (isCurrentSeller ? currentUser.avatar : '');

    if (defaultSellerProfiles[sellerName]) {
      return {
        ...defaultSellerProfiles[sellerName],
        avatar: dbAvatar || defaultSellerProfiles[sellerName].avatar || '',
        bio: hasDbRecord ? dbBio : defaultSellerProfiles[sellerName].bio || '',
      };
    }

    return {
      responseStatus: 'Sangat Responsif',
      joinedText: 'Bergabung baru-baru ini',
      verified: true,
      campusInfo: sellerProd?.sellerCity || currentUser?.city || 'Mahasiswa Aktif · Kampus CWE',
      bio: dbBio,
      avatar: dbAvatar,
    };
  };

  // Data untuk Halaman Profil Penjual yang Sedang Dibuka
  const viewedSellerInfo = selectedSeller ? getSellerInfo(selectedSeller) : null;
  const viewedSellerFollowersCount = selectedSeller
    ? sellerFollowers[selectedSeller] ?? 0
    : 0;
  const viewedSellerProducts = selectedSeller
    ? productList.filter((p) => p.store === selectedSeller)
    : [];
  const viewedSellerReviews = selectedSeller
    ? viewedSellerProducts.flatMap((prod) =>
        (productReviews[prod.id] || []).map((rev) => ({
          ...rev,
          productName: prod.name,
        }))
      )
    : [];
  const viewedSellerSoldCount = viewedSellerProducts.filter(
    (item) => String(item.status || '').toLowerCase() === 'terjual'
  ).length;
  const validViewedSellerReviews = viewedSellerReviews.filter(
    (r) => Number(r?.rating || 0) > 0
  );
  const viewedSellerAvgRating =
    validViewedSellerReviews.length > 0
      ? (
          validViewedSellerReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
          validViewedSellerReviews.length
        ).toFixed(1)
      : '0.0';

  // Data Pendukung untuk Halaman Detail Produk yang Sedang Dibuka
  const currentSellerProfile = selectedProduct
    ? getSellerInfo(selectedProduct.store)
    : null;

  const currentSellerFollowersCount = selectedProduct
    ? sellerFollowers[selectedProduct.store] ?? 0
    : 0;

  const currentSellerItemsCount = selectedProduct
    ? productList.filter((p) => p.store === selectedProduct.store).length
    : 0;

  const currentProductReviews = selectedProduct
    ? productReviews[selectedProduct.id] || []
    : [];

  const validProductReviews = currentProductReviews.filter(
    (r) => Number(r?.rating || 0) > 0
  );
  const averageProductRating =
    validProductReviews.length > 0
      ? (
          validProductReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
          validProductReviews.length
        ).toFixed(1)
      : '0.0';

  // Rekomendasi Produk Serupa (Prioritas kategori sama, lalu produk lain)
  const similarProducts = selectedProduct
    ? [
        ...productList.filter(
          (p) =>
            p.id !== selectedProduct.id &&
            p.category === selectedProduct.category
        ),
        ...productList.filter(
          (p) =>
            p.id !== selectedProduct.id &&
            p.category !== selectedProduct.category
        ),
      ].slice(0, 4)
    : [];

    return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* NOTIFIKASI TOAST */}
      {/*
      {toastMessage && (
        <div className="fixed top-[4.5rem] left-1/2 -translate-x-1/2 z-50 bg-gray-900/95 backdrop-blur-sm text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-xl border border-white/10 flex items-center gap-2 text-center max-w-[92vw] animate-slide-down">
          <span>{toastMessage}</span>
        </div>
      )}
      */}


      {/* =========================================================
          HALAMAN 1 (FULL PAGE): KERANJANG BELANJA
          ========================================================= */}
                {isEditProfileOpen && currentUser ? (
        <div className="min-h-screen bg-[#fafbfc] pb-16">
          {/* Header sticky */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100">
            <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditProfileOpen(false);
                  setAvatarCropSource(null);
                }}
                className="inline-flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 border border-orange-200/80 text-orange-700 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={2.3} />
                <span>Kembali</span>
              </button>

              <h1 className="inline-flex items-center gap-2 font-extrabold text-sm sm:text-base text-gray-900">
                <Edit3 className="w-4 h-4 text-orange-600" strokeWidth={2.3} />
                <span>Edit Profil</span>
              </h1>

              <div className="w-[88px] sm:w-[98px]" />
            </div>
          </header>

          {/* Kartu Form */}
          <main className="max-w-[440px] mx-auto px-4 pt-8 sm:pt-10 animate-fade-up">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-gray-200/75 rounded-3xl p-6 sm:p-7 shadow-[0_12px_36px_-18px_rgba(15,23,42,0.12)] space-y-5"
            >
              {/* Foto Profil */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-900">
                  Foto Profil
                </label>

                <input
                  id="edit-profile-avatar-input"
                  type="file"
                  accept="image/*"
                  onChange={handleSelectAvatarForCrop}
                  className="sr-only"
                />

                <div className="flex flex-col items-center gap-3.5 pt-1">
                  <div className="relative">
                    {avatarPreview ||
                    editProfileForm.avatar ||
                    currentUser.avatar ? (
                      <img
                        src={
                          avatarPreview ||
                          editProfileForm.avatar ||
                          currentUser.avatar
                        }
                        alt={currentUser.name || 'Foto profil'}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-white border border-gray-100 shadow-md bg-gray-100"
                      />
                    ) : (
                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-extrabold text-3xl flex items-center justify-center ring-4 ring-white shadow-md">
                        {(currentUser.name || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}

                    <label
                      htmlFor="edit-profile-avatar-input"
                      title="Ganti & crop foto profil"
                      className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-gradient-to-br from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white flex items-center justify-center border-2 border-white shadow-md transition active:scale-95 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" strokeWidth={2.2} />
                    </label>
                  </div>

                  <div className="flex items-center justify-center gap-2.5 max-w-full">
                    <label
                      htmlFor="edit-profile-avatar-input"
                      className="bg-red-50 hover:bg-red-100/80 border border-red-200/75 text-red-600 text-xs font-bold px-3.5 py-1.5 rounded-full transition cursor-pointer shrink-0"
                    >
                      Pilih Foto
                    </label>
                    <span className="text-xs text-gray-500 truncate max-w-[180px]">
                      {avatarFileName ||
                        (currentUser.avatar
                          ? 'Foto saat ini (rasio 1:1)'
                          : 'Belum ada foto dipilih')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Nama Tampilan */}
              <div className="space-y-1.5">
                <label className="block text-xs sm:text-sm font-bold text-gray-900">
                  Nama Tampilan
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    required
                    value={editProfileForm.name}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        name: e.target.value,
                      })
                    }
                    className="w-full bg-white text-gray-900 border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15 transition"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-orange-500 transition">
                    {/* Ikon User + Pencil */}
                    <svg
                      className="w-[18px] h-[18px]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M11 20H4a2 2 0 0 1-2-2 5 5 0 0 1 5-5h4" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="m18.5 12.5 2.5 2.5-6 6H12.5v-2.5l6-6Z" />
                    </svg>
                  </span>
                </div>
              </div>

              {/* No. HP / WhatsApp */}
              <div className="space-y-1.5">
                <label className="block text-xs sm:text-sm font-bold text-gray-900">
                  No. HP / WhatsApp
                </label>
                <div className="relative group">
                  <input
                    type="tel"
                    value={editProfileForm.phone}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        phone: e.target.value,
                      })
                    }
                    className="w-full bg-white text-gray-900 border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15 transition"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-600 transition">
                    {/* Ikon WhatsApp outline */}
                    <svg
                      className="w-[18px] h-[18px]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 21l1.65-3.8A9 9 0 1 1 7.4 20.1L3 21Z" />
                      <path d="M9.5 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.1-.2.3-.1.5.4.8 1.3 1.7 2.2 2.1.2.1.4 0 .5-.1l.6-.6c.2-.2.4-.2.6-.1l1.5.7c.2.1.4.3.3.6-.1.6-.6 1.3-1.3 1.4-.9.2-2.2-.1-3.9-1.2-1.6-1-2.8-2.6-3.2-4-.3-1 0-1.7.4-2.1Z" />
                    </svg>
                  </span>
                </div>
              </div>

              {/* Lokasi / Kota */}
              <div className="space-y-1.5">
                <label className="block text-xs sm:text-sm font-bold text-gray-900">
                  Lokasi / Kota
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    value={editProfileForm.city}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        city: e.target.value,
                      })
                    }
                    className="w-full bg-white text-gray-900 border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15 transition"
                  />
                  <MapPin
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-gray-400 group-focus-within:text-orange-500 transition"
                    strokeWidth={1.9}
                  />
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs sm:text-sm font-bold text-gray-900">
                    Bio
                  </label>
                  <span className="text-[11px] font-medium text-gray-400">
                    {(editProfileForm.bio || '').length}/200
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={200}
                  value={editProfileForm.bio || ''}
                  onChange={(e) =>
                    setEditProfileForm({
                      ...editProfileForm,
                      bio: e.target.value,
                    })
                  }
                  placeholder="Tulis deskripsi singkat lapakmu (opsional)..."
                  className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15 transition resize-none leading-relaxed"
                />
              </div>

              {/* Tombol Simpan */}
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 via-red-500 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-sm font-bold shadow-lg shadow-orange-500/25 transition active:scale-[0.99] cursor-pointer mt-1"
              >
                Simpan Perubahan
              </button>
            </form>
          </main>
        </div>
      ) : isCartOpen ? (

        <div className="min-h-screen bg-gray-50 pb-28">
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]">
            <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  setCartOrderSuccess(false);
                }}
                className="inline-flex items-center gap-1.5 text-gray-800 hover:text-orange-600 hover:bg-orange-50 px-2.5 py-2 -ml-2 rounded-xl font-semibold text-sm transition active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
                <span>Kembali</span>
              </button>

              <h1 className="font-extrabold text-sm sm:text-base text-gray-900 inline-flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-orange-600" strokeWidth={2.3} />
                <span>Keranjang Saya ({totalCartItems})</span>
              </h1>

              {cart.length > 0 && !cartOrderSuccess ? (
                <button
                  type="button"
                  onClick={() => {
                    setCart([]);
                    if (currentUser?.id_user) {
                      fetch('/api/cart?id_user=' + currentUser.id_user, {
                        method: 'DELETE',
                      });
                    }
                    showToast('Keranjang dikosongkan');
                  }}
                  className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
                >
                  Hapus Semua
                </button>
              ) : (
                <div className="w-16" />
              )}
            </div>
          </header>

          <main className="max-w-2xl mx-auto px-4 pt-5 pb-10 animate-fade-up">
            {cart.length === 0 ? (
              <div className="bg-white border border-gray-200/80 rounded-3xl p-10 text-center shadow-xs mt-4">
                <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-3.5">
                  <ShoppingCart className="w-7 h-7" strokeWidth={2} />
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                  Daftar keranjang masih kosong
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto mt-1 mb-6 leading-relaxed">
                  Simpan barang incaranmu dari halaman detail produk dengan menekan tombol <b>+ Keranjang</b> agar mudah dibandingkan atau ditanyakan ke penjual.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    setSelectedSeller(null);
                    setSelectedProduct(null);
                    setActiveProductImageIdx(0);
                    setActiveNav('Jelajahi');
                  }}
                  className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl shadow-sm shadow-orange-500/25 transition active:scale-95 cursor-pointer"
                >
                  Jelajahi Produk
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-white border border-gray-200/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-gray-900">
                      Daftar Barang Incaran ({totalCartItems} item)
                    </h2>
                    <span className="text-[11px] text-gray-400">
                      Hubungi penjual langsung untuk COD
                    </span>
                  </div>

                  <div className="space-y-3">
                    {cart.map(({ product, quantity }) => (
                      <div
                        key={product.id}
                        onClick={() => handleOpenProductFromCart(product)}
                        title="Klik untuk melihat detail produk"
                        className="p-3.5 rounded-2xl border border-gray-200 bg-gray-50/60 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer group space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 border border-gray-200 bg-white"
                            />
                            <div className="min-w-0">
                              <span className="inline-block text-[10px] font-semibold text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded-full mb-1">
                                {product.store}
                              </span>
                              <h3 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-orange-600 line-clamp-2 leading-snug">
                                {product.name}
                              </h3>
                              <p className="text-xs sm:text-sm font-extrabold text-orange-600 mt-1">
                                Rp {(product.price * quantity).toLocaleString('id-ID')}
                              </p>
                              {product.location && (
                                <p className="text-[11px] text-gray-500 truncate mt-0.5 inline-flex items-center gap-1 max-w-full">
                                  <MapPin className="w-3 h-3 text-orange-500 shrink-0" strokeWidth={2.2} />
                                  <span className="truncate">{product.location}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex flex-col items-end gap-2 shrink-0"
                          >
                            <button
                              type="button"
                              onClick={() => handleRemoveFromCart(product.id)}
                              title="Hapus dari daftar"
                              aria-label="Hapus dari daftar"
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg p-1.5 transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={2.1} />
                            </button>
                            <div className="flex items-center gap-1.5 bg-white border border-gray-300 rounded-xl p-0.5">
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(product.id, -1)}
                                className="w-7 h-7 rounded-lg text-gray-700 font-bold text-xs flex items-center justify-center hover:bg-orange-50 hover:text-orange-600 cursor-pointer transition"
                              >
                                -
                              </button>
                              <span className="text-xs font-bold w-6 text-center">{quantity}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(product.id, 1)}
                                className="w-7 h-7 rounded-lg text-gray-700 font-bold text-xs flex items-center justify-center hover:bg-orange-50 hover:text-orange-600 cursor-pointer transition"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="pt-2.5 border-t border-gray-200/80 flex items-center gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenProductFromCart(product)}
                            className="flex-1 py-2 px-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold transition cursor-pointer"
                          >
                            Lihat Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => openChatWithSeller(product.store, product.name)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" strokeWidth={2.2} />
                            <span>Chat Penjual</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-gray-200/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-gray-600 font-medium">
                      Estimasi Total ({totalCartItems} barang)
                    </span>
                    <span className="font-extrabold text-gray-900 text-sm sm:text-base">
                      Rp {totalCartPrice.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl p-3 leading-relaxed flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" strokeWidth={2.2} />
                    <p>
                      Keranjang berfungsi sebagai daftar simpan barang incaran. Klik <b>Chat Penjual</b> pada tiap barang untuk menyepakati titik COD dan memeriksa kondisi barang secara langsung sebelum membayar.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>

            ) : selectedSeller ? (
        /* =========================================================
           HALAMAN 2 (FULL PAGE): PROFIL PENJUAL & ETALASE LAPAK
           ========================================================= */
        <div className="min-h-screen bg-gray-50 pb-16">
          {/* Header Navigasi Atas */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]">
            <div className="max-w-5xl mx-auto px-3.5 sm:px-5 h-16 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedSeller(null)}
                className="inline-flex items-center gap-1.5 text-gray-800 hover:text-orange-600 hover:bg-orange-50 px-2.5 py-2 -ml-2 rounded-xl font-semibold text-sm transition active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
                <span>Kembali</span>
              </button>

              <h1 className="font-bold text-sm sm:text-base text-gray-900 truncate max-w-[50vw]">
                Profil Penjual
              </h1>

              <button
                type="button"
                onClick={() => handleShareSeller(selectedSeller)}
                title="Bagikan profil penjual"
                aria-label="Bagikan profil penjual"
                className="w-9 h-9 rounded-full hover:bg-orange-50 text-gray-700 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
              >
                <Share2 className="w-[18px] h-[18px]" strokeWidth={2.1} />
              </button>
            </div>
          </header>

          <main className="max-w-5xl mx-auto px-3.5 sm:px-5 pt-5 space-y-5 animate-fade-up">
            {/* Kartu Identitas Penjual */}
            <section className="relative overflow-hidden bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl shadow-xs">
              {/* Pita Gradien Tipis di Atas Kartu */}
              <div className="h-2 bg-gradient-to-r from-red-600 via-orange-500 to-amber-500" />

              <div className="p-4 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                    {viewedSellerInfo?.avatar ? (
                      <img
                        src={viewedSellerInfo.avatar}
                        alt={selectedSeller}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-orange-100 shadow-xs shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-extrabold text-2xl sm:text-3xl flex items-center justify-center shadow-sm shadow-orange-500/20 shrink-0">
                        {selectedSeller.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight truncate">
                        {selectedSeller}
                      </h2>

                      {/* Rating, Status Responsif & Tier Seller */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200/80 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" strokeWidth={2} />
                          {viewedSellerAvgRating}
                        </span>
                        <span className="inline-flex items-center gap-1 bg-orange-50 border border-orange-200/80 text-orange-700 font-semibold px-2 py-0.5 rounded-full">
                          <Zap className="w-3 h-3" strokeWidth={2.3} />
                          {viewedSellerInfo?.responseStatus}
                        </span>
                        {(() => {
                          const tier = getSellerTierBadge(viewedSellerSoldCount);
                          if (!tier) return null;
                          const TierIcon =
                            tier.tier === 'gold'
                              ? Crown
                              : tier.tier === 'star'
                              ? Award
                              : BadgeCheck;
                          return (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${tier.cls}`}
                            >
                              <TierIcon className="w-3 h-3" strokeWidth={2.3} />
                              {tier.name}
                            </span>
                          );
                        })()}
                      </div>

                      {/* Pengikut */}
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Users className="w-3.5 h-3.5 text-orange-500 shrink-0" strokeWidth={2.2} />
                        <span className="font-extrabold text-gray-900">
                          {viewedSellerFollowersCount.toLocaleString('id-ID')}
                        </span>
                        <span>Pengikut</span>
                      </div>

                      {/* Tanggal Bergabung & Info Kampus */}
                      <p className="text-xs text-gray-500">
                        {viewedSellerInfo?.joinedText} · {viewedSellerInfo?.campusInfo}
                      </p>
                    </div>
                  </div>

                  {/* Tombol Ikuti & Chat Penjual (Kanan di Desktop) */}
                  <div className="grid grid-cols-2 sm:flex sm:flex-col lg:flex-row gap-2 shrink-0 sm:min-w-[160px]">
                    <button
                      type="button"
                      onClick={() => toggleFollowSeller(selectedSeller)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-95 cursor-pointer ${
                        followedSellers.includes(selectedSeller)
                          ? 'border-orange-400 bg-orange-50 text-orange-700'
                          : 'border-gray-300 bg-white hover:bg-gray-50 text-gray-900'
                      }`}
                    >
                      {followedSellers.includes(selectedSeller) ? (
                        <>
                          <Check className="w-4 h-4" strokeWidth={2.5} />
                          Mengikuti
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" strokeWidth={2.5} />
                          Ikuti Penjual
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openChatWithSeller(selectedSeller)}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white shadow-sm shadow-orange-500/20 transition active:scale-95 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" strokeWidth={2.2} />
                      Chat Penjual
                    </button>
                  </div>
                </div>

                {viewedSellerInfo?.bio?.trim() && (
                  <p className="text-xs sm:text-sm text-gray-700 bg-gray-50 rounded-xl p-3.5 border border-gray-100 leading-relaxed whitespace-pre-line break-words">
                    {viewedSellerInfo.bio}
                  </p>
                )}

                {/* Statistik Singkat Penjual */}
                <div className="grid grid-cols-3 divide-x divide-gray-200 border border-gray-200/80 rounded-2xl py-3 text-center bg-gray-50/70">
                  <div>
                    <p className="text-base sm:text-lg font-extrabold text-gray-900">
                      {viewedSellerProducts.length}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                      Barang Dijual
                    </p>
                  </div>
                  <div>
                    <p className="text-base sm:text-lg font-extrabold text-gray-900 inline-flex items-center justify-center gap-1">
                      {viewedSellerAvgRating}
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" strokeWidth={2} />
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                      Rating Toko ({validViewedSellerReviews.length})
                    </p>
                  </div>
                  <div>
                    <p className="text-base sm:text-lg font-extrabold text-gray-900">
                      {viewedSellerReviews.length}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                      Ulasan Pembeli
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Tab Etalase Produk vs Ulasan Penjual */}
            <section className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex gap-6 border-b border-gray-200">
                <button
                  type="button"
                  onClick={() => setSellerPageTab('produk')}
                  className={`relative pb-3 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    sellerPageTab === 'produk'
                      ? 'text-orange-600'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  Etalase Barang ({viewedSellerProducts.length})
                  {sellerPageTab === 'produk' && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSellerPageTab('ulasan')}
                  className={`relative pb-3 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    sellerPageTab === 'ulasan'
                      ? 'text-orange-600'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  Ulasan Pembeli ({viewedSellerReviews.length})
                  {sellerPageTab === 'ulasan' && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500" />
                  )}
                </button>
              </div>

              {sellerPageTab === 'produk' ? (
                viewedSellerProducts.length === 0 ? (
                  <div className="py-12 text-center space-y-2 border border-dashed border-gray-200 rounded-2xl">
                    <Package className="w-8 h-8 text-gray-300 mx-auto" strokeWidth={1.8} />
                    <p className="text-xs sm:text-sm text-gray-500 font-medium">
                      Penjual ini belum memiliki barang yang aktif dijual.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                    {viewedSellerProducts.map((item) => (
                      <ProductCard
                        key={item.id}
                        product={item}
                        isLiked={likedIds.includes(item.id)}
                        onToggleLike={toggleLike}
                        onSelectProduct={handleSelectProductDetail}
                      />
                    ))}
                  </div>
                )
              ) : viewedSellerReviews.length === 0 ? (
                <div className="py-12 text-center space-y-2 border border-dashed border-gray-200 rounded-2xl">
                  <Star className="w-8 h-8 text-gray-300 mx-auto" strokeWidth={1.8} />
                  <p className="text-xs sm:text-sm text-gray-500 font-medium">
                    Belum ada ulasan pembeli untuk penjual ini.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {viewedSellerReviews.map((rev) => (
                    <div key={rev.id} className="py-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-800 to-gray-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {rev.user.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                              {rev.user}
                            </p>
                            <p className="text-[11px] text-orange-600 font-medium truncate">
                              Produk: {rev.productName} · {rev.time}
                            </p>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-0.5 shrink-0 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-full text-xs font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" strokeWidth={2} />
                          <span className="text-amber-800 ml-0.5">
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>

                      <div className="pl-11 space-y-2">
                        <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                          {rev.comment}
                        </p>
                        {Array.isArray(rev.tags) && rev.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {rev.tags.map((t) => {
                              const TagIcon =
                                t === 'Ramah'
                                  ? Lightbulb
                                  : t === 'Sesuai Foto'
                                  ? ScanSearch
                                  : Handshake;
                              return (
                                <span
                                  key={t}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200/80"
                                >
                                  <TagIcon className="w-3 h-3" strokeWidth={2.2} />
                                  {t}
                                </span>
                              );
                            })}
                          </div>
                        )}
                        {rev.media_url && (
                          <div className="w-44 rounded-xl overflow-hidden border border-gray-200 bg-black">
                            {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(rev.media_url)) ? (
                              <video
                                src={rev.media_url}
                                controls
                                playsInline
                                className="w-full max-h-44 object-contain"
                              />
                            ) : (
                              <img
                                src={rev.media_url}
                                alt="Media ulasan"
                                className="w-full max-h-44 object-cover"
                              />
                            )}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-4 pt-0.5 text-[11px] text-gray-500">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!currentUser?.id_user) {
                                if (typeof showToast === 'function')
                                  showToast('Silakan masuk untuk menyukai ulasan.');
                                return;
                              }
                              const res = await fetch('/api/reviews', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  action: 'like',
                                  id_ulasan: normalizeReviewId(rev.id_ulasan ?? rev.id),
                                  id_user: currentUser.id_user,
                                }),
                              });
                              if (res.ok) {
                                const d = await res.json();
                                setProductReviews((prev) => {
                                  if (!prev || typeof prev !== 'object' || Array.isArray(prev))
                                    return prev;
                                  const next = {};
                                  for (const [k, list] of Object.entries(prev)) {
                                    next[k] = Array.isArray(list)
                                      ? list.map((r) =>
                                          r.id === rev.id
                                            ? {
                                                ...r,
                                                isLiked: d.isLiked,
                                                likesCount: d.likesCount,
                                              }
                                            : r
                                        )
                                      : list;
                                  }
                                  return next;
                                });
                              }
                            }}
                            className={`inline-flex items-center gap-1 font-semibold transition cursor-pointer ${
                              rev.isLiked
                                ? 'text-orange-600'
                                : 'hover:text-gray-800'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" strokeWidth={2.2} />
                            {rev.likesCount || 0} Suka
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReportReview(rev.id)}
                            className="inline-flex items-center gap-1 hover:text-red-600 transition cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" strokeWidth={2.2} />
                            Laporkan
                          </button>
                          {currentUser?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleAdminDeleteReview(rev.id)}
                              className="inline-flex items-center gap-1 text-red-600 hover:text-red-800 font-semibold transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                              Hapus Ulasan
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </main>
        </div>

            ) : selectedProduct ? (
        /* =========================================================
           HALAMAN 3 (FULL PAGE): DETAIL PRODUK + PROFIL PENJUAL + ULASAN + REKOMENDASI
           ========================================================= */
        <div className="min-h-screen bg-gray-50 pb-24 lg:pb-12">
          {/* Header Navigasi Atas */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]">
            <div className="max-w-6xl mx-auto px-3.5 sm:px-5 h-16 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsOwnerMenuOpen(false);
                  setSelectedProduct(null);
                  setActiveProductImageIdx(0);
                }}
                className="inline-flex items-center gap-1.5 text-gray-800 hover:text-orange-600 hover:bg-orange-50 px-2.5 py-2 -ml-2 rounded-xl font-semibold text-sm transition active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
                <span>Kembali</span>
              </button>

              <p className="hidden sm:block text-sm font-bold text-gray-700 truncate max-w-[45vw]">
                {selectedProduct.name}
              </p>

              <div className="flex items-center gap-1 relative shrink-0">
                <button
                  type="button"
                  onClick={() => handleShareProduct(selectedProduct)}
                  title="Bagikan produk"
                  aria-label="Bagikan produk"
                  className="w-9 h-9 rounded-full hover:bg-orange-50 text-gray-700 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
                >
                  <Share2 className="w-[18px] h-[18px]" strokeWidth={2.1} />
                </button>

                {currentUser?.id_user &&
                selectedProduct.id_user &&
                Number(currentUser.id_user) === Number(selectedProduct.id_user) ? (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsOwnerMenuOpen((prev) => !prev)}
                      title="Kelola daftar"
                      aria-label="Kelola daftar"
                      className="w-9 h-9 rounded-full hover:bg-orange-50 text-gray-800 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
                    >
                      <MoreVertical className="w-5 h-5" strokeWidth={2.2} />
                    </button>

                    {isOwnerMenuOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-2xl shadow-xl py-2 z-50 animate-fade-up">
                        <button
                          type="button"
                          onClick={() => {
                            setIsOwnerMenuOpen(false);
                            setEditingProduct(selectedProduct);
                            setSelectedProduct(null);
                          }}
                          className="w-full text-left px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-orange-50 hover:text-orange-700 flex items-center gap-2.5 transition cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" strokeWidth={2.2} />
                          Edit Produk Anda
                        </button>

                        {String(selectedProduct.status || '').toLowerCase() === 'tersedia' ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateProductStatus(selectedProduct, 'dipesan')
                            }
                            className="w-full text-left px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-amber-50 hover:text-amber-800 flex items-center gap-2.5 transition cursor-pointer"
                          >
                            <Clock className="w-4 h-4 text-amber-500" strokeWidth={2.2} />
                            Tandai telah Dipesan
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateProductStatus(selectedProduct, 'tersedia')
                            }
                            className="w-full text-left px-4 py-2.5 text-sm font-semibold text-orange-600 hover:bg-orange-50 flex items-center gap-2.5 transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" strokeWidth={2.2} />
                            Tandai Tersedia Lagi
                          </button>
                        )}

                        {String(selectedProduct.status || '').toLowerCase() !== 'terjual' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateProductStatus(selectedProduct, 'terjual')
                          }
                          className="w-full text-left px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 flex items-center gap-2.5 transition cursor-pointer"
                        >
                          <Check className="w-4 h-4 text-gray-500" strokeWidth={2.3} />
                          Tandai Terjual
                        </button>
                        )}

                        <div className="my-1.5 border-t border-gray-100" />

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteProductPermanent(selectedProduct)
                          }
                          className="w-full text-left px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={2.2} />
                          Hapus daftar
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCartOrderSuccess(false);
                      setIsCartOpen(true);
                    }}
                    title="Keranjang"
                    aria-label="Keranjang"
                    className="relative w-9 h-9 rounded-full hover:bg-orange-50 text-gray-700 hover:text-orange-600 flex items-center justify-center transition active:scale-95 cursor-pointer"
                  >
                    <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={2.1} />
                    {totalCartItems > 0 && (
                      <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white leading-none">
                        {totalCartItems > 99 ? '99+' : totalCartItems}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </header>

          <main className="max-w-6xl mx-auto px-3.5 sm:px-5 pt-4 sm:pt-6 space-y-6 animate-fade-up">
            {/* Banner & Moderasi Khusus Admin CS */}
            {currentUser?.role === 'admin' && (
              <div className="space-y-3">
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs sm:text-sm font-bold text-red-800 flex items-center gap-1.5">
                      <Shield className="w-4 h-4" strokeWidth={2.3} />
                      Panel Moderasi Admin CS
                    </p>
                    <p className="text-[11px] sm:text-xs text-red-700">
                      Anda login sebagai Admin CS. Gunakan tombol di samping untuk menghapus produk yang melanggar aturan.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteProductPermanent(selectedProduct)}
                    className="inline-flex items-center justify-center gap-1.5 shrink-0 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={2.3} />
                    Takedown Produk
                  </button>
                </div>

                <div className="bg-white border border-red-200/80 rounded-2xl p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5 text-red-500" strokeWidth={2.3} />
                      Laporan Ulasan ({reviewReports.length})
                    </p>
                    <button
                      type="button"
                      onClick={fetchReviewReports}
                      disabled={isLoadingReports}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${isLoadingReports ? 'animate-spin' : ''}`}
                        strokeWidth={2.3}
                      />
                      {isLoadingReports ? 'Memuat...' : 'Muat Laporan'}
                    </button>
                  </div>

                  {reviewReports.length === 0 ? (
                    <p className="text-[11px] text-gray-500">
                      Belum ada laporan ulasan dimuat. Klik &quot;Muat Laporan&quot; untuk memeriksa.
                    </p>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {reviewReports.map((rep) => (
                        <div
                          key={rep.id_report || `${rep.id_ulasan}-${rep.reporter_id || rep.id_user}`}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <p className="font-bold text-gray-900 flex items-center gap-1.5 flex-wrap">
                              <Package className="w-3.5 h-3.5 text-orange-500 shrink-0" strokeWidth={2.2} />
                              <span>
                                {rep.productName || `Produk #${rep.id_barang}`} • Ulasan #{rep.id_ulasan} ({rep.status || 'pending'})
                              </span>
                            </p>
                            <p className="text-[11px] text-gray-600">
                              Pelapor: <span className="font-semibold">{rep.reporterName || 'Pengguna'}</span>
                              {rep.reporterEmail ? ` (${rep.reporterEmail})` : ''}
                            </p>
                            <p className="text-[11px] text-gray-600 break-words">
                              Ulasan {rep.reviewerName || 'Mahasiswa CWE'}: &ldquo;{rep.comment || '(tanpa komentar)'}&rdquo;
                            </p>
                            <p className="text-[11px] text-red-700 font-medium">
                              Alasan: {rep.alasan || '-'}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {rep.id_barang && Number(rep.id_barang) !== Number(selectedProduct?.id) && (
                              <button
                                type="button"
                                onClick={() => handleOpenProductById(rep.id_barang)}
                                className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-semibold cursor-pointer transition"
                              >
                                Lihat Produk
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleAdminDeleteReview(rep.id_ulasan)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer transition"
                            >
                              Hapus Ulasan
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminDismissReport(rep)}
                              className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold cursor-pointer transition"
                            >
                              Abaikan
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* GRID UTAMA 2 KOLOM DI DESKTOP */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
              {/* KOLOM KIRI: GALERI FOTO / VIDEO PRODUK */}
              <div className="lg:col-span-7 lg:sticky lg:top-20">
                {(() => {
                  const gallery =
                    Array.isArray(selectedProduct.images) && selectedProduct.images.length > 0
                      ? selectedProduct.images
                      : [selectedProduct.image];
                  const safeIdx =
                    activeProductImageIdx < gallery.length ? activeProductImageIdx : 0;
                  const statusLower = String(selectedProduct.status || '').toLowerCase();

                  return (
                    <div className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-xs space-y-3">
                      <div className="relative w-full h-[320px] sm:h-[440px] lg:h-[480px] rounded-2xl bg-gray-100/80 flex items-center justify-center overflow-hidden">
                        {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(gallery[safeIdx] || '')) ? (
                          <video
                            src={gallery[safeIdx]}
                            controls
                            playsInline
                            className="max-w-full max-h-full rounded-xl bg-black"
                          />
                        ) : (
                          <img
                            src={gallery[safeIdx]}
                            alt={selectedProduct.name}
                            className={`max-w-full max-h-full object-contain rounded-xl transition-opacity duration-200 ${
                              statusLower === 'terjual' ? 'opacity-65 grayscale-[35%]' : ''
                            }`}
                          />
                        )}

                        {statusLower === 'terjual' && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/15">
                            <span className="bg-gray-900/90 text-white text-xs sm:text-sm font-extrabold tracking-widest uppercase px-6 py-2 rounded-full shadow-lg border border-white/15">
                              TERJUAL
                            </span>
                          </div>
                        )}

                        {statusLower === 'dipesan' && (
                          <span className="absolute top-3 left-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[11px] font-extrabold tracking-wider uppercase px-3 py-1 rounded-full shadow-sm">
                            DIPESAN
                          </span>
                        )}

                        {gallery.length > 1 && (
                          <span className="absolute bottom-3 right-3 bg-black/55 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            {safeIdx + 1} / {gallery.length}
                          </span>
                        )}
                      </div>

                      {gallery.length > 1 && (
                        <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                          {gallery.map((imgUrl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setActiveProductImageIdx(idx)}
                              className={`w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 bg-gray-50 p-0.5 cursor-pointer transition-all ${
                                idx === safeIdx
                                  ? 'border-orange-500 ring-2 ring-orange-500/20 shadow-xs'
                                  : 'border-gray-200 opacity-70 hover:opacity-100 hover:border-orange-300'
                              }`}
                            >
                              {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(imgUrl || '')) ? (
                                <div className="relative w-full h-full bg-black rounded-lg overflow-hidden flex items-center justify-center">
                                  <video
                                    src={imgUrl}
                                    className="w-full h-full object-cover opacity-80"
                                    muted
                                    playsInline
                                  />
                                  <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                                    <Play className="w-4 h-4 text-white fill-white" strokeWidth={2} />
                                  </span>
                                </div>
                              ) : (
                                <img
                                  src={imgUrl}
                                  alt={`Foto ${idx + 1}`}
                                  className="w-full h-full object-contain rounded-lg"
                                />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* KOLOM KANAN: INFO UTAMA, AKSI DESKTOP & KARTU PENJUAL */}
              <div className="lg:col-span-5 space-y-4">
                {/* Kartu Rincian Utama Produk */}
                <div className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                  {/* Banner Status */}
                  {String(selectedProduct.status || '').toLowerCase() === 'terjual' && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-semibold flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-red-600 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                        TERJUAL
                      </span>
                      <span>Barang ini sudah terjual dan tidak dapat dibeli lagi.</span>
                    </div>
                  )}

                  {String(selectedProduct.status || '').toLowerCase() === 'dipesan' && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                        DIPESAN
                      </span>
                      <span>Barang sedang dalam proses COD dengan pembeli lain.</span>
                    </div>
                  )}

                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
                      {selectedProduct.name}
                    </h1>
                    <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 mt-1.5">
                      Rp {Number(selectedProduct.price || 0).toLocaleString('id-ID')}
                    </p>
                  </div>

                  {/* Metadata Ringkas */}
                  <div className="space-y-2.5 pt-2 border-t border-gray-100 text-xs sm:text-sm text-gray-700">
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={2.1} />
                      <p>
                        {selectedProduct.timeAgo || 'Baru saja'} oleh{' '}
                        <button
                          type="button"
                          onClick={() => handleOpenSellerProfile(selectedProduct.store)}
                          className="font-bold text-orange-600 hover:text-red-600 hover:underline cursor-pointer"
                        >
                          {selectedProduct.store}
                        </button>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleLike(selectedProduct.id)}
                      className="flex items-center gap-2.5 text-left cursor-pointer group"
                    >
                      <Heart
                        className={`w-4 h-4 shrink-0 transition ${
                          likedIds.includes(selectedProduct.id)
                            ? 'text-red-500 fill-red-500'
                            : 'text-gray-400 group-hover:text-red-500'
                        }`}
                        strokeWidth={2.2}
                      />
                      <span className="font-semibold text-gray-800 group-hover:text-red-600 transition">
                        {(selectedProduct.likes ?? 0) +
                          (likedIds.includes(selectedProduct.id) ? 1 : 0)}{' '}
                        suka
                      </span>
                    </button>

                    {Number(selectedProduct.soldCount || 0) > 0 && (
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={2.2} />
                        <span className="font-semibold text-gray-800">
                          {Number(selectedProduct.soldCount)} terjual
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2.5">
                      <Package className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={2.1} />
                      <span className="font-medium text-gray-800">
                        {selectedProduct.condition}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Tag className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={2.1} />
                      <p>
                        Di{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(selectedProduct.category);
                            setSelectedProduct(null);
                            setActiveProductImageIdx(0);
                            setActiveNav('Jelajahi');
                          }}
                          className="text-orange-600 hover:text-red-600 font-semibold hover:underline cursor-pointer"
                        >
                          {selectedProduct.category}
                        </button>
                      </p>
                    </div>
                  </div>

                  {/* TOMBOL AKSI KHUSUS DESKTOP */}
                  <div className="hidden lg:block pt-3 border-t border-gray-100 space-y-2.5">
                    {currentUser?.id_user &&
                    selectedProduct.id_user &&
                    Number(currentUser.id_user) === Number(selectedProduct.id_user) ? (
                      <button
                        type="button"
                        onClick={() => setIsStatsOpen(true)}
                        className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold py-3 px-4 rounded-xl text-sm shadow-sm shadow-orange-500/20 transition active:scale-[0.98] cursor-pointer"
                      >
                        <BarChart3 className="w-4 h-4" strokeWidth={2.3} />
                        Lihat Statistik
                      </button>
                    ) : String(selectedProduct.status || '').toLowerCase() === 'terjual' ? (
                      <button
                        type="button"
                        disabled
                        className="w-full bg-gray-200 text-gray-500 font-bold py-3 px-4 rounded-xl text-sm cursor-not-allowed"
                      >
                        Barang Sudah Terjual
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            openChatWithSeller(selectedProduct.store, selectedProduct.name)
                          }
                          className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-extrabold py-3 px-4 rounded-xl text-sm shadow-md shadow-orange-500/25 transition active:scale-[0.98] cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" strokeWidth={2.4} />
                          Beli / Negosiasi via Chat
                        </button>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleAddToCart(selectedProduct)}
                            className="inline-flex items-center justify-center gap-1.5 border border-orange-400 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2.5 px-3 rounded-xl text-xs transition active:scale-95 cursor-pointer"
                          >
                            <ShoppingCart className="w-4 h-4" strokeWidth={2.2} />
                            + Keranjang
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openChatWithSeller(selectedProduct.store, selectedProduct.name)
                            }
                            className="inline-flex items-center justify-center gap-1.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 font-bold py-2.5 px-3 rounded-xl text-xs transition active:scale-95 cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" strokeWidth={2.2} />
                            Chat Penjual
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Deskripsi Barang */}
                  <div className="pt-3 border-t border-gray-100 space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                      <AlignLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
                      Deskripsi Barang
                    </p>
                    <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">
                      {selectedProduct.description ||
                        `Kondisi ${selectedProduct.condition.toLowerCase()}, dijual oleh ${selectedProduct.store}. Siap transaksi aman di lingkungan kampus.`}
                    </p>
                  </div>

                  {/* Metode Kesepakatan & Titik COD */}
                  <div className="pt-3 border-t border-gray-100 space-y-2.5">
                    <p className="text-xs font-bold text-gray-500">
                      Metode Kesepakatan
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {!String(selectedProduct.description || '').includes('Tanpa COD') && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                          COD ({selectedProduct.location || 'Sesuai Kesepakatan'})
                        </span>
                      )}
                      {String(selectedProduct.description || '').includes(
                        'Mendukung opsi pengiriman'
                      ) && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                          Opsi Pengiriman
                        </span>
                      )}
                    </div>

                    <div className="flex items-start gap-2 bg-gray-50 border border-gray-100 rounded-xl p-3">
                      <MapPin
                        className="w-4 h-4 text-orange-500 shrink-0 mt-0.5"
                        strokeWidth={2.3}
                      />
                      <div>
                        <p className="text-[11px] font-semibold text-gray-500">
                          Area Transaksi / Titik COD
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-gray-900 mt-0.5">
                          {selectedProduct.location || 'Lokasi COD Sesuai Kesepakatan'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* KARTU PROFIL PENJUAL */}
                <section className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm sm:text-base font-extrabold text-gray-900">
                      Profil Penjual
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleOpenSellerProfile(selectedProduct.store)}
                      className="inline-flex items-center gap-0.5 text-xs font-bold text-orange-600 hover:text-red-600 transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Lihat {currentSellerItemsCount} barang
                      <ChevronRight className="w-4 h-4" strokeWidth={2.3} />
                    </button>
                  </div>

                  <div
                    onClick={() => handleOpenSellerProfile(selectedProduct.store)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        handleOpenSellerProfile(selectedProduct.store);
                      }
                    }}
                    title={`Klik untuk membuka profil penjual ${selectedProduct.store}`}
                    className="bg-gray-50/80 hover:bg-orange-50/50 border border-gray-200/80 hover:border-orange-300 rounded-2xl p-3.5 transition cursor-pointer group space-y-3.5"
                  >
                    <div className="flex items-start gap-3">
                      {currentSellerProfile?.avatar ? (
                        <img
                          src={currentSellerProfile.avatar}
                          alt={selectedProduct.store}
                          className="w-13 h-13 sm:w-14 sm:h-14 rounded-full object-cover border border-gray-200 shrink-0"
                        />
                      ) : (
                        <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-extrabold text-xl flex items-center justify-center shrink-0">
                          {selectedProduct.store.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1">
                          <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-orange-700 truncate transition-colors">
                            {selectedProduct.store}
                          </h3>
                          <ChevronRight className="w-4 h-4 text-orange-500 shrink-0" strokeWidth={2.4} />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 bg-orange-100/80 text-orange-800 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                            <Zap className="w-3 h-3" strokeWidth={2.3} />
                            {currentSellerProfile?.responseStatus || 'Sangat Responsif'}
                          </span>
                          <span className="inline-flex items-center gap-1 bg-white border border-gray-200 text-gray-700 text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
                            <Users className="w-3 h-3 text-gray-400" strokeWidth={2.2} />
                            {currentSellerFollowersCount.toLocaleString('id-ID')} Pengikut
                          </span>
                        </div>

                        <p className="text-[11px] text-gray-500 leading-snug">
                          {currentSellerProfile?.joinedText || 'Bergabung pada 1 tahun lalu'} ·{' '}
                          {currentSellerProfile?.campusInfo || 'Kampus CWE'}
                        </p>

                        {currentSellerProfile?.verified && (
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-600 pt-0.5">
                            <span>Terverifikasi</span>
                            <span
                              title="Email Kampus Terverifikasi"
                              className="w-4 h-4 rounded-full bg-orange-500 text-white flex items-center justify-center"
                            >
                              <Mail className="w-2.5 h-2.5" strokeWidth={2.6} />
                            </span>
                            <span
                              title="Identitas Mahasiswa Terverifikasi"
                              className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center"
                            >
                              <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="grid grid-cols-2 gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => toggleFollowSeller(selectedProduct.store)}
                        className={`inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-bold border transition active:scale-95 cursor-pointer ${
                          followedSellers.includes(selectedProduct.store)
                            ? 'border-orange-400 bg-orange-50 text-orange-700'
                            : 'border-gray-300 bg-white hover:bg-gray-50 text-gray-800'
                        }`}
                      >
                        {followedSellers.includes(selectedProduct.store) ? (
                          <>
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            Mengikuti
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                            Ikuti
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openChatWithSeller(selectedProduct.store, selectedProduct.name)
                        }
                        className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-bold border border-gray-300 bg-white hover:bg-orange-50 hover:border-orange-300 hover:text-orange-700 text-gray-700 transition active:scale-95 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" strokeWidth={2.2} />
                        Tanya Penjual
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* ULASAN BARANG & REVIEW BINTANG */}
            <section className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                  Ulasan ({currentProductReviews.length})
                </h2>
                {currentUser?.id_user &&
                  selectedProduct.buyerId &&
                  Number(currentUser.id_user) === Number(selectedProduct.buyerId) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          currentUser &&
                          currentProductReviews.some(
                            (r) =>
                              (currentUser.id_user &&
                                Number(r.id_user) === Number(currentUser.id_user)) ||
                              (currentUser.name && r.user === currentUser.name)
                          )
                        ) {
                          if (typeof showToast === 'function')
                            showToast('Anda sudah memberikan ulasan untuk produk ini.');
                          return;
                        }
                        setIsReviewFormOpen((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1.5 rounded-full transition active:scale-95 cursor-pointer"
                    >
                      {currentUser &&
                      currentProductReviews.some(
                        (r) =>
                          (currentUser.id_user &&
                            Number(r.id_user) === Number(currentUser.id_user)) ||
                          (currentUser.name && r.user === currentUser.name)
                      ) ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.4} />
                          Sudah Diulas
                        </>
                      ) : isReviewFormOpen ? (
                        <>
                          <X className="w-3.5 h-3.5" strokeWidth={2.4} />
                          Tutup Form
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                          Tulis Ulasan
                        </>
                      )}
                    </button>
                  )}
              </div>

              {/* Ringkasan Rating Bintang & Lencana Apresiasi */}
              <div className="bg-gray-50/80 border border-gray-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div>
                    <p className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-none">
                      {averageProductRating}
                    </p>
                    <div className="flex items-center gap-0.5 mt-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= Math.round(Number(averageProductRating))
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-300'
                          }`}
                          strokeWidth={1.8}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-1 font-medium">
                      {currentProductReviews.length} Peringkat
                    </p>
                  </div>
                </div>

                {/* Ikon Apresiasi Pembeli */}
                <div className="grid grid-cols-3 gap-2.5 text-center sm:min-w-[280px]">
                  <div className="bg-white border border-orange-200/70 rounded-xl px-3 py-2.5">
                    <Lightbulb className="w-4 h-4 text-orange-500 mx-auto" strokeWidth={2.2} />
                    <span className="text-[10px] font-semibold text-gray-600 block mt-1">
                      Ramah
                    </span>
                    <span className="text-xs font-extrabold text-gray-900">
                      {currentProductReviews.length}
                    </span>
                  </div>
                  <div className="bg-white border border-amber-200/70 rounded-xl px-3 py-2.5">
                    <ScanSearch className="w-4 h-4 text-amber-500 mx-auto" strokeWidth={2.2} />
                    <span className="text-[10px] font-semibold text-gray-600 block mt-1">
                      Sesuai Foto
                    </span>
                    <span className="text-xs font-extrabold text-gray-900">
                      {currentProductReviews.length}
                    </span>
                  </div>
                  <div className="bg-white border border-red-200/70 rounded-xl px-3 py-2.5">
                    <Handshake className="w-4 h-4 text-red-500 mx-auto" strokeWidth={2.2} />
                    <span className="text-[10px] font-semibold text-gray-600 block mt-1">
                      Tepat Waktu
                    </span>
                    <span className="text-xs font-extrabold text-gray-900">
                      {Math.max(1, currentProductReviews.length - 1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Form Tambah Ulasan & Rating Bintang */}
              {isReviewFormOpen && (
                <form
                  onSubmit={handleSubmitProductReview}
                  className="bg-orange-50/40 border border-orange-200/80 rounded-2xl p-4 space-y-3.5"
                >
                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Pilih Rating Bintang
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setNewReviewRating(star)}
                          className="cursor-pointer transition-transform hover:scale-110 active:scale-95"
                          aria-label={`Beri ${star} bintang`}
                        >
                          <Star
                            className={`w-7 h-7 ${
                              star <= newReviewRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-gray-300'
                            }`}
                            strokeWidth={1.8}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-gray-700 ml-2">
                        ({newReviewRating}.0 / 5.0)
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1">
                      Komentar Ulasan Barang
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Bagikan pengalamanmu tentang kondisi barang & pelayanan penjual..."
                      value={newReviewComment}
                      onChange={(e) => setNewReviewComment(e.target.value)}
                      className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Tag Penilaian (Opsional)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['Ramah', 'Sesuai Foto', 'Tepat Waktu'].map((tag) => {
                        const active = newReviewTags.includes(tag);
                        const TagIcon =
                          tag === 'Ramah'
                            ? Lightbulb
                            : tag === 'Sesuai Foto'
                            ? ScanSearch
                            : Handshake;
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() =>
                              setNewReviewTags((prev) =>
                                prev.includes(tag)
                                  ? prev.filter((t) => t !== tag)
                                  : [...prev, tag]
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition active:scale-95 ${
                              active
                                ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white border-transparent shadow-xs'
                                : 'bg-white text-gray-700 border-gray-300 hover:border-orange-300'
                            }`}
                          >
                            <TagIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1">
                      Foto / Video Ulasan (Maks 15 MB, Opsional)
                    </label>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm,video/quicktime"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (f.type.startsWith('video/') && f.size > 15 * 1024 * 1024) {
                          if (typeof showToast === 'function')
                            showToast('Ukuran video maksimal 15 MB.');
                          else alert('Ukuran video maksimal 15 MB.');
                          e.target.value = '';
                          return;
                        }
                        setNewReviewMediaFile(f);
                        setNewReviewMediaPreview(URL.createObjectURL(f));
                      }}
                      className="block w-full text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-orange-100 file:text-orange-700 hover:file:bg-orange-200 file:cursor-pointer"
                    />
                    {newReviewMediaPreview && (
                      <div className="mt-2 relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 bg-black">
                        {newReviewMediaFile?.type?.startsWith('video/') ? (
                          <video
                            src={newReviewMediaPreview}
                            className="w-full h-full object-cover"
                            muted
                            playsInline
                            controls
                          />
                        ) : (
                          <img
                            src={newReviewMediaPreview}
                            alt="Preview ulasan"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setNewReviewMediaFile(null);
                            setNewReviewMediaPreview('');
                          }}
                          aria-label="Hapus media ulasan"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isUploadingReviewMedia}
                    className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 disabled:opacity-60 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    {isUploadingReviewMedia ? 'Mengunggah...' : 'Kirim Ulasan'}
                  </button>
                </form>
              )}

              {/* Daftar Ulasan Pembeli */}
              {currentProductReviews.length === 0 ? (
                <p className="text-xs sm:text-sm text-gray-500 py-8 text-center border border-dashed border-gray-200 rounded-2xl">
                  Belum ada ulasan tertulis untuk produk ini. Jadilah yang pertama memberi ulasan!
                </p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {currentProductReviews.map((rev) => (
                    <div key={rev.id} className="py-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-800 to-gray-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {rev.user.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                              {rev.user}
                            </p>
                            <p className="text-[11px] text-gray-400">{rev.time}</p>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-0.5 shrink-0 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-full text-xs font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" strokeWidth={2} />
                          <span className="text-amber-800 ml-0.5">
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>

                      <div className="pl-11 space-y-2">
                        <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                          {rev.comment}
                        </p>
                        {Array.isArray(rev.tags) && rev.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {rev.tags.map((t) => {
                              const TagIcon =
                                t === 'Ramah'
                                  ? Lightbulb
                                  : t === 'Sesuai Foto'
                                  ? ScanSearch
                                  : Handshake;
                              return (
                                <span
                                  key={t}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200/80"
                                >
                                  <TagIcon className="w-3 h-3" strokeWidth={2.2} />
                                  {t}
                                </span>
                              );
                            })}
                          </div>
                        )}
                        {rev.media_url && (
                          <div className="w-44 rounded-xl overflow-hidden border border-gray-200 bg-black">
                            {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(rev.media_url)) ? (
                              <video
                                src={rev.media_url}
                                controls
                                playsInline
                                className="w-full max-h-44 object-contain"
                              />
                            ) : (
                              <img
                                src={rev.media_url}
                                alt="Media ulasan"
                                className="w-full max-h-44 object-cover"
                              />
                            )}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-4 pt-0.5 text-[11px] text-gray-500">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!currentUser?.id_user) {
                                if (typeof showToast === 'function')
                                  showToast('Silakan masuk untuk menyukai ulasan.');
                                return;
                              }
                              const res = await fetch('/api/reviews', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  action: 'like',
                                  id_ulasan: normalizeReviewId(rev.id_ulasan ?? rev.id),
                                  id_user: currentUser.id_user,
                                }),
                              });
                              if (res.ok) {
                                const d = await res.json();
                                setProductReviews((prev) => {
                                  if (!prev || typeof prev !== 'object' || Array.isArray(prev))
                                    return prev;
                                  const next = {};
                                  for (const [k, list] of Object.entries(prev)) {
                                    next[k] = Array.isArray(list)
                                      ? list.map((r) =>
                                          r.id === rev.id
                                            ? {
                                                ...r,
                                                isLiked: d.isLiked,
                                                likesCount: d.likesCount,
                                              }
                                            : r
                                        )
                                      : list;
                                  }
                                  return next;
                                });
                              }
                            }}
                            className={`inline-flex items-center gap-1 font-semibold transition cursor-pointer ${
                              rev.isLiked
                                ? 'text-orange-600'
                                : 'hover:text-gray-800'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" strokeWidth={2.2} />
                            {rev.likesCount || 0} Suka
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReportReview(rev.id)}
                            className="inline-flex items-center gap-1 hover:text-red-600 transition cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" strokeWidth={2.2} />
                            Laporkan
                          </button>
                          {currentUser?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleAdminDeleteReview(rev.id)}
                              className="inline-flex items-center gap-1 text-red-600 hover:text-red-800 font-semibold transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                              Hapus Ulasan
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* REKOMENDASI PRODUK SERUPA */}
            <section className="space-y-3.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                    Rekomendasi Produk Serupa
                  </h2>
                  <p className="text-xs text-gray-500">
                    Pilihan lain di kategori {selectedProduct.category} & sekitarnya
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(selectedProduct.category);
                    setSelectedProduct(null);
                    setActiveProductImageIdx(0);
                    setActiveNav('Jelajahi');
                  }}
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-orange-600 hover:text-red-600 shrink-0 transition cursor-pointer"
                >
                  Lihat Semua
                  <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {similarProducts.map((recItem) => (
                  <ProductCard
                    key={recItem.id}
                    product={recItem}
                    isLiked={likedIds.includes(recItem.id)}
                    onToggleLike={toggleLike}
                    onSelectProduct={handleSelectProductDetail}
                  />
                ))}
              </div>
            </section>
          </main>

          {/* Bottom Action Bar Tetap Khusus Mobile / Tablet */}
          <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-gray-200/80 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.1)] z-40 pb-[env(safe-area-inset-bottom)]">
            <div className="max-w-2xl mx-auto px-3 sm:px-4 h-16 flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleLike(selectedProduct.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs sm:text-sm font-bold text-gray-800 shrink-0 active:scale-95 transition cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    likedIds.includes(selectedProduct.id)
                      ? 'text-red-500 fill-red-500'
                      : 'text-gray-500'
                  }`}
                  strokeWidth={2.2}
                />
                <span>
                  {(selectedProduct.likes ?? 0) +
                    (likedIds.includes(selectedProduct.id) ? 1 : 0)}
                </span>
              </button>

              {currentUser?.id_user &&
              selectedProduct.id_user &&
              Number(currentUser.id_user) === Number(selectedProduct.id_user) ? (
                <button
                  type="button"
                  onClick={() => setIsStatsOpen(true)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-sm active:scale-95 transition cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4" strokeWidth={2.3} />
                  Lihat Statistik
                </button>
              ) : String(selectedProduct.status || '').toLowerCase() === 'terjual' ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 bg-gray-200 text-gray-500 font-bold py-2.5 px-3 rounded-xl text-xs sm:text-sm cursor-not-allowed"
                >
                  Barang Sudah Terjual
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      openChatWithSeller(selectedProduct.store, selectedProduct.name)
                    }
                    className="flex-1 border border-gray-300 bg-white hover:bg-gray-50 text-gray-900 font-bold py-2.5 px-2.5 rounded-xl text-xs sm:text-sm active:scale-95 transition cursor-pointer"
                  >
                    Chat
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddToCart(selectedProduct)}
                    className="flex-1 border border-orange-400 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2.5 px-2.5 rounded-xl text-xs sm:text-sm active:scale-95 transition cursor-pointer"
                  >
                    + Keranjang
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      openChatWithSeller(selectedProduct.store, selectedProduct.name)
                    }
                    className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold py-2.5 px-2.5 rounded-xl text-xs sm:text-sm shadow-sm active:scale-95 transition cursor-pointer"
                  >
                    Beli
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

      ) : (
        /* =========================================================
           TAMPILAN UTAMA APLIKASI (JELAJAHI, UNTUK ANDA, JUAL, DLL.)
           ========================================================= */
                <div className="pb-24 md:pb-12">
          <Navbar
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            wishlistCount={likedIds.length}
            cartCount={totalCartItems}
            unreadChatCount={unreadChatCount}
            currentUser={currentUser}
            onOpenAuth={() => (currentUser ? setActiveNav('Saya') : setIsAuthOpen(true))}
            onOpenMenu={() => setIsMenuOpen(true)}
            onOpenWishlist={() => setIsWishlistOpen(true)}
            onOpenCart={() => {
              setCartOrderSuccess(false);
              setIsCartOpen(true);
            }}
            onOpenChat={() => requireLogin(() => setIsChatOpen(true))}
            onOpenSell={triggerSellFlow}
          />

          {/* Tab Navigasi Sekunder Khusus Desktop */}
          <div className="hidden md:block sticky top-16 z-30 bg-white/90 backdrop-blur-md border-b border-gray-200/80">
            <div className="max-w-6xl mx-auto px-5 h-11 flex items-center gap-1">
              {[
                { id: 'Jelajahi', label: 'Jelajahi', Icon: Compass },
                { id: 'Untuk Anda', label: 'Untuk Anda', Icon: ShoppingBag },
                {
                  id: 'Pembaruan',
                  label: 'Pembaruan',
                  Icon: Bell,
                  badge: liveUpdateList.filter((u) => u.needsAction).length,
                },
                { id: 'Saya', label: 'Saya', Icon: User },
              ].map(({ id, label, Icon, badge }) => {
                const isActive = activeNav === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveNav(id)}
                    className={`relative h-full px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'text-orange-600 font-bold'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={isActive ? 2.4 : 2} />
                    <span>{label}</span>
                    {badge > 0 && (
                      <span className="min-w-[16px] h-4 px-1 bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-bold rounded-full inline-flex items-center justify-center leading-none">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute bottom-0 inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <main className="max-w-6xl mx-auto px-3.5 sm:px-5 pt-4 sm:pt-5">

            
                        {/* TAMPILAN 1: JELAJAHI */}
            {activeNav === 'Jelajahi' && (
              <div className="space-y-4 sm:space-y-7 animate-fade-up">
                {/* Hero Banner Gradien Merah - Oranye */}
                <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white p-4 sm:p-7 shadow-lg shadow-orange-500/20">
                  {/* Aksen Dekoratif Latar */}
                  <div className="pointer-events-none absolute -right-14 -top-14 w-52 h-52 rounded-full bg-white/15 blur-2xl" />
                  <div className="pointer-events-none absolute right-24 -bottom-16 w-44 h-44 rounded-full bg-amber-300/25 blur-2xl" />

                  <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5">
                    <div className="max-w-xl space-y-2 sm:space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-xs border border-white/25 text-[10px] sm:text-[11px] font-semibold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full whitespace-nowrap">
                          <ShoppingBag className="w-3 h-3" strokeWidth={2.4} />
                          Lapak CWE Campus
                        </span>
                        <button
                          type="button"
                          onClick={openRulesInfoOnly}
                          className="inline-flex items-center gap-1 bg-amber-300 hover:bg-amber-200 text-gray-900 text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full whitespace-nowrap transition active:scale-95 cursor-pointer"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" strokeWidth={2.3} />
                          Aturan & Barang Terlarang
                        </button>
                      </div>

                      <h1 className="text-lg sm:text-2xl lg:text-[28px] font-extrabold tracking-tight leading-snug sm:leading-tight text-balance">
                        Saatnya lapak kamu lebih cepat laku
                      </h1>
                      <p className="text-[11.5px] sm:text-sm text-orange-50/95 leading-snug sm:leading-relaxed max-w-lg">
                        Jual barang bekas kuliah, makanan kosan, atau usaha mahasiswa langsung ke teman sekampus.
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-0.5 sm:pt-1 text-[10px] sm:text-[11px] font-medium text-white/95">
                        <span className="inline-flex items-center gap-1 bg-black/15 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full whitespace-nowrap">
                          <MessageCircle className="w-3 h-3" strokeWidth={2.2} />
                          Negosiasi via Chat
                        </span>
                        <span className="inline-flex items-center gap-1 bg-black/15 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full whitespace-nowrap">
                          <MapPin className="w-3 h-3" strokeWidth={2.2} />
                          COD Area Kampus
                        </span>
                        <span className="inline-flex items-center gap-1 bg-black/15 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3" strokeWidth={2.2} />
                          Satu Akun Beli & Jual
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-col gap-2 w-full sm:w-auto shrink-0 sm:self-center">
                      <button
                        type="button"
                        onClick={triggerSellFlow}
                        className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-orange-50 text-red-600 font-extrabold text-xs sm:text-sm px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl whitespace-nowrap shadow-md shadow-red-900/15 transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" strokeWidth={2.8} />
                        Pasang Iklan
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('Semua');
                          setActiveNav('Untuk Anda');
                        }}
                        className="inline-flex items-center justify-center gap-1 bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl whitespace-nowrap transition active:scale-95 cursor-pointer"
                      >
                        Jelajahi Katalog
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.3} />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Deretan Kategori Kotak Putih */}
                <section className="relative">
                  <button
                    type="button"
                    onClick={() => scrollHorizontal(catScrollRef, 'left')}
                    aria-label="Geser kategori ke kiri"
                    className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-gray-200 shadow-md text-gray-600 hover:text-orange-600 hover:border-orange-300 items-center justify-center transition active:scale-90 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
                  </button>

                  <div
                    ref={catScrollRef}
                    className="flex items-stretch gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar py-1 px-0.5 scroll-smooth"
                  >
                    {categories.map((cat) => {
                      const isActive = selectedCategory === cat.name;
                      return (
                        <button
                          key={cat.name}
                          type="button"
                          onClick={() => {
                            if (cat.name === 'Mengikuti' && !currentUser) {
                              if (typeof showToast === 'function') {
                                showToast(
                                  'Silakan masuk (login) terlebih dahulu untuk melihat produk dari penjual yang diikuti.'
                                );
                              } else {
                                alert(
                                  'Silakan masuk (login) terlebih dahulu untuk melihat produk dari penjual yang diikuti.'
                                );
                              }
                              setSelectedCategory('Semua');
                              return;
                            }
                            setSelectedCategory(isActive ? 'Semua' : cat.name);
                          }}
                          className={`group flex flex-col items-center justify-start gap-2 min-w-[82px] sm:min-w-[92px] max-w-[92px] shrink-0 rounded-2xl border p-2.5 transition-all duration-200 active:scale-95 cursor-pointer ${
                            isActive
                              ? 'bg-orange-50/90 border-orange-500 ring-2 ring-orange-500/20 shadow-xs'
                              : 'bg-white border-gray-200/80 hover:border-orange-300 hover:shadow-sm'
                          }`}
                        >
                          <div
                            className={`w-11 h-11 rounded-xl ${cat.bg} flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
                          >
                            <CategoryIcon cat={cat} className="w-5 h-5" />
                          </div>
                          <span
                            className={`text-[11px] text-center leading-tight line-clamp-2 ${
                              isActive
                                ? 'font-bold text-orange-700'
                                : 'font-medium text-gray-700 group-hover:text-gray-900'
                            }`}
                          >
                            {cat.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollHorizontal(catScrollRef, 'right')}
                    aria-label="Geser kategori ke kanan"
                    className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-gray-200 shadow-md text-gray-600 hover:text-orange-600 hover:border-orange-300 items-center justify-center transition active:scale-90 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
                  </button>
                </section>

                {/* Jika user sedang mencari atau filter kategori aktif -> Grid hasil */}
                {searchQuery.trim() !== '' || selectedCategory !== 'Semua' ? (
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-gray-200/80 rounded-2xl px-4 py-3 shadow-2xs">
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-gray-900 truncate">
                          Hasil{' '}
                          {selectedCategory !== 'Semua'
                            ? `Kategori ${selectedCategory}`
                            : `Pencarian "${searchQuery}"`}
                        </h2>
                        <p className="text-[11px] text-gray-500">
                          Menampilkan {filteredProducts.length} barang
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('Semua');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-full transition active:scale-95 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.3} />
                        Reset
                      </button>
                    </div>

                    {filteredProducts.length === 0 ? (
                      <div className="bg-white border border-dashed border-gray-300 rounded-2xl py-14 px-4 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                          <Search className="w-6 h-6" strokeWidth={2} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            Belum ada barang yang cocok
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Coba kata kunci lain atau lihat semua barang di katalog.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedCategory('Semua');
                          }}
                          className="inline-flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-xs cursor-pointer"
                        >
                          Tampilkan Semua Produk
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                        {filteredProducts.map((item) => (
                          <ProductCard
                            key={item.id}
                            product={item}
                            isLiked={likedIds.includes(item.id)}
                            onToggleLike={toggleLike}
                            onSelectProduct={handleSelectProductDetail}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                ) : (
                  /* Tampilan Terkurasi Khas Halaman Jelajahi (Carousel Horizontal) */
                  <div className="space-y-6 sm:space-y-8 pb-20 md:pb-4">
                    {/* Section 1: Baru Diunggah */}
                    <section>
                      <div className="flex items-center justify-between gap-2 mb-3.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4" strokeWidth={2.4} />
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight">
                              Baru Diunggah
                            </h2>
                            <p className="text-[11px] text-gray-500 truncate sm:whitespace-normal">
                              Barang terbaru dari mahasiswa & sekitar kampus
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="hidden md:flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => scrollHorizontal(newestScrollRef, 'left')}
                              aria-label="Geser kiri"
                              className="w-7 h-7 rounded-full bg-white border border-gray-200 hover:border-orange-300 text-gray-600 hover:text-orange-600 flex items-center justify-center transition active:scale-90 cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" strokeWidth={2.3} />
                            </button>
                            <button
                              type="button"
                              onClick={() => scrollHorizontal(newestScrollRef, 'right')}
                              aria-label="Geser kanan"
                              className="w-7 h-7 rounded-full bg-white border border-gray-200 hover:border-orange-300 text-gray-600 hover:text-orange-600 flex items-center justify-center transition active:scale-90 cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" strokeWidth={2.3} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveNav('Untuk Anda')}
                            className="inline-flex items-center gap-0.5 text-xs font-bold text-orange-600 hover:text-red-600 transition cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Lihat Semua
                            <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
                          </button>
                        </div>
                      </div>

                      <div
                        ref={newestScrollRef}
                        className="flex gap-3 sm:gap-3.5 overflow-x-auto no-scrollbar pt-1.5 pb-3 -mt-1.5 px-0.5 snap-x scroll-smooth"
                      >
                        {productList.slice(0, 8).map((item) => (
                          <div
                            key={`new-${item.id}`}
                            className="w-[162px] sm:w-[196px] lg:w-[214px] shrink-0 snap-start"
                          >
                            <ProductCard
                              product={item}
                              isLiked={likedIds.includes(item.id)}
                              onToggleLike={toggleLike}
                              onSelectProduct={handleSelectProductDetail}
                            />
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Section 2: Di Dekat Kampus */}
                    {(() => {
                      const nearCampusProducts = productList
                        .filter((p) => {
                          const loc = String(p.location || '').toLowerCase();
                          return (
                            loc.includes('citra widya') ||
                            loc.includes('kampus') ||
                            loc.includes('perhubungan') ||
                            loc.includes('blok') ||
                            loc.includes('asrama')
                          );
                        })
                        .slice(0, 8);

                      if (nearCampusProducts.length === 0) return null;

                      return (
                        <section>
                          <div className="flex items-center justify-between gap-2 mb-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                                <MapPin className="w-4 h-4" strokeWidth={2.4} />
                              </div>
                              <div>
                                <h2 className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight">
                                  Di Dekat Kampus
                                </h2>
                                <p className="text-[11px] text-gray-500">
                                  Titik COD Blok C, area Politeknik & sekitarnya
                                </p>
                              </div>
                            </div>

                            <div className="hidden md:flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => scrollHorizontal(nearCampusScrollRef, 'left')}
                                aria-label="Geser kiri"
                                className="w-7 h-7 rounded-full bg-white border border-gray-200 hover:border-orange-300 text-gray-600 hover:text-orange-600 flex items-center justify-center transition active:scale-90 cursor-pointer"
                              >
                                <ChevronLeft className="w-4 h-4" strokeWidth={2.3} />
                              </button>
                              <button
                                type="button"
                                onClick={() => scrollHorizontal(nearCampusScrollRef, 'right')}
                                aria-label="Geser kanan"
                                className="w-7 h-7 rounded-full bg-white border border-gray-200 hover:border-orange-300 text-gray-600 hover:text-orange-600 flex items-center justify-center transition active:scale-90 cursor-pointer"
                              >
                                <ChevronRight className="w-4 h-4" strokeWidth={2.3} />
                              </button>
                            </div>
                          </div>

                          <div
                            ref={nearCampusScrollRef}
                            className="flex gap-3 sm:gap-3.5 overflow-x-auto no-scrollbar pt-1.5 pb-3 -mt-1.5 px-0.5 snap-x scroll-smooth"
                          >
                            {nearCampusProducts.map((item) => (
                              <div
                                key={`near-${item.id}`}
                                className="w-[162px] sm:w-[196px] lg:w-[214px] shrink-0 snap-start"
                              >
                                <ProductCard
                                  product={item}
                                  isLiked={likedIds.includes(item.id)}
                                  onToggleLike={toggleLike}
                                  onSelectProduct={handleSelectProductDetail}
                                />
                              </div>
                            ))}
                          </div>
                        </section>
                      );
                    })()}

                    {/* CTA Katalog Lengkap */}
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('Semua');
                          setActiveNav('Untuk Anda');
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-orange-300 text-orange-700 hover:bg-gradient-to-r hover:from-red-600 hover:to-orange-500 hover:text-white hover:border-transparent text-xs sm:text-sm font-bold shadow-xs transition-all duration-200 active:scale-95 cursor-pointer"
                      >
                        <span>Jelajahi Semua Produk di &quot;Untuk Anda&quot;</span>
                        <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAMPILAN 2: UNTUK ANDA */}
            {activeNav === 'Untuk Anda' && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                      Untuk Anda
                    </h1>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {filteredProducts.length} barang tersedia di Lapak CWE
                    </p>
                  </div>

                  {/* Toggle Urutan (pakai state activeTab bawaan) */}
                  <div className="inline-flex items-center bg-white border border-gray-200 rounded-full p-1 shadow-2xs">
                    {['Pilihan teratas', 'Terbaru'].map((tabLabel) => {
                      const active = activeTab === tabLabel;
                      return (
                        <button
                          key={tabLabel}
                          type="button"
                          onClick={() => setActiveTab(tabLabel)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-xs'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          {tabLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Chip Filter Kategori (tanpa scrollbar kaku) */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-0.5 px-0.5">
                  {['Semua', ...sellableCategories.map((c) => c.name)].map((chip) => {
                    const active = selectedCategory === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setSelectedCategory(chip)}
                        className={`px-4 py-1.5 rounded-full text-xs border whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white border-transparent font-bold shadow-sm shadow-orange-500/20'
                            : 'bg-white border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-600 font-medium'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl py-14 px-4 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                      <Package className="w-6 h-6" strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">
                        Belum ada produk di kategori ini
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Coba pilih kategori lain atau reset pencarianmu.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('Semua');
                        setSearchQuery('');
                      }}
                      className="inline-flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-orange-500 text-white text-xs font-bold px-4 py-2 rounded-full cursor-pointer"
                    >
                      Lihat Semua Kategori
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                    {filteredProducts.map((item) => (
                      <ProductCard
                        key={item.id}
                        product={item}
                        isLiked={likedIds.includes(item.id)}
                        onToggleLike={toggleLike}
                        onSelectProduct={handleSelectProductDetail}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}


            {/* TAMPILAN FULL PAGE: EDIT PRODUK ANDA */}
              {editingProduct && (
                <SellProductFlow
                  currentUser={currentUser}
                  supabase={supabase}
                  productList={productList}
                  editProduct={editingProduct}
                  onClose={() => setEditingProduct(null)}
                  onSuccessEdited={async (updatedItem) => {
                    await fetchProductsFromDB();
                    if (selectedProduct?.id === updatedItem.id) {
                      setSelectedProduct(updatedItem);
    setActiveProductImageIdx(0);
                    }
                    setEditingProduct(null);
                  }}
                  showToast={showToast}
                />
              )}

            {/* TAMPILAN FULL PAGE: JUAL / UPLOAD PRODUK JUALAN */}
            {activeNav === 'Jual' && (
              <SellProductFlow
                currentUser={currentUser}
                supabase={supabase}
                productList={productList}
                onClose={() => setActiveNav('Jelajahi')}
                onSuccessCreated={async (productName) => {
                  await fetchProductsFromDB();
                  setUpdateList((prev) => [
                    {
                      id: Date.now(),
                      user: 'Iklan Tayang',
                      text: `Barang "${productName}" berhasil dipajang di Lapak CWE!`,
                      time: 'Baru saja',
                      isPromo: true,
                    },
                    ...prev,
                  ]);
                }}
                onGoToManageListings={(newlyCreatedItem) => {
                  setActiveNav('Jelajahi');
                  if (newlyCreatedItem) {
                    setStatsTargetProduct(newlyCreatedItem);
                    setIsStatsOpen(true);
                  }
                }}
                showToast={showToast}
              />
            )}

            {/* TAMPILAN 3: PEMBARUAN */}
                        {activeNav === 'Pembaruan' && (
              <div className="space-y-4 animate-fade-up">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                    Pembaruan
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Notifikasi chat negosiasi & aktivitas transaksi lapakmu
                  </p>
                </div>

                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {['Semua', 'Untuk tindakan', 'Aktivitas', 'Promo'].map((pill) => {
                    const active = notifFilter === pill;
                    return (
                      <button
                        key={pill}
                        type="button"
                        onClick={() => setNotifFilter(pill)}
                        className={`px-4 py-1.5 rounded-full text-xs border whitespace-nowrap transition active:scale-95 cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white border-transparent font-bold shadow-sm shadow-orange-500/20'
                            : 'bg-white border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-600 font-medium'
                        }`}
                      >
                        {pill}
                      </button>
                    );
                  })}
                </div>

                <div className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-2 sm:p-3 shadow-xs divide-y divide-gray-100">
                  {[...liveUpdateList, ...updateList]
                    .filter((n) => {
                      if (notifFilter === 'Semua') return true;
                      if (notifFilter === 'Promo') return Boolean(n.isPromo);
                      if (notifFilter === 'Untuk tindakan')
                        return n.category === 'Untuk tindakan';
                      if (notifFilter === 'Aktivitas')
                        return !n.isPromo && n.category !== 'Untuk tindakan';
                      return true;
                    })
                    .map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => {
                          if (notif.partnerName) {
                            openChatWithSeller(notif.partnerName, notif.itemName);
                          }
                        }}
                        className={`p-3 rounded-xl flex items-start justify-between gap-3 transition ${
                          notif.partnerName ? 'hover:bg-orange-50/40 cursor-pointer' : ''
                        } ${notif.needsAction ? 'bg-orange-50/50' : ''}`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {notif.partnerAvatar ? (
                            <img
                              src={notif.partnerAvatar}
                              alt={notif.user}
                              className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
                            />
                          ) : (
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 ${
                                notif.isPromo
                                  ? 'bg-gradient-to-br from-red-600 to-orange-500'
                                  : notif.needsAction
                                  ? 'bg-gradient-to-br from-orange-500 to-amber-500'
                                  : 'bg-gray-700'
                              }`}
                            >
                              {notif.user.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="text-sm min-w-0">
                            <p className="text-gray-800 leading-snug">
                              {!notif.isPromo && (
                                <span className="font-bold">{notif.user} </span>
                              )}
                              {notif.text}
                            </p>
                            <span className="text-xs text-gray-400 mt-1 block">
                              {notif.time}
                            </span>
                          </div>
                        </div>

                        {notif.needsAction && (
                          <span className="shrink-0 mt-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-bold shadow-2xs">
                            {notif.unreadCount > 0 ? notif.unreadCount : 'Baru'}
                          </span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}


            {/* TAMPILAN 4: SAYA / TAB PROFIL */}
                        {activeNav === 'Saya' && (
              <div className="animate-fade-up">
                {!currentUser ? (
                  <div className="bg-white border border-gray-200/80 rounded-3xl p-8 text-center my-4 shadow-xs">
                    <div className="w-16 h-16 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-3.5">
                      <User className="w-8 h-8" strokeWidth={2} />
                    </div>
                    <h2 className="text-lg font-extrabold text-gray-900">
                      Masuk ke Akun Lapak CWE
                    </h2>
                    <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-5 leading-relaxed">
                      Silakan login atau daftar akun terlebih dahulu untuk melihat halaman profil dan katalog barang jualanmu.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsAuthOpen(true)}
                      className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-sm shadow-orange-500/25 transition active:scale-95 cursor-pointer"
                    >
                      Login / Daftar Akun
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5 pt-1 pb-6">
                    {(() => {
                      const myAllProducts = productList.filter(
                        (item) =>
                          (currentUser.id_user && item.id_user === currentUser.id_user) ||
                          (item.store &&
                            currentUser.name &&
                            item.store.toLowerCase() === currentUser.name.toLowerCase())
                      );
                      const mySoldCount = myAllProducts.filter(
                        (item) => String(item.status || '').toLowerCase() === 'terjual'
                      ).length;
                      const myAllReviews = myAllProducts.flatMap(
                        (item) => productReviews[item.id] || []
                      );
                      const validMyReviews = myAllReviews.filter(
                        (rev) => Number(rev?.rating || 0) > 0
                      );
                      const myAvgRating =
                        validMyReviews.length > 0
                          ? (
                              validMyReviews.reduce((sum, rev) => sum + Number(rev.rating || 0), 0) /
                              validMyReviews.length
                            ).toFixed(1)
                          : '0.0';
                      const myFollowersCount = Number(
                        sellerFollowers?.[currentUser.name] ??
                          currentUser.jumlah_pengikut ??
                          0
                      );
                      const recommendedForMe = productList
                        .filter(
                          (item) =>
                            !(
                              (currentUser.id_user && item.id_user === currentUser.id_user) ||
                              (item.store &&
                                currentUser.name &&
                                item.store.toLowerCase() === currentUser.name.toLowerCase())
                            )
                        )
                        .slice(0, 6);

                      return (
                        <>
                          {/* KARTU PROFIL */}
                          <div className="overflow-hidden bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl shadow-xs">
                            <div className="h-2 bg-gradient-to-r from-red-600 via-orange-500 to-amber-500" />
                            <div className="p-3.5 sm:p-6 space-y-3.5 sm:space-y-4">
                              <div className="flex items-start justify-between gap-2 sm:gap-3">
                                <div className="flex items-start gap-2.5 sm:gap-4 min-w-0 flex-1">
                                  {currentUser.avatar ? (
                                    <img
                                      src={currentUser.avatar}
                                      alt={currentUser.name}
                                      className="w-14 h-14 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-orange-100 shadow-xs shrink-0"
                                    />
                                  ) : (
                                    <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white font-extrabold text-xl sm:text-3xl flex items-center justify-center shadow-sm shadow-orange-500/20 shrink-0">
                                      {currentUser.name.charAt(0).toUpperCase()}
                                    </div>
                                  )}

                                  <div className="min-w-0 space-y-1.5">
                                    <h1 className="text-[15px] sm:text-xl font-extrabold text-gray-900 tracking-tight leading-snug line-clamp-2 sm:line-clamp-none sm:truncate">
                                      {currentUser.name}
                                    </h1>

                                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs">
                                      <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200/80 text-amber-800 font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" strokeWidth={2} />
                                        {myAvgRating}
                                      </span>
                                      <span className="inline-flex items-center gap-1 bg-orange-50 border border-orange-200/80 text-orange-700 font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
                                        <Zap className="w-3 h-3" strokeWidth={2.3} />
                                        Sangat Responsif
                                      </span>
                                      {(() => {
                                        const tier = getSellerTierBadge(mySoldCount);
                                        if (!tier) return null;
                                        const TierIcon =
                                          tier.tier === 'gold'
                                            ? Crown
                                            : tier.tier === 'star'
                                            ? Award
                                            : BadgeCheck;
                                        return (
                                          <span
                                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${tier.cls}`}
                                          >
                                            <TierIcon className="w-3 h-3" strokeWidth={2.3} />
                                            {tier.name}
                                          </span>
                                        );
                                      })()}
                                    </div>

                                    <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                      <Users className="w-3.5 h-3.5 text-orange-500 shrink-0" strokeWidth={2.2} />
                                      <span className="font-extrabold text-gray-900">
                                        {myFollowersCount.toLocaleString('id-ID')}
                                      </span>
                                      <span>Pengikut</span>
                                    </div>

                                    <p className="text-[11px] text-gray-500 truncate">
                                      {currentUser.city || 'Kampus CWE'} · {orders.length} Pesanan
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setIsAccountDetailOpen(true)}
                                  className="inline-flex items-center gap-0.5 text-[11px] sm:text-xs font-bold text-orange-700 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-orange-200 shrink-0 whitespace-nowrap transition cursor-pointer"
                                >
                                  <span className="sm:hidden">Detail</span><span className="hidden sm:inline">Detail akun</span>
                                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                                </button>
                              </div>

                              {currentUser.bio?.trim() && (
                                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 text-xs text-gray-700 leading-relaxed whitespace-pre-line break-words">
                                  {currentUser.bio}
                                </div>
                              )}

                              <div className="grid grid-cols-3 divide-x divide-gray-200 border border-gray-200/80 rounded-2xl py-3 text-center bg-gray-50/70">
                                <div>
                                  <p className="text-base sm:text-lg font-extrabold text-gray-900">
                                    {myAllProducts.length}
                                  </p>
                                  <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                                    Barang Dijual
                                  </p>
                                </div>
                                <div>
                                  <p className="text-base sm:text-lg font-extrabold text-gray-900 inline-flex items-center justify-center gap-1">
                                    {myAvgRating}
                                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" strokeWidth={2} />
                                  </p>
                                  <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                                    Rating Lapak ({validMyReviews.length})
                                  </p>
                                </div>
                                <div>
                                  <p className="text-base sm:text-lg font-extrabold text-gray-900">
                                    {mySoldCount}
                                  </p>
                                  <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                                    Terjual
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-[1fr_1fr_auto] sm:grid-cols-3 gap-2 sm:gap-3 pt-1">
                                <button
                                  type="button"
                                  onClick={openEditProfile}
                                  className="py-2.5 px-2 sm:px-3 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-800 font-bold text-xs text-center whitespace-nowrap transition active:scale-95 cursor-pointer"
                                >
                                  Edit Profil
                                </button>
                                <button
                                  type="button"
                                  onClick={handleShareProfile}
                                  className="py-2.5 px-2 sm:px-3 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-800 font-bold text-xs text-center whitespace-nowrap transition active:scale-95 cursor-pointer"
                                >
                                  Share Profil
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSettingsSubView('menu');
                                    setIsSettingsOpen(true);
                                  }}
                                  aria-label="Pengaturan" title="Pengaturan" className="inline-flex items-center justify-center gap-1.5 w-10 sm:w-auto py-2.5 px-0 sm:px-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold text-xs shadow-sm shadow-orange-500/20 transition active:scale-95 cursor-pointer sm:truncate"
                                >
                                  <Settings className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                                  <span className="hidden sm:inline truncate">Pengaturan</span>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* KATALOG BARANG ANDA */}
                          <div className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <h2 className="text-sm sm:text-base font-extrabold text-gray-900">
                                  Katalog Barang Anda ({myAllProducts.length})
                                </h2>
                                <p className="text-[11px] text-gray-500">
                                  Daftar seluruh produk yang pernah Anda tayangkan di Lapak CWE
                                </p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                {draftList.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setIsDraftModalOpen(true)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-red-600 hover:underline cursor-pointer"
                                  >
                                    <FileText className="w-3.5 h-3.5" strokeWidth={2.2} />
                                    <span>Draft ({draftList.length})</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={triggerSellFlow}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
                                  <span>Tambah</span>
                                </button>
                              </div>
                            </div>

                            {myAllProducts.length === 0 ? (
                              <div className="border border-dashed border-gray-300 rounded-2xl py-10 px-4 text-center space-y-2.5">
                                <p className="text-xs sm:text-sm text-gray-600 font-medium">
                                  Anda belum pernah mengunggah barang ke katalog.
                                </p>
                                <button
                                  type="button"
                                  onClick={triggerSellFlow}
                                  className="inline-flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs transition active:scale-95 cursor-pointer"
                                >
                                  <Plus className="w-4 h-4" strokeWidth={2.6} />
                                  <span>Mulai Jual Barang Pertama</span>
                                </button>
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                                {myAllProducts.map((item) => (
                                  <ProductCard
                                    key={item.id}
                                    product={item}
                                    isLiked={likedIds.includes(item.id)}
                                    onToggleLike={toggleLike}
                                    onSelectProduct={handleSelectProductDetail}
                                  />
                                ))}
                              </div>
                            )}
                          </div>

                          {/* REKOMENDASI BARANG */}
                          <div className="bg-white border border-gray-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <h2 className="text-sm sm:text-base font-extrabold text-gray-900">
                                  Rekomendasi Barang Untuk Anda
                                </h2>
                                <p className="text-[11px] text-gray-500">
                                  Pilihan barang menarik dari mahasiswa lain di sekitar kampus
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setActiveNav('Jelajahi')}
                                className="inline-flex items-center gap-0.5 text-xs font-bold text-orange-600 hover:text-red-600 transition cursor-pointer whitespace-nowrap shrink-0 shrink-0"
                              >
                                <span>Lihat Semua</span>
                                <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
                              </button>
                            </div>

                            {recommendedForMe.length === 0 ? (
                              <div className="border border-dashed border-gray-200 rounded-xl py-8 text-center text-xs text-gray-500">
                                Belum ada rekomendasi barang dari pengguna lain saat ini.
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                                {recommendedForMe.map((item) => (
                                  <ProductCard
                                    key={item.id}
                                    product={item}
                                    isLiked={likedIds.includes(item.id)}
                                    onToggleLike={toggleLike}
                                    onSelectProduct={handleSelectProductDetail}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

          </main>

                    {/* NAVIGASI BAWAH KHUSUS MOBILE */}
          <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-gray-200/80 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.1)] z-40 pb-[env(safe-area-inset-bottom)]">
            <div className="max-w-lg mx-auto px-2 h-16 flex items-center justify-around">
              <button
                type="button"
                onClick={() => setActiveNav('Jelajahi')}
                className={`relative flex flex-col items-center gap-0.5 text-[11px] min-w-[56px] py-1 transition active:scale-95 cursor-pointer ${
                  activeNav === 'Jelajahi' ? 'text-orange-600 font-bold' : 'text-gray-500 font-medium'
                }`}
              >
                <Compass className="w-5 h-5" strokeWidth={activeNav === 'Jelajahi' ? 2.4 : 2} />
                <span>Jelajahi</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav('Untuk Anda')}
                className={`relative flex flex-col items-center gap-0.5 text-[11px] min-w-[56px] py-1 transition active:scale-95 cursor-pointer ${
                  activeNav === 'Untuk Anda' ? 'text-orange-600 font-bold' : 'text-gray-500 font-medium'
                }`}
              >
                <ShoppingBag className="w-5 h-5" strokeWidth={activeNav === 'Untuk Anda' ? 2.4 : 2} />
                <span>Untuk Anda</span>
              </button>

              <button
                type="button"
                onClick={triggerSellFlow}
                className="flex flex-col items-center gap-0.5 text-[11px] min-w-[56px] -mt-3 cursor-pointer active:scale-95 transition"
              >
                <span className="w-11 h-11 bg-gradient-to-br from-red-600 to-orange-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/35 ring-4 ring-white">
                  <Plus className="w-6 h-6" strokeWidth={2.8} />
                </span>
                <span
                  className={`font-bold ${
                    activeNav === 'Jual' ? 'text-red-600' : 'text-gray-700'
                  }`}
                >
                  Jual
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav('Pembaruan')}
                className={`relative flex flex-col items-center gap-0.5 text-[11px] min-w-[56px] py-1 transition active:scale-95 cursor-pointer ${
                  activeNav === 'Pembaruan' ? 'text-orange-600 font-bold' : 'text-gray-500 font-medium'
                }`}
              >
                <Bell className="w-5 h-5" strokeWidth={activeNav === 'Pembaruan' ? 2.4 : 2} />
                {liveUpdateList.filter((u) => u.needsAction).length > 0 && (
                  <span className="absolute top-0 right-2 min-w-[16px] h-4 px-1 bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center leading-none ring-2 ring-white">
                    {liveUpdateList.filter((u) => u.needsAction).length}
                  </span>
                )}
                <span>Pembaruan</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav('Saya')}
                className={`relative flex flex-col items-center gap-0.5 text-[11px] min-w-[56px] py-1 transition active:scale-95 cursor-pointer ${
                  activeNav === 'Saya' ? 'text-orange-600 font-bold' : 'text-gray-500 font-medium'
                }`}
              >
                <User className="w-5 h-5" strokeWidth={activeNav === 'Saya' ? 2.4 : 2} />
                <span>Saya</span>
              </button>
            </div>
          </nav>


      {/* BUBBLE CHAT CUSTOMER SERVICE */}
      {activeNav !== 'Jual' && !editingProduct && !isRulesOpen && (
        <CsChatWidget currentUser={currentUser} onReviewsChanged={fetchReviewsFromDB} onShowToast={showToast} onOpenProduct={handleOpenProductById} />
      )}
        </div>
      )}

      {/* =========================================================
          POP-UP & MODAL PENDUKUNG (GLOBAL)
          ========================================================= */}

      {/* POP-UP KONFIRMASI BATAL: SIMPAN DRAFT ATAU JANGAN SIMPAN */}
      {isCancelConfirmOpen && (
        <div
          onClick={() => setIsCancelConfirmOpen(false)}
          className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-gray-100 space-y-4"
          >
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl shrink-0">
                📝
              </span>
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Simpan sebagai Draft?
                </h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  Produk belum ditayangkan. Pilih <b>Simpan Draft</b> untuk melanjutkannya nanti, atau <b>Jangan Simpan</b> untuk menghapus isian ini.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="w-full bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold py-2.5 rounded-xl text-xs sm:text-sm shadow-sm shadow-orange-500/20 transition cursor-pointer"
              >
                📝 Simpan Draft
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="w-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold py-2.5 rounded-xl text-xs sm:text-sm transition cursor-pointer"
              >
                🗑️ Jangan Simpan
              </button>
              <button
                type="button"
                onClick={() => setIsCancelConfirmOpen(false)}
                className="w-full text-gray-500 hover:text-gray-800 font-semibold py-2 rounded-xl text-xs transition cursor-pointer"
              >
                Lanjut Mengisi Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DAFTAR DRAFT TERSIMPAN */}
            {isDraftModalOpen && (
        <div
          onClick={() => setIsDraftModalOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 rounded-3xl max-w-md w-full p-5 shadow-2xl border border-gray-200/80 space-y-3 animate-fade-up"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-extrabold text-base inline-flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-600" strokeWidth={2.3} />
                <span>Draft Produk ({draftList.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsDraftModalOpen(false)}
                aria-label="Tutup"
                className="p-1 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {draftList.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">
                Belum ada draft produk yang tersimpan.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {draftList.map((draft) => (
                  <div
                    key={draft.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-gray-200 bg-gray-50/70"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={draft.image}
                        alt={draft.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-gray-200"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">
                          {draft.name}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {draft.category} ·{' '}
                          {draft.price
                            ? `Rp ${Number(draft.price).toLocaleString('id-ID')}`
                            : 'Harga belum diisi'}
                        </p>
                        <p className="text-[10px] font-semibold text-orange-600 mt-0.5">
                          Disimpan {draft.savedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadDraft(draft)}
                        className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl cursor-pointer transition"
                      >
                        Lanjutkan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(draft.id)}
                        title="Hapus draft"
                        aria-label="Hapus draft"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg p-1.5 cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={2.1} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}


      {/* MODAL DETAIL AKUN */}
            {isAccountDetailOpen && currentUser && (
        <div
          onClick={() => setIsAccountDetailOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 rounded-3xl max-w-md w-full p-5 shadow-2xl border border-gray-200/80 space-y-4 animate-fade-up"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-extrabold text-base inline-flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-orange-600" strokeWidth={2.3} />
                <span>Detail Akun</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAccountDetailOpen(false)}
                aria-label="Tutup"
                className="p-1 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex justify-between py-2.5 border-b border-gray-100">
                <span className="text-gray-500">Nama Lengkap</span>
                <span className="font-semibold text-gray-900">{currentUser?.name || '-'}</span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-gray-100">
                <span className="text-gray-500">Email</span>
                <span className="font-semibold text-gray-900">{currentUser?.email || '-'}</span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-gray-100">
                <span className="text-gray-500">No. HP / WhatsApp</span>
                <span className="font-semibold text-gray-900">{currentUser?.phone || 'Belum diisi'}</span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-gray-100">
                <span className="text-gray-500">Lokasi / Kampus</span>
                <span className="font-semibold text-gray-900">{currentUser?.city || 'Kampus CWE'}</span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-gray-100">
                <span className="text-gray-500">Status Akun</span>
                <span className="font-semibold text-emerald-600 capitalize">
                  {currentUser?.status_akun || 'Aktif'}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-gray-500">Bergabung Sejak</span>
                <span className="font-semibold text-gray-900">
                  {currentUser?.tanggal_daftar
                    ? new Date(currentUser.tanggal_daftar).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Des 2026'}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsAccountDetailOpen(false);
                  openEditProfile();
                }}
                className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold py-2.5 rounded-xl text-xs shadow-sm shadow-orange-500/20 transition cursor-pointer"
              >
                Edit Profil
              </button>
              <button
                type="button"
                onClick={() => setIsAccountDetailOpen(false)}
                className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}


      


      {/* MODAL SETTING / PENGATURAN */}
            {isSettingsOpen && currentUser && (
        <div
          onClick={() => setIsSettingsOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 rounded-3xl max-w-md w-full p-5 shadow-2xl border border-gray-200/80 space-y-3 animate-fade-up"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                {settingsSubView !== 'menu' && (
                  <button
                    type="button"
                    onClick={() => setSettingsSubView('menu')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-red-600 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" strokeWidth={2.2} />
                    <span>Kembali</span>
                  </button>
                )}
                <h3 className="font-extrabold text-base inline-flex items-center gap-2">
                  {settingsSubView === 'menu' && (
                    <>
                      <Settings className="w-4 h-4 text-orange-600" strokeWidth={2.3} />
                      <span>Pengaturan</span>
                    </>
                  )}
                  {settingsSubView === 'orders' && (
                    <>
                      <Package className="w-4 h-4 text-orange-600" strokeWidth={2.3} />
                      <span>Riwayat Pembelian</span>
                    </>
                  )}
                  {settingsSubView === 'liked' && (
                    <>
                      <Heart className="w-4 h-4 text-red-500 fill-red-500" strokeWidth={2.2} />
                      <span>Barang Disukai</span>
                    </>
                  )}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Tutup"
                className="p-1 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {settingsSubView === 'menu' && (
              <div className="space-y-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsOpen(false);
                    setIsDraftModalOpen(true);
                  }}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-gray-200 hover:bg-orange-50/50 hover:border-orange-300 font-semibold transition cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText className="w-4 h-4 text-orange-500" strokeWidth={2.2} />
                    Draft Produk ({draftList.length})
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" strokeWidth={2.3} />
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubView('orders')}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-gray-200 hover:bg-orange-50/50 hover:border-orange-300 font-semibold transition cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Package className="w-4 h-4 text-orange-500" strokeWidth={2.2} />
                    Riwayat Pembelian ({orders.length})
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" strokeWidth={2.3} />
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubView('liked')}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-gray-200 hover:bg-orange-50/50 hover:border-orange-300 font-semibold transition cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-500" strokeWidth={2.2} />
                    Barang Disukai ({likedProducts.length})
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" strokeWidth={2.3} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsOpen(false);
                    openRulesInfoOnly();
                  }}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold transition cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" strokeWidth={2.2} />
                    Aturan & Barang Terlarang
                  </span>
                  <ChevronRight className="w-4 h-4 text-amber-600" strokeWidth={2.3} />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setIsSettingsOpen(false);
                    setCurrentUser(null);
                    setIsAuthOpen(true);
                  }}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold transition cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <LogOut className="w-4 h-4" strokeWidth={2.3} />
                    Keluar dari Akun
                  </span>
                  <ChevronRight className="w-4 h-4" strokeWidth={2.3} />
                </button>
              </div>
            )}

            {settingsSubView === 'orders' && (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {orders.length === 0 ? (
                  <p className="text-xs text-gray-500 py-6 text-center">
                    Belum ada riwayat pembelian.
                  </p>
                ) : (
                  orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="border border-gray-200 rounded-2xl p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">
                          {ord.product.name}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {ord.payment} · {ord.location}
                        </p>
                        <p className="text-xs font-extrabold text-orange-600 mt-0.5">
                          Rp {ord.product.price.toLocaleString('id-ID')}
                        </p>
                      </div>
                      <span className="bg-emerald-100 text-emerald-700 text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0">
                        Diproses
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {settingsSubView === 'liked' && (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {likedProducts.length === 0 ? (
                  <p className="text-xs text-gray-500 py-6 text-center">
                    Belum ada barang yang disukai.
                  </p>
                ) : (
                  likedProducts.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setIsSettingsOpen(false);
                        handleSelectProductDetail(item);
                      }}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-2xl border border-gray-200 hover:bg-orange-50/40 hover:border-orange-300 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-10 h-10 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-orange-600 font-bold">
                            Rp {item.price.toLocaleString('id-ID')}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center text-xs text-red-600 font-bold shrink-0">
                        Lihat
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}


      {/* POP-UP PEMBERITAHUAN BARANG TERLARANG & ATURAN KEAMANAN */}
      <RulesModal
        isOpen={isRulesOpen}
        isSellFlow={pendingSellAfterRules}
        onClose={handleRulesClosed}
        onConfirm={handleRulesConfirmed}
      />

      {/* MODAL LOGIN / DAFTAR AKUN / VERIFIKASI EMAIL OTP */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(userData) => setCurrentUser(userData)}
      />

      {/* MODAL CHECKOUT BELI LANGSUNG */}
      {checkoutProduct && (
        <div
          onClick={() => setCheckoutProduct(null)}
          className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 rounded-2xl max-w-md w-full p-5 shadow-xl my-auto max-h-[90vh] overflow-y-auto"
          >
            {orderSuccess ? (
              <div className="text-center py-4 space-y-3">
                <div className="w-14 h-14 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-2xl mx-auto">
                  ✓
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Pesanan Berhasil Dibuat!</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Penjual <b>{orderSuccess.product.store}</b> telah menerima pesananmu.
                  </p>
                </div>

                {orderSuccess.payment === 'QRIS' && (
                  <QrisBarcodeCard
                    product={orderSuccess.product}
                    amount={orderSuccess.product.price}
                  />
                )}

                <div className="bg-gray-50 rounded-xl p-3 text-left text-xs space-y-1.5 border border-gray-200">
                  <p><b>Barang:</b> {orderSuccess.product.name}</p>
                  <p><b>Total Bayar:</b> Rp {orderSuccess.product.price.toLocaleString('id-ID')}</p>
                  <p><b>Metode:</b> {orderSuccess.payment}</p>
                  <p><b>Lokasi / Catatan:</b> {orderSuccess.location}</p>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => {
                      const seller = orderSuccess.product.store;
                      setCheckoutProduct(null);
                      openChatWithSeller(seller);
                    }}
                    className="flex-1 border border-gray-300 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    💬 Chat Penjual
                  </button>
                  <button
                    onClick={() => {
                      setCheckoutProduct(null);
                      setSelectedSeller(null);
                      setSelectedProduct(null);
    setActiveProductImageIdx(0);
                      setActiveNav('Saya');
                      setSettingsSubView('orders');
                      setIsSettingsOpen(true);
                    }}
                  className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Lihat Pesanan
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={confirmOrder} className="space-y-3.5">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold text-gray-900">⚡ Checkout Langsung</h3>
                  <button
                    type="button"
                    onClick={() => setCheckoutProduct(null)}
                    className="text-gray-400 hover:text-gray-700 font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl">
                  <img
                    src={checkoutProduct.image}
                    alt={checkoutProduct.name}
                    className="w-14 h-14 rounded-lg object-cover"
                  />
                  <div>
                    <h4 className="font-semibold text-sm text-gray-900">{checkoutProduct.name}</h4>
                    <p className="text-xs text-gray-500">{checkoutProduct.store}</p>
                    <p className="text-sm font-bold text-red-600 mt-0.5">
                      Rp {checkoutProduct.price.toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Pilih Metode Pembayaran
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(checkoutProduct.payment || ['COD Kampus', 'QRIS']).map((method) => (
                      <button
                        type="button"
                        key={method}
                        onClick={() => setSelectedPayment(method)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                          selectedPayment === method
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-gray-200 text-gray-600'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedPayment === 'QRIS' && (
                  <QrisBarcodeCard
                    product={checkoutProduct}
                    amount={checkoutProduct.price}
                  />
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Titik COD / Alamat Kost
                  </label>
                  <input
                    type="text"
                    required
                    value={codLocation}
                    onChange={(e) => setCodLocation(e.target.value)}
                    className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12 transition"
                  />
                </div>

                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                  ⚠️ Jangan memberikan nomor rekening, kode OTP, atau data pribadi ke sembarang orang.
                </p>

                <button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-sm cursor-pointer"
                >
                  Konfirmasi Beli · Rp {checkoutProduct.price.toLocaleString('id-ID')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      
      {/* HALAMAN CHAT FULL-SCREEN (TERINTEGRASI TIDB CLOUD) */}
      <ChatFullScreen
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        currentUser={currentUser}
        initialRoomId={activeChatRoomId}
        onRefreshProducts={fetchProductsFromDB}
        onOpenRules={openRulesInfoOnly}
        onOpenReview={(prodInfo) => {
          setIsChatOpen(false);
          const found = productList.find((p) => Number(p.id) === Number(prodInfo?.id));
          if (found) {
            setSelectedProduct(found);
    setActiveProductImageIdx(0);
          }
          showToast('Silakan klik "+ Tulis Ulasan" pada halaman produk ini');
        }}
        onSelectSellerProfile={(sellerName) => {
          setIsChatOpen(false);
          setSelectedSeller(sellerName);
        }}
        showToast={showToast}
      />

      {/* HALAMAN RINCIAN STATISTIK IKLAN (KHUSUS PENJUAL) */}
        <ProductStatsModal
          isOpen={isStatsOpen}
          onClose={() => {
            setIsStatsOpen(false);
            setStatsTargetProduct(null);
          }}
          product={statsTargetProduct || selectedProduct}
        />

      {/* MODAL WISHLIST */}
            {isWishlistOpen && (
        <div
          onClick={() => setIsWishlistOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 rounded-3xl max-w-md w-full p-5 shadow-2xl border border-gray-200/80 animate-fade-up"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-3">
              <h3 className="font-extrabold text-base inline-flex items-center gap-2">
                <Heart className="w-4 h-4 text-red-500 fill-red-500" strokeWidth={2.2} />
                <span>Barang Disukai ({likedProducts.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                aria-label="Tutup"
                className="p-1 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>
            {likedProducts.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">
                Belum ada barang yang disukai.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {likedProducts.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setIsWishlistOpen(false);
                      handleSelectProductDetail(item);
                    }}
                    className="flex items-center justify-between gap-2 p-2.5 hover:bg-orange-50/40 rounded-2xl border border-gray-200 hover:border-orange-300 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-orange-600 font-bold">
                          Rp {item.price.toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center text-xs text-red-600 font-bold shrink-0">
                      Lihat
                      <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}


            {/* DRAWER MENU SAMPING */}
      {isMenuOpen && (
        <div
          onClick={() => setIsMenuOpen(false)}
          className="fixed inset-0 bg-black/45 backdrop-blur-[2px] z-50 flex"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 w-76 max-w-[85vw] h-full p-5 shadow-2xl flex flex-col justify-between overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-red-600 via-orange-500 to-amber-500 text-white flex items-center justify-center shadow-xs">
                    <ShoppingBag className="w-4 h-4" strokeWidth={2.3} />
                  </div>
                  <span className="font-extrabold text-base tracking-tight text-gray-900">
                    Lapak{' '}
                    <span className="bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent">
                      CWE
                    </span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={2.2} />
                </button>
              </div>

              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 px-3 mb-2">
                Kategori Barang
              </p>
              <ul className="space-y-1 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setActiveNav('Jelajahi');
                      setIsMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition cursor-pointer ${
                      selectedCategory === 'Semua'
                        ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200/80'
                        : 'text-gray-700 hover:bg-gray-100 font-medium border border-transparent'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4 text-orange-500" strokeWidth={2.2} />
                    <span>Semua Kategori</span>
                  </button>
                </li>
                {sellableCategories.map((cat) => {
                  const isActive = selectedCategory === cat.name;
                  return (
                    <li key={cat.name}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.name);
                          setActiveNav('Jelajahi');
                          setIsMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 transition cursor-pointer ${
                          isActive
                            ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200/80'
                            : 'text-gray-700 hover:bg-gray-100 font-medium border border-transparent'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg ${cat.bg} flex items-center justify-center shrink-0`}
                        >
                          <CategoryIcon cat={cat} className="w-4 h-4" />
                        </span>
                        <span className="truncate">{cat.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  openRulesInfoOnly();
                }}
                className="w-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 p-3.5 rounded-2xl text-left transition active:scale-[0.98] cursor-pointer"
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" strokeWidth={2.3} />
                  <span>Barang Terlarang & Aturan</span>
                </div>
                <p className="text-[11px] text-amber-800/90 mt-1 leading-relaxed">
                  Baca panduan keamanan COD & daftar barang yang dilarang diperjualbelikan.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      <AvatarCropModal
        isOpen={Boolean(avatarCropSource)}
        imageSrc={avatarCropSource?.src}
        fileName={avatarCropSource?.fileName}
        onCancel={() => setAvatarCropSource(null)}
        onConfirm={handleConfirmAvatarCrop}
      />
    </div>
  );
};






