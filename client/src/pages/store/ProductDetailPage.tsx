import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  HelpCircle,
  Share2,
  RotateCcw,
  X,
  Info,
  Maximize2,
  ShieldCheck,
  CheckCircle2,
  MessageSquare,
  Tag,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../../components/store/ProductCard';
import { PaymentBadges } from '../../components/store/BrandLogo';
import { WhatsAppIcon, buildWhatsAppUrl } from '../../components/store/WhatsAppButton';
import type { Product } from '../../types';

function isHtmlContent(text: string): boolean {
  return /<(p|div|h[1-6]|ul|ol|li|table|img|br|section|article|strong|b)\b[^>]*>/i.test(text);
}

function sanitizeDetailHtml(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed|form|input|button)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(iframe|object|embed|input)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '$1="#"');
}

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, store, showToast } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'returns'>('description');
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Ask a Question modal state
  const [askOpen, setAskOpen] = useState(false);
  const [askForm, setAskForm] = useState({ name: '', email: '', message: '' });
  const [askSending, setAskSending] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await apiRequest<{ product: Product; related: Product[] }>(
          `/api/products/${slug}`
        );
        if (active) {
          setProduct(data.product);
          setRelated(data.related);
          setActiveImageIdx(0);
          setSelectedVariantIdx(0);
          setQty(1);
        }
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 620);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-5 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
        <div className="lg:col-span-7 aspect-[4/3] bg-[#12161e] border border-white/10 rounded-[12px]" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-8 bg-[#12161e] rounded w-5/6" />
          <div className="h-14 bg-[#12161e] rounded" />
          <div className="h-10 bg-[#12161e] rounded w-1/3" />
          <div className="h-12 bg-[#12161e] rounded-full" />
          <div className="h-12 bg-[#12161e] rounded-full" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-white">Product Not Found</h1>
        <p className="text-[#98a2b3] mt-2 text-sm">
          This part may have been archived or removed from our catalog.
        </p>
        <Link
          to="/shop"
          className="inline-block mt-6 px-7 py-2.5 bg-[#f5b800] text-[#0b0d10] rounded-full font-tech text-sm font-bold uppercase tracking-wider"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const currency = store?.currencySymbol || '$';
  const images = product.images.length ? product.images : ['/images/hero-transmission.jpg'];
  const variants = product.variants || [];
  const activeVariant = variants[selectedVariantIdx] || variants[0];
  const price = activeVariant ? Number(activeVariant.price) : Number(product.basePrice);
  const compareAt = activeVariant?.compareAtPrice ?? product.compareAtPrice;
  const stock = activeVariant?.stock ?? 99;
  const displaySku = activeVariant?.sku || product.sku || '';

  const whatsappHref = buildWhatsAppUrl(
    `Hi AutoTransPro, I'm interested in: ${product.title}${
      activeVariant?.name ? ` (${activeVariant.name})` : ''
    }${displaySku ? ` [SKU: ${displaySku}]` : ''} - ${
      typeof window !== 'undefined' ? window.location.href : ''
    }`
  );

  const handleAddToCart = (buyNow = false) => {
    addToCart(
      {
        productId: product.id,
        slug: product.slug,
        title: product.title,
        variantId: activeVariant?.id || '',
        variantName: activeVariant?.name || 'Standard',
        unitPrice: price,
        quantity: qty,
        image: images[0],
      },
      !buyNow
    );
    if (buyNow) navigate('/checkout');
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Product link copied to clipboard!');
    } catch {
      showToast('Link ready to share.');
    }
  };

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAskSending(true);
    try {
      await apiRequest('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          ...askForm,
          subject: `Technical Inquiry: ${product.title}`,
          productId: product.id,
        }),
      });
      setAskOpen(false);
      setAskForm({ name: '', email: '', message: '' });
      showToast('Your inquiry has been sent to our engineering team!');
    } catch (err: any) {
      showToast(err.message || 'Failed to send');
    } finally {
      setAskSending(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 md:px-6 pt-5 pb-16">
      {/* Breadcrumb */}
      <nav className="font-mono-tech text-[12px] text-[#64748b] uppercase tracking-wider mb-5 flex items-center flex-wrap gap-1.5">
        <Link to="/" className="hover:text-[#f5b800] transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#f5b800] transition-colors">
          Parts Catalog
        </Link>
        {product.categorySlug && (
          <>
            <span>/</span>
            <Link
              to={`/collections/${product.categorySlug}`}
              className="hover:text-[#f5b800] transition-colors"
            >
              {product.categoryName}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#cbd5e1] truncate max-w-[260px] sm:max-w-md">{product.title}</span>
      </nav>

      {/* eBay Motors Asymmetric 2-Column Layout (Left Gallery + Right Buy Box) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
        {/* LEFT COLUMN: Fitment Banner + Vertical Thumbnail Rail + Main Photo Stage */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Top Fitment Confirmation Notice (matching Image 2) */}
          <div className="bg-[#12161e] border border-white/10 rounded-[10px] px-4 py-2.5 flex items-center gap-2.5 text-[12.5px] text-[#cbd5e1]">
            <Info className="w-4 h-4 text-[#38bdf8] shrink-0" />
            <span>
              Check the item description &amp; OEM part number below to confirm fitment for your
              vehicle.
            </span>
          </div>

          {/* Vertical Thumbnails + Main Image Stage */}
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            {/* Vertical Thumbnail Strip */}
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[540px] sm:w-[78px] shrink-0">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] rounded-[8px] overflow-hidden bg-[#181d27] border-2 shrink-0 transition-all cursor-pointer ${
                    idx === activeImageIdx
                      ? 'border-[#f5b800] shadow-[0_0_12px_rgba(245,184,0,0.25)]'
                      : 'border-white/10 hover:border-white/35 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            {/* Large Main Image Stage */}
            <div className="relative flex-1 aspect-square sm:aspect-[1/1] bg-[#12161e] rounded-[12px] overflow-hidden border border-white/10">
              <img
                src={images[activeImageIdx % images.length]}
                alt={product.title}
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full object-contain bg-[#161b25] cursor-zoom-in"
              />

              {/* Top-right Expand & Share floating circular controls */}
              <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  title="Zoom image"
                  aria-label="Zoom image"
                  className="w-9 h-9 rounded-full bg-[#0b0d10]/80 border border-white/15 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  title="Share link"
                  aria-label="Share link"
                  className="w-9 h-9 rounded-full bg-[#0b0d10]/80 border border-white/15 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

              {/* Prev / Next Chevrons */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveImageIdx((i) => (i - 1 + images.length) % images.length)}
                    aria-label="Previous image"
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0b0d10]/80 border border-white/15 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                    aria-label="Next image"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0b0d10]/80 border border-white/15 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Bottom Utility Bar under Gallery (matching Image 2) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[12.5px] text-[#98a2b3]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAskOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-[#12161e] hover:border-[#f5b800] hover:text-white transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#f5b800]" />
                <span>Ask a technical question</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-[#12161e] hover:border-[#f5b800] hover:text-white transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#f5b800]" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: eBay Motors Structured Buy Box */}
        <div className="lg:col-span-5 space-y-5">
          {/* Title */}
          <div>
            <h1 className="text-[22px] md:text-[26px] font-bold text-white leading-snug">
              {product.title}
            </h1>
          </div>

          {/* Seller / Official Store Card (matching Image 2 seller row) */}
          <div className="bg-[#12161e] border border-white/10 rounded-[12px] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#f5b800]/15 border border-[#f5b800]/40 flex items-center justify-center text-[#f5b800] shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-white truncate">
                  {store?.name || 'AutoTransPro'} Official
                </p>
                <p className="text-[12px] text-[#98a2b3] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>100% Verified OEM Quality</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAskOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 hover:border-[#f5b800] text-[12px] font-semibold text-white hover:text-[#f5b800] shrink-0 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Contact</span>
            </button>
          </div>

          {/* Prominent Price Block */}
          <div className="pb-4 border-b border-white/10">
            <div className="flex items-baseline gap-3 font-mono-tech">
              <span className="text-[13px] font-semibold text-[#98a2b3] uppercase">US</span>
              <span className="text-[30px] font-bold text-[#f5b800] leading-none">
                {currency}
                {price.toFixed(2)}
              </span>
              {compareAt != null && Number(compareAt) > price && (
                <del className="text-[16px] text-[#64748b] font-normal">
                  {currency}
                  {Number(compareAt).toFixed(2)}
                </del>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#cbd5e1]">
              <span>
                Condition: <strong className="text-white">Brand New (OEM Grade)</strong>
              </span>
              {displaySku && (
                <span className="font-mono-tech text-[12px] text-[#98a2b3]">
                  SKU: <strong className="text-white">{displaySku}</strong>
                </span>
              )}
            </div>
            {product.tags && product.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#f5b800] shrink-0" />
                {product.tags.map((t) => (
                  <Link
                    key={t}
                    to={`/shop?tags=${encodeURIComponent(t)}`}
                    className="px-2.5 py-0.5 rounded-full bg-white/6 hover:bg-[#f5b800] hover:text-[#0b0d10] border border-white/12 text-[11.5px] font-medium text-[#cbd5e1] transition-colors"
                  >
                    {t}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Variant Selector + Quantity */}
          <div className="space-y-4">
            {variants.length > 0 && (
              <div>
                <p className="text-[13px] font-semibold text-[#cbd5e1] mb-2">
                  Specification:{' '}
                  <span className="text-[#f5b800] font-semibold">{activeVariant?.name}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, idx) => {
                    const active = idx === selectedVariantIdx;
                    return (
                      <button
                        key={v.id || v.name}
                        type="button"
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#f5b800] text-[#0b0d10] border-[#f5b800] font-bold'
                            : 'bg-[#12161e] text-[#cbd5e1] border-white/15 hover:border-[#f5b800]'
                        }`}
                      >
                        {v.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-semibold text-[#cbd5e1]">Quantity:</span>
                <div className="inline-flex items-center bg-[#12161e] border border-white/15 rounded-full px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono-tech text-[13.5px] font-semibold text-white">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <span className="font-mono-tech text-[12px]">
                {stock > 0 ? (
                  <span className="text-emerald-400">{stock} available</span>
                ) : (
                  <span className="text-red-400">Out of stock</span>
                )}
              </span>
            </div>
          </div>

          {/* 3 Stacked Full-Width Pill Action Buttons (matching Image 2!) */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={stock <= 0}
              onClick={() => handleAddToCart(true)}
              className="w-full py-3.5 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] disabled:bg-neutral-700 disabled:text-neutral-400 text-[#0b0d10] font-tech text-[14.5px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Buy It Now
            </button>
            <button
              type="button"
              disabled={stock <= 0}
              onClick={() => handleAddToCart(false)}
              className="w-full py-3.5 rounded-full border border-white/25 hover:border-[#f5b800] hover:text-[#f5b800] disabled:opacity-50 text-white font-tech text-[14px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Add to Cart – {currency}
              {(price * qty).toFixed(2)}
            </button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-full bg-[#25D366]/15 border border-[#25D366]/50 text-[#25D366] hover:bg-[#25D366] hover:text-white font-tech text-[14px] font-bold uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-2"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span>Inquire on WhatsApp</span>
            </a>
          </div>

          {/* Breathe Easy Returns Callout (matching Image 2) */}
          <div className="bg-[#12161e] border border-white/10 rounded-[10px] px-4 py-3 flex items-center gap-3 text-[13px] text-[#cbd5e1]">
            <RotateCcw className="w-4 h-4 text-[#f5b800] shrink-0" />
            <span>
              <strong className="text-white">Breathe easy.</strong> 30-day returns &amp; OEM quality
              warranty accepted.
            </span>
          </div>

          {/* Structured Shipping, Returns, and Payments Section (matching Image 2) */}
          <div className="bg-[#12161e] border border-white/10 rounded-[12px] p-4 space-y-3 text-[13px]">
            <h3 className="font-tech text-[13.5px] font-bold uppercase tracking-wider text-white">
              Shipping, returns, and payments
            </h3>
            <div className="grid grid-cols-[84px_1fr] gap-y-2.5 gap-x-3 text-[#98a2b3]">
              <span className="text-[#cbd5e1] font-medium">Shipping:</span>
              <div>
                <p className="text-white font-medium">Tracked Worldwide Dispatch</p>
                <p className="text-[12px] text-[#98a2b3]">
                  Express air &amp; international courier · Free shipping over {currency}
                  {Number(store?.freeShippingThreshold ?? 49.99).toFixed(2)}
                </p>
              </div>

              <span className="text-[#cbd5e1] font-medium">Returns:</span>
              <div>
                <p className="text-white">30 days return window</p>
                <p className="text-[12px] text-[#98a2b3]">
                  Unused parts in original packaging qualify for refund or replacement.
                </p>
              </div>

              <span className="text-[#cbd5e1] font-medium">Payments:</span>
              <div>
                <PaymentBadges />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Below the Fold: Technical Description & Warranty Tabs */}
      <div className="mt-14 border-t border-white/10">
        <div className="flex items-center gap-8 border-b border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('description')}
            className={`py-4 font-tech text-[14.5px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
              activeTab === 'description'
                ? 'border-[#f5b800] text-[#f5b800]'
                : 'border-transparent text-[#98a2b3] hover:text-white'
            }`}
          >
            Item Description &amp; Specs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('returns')}
            className={`py-4 font-tech text-[14.5px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
              activeTab === 'returns'
                ? 'border-[#f5b800] text-[#f5b800]'
                : 'border-transparent text-[#98a2b3] hover:text-white'
            }`}
          >
            Shipping &amp; Return Policy
          </button>
        </div>

        <div className="py-7 max-w-4xl text-[14.5px] text-[#cbd5e1] leading-[1.85] space-y-4">
          {activeTab === 'description' ? (
            <>
              {isHtmlContent(product.description || '') ? (
                <div
                  className="rich-product-detail"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeDetailHtml(product.description || ''),
                  }}
                />
              ) : (
                (product.description || product.shortDescription).split('\n\n').map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))
              )}
              {(product.issuanceInfo || product.originInfo || displaySku) && (
                <div className="pt-4 mt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13.5px]">
                  {displaySku && (
                    <div className="bg-[#12161e] border border-white/10 rounded-[8px] px-4 py-2.5">
                      <span className="text-[#98a2b3]">SKU / Part No.: </span>
                      <strong className="font-mono-tech text-white">{displaySku}</strong>
                    </div>
                  )}
                  {product.issuanceInfo && (
                    <div className="bg-[#12161e] border border-white/10 rounded-[8px] px-4 py-2.5">
                      <span className="text-[#98a2b3]">Series / Spec: </span>
                      <strong className="text-white">{product.issuanceInfo}</strong>
                    </div>
                  )}
                  {product.originInfo && (
                    <div className="bg-[#12161e] border border-white/10 rounded-[8px] px-4 py-2.5">
                      <span className="text-[#98a2b3]">Origin: </span>
                      <strong className="text-white">{product.originInfo}</strong>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <p>
                <strong className="text-white">30-Day Hassle-Free Return Window:</strong> Unused
                transmission parts and assemblies in original packaging may be returned within 30
                calendar days of delivery for a full refund or replacement.
              </p>
              <p>
                <strong className="text-white">Fast Processing:</strong> Refunds are issued back to
                your original PayPal account or payment method within 2–3 business days after
                inspection.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-10 pt-10 border-t border-white/10">
          <h2 className="font-display text-[28px] font-bold uppercase text-white text-center mb-7">
            Related Parts
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Bottom Add-to-Cart Bar */}
      {showStickyBar && (
        <div className="hidden md:block fixed bottom-0 inset-x-0 z-30 bg-[#11151d]/95 backdrop-blur border-t border-white/10 shadow-[0_-4px_24px_rgba(0,0,0,0.45)]">
          <div className="max-w-[1320px] mx-auto px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={images[0]}
                alt=""
                className="w-11 h-11 rounded-[6px] bg-[#181d27] object-cover border border-white/10"
              />
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-white truncate">{product.title}</p>
                <p className="font-mono-tech text-[12.5px] text-[#f5b800] font-semibold">
                  {activeVariant?.name} · {currency}
                  {price.toFixed(2)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleAddToCart(false)}
                className="px-6 py-2.5 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider cursor-pointer"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-[#f5b800] hover:text-[#0b0d10] text-white flex items-center justify-center cursor-pointer"
            aria-label="Close zoom"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={images[activeImageIdx % images.length]}
            alt={product.title}
            className="max-w-[92vw] max-h-[86vh] object-contain rounded-[10px]"
          />
        </div>
      )}

      {/* Ask a Question Modal */}
      {askOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setAskOpen(false)}
          />
          <div className="relative z-10 bg-[#12161e] border border-white/12 text-white rounded-[14px] max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-tech text-[17px] font-bold uppercase tracking-wider">
                Technical Inquiry
              </h3>
              <button
                type="button"
                onClick={() => setAskOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[12.5px] text-[#98a2b3] mb-4">Regarding: {product.title}</p>
            <form onSubmit={handleAskSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Your Name"
                value={askForm.name}
                onChange={(e) => setAskForm({ ...askForm, name: e.target.value })}
                className="w-full bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[13.5px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
              />
              <input
                type="email"
                required
                placeholder="Your Email"
                value={askForm.email}
                onChange={(e) => setAskForm({ ...askForm, email: e.target.value })}
                className="w-full bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[13.5px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
              />
              <textarea
                required
                rows={4}
                placeholder="Ask about OEM compatibility, vehicle fitment, or bulk pricing..."
                value={askForm.message}
                onChange={(e) => setAskForm({ ...askForm, message: e.target.value })}
                className="w-full bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[13.5px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
              />
              <button
                type="submit"
                disabled={askSending}
                className="w-full py-2.5 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[13.5px] font-bold uppercase tracking-wider cursor-pointer"
              >
                {askSending ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
