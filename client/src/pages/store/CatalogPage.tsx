import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
  Eye,
  ShoppingCart,
  ShieldCheck,
  Truck,
  Tag,
  Car,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { ProductCard } from '../../components/store/ProductCard';
import { WhatsAppIcon, buildWhatsAppUrl } from '../../components/store/WhatsAppButton';
import type { Product, ProductTag } from '../../types';

export function CatalogPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, tags: bootstrapTags, addToCart, setQuickViewProduct, store } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [allTags, setAllTags] = useState<ProductTag[]>(bootstrapTags || []);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // "Find parts that fit" quick vehicle filter inputs (Year / Make / Model)
  const [fitYear, setFitYear] = useState('');
  const [fitMake, setFitMake] = useState('');
  const [fitModel, setFitModel] = useState('');

  const sort = searchParams.get('sort') || 'default';
  const bestseller = searchParams.get('bestseller') === 'true';
  const onSale = searchParams.get('onSale') === 'true';
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const selectedTags = [searchParams.get('tag'), searchParams.get('tags')]
    .filter(Boolean)
    .flatMap((v) => String(v).split(','))
    .map((t) => t.trim())
    .filter(Boolean);
  const selectedTagsKey = selectedTags.join(',');

  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);

  useEffect(() => {
    setAllTags(bootstrapTags || []);
  }, [bootstrapTags]);

  useEffect(() => {
    apiRequest<{ items: ProductTag[] }>('/api/tags')
      .then((res) => setAllTags(res.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMinInput(minPrice);
    setMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  const currentCategory = slug ? categories.find((c) => c.slug === slug) : null;
  const currency = store?.currencySymbol || '$';

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (slug) qs.set('category', slug);
        if (bestseller) qs.set('bestseller', 'true');
        if (onSale) qs.set('onSale', 'true');
        if (search) qs.set('search', search);
        if (selectedTagsKey) qs.set('tags', selectedTagsKey);
        if (sort) qs.set('sort', sort);
        if (minPrice) qs.set('minPrice', minPrice);
        if (maxPrice) qs.set('maxPrice', maxPrice);
        qs.set('limit', '60');
        const data = await apiRequest<{ items: Product[]; total: number }>(
          `/api/products?${qs.toString()}`
        );
        if (active) {
          setProducts(data.items);
          setTotal(data.total);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug, bestseller, onSale, search, selectedTagsKey, sort, minPrice, maxPrice]);

  const toggleTag = (tagName: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete('tag');
    const exists = selectedTags.some((t) => t.toLowerCase() === tagName.toLowerCase());
    const updated = exists
      ? selectedTags.filter((t) => t.toLowerCase() !== tagName.toLowerCase())
      : [...selectedTags, tagName];
    if (updated.length) next.set('tags', updated.join(','));
    else next.delete('tags');
    setSearchParams(next);
  };

  const handleFitmentSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const combined = [fitYear.trim(), fitMake.trim(), fitModel.trim()].filter(Boolean).join(' ');
    const next = new URLSearchParams(searchParams);
    if (combined) next.set('search', combined);
    else next.delete('search');
    setSearchParams(next);
  };

  const updateParam = (key: string, val: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!val) next.delete(key);
    else next.set(key, val);
    setSearchParams(next);
  };

  const applyPriceFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (minInput.trim()) next.set('minPrice', minInput.trim());
    else next.delete('minPrice');
    if (maxInput.trim()) next.set('maxPrice', maxInput.trim());
    else next.delete('maxPrice');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams();
    if (search) next.set('search', search);
    setSearchParams(next);
  };

  const hasActiveFilters = Boolean(
    bestseller || onSale || minPrice || maxPrice || selectedTags.length > 0
  );

  const pageTitle = search
    ? `Results for "${search}"`
    : selectedTags.length > 0
      ? `Tag: ${selectedTags.join(' + ')}`
      : currentCategory
        ? currentCategory.name
        : bestseller
          ? 'Best Selling Parts'
          : 'All Transmission Parts';

  const handleQuickAdd = (product: Product) => {
    const v = product.variants[0];
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      variantId: v?.id || '',
      variantName: v?.name || 'Standard',
      unitPrice: v ? Number(v.price) : Number(product.basePrice),
      quantity: 1,
      image: product.images[0] || '/images/hero-transmission.jpg',
    });
  };

  const renderSidebar = () => (
    <div className="space-y-6 text-[13.5px]">
      {/* Category Tree */}
      <div className="pb-5 border-b border-white/10">
        <h3 className="font-tech text-[13px] font-bold uppercase tracking-wider text-white mb-3">
          Category
        </h3>
        <ul className="space-y-1.5">
          <li>
            <Link
              to={search ? `/shop?search=${encodeURIComponent(search)}` : '/shop'}
              onClick={() => setMobileFiltersOpen(false)}
              className={`flex items-center justify-between py-1 px-2 rounded-[6px] transition-colors ${
                !slug
                  ? 'bg-[#f5b800]/15 text-[#f5b800] font-semibold'
                  : 'text-[#cbd5e1] hover:bg-white/5 hover:text-white'
              }`}
            >
              <span>All Categories</span>
            </Link>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                to={
                  search
                    ? `/collections/${cat.slug}?search=${encodeURIComponent(search)}`
                    : `/collections/${cat.slug}`
                }
                onClick={() => setMobileFiltersOpen(false)}
                className={`flex items-center justify-between py-1 px-2 rounded-[6px] transition-colors ${
                  slug === cat.slug
                    ? 'bg-[#f5b800]/15 text-[#f5b800] font-semibold'
                    : 'text-[#98a2b3] hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className="font-mono-tech text-[11px] text-[#64748b] ml-2">
                  ({cat.productCount})
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Product Tags / Fitment Sidebar Filter (matching eBay Motors Type/Spec list) */}
      <div className="pb-5 border-b border-white/10">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-tech text-[13px] font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#f5b800]" />
            <span>Tags &amp; Fitment</span>
          </h3>
          {selectedTags.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete('tags');
                next.delete('tag');
                setSearchParams(next);
              }}
              className="text-[11px] text-[#f5b800] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        {allTags.length === 0 ? (
          <p className="text-[12px] text-[#64748b] leading-relaxed">
            No tags yet. Add year/make/model tags in Admin → Products.
          </p>
        ) : (
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1 text-[#cbd5e1]">
            {allTags.map((tg) => {
              const checked = selectedTags.some(
                (t) => t.toLowerCase() === tg.name.toLowerCase()
              );
              return (
                <label
                  key={tg.name}
                  className="flex items-center justify-between gap-2 cursor-pointer hover:text-white text-[13px]"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTag(tg.name)}
                      className="accent-[#f5b800] w-4 h-4 rounded shrink-0"
                    />
                    <span className={checked ? 'text-[#f5b800] font-semibold truncate' : 'truncate'}>
                      {tg.name}
                    </span>
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#64748b] shrink-0">
                    ({tg.count})
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Buying Format / Filter Checkboxes */}
      <div className="pb-5 border-b border-white/10">
        <h3 className="font-tech text-[13px] font-bold uppercase tracking-wider text-white mb-3">
          Product Highlights
        </h3>
        <div className="space-y-2.5 text-[#cbd5e1]">
          <label className="flex items-center gap-2.5 cursor-pointer hover:text-white">
            <input
              type="checkbox"
              checked={bestseller}
              onChange={(e) => updateParam('bestseller', e.target.checked ? 'true' : null)}
              className="accent-[#f5b800] w-4 h-4 rounded"
            />
            <span>Best Sellers</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer hover:text-white">
            <input
              type="checkbox"
              checked={onSale}
              onChange={(e) => updateParam('onSale', e.target.checked ? 'true' : null)}
              className="accent-[#f5b800] w-4 h-4 rounded"
            />
            <span>On Sale / Special Offer</span>
          </label>
        </div>
      </div>

      {/* Price Range */}
      <div className="pb-5 border-b border-white/10">
        <h3 className="font-tech text-[13px] font-bold uppercase tracking-wider text-white mb-3">
          Price ({currency})
        </h3>
        <div className="space-y-1.5 mb-3 text-[12.5px]">
          {[
            { label: 'Any Price', min: '', max: '' },
            { label: `Under ${currency}50`, min: '', max: '50' },
            { label: `${currency}50 to ${currency}150`, min: '50', max: '150' },
            { label: `Over ${currency}150`, min: '150', max: '' },
          ].map((preset) => {
            const active = minPrice === preset.min && maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  if (preset.min) next.set('minPrice', preset.min);
                  else next.delete('minPrice');
                  if (preset.max) next.set('maxPrice', preset.max);
                  else next.delete('maxPrice');
                  setSearchParams(next);
                }}
                className={`block w-full text-left py-1 px-2 rounded-[6px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#f5b800]/15 text-[#f5b800] font-semibold'
                    : 'text-[#98a2b3] hover:bg-white/5 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={applyPriceFilter} className="flex items-center gap-1.5">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className="w-full min-w-0 bg-[#0b0d10] border border-white/15 rounded-[6px] px-2.5 py-1.5 text-[12.5px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
          />
          <span className="text-[#64748b]">–</span>
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="w-full min-w-0 bg-[#0b0d10] border border-white/15 rounded-[6px] px-2.5 py-1.5 text-[12.5px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
          />
          <button
            type="submit"
            className="px-2.5 py-1.5 rounded-[6px] bg-white/10 hover:bg-[#f5b800] hover:text-[#0b0d10] text-white text-[12px] font-semibold shrink-0 transition-colors cursor-pointer"
          >
            Go
          </button>
        </form>
      </div>

      {/* Quality Guarantee Box */}
      <div className="bg-[#12161e] border border-white/10 rounded-[10px] p-3.5 text-[12px] text-[#98a2b3] space-y-2">
        <div className="flex items-center gap-2 text-white font-semibold">
          <ShieldCheck className="w-4 h-4 text-[#f5b800] shrink-0" />
          <span>OEM Fitment Verified</span>
        </div>
        <p className="leading-relaxed">
          Need help matching an OEM transmission code? Click WhatsApp anytime for fast technical
          cross-referencing.
        </p>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 md:px-6 pt-6 pb-16">
      {/* Breadcrumb */}
      <div className="font-mono-tech text-[12px] text-[#64748b] mb-4 flex items-center flex-wrap gap-1.5 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#f5b800] transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#f5b800] transition-colors">
          Catalog
        </Link>
        {currentCategory && (
          <>
            <span>/</span>
            <span className="text-[#cbd5e1]">{currentCategory.name}</span>
          </>
        )}
        {search && (
          <>
            <span>/</span>
            <span className="text-[#f5b800]">"{search}"</span>
          </>
        )}
      </div>

      {/* 2-Column eBay Motors Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-7 items-start">
        {/* Desktop Left Filter Sidebar */}
        <aside className="hidden lg:block sticky top-[124px] bg-[#12161e] border border-white/10 rounded-[12px] p-5">
          {renderSidebar()}
        </aside>

        {/* Right Main Results Column */}
        <div className="min-w-0">
          {/* Top Results Header (eBay style) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h1 className="text-[20px] md:text-[24px] font-bold text-white leading-snug">
                {loading ? 'Searching inventory...' : (
                  <>
                    <span className="font-mono-tech text-[#f5b800]">{total}</span>{' '}
                    {search ? (
                      <>
                        results for <span className="text-white">"{search}"</span>
                      </>
                    ) : (
                      <span>{pageTitle}</span>
                    )}
                  </>
                )}
              </h1>
              {currentCategory?.description && !search && (
                <p className="text-[13px] text-[#98a2b3] mt-1">{currentCategory.description}</p>
              )}
            </div>

            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-white/15 bg-[#12161e] text-[13px] font-medium text-white self-start"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#f5b800]" />
              <span>Filters</span>
            </button>
          </div>

          {/* Filter Pills + Sort + List/Grid Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b border-white/10 mb-5">
            {/* Quick Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('bestseller');
                  next.delete('onSale');
                  setSearchParams(next);
                }}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                  !bestseller && !onSale
                    ? 'bg-[#f5b800] text-[#0b0d10] border-[#f5b800]'
                    : 'bg-[#12161e] text-[#cbd5e1] border-white/12 hover:border-[#f5b800]'
                }`}
              >
                All Listings
              </button>
              <button
                type="button"
                onClick={() => updateParam('bestseller', bestseller ? null : 'true')}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                  bestseller
                    ? 'bg-[#f5b800] text-[#0b0d10] border-[#f5b800]'
                    : 'bg-[#12161e] text-[#cbd5e1] border-white/12 hover:border-[#f5b800]'
                }`}
              >
                Best Sellers
              </button>
              <button
                type="button"
                onClick={() => updateParam('onSale', onSale ? null : 'true')}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                  onSale
                    ? 'bg-[#f5b800] text-[#0b0d10] border-[#f5b800]'
                    : 'bg-[#12161e] text-[#cbd5e1] border-white/12 hover:border-[#f5b800]'
                }`}
              >
                On Sale
              </button>
              {search && (
                <button
                  type="button"
                  onClick={() => updateParam('search', null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] bg-white/8 text-[#e2e8f0] hover:bg-white/15 cursor-pointer"
                >
                  <span>Clear "{search}"</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {selectedTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTag(t)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] bg-[#f5b800]/15 border border-[#f5b800]/40 text-[#f5b800] hover:bg-[#f5b800]/25 cursor-pointer"
                >
                  <span>#{t}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[12px] text-[#f5b800] hover:underline ml-1 cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* Right: Sort & View Mode */}
            <div className="flex items-center gap-2.5 ml-auto">
              <div className="flex items-center gap-2">
                <label htmlFor="catalog-sort" className="text-[12.5px] text-[#98a2b3] hidden sm:inline">
                  Sort:
                </label>
                <select
                  id="catalog-sort"
                  value={sort}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="border border-white/15 rounded-full px-3.5 py-1.5 text-[12.5px] text-white bg-[#12161e] outline-none focus:border-[#f5b800] cursor-pointer"
                >
                  <option value="default">Best Match</option>
                  <option value="popularity">Most Popular</option>
                  <option value="latest">Newly Listed</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>

              {/* List / Grid Toggle */}
              <div className="inline-flex items-center rounded-full border border-white/15 bg-[#12161e] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title="List View"
                  aria-label="List View"
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[#f5b800] text-[#0b0d10]'
                      : 'text-[#98a2b3] hover:text-white'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                  aria-label="Grid View"
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[#f5b800] text-[#0b0d10]'
                      : 'text-[#98a2b3] hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Find Parts That Fit Quick Vehicle/Keyword Filter Card (matching eBay Motors screenshot) */}
          <form
            onSubmit={handleFitmentSearch}
            className="bg-[#12161e] border border-white/10 rounded-[12px] p-4 mb-5"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#f5b800]/15 border border-[#f5b800]/30 flex items-center justify-center text-[#f5b800] shrink-0">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-tech text-[14.5px] font-bold text-white leading-tight">
                  Find parts that fit
                </h2>
                <p className="text-[12px] text-[#98a2b3]">
                  Enter vehicle year, make, or gearbox code to match tagged transmission parts
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr_1fr_auto] gap-2.5">
              <input
                type="text"
                value={fitYear}
                onChange={(e) => setFitYear(e.target.value)}
                placeholder="Year (e.g. 2020)"
                className="bg-[#0b0d10] border border-white/15 focus:border-[#f5b800] rounded-[8px] px-3 py-2 text-[13px] text-white placeholder:text-[#64748b] outline-none"
              />
              <input
                type="text"
                value={fitMake}
                onChange={(e) => setFitMake(e.target.value)}
                placeholder="Make / Brand (e.g. Nissan, BMW)"
                className="bg-[#0b0d10] border border-white/15 focus:border-[#f5b800] rounded-[8px] px-3 py-2 text-[13px] text-white placeholder:text-[#64748b] outline-none"
              />
              <input
                type="text"
                value={fitModel}
                onChange={(e) => setFitModel(e.target.value)}
                placeholder="Model / Gearbox / Part (e.g. JF011E, 6HP21)"
                className="bg-[#0b0d10] border border-white/15 focus:border-[#f5b800] rounded-[8px] px-3 py-2 text-[13px] text-white placeholder:text-[#64748b] outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-[8px] bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[12.5px] font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
              >
                Find Parts
              </button>
            </div>
          </form>

          {/* Results Listing */}
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-44 bg-[#12161e] border border-white/10 rounded-[12px]"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-white/15 bg-[#12161e]/60 rounded-[12px] px-4">
              <p className="text-[16px] font-medium text-white">No matching parts found</p>
              <p className="text-[13.5px] text-[#98a2b3] mt-1.5">
                Try fewer keywords, check the OEM part number, or browse all categories.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/shop"
                  className="px-6 py-2.5 rounded-full bg-[#f5b800] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider"
                >
                  Browse All Parts
                </Link>
                <a
                  href={buildWhatsAppUrl(
                    `Hi AutoTransPro, I'm looking for "${search || 'transmission parts'}" but didn't find it on the site. Can you check stock?`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#25D366] text-white font-tech text-[13px] font-bold uppercase tracking-wider"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Ask on WhatsApp</span>
                </a>
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 md:gap-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            /* eBay Motors Horizontal List View */
            <div className="space-y-4">
              {products.map((p) => {
                const cover = p.images[0] || '/images/hero-transmission.jpg';
                const minP =
                  p.minPrice ??
                  (p.variants.length
                    ? Math.min(...p.variants.map((v) => Number(v.price)))
                    : Number(p.basePrice));
                const compareAt =
                  p.variants.length <= 1 && p.variants[0]?.compareAtPrice
                    ? p.variants[0].compareAtPrice
                    : p.compareAtPrice;
                const isSale = compareAt != null && Number(compareAt) > minP;
                const primarySku = p.sku || p.variants[0]?.sku || '';

                return (
                  <article
                    key={p.id}
                    className="group bg-[#12161e] border border-white/10 hover:border-[#f5b800]/50 rounded-[12px] p-3.5 sm:p-4 flex flex-col sm:flex-row gap-4 sm:gap-5 transition-all"
                  >
                    {/* Left Square Thumbnail */}
                    <Link
                      to={`/product/${p.slug}`}
                      className="relative w-full sm:w-48 md:w-52 aspect-square rounded-[10px] overflow-hidden bg-[#181d27] border border-white/8 shrink-0 block"
                    >
                      <img
                        src={cover}
                        alt={p.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {isSale && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#f5b800] text-[#0b0d10] font-mono-tech text-[10px] font-bold uppercase">
                          SALE
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setQuickViewProduct(p);
                        }}
                        title="Quick View"
                        className="hidden sm:flex items-center justify-center absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#0b0d10]/80 border border-white/15 text-white hover:bg-[#f5b800] hover:text-[#0b0d10] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </Link>

                    {/* Middle/Right Details (eBay Motors style) */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                      <div>
                        <Link
                          to={`/product/${p.slug}`}
                          className="text-[17px] md:text-[18.5px] font-semibold text-white group-hover:text-[#f5b800] leading-snug line-clamp-2 transition-colors"
                        >
                          {p.title}
                        </Link>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#98a2b3]">
                          <span className="text-[#cbd5e1] font-medium">Brand New · OEM Grade</span>
                          {p.categoryName && <span>· {p.categoryName}</span>}
                          {primarySku && (
                            <span className="font-mono-tech text-[#f5b800]/90">
                              SKU: {primarySku}
                            </span>
                          )}
                        </div>

                        {/* Price + Right-side Delivery Info Grid */}
                        <div className="mt-3 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-start">
                          <div>
                            <div className="flex items-baseline gap-2.5 font-mono-tech">
                              {p.variants.length > 1 && (
                                <span className="text-[12px] text-[#98a2b3] font-normal">From</span>
                              )}
                              <span className="text-[22px] font-bold text-[#f5b800]">
                                {currency}
                                {minP.toFixed(2)}
                              </span>
                              {isSale && (
                                <del className="text-[13.5px] text-[#64748b]">
                                  {currency}
                                  {Number(compareAt).toFixed(2)}
                                </del>
                              )}
                            </div>

                            <div className="mt-1.5 space-y-0.5 text-[12.5px] text-[#98a2b3]">
                              <p className="text-[#cbd5e1]">Buy It Now · In Stock</p>
                              <p className="inline-flex items-center gap-1.5 text-emerald-400">
                                <Truck className="w-3.5 h-3.5" />
                                <span>Tracked Worldwide Delivery</span>
                              </p>
                            </div>
                          </div>

                          {/* Short spec / description snippet */}
                          <div className="text-[12.5px] text-[#98a2b3] md:text-right max-w-[260px]">
                            <p className="text-white/90 font-medium">AutoTransPro Official</p>
                            <p className="text-[#64748b] mt-0.5">Dyno-Tested · 30-Day Returns</p>
                          </div>
                        </div>

                        {p.shortDescription && (
                          <p className="mt-2.5 text-[13px] text-[#98a2b3] line-clamp-2 leading-relaxed">
                            {p.shortDescription}
                          </p>
                        )}

                        {/* Clickable Product Tags */}
                        {p.tags && p.tags.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            {p.tags.map((t) => {
                              const activeTag = selectedTags.some(
                                (st) => st.toLowerCase() === t.toLowerCase()
                              );
                              return (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => toggleTag(t)}
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                                    activeTag
                                      ? 'bg-[#f5b800] text-[#0b0d10] border-[#f5b800] font-bold'
                                      : 'bg-white/6 text-[#cbd5e1] border-white/12 hover:border-[#f5b800] hover:text-[#f5b800]'
                                  }`}
                                >
                                  #{t}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Bottom Action Row */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/8">
                        <Link
                          to={`/product/${p.slug}`}
                          className="px-4 py-2 rounded-full bg-white hover:bg-[#f5b800] text-[#0b0d10] font-tech text-[12px] font-bold uppercase tracking-wider transition-colors"
                        >
                          View Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(p)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/20 hover:border-[#f5b800] hover:text-[#f5b800] text-white font-tech text-[12px] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </button>
                        <a
                          href={buildWhatsAppUrl(
                            `Hi AutoTransPro, I'm interested in: ${p.title}${
                              primarySku ? ` [SKU: ${primarySku}]` : ''
                            }`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366] hover:text-white font-tech text-[12px] font-bold uppercase tracking-wider transition-colors"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-[300px] max-w-[85vw] bg-[#11151d] border-r border-white/10 h-full flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <span className="font-tech text-[15px] font-bold uppercase tracking-wider text-white">
                Filter Parts
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-8 h-8 flex items-center justify-center text-[#cbd5e1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{renderSidebar()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
