import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { Filter, X, ShoppingCart, Star, BadgeCheck, Truck, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import { addToCart as apiAddToCart } from '../services/cartService';
import { Loader2, Plus, Edit, Trash2, MoreVertical } from 'lucide-react';
import { getAllSouvenirs, deleteSouvenir, Souvenir } from '../services/souvenirService';
import { getFullImageUrl } from '../services/api';
import { SouvenirAdminModal } from '../components/SouvenirAdminModal';

export default function FullStore() {
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const isAdmin = localStorage.getItem('userRole')?.trim().toLowerCase() === 'admin';

  // ── Consume shared cart context ────────────────────────────────────────────
  const { refreshCart } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
  const [quantities, setQuantities] = useState<Record<number, number>>({});

  const [souvenirs, setSouvenirs] = useState<Souvenir[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [souvenirToEdit, setSouvenirToEdit] = useState<Souvenir | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  const fetchSouvenirs = async () => {
    setIsLoading(true);
    try {
      const data = await getAllSouvenirs();
      setSouvenirs(data);
    } catch (error) {
      console.error('Failed to fetch souvenirs', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = souvenirs.filter((product) => {
    // Always filter by typeEn because the dropdown values ('Souvenirs', etc.) are English
    const matchesCategory = selectedCategory === 'all' || product.typeEn.includes(selectedCategory);
    
    // Live search
    const matchesSearch = searchQuery === '' || 
      product.titleAr.includes(searchQuery) || 
      product.titleEn.toLowerCase().includes(searchQuery.toLowerCase());
      
    // Min/Max Price
    const minP = minPrice ? parseFloat(minPrice) : 0;
    const maxP = maxPrice ? parseFloat(maxPrice) : Infinity;
    const matchesPrice = product.price >= minP && product.price <= maxP;

    return matchesCategory && matchesSearch && matchesPrice;
  });

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
  };



  // Load souvenirs on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchSouvenirs();
  }, []);

  const handleAddSouvenirClick = () => {
    setSouvenirToEdit(null);
    setIsModalOpen(true);
  };

  const handleEditSouvenirClick = (souvenir: Souvenir) => {
    setSouvenirToEdit(souvenir);
    setIsModalOpen(true);
    setOpenMenuId(null);
  };

  const handleDeleteSouvenirClick = async (id: number) => {
    setOpenMenuId(null);
    if (window.confirm(isRTL ? 'هل أنت متأكد من حذف هذا المنتج؟' : 'Are you sure you want to delete this product?')) {
      try {
        await deleteSouvenir(id);
        fetchSouvenirs();
      } catch (error) {
        console.error('Failed to delete', error);
      }
    }
  };

  const handleAddToCart = async (product: Souvenir) => {
    if (localStorage.getItem('isLoggedIn') !== 'true') {
      navigate('/login');
      return;
    }

    setAddingToCartId(product.id);
    try {
      await apiAddToCart({
        entityId: product.id,
        entityType: 'Souvenir',
        quantity: quantities[product.id] || 1,
        unitPrice: product.price,
        productNameAr: product.titleAr,
        productNameEn: product.titleEn,
        productImage: getFullImageUrl(product.mainImage)
      });

      // ✅ Trigger global context refetch — Header badge + CartModal update instantly
      await refreshCart();

      // Reset quantity after adding
      setQuantities(prev => ({ ...prev, [product.id]: 1 }));
      alert(isRTL ? 'تمت إضافة المنتج للسلة بنجاح!' : 'Product added to cart successfully!');
    } catch (error) {
      console.error('Failed to add to cart', error);
      alert(isRTL ? 'حدث خطأ، لا يمكن إضافة المنتج.' : 'Failed to add product to cart.');
    } finally {
      setAddingToCartId(null);
    }
  };

  return (
    <div className="min-h-screen bg-white" dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      {/* Page Header with Cart */}
      {/* === 1. GREEN HERO BANNER WITH EMBEDDED COMPACT FILTERS === */}
      <div className="bg-gradient-to-b from-emerald-800 to-emerald-950 text-white text-center py-12 px-4 rounded-b-[2rem] relative">
        {isAdmin && (
          <div className="absolute top-4 right-4 z-20">
            <button 
              onClick={handleAddSouvenirClick}
              className="px-6 py-2 rounded-xl hover:opacity-90 transition-all flex items-center gap-2 shadow-lg hover:scale-105 active:scale-95 text-white font-bold"
              style={{ backgroundColor: '#d4af37' }}
            >
              <Plus className="w-5 h-5" />
              {isRTL ? 'إضافة منتج' : 'Add Souvenir'}
            </button>
          </div>
        )}
        
        <h1 className="text-3xl font-bold mb-3">{t('store.title')}</h1>
        <p className="text-emerald-200 text-sm mb-6">{t('store.subtitle')}</p>
        
        {/* Embedded Filter Bar */}
        <div className="max-w-6xl mx-auto bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex flex-col md:flex-row gap-4 justify-center items-center" dir={isRTL ? 'rtl' : 'ltr'}>
          
          {/* Search Input */}
          <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'بحث باسم المنتج' : 'Search Product'}</label>
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRTL ? 'اكتب للبحث عن الهدايا...' : 'Type to search...'}
              className="w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Category Dropdown */}
          <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'الفئة' : 'Category'}</label>
            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 appearance-none ${isRTL ? 'text-right pr-4' : 'text-left pl-4'}`}
              >
                <option value="all">{t('store.allCategories')}</option>
                <option value="Souvenirs">{t('store.categories.souvenirs')}</option>
                <option value="Local Crafts">{t('store.categories.crafts')}</option>
                <option value="Local Products">{t('store.categories.products')}</option>
              </select>
            </div>
          </div>

          {/* Price Range */}
          <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'السعر' : 'Price'}</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder={isRTL ? 'السعر من' : 'Min'}
                className="w-1/2 bg-white text-gray-800 px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={isRTL ? 'السعر إلى' : 'Max'}
                className="w-1/2 bg-white text-gray-800 px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

        </div>
      </div>

      <QattDivider />

      {/* Products Grid Section */}
      <section className="py-12 md:py-16 bg-[#faf8f3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <p className={`text-gray-500 font-bold ${isRTL ? 'text-right w-full' : ''}`} style={{ fontFamily: 'var(--font-sans)' }}>
              {t('store.showingResults').replace('{count}', filteredProducts.length.toString()).replace('{total}', souvenirs.length.toString())}
            </p>
          </div>


          {/* Products Grid - 4 per row */}
          {isLoading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-12 h-12 animate-spin text-[#d4af37]" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredProducts.map((product) => (
                <div 
                  key={product.id}
                  className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all flex flex-col group relative"
                  style={{ border: '2px solid #f1f5f9' }}
                >
                  {/* Admin Controls */}
                  {isAdmin && (
                    <div className="absolute top-4 left-4 z-20">
                      <button 
                        onClick={() => setOpenMenuId(openMenuId === product.id ? null : product.id)}
                        className="p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-md text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        <MoreVertical className="w-5 h-5" />
                      </button>
                      
                      {/* Dropdown Menu */}
                      {openMenuId === product.id && (
                        <div className="absolute top-12 left-0 bg-white rounded-2xl shadow-2xl border border-gray-100 w-40 py-2 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300" style={{ fontFamily: 'var(--font-sans)' }}>
                          <button 
                            onClick={() => handleEditSouvenirClick(product)}
                            className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 text-sm font-bold text-gray-700 w-full text-right"
                          >
                            <Edit className="w-4 h-4 text-[#d4af37]" />
                            {isRTL ? 'تعديل' : 'Edit'}
                          </button>
                          <button 
                            onClick={() => handleDeleteSouvenirClick(product.id)}
                            className="flex items-center gap-3 px-5 py-3 hover:bg-red-50 text-sm font-bold text-red-500 w-full text-right"
                          >
                            <Trash2 className="w-4 h-4" />
                            {isRTL ? 'حذف' : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="h-[200px] overflow-hidden relative bg-gray-50 border-b border-gray-100">
                    <img 
                      src={getFullImageUrl(product.mainImage)} 
                      alt={isRTL ? product.titleAr : product.titleEn}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    {/* Price Overlay */}
                    <div className="absolute bottom-3 left-3 bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-sm border border-white/20">
                      <span className="text-[#f5e6c8] font-medium text-sm tracking-wider" style={{ fontFamily: 'var(--font-sans)' }}>
                        {isRTL ? 'SAR' : 'SAR'} {product.price}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 p-4 flex flex-col justify-between bg-white">
                    <div className="mb-4">
                      {/* Title */}
                      <h3 className="text-base font-bold leading-tight text-slate-800 text-start mb-4" style={{ fontFamily: 'var(--font-serif)' }}>
                        {isRTL ? product.titleAr : product.titleEn}
                      </h3>

                      {/* Stock & Quantity Row */}
                      <div className="flex items-center justify-between">
                        {/* Stock (Right side in RTL) */}
                        <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                          {isRTL ? 'المخزون:' : 'Stock:'} {product.stock}
                        </div>
                        
                        {/* Quantity Counter (Left side in RTL) */}
                        {!isAdmin && (
                          <div className="flex items-center bg-gray-50 border border-gray-100 rounded-xl p-0.5 shadow-inner shrink-0">
                            <button 
                              onClick={() => {
                                const current = quantities[product.id] || 1;
                                if (current > 1) setQuantities(prev => ({ ...prev, [product.id]: current - 1 }));
                              }}
                              className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white hover:shadow-sm transition-all text-gray-500 font-bold text-xs"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-bold text-xs text-gray-700">
                              {quantities[product.id] || 1}
                            </span>
                            <button 
                              onClick={() => {
                                const current = quantities[product.id] || 1;
                                if (current < product.stock) setQuantities(prev => ({ ...prev, [product.id]: current + 1 }));
                              }}
                              className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white hover:shadow-sm transition-all text-gray-500 font-bold text-xs"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Add to Cart Button */}
                    {!isAdmin && (
                      <button 
                        onClick={() => handleAddToCart(product)}
                        disabled={addingToCartId === product.id || product.stock === 0}
                        className="w-full sm:w-[85%] mx-auto py-2.5 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 disabled:opacity-50 bg-slate-700 hover:bg-slate-800 mt-auto"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {addingToCartId === product.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>{t('store.addToCart')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}

            </div>
          )}

          {filteredProducts.length === 0 && !isLoading && (
            <div className="text-center py-20">
              <p className="text-gray-400 text-xl mb-6" style={{ fontFamily: 'var(--font-sans)' }}>{t('store.noResults')}</p>
              <button
                onClick={resetFilters}
                className="px-8 py-3 rounded-lg text-white font-bold hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#d4af37', fontFamily: 'var(--font-sans)' }}
              >
                {t('store.reset')}
              </button>
            </div>
          )}
        </div>
      </section>

      <Footer />

      <SouvenirAdminModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        souvenirToEdit={souvenirToEdit}
        onSuccess={fetchSouvenirs}
      />
    </div>
  );
}