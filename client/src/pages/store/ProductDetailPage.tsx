import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  HelpCircle,
  Share2,
  Truck,
  RotateCcw,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../../components/store/ProductCard';
import { PaymentBadges } from '../../components/store/BrandLogo';
import { WhatsAppIcon, buildWhatsAppUrl } from '../../components/store/WhatsAppButton';
import type { Product } from '../../types';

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
    const onScroll = () => setShowStickyBar(window.scrollY > 560);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (loading) {
    return (
      <div className="max-w-[1240px] mx-auto px-5 py-12 grid grid-cols-1 md:grid-cols-2 gap-10 animate-pulse">
        <div className="aspect-square bg-[#12161e] border border-white/10 rounded-[12px]" />
        <div className="space-y-4">
          <div className="h-9 bg-[#12161e] rounded w-3/4" />
          <div className="h-7 bg-[#12161e] rounded w-1/3" />
          <div className="h-24 bg-[#12161e] rounded" />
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
    <div className="max-w-[1240px] mx-auto px-4 md:px-6 pt-7 pb-16">
      {/* Breadcrumb */}
      <nav className="font-mono-tech text-[12px] text-[#64748b] uppercase tracking-wider mb-6 flex items-center flex-wrap gap-1.5">
        <Link to="/" className="hover:text-[#f5b800] transition-colors">
          Home
        </Link>
        <span>/</span>
        {product.categorySlug && (
          <>
            <Link
              to={`/collections/${product.categorySlug}`}
              className="hover:text-[#f5b800] transition-colors"
            >
              {product.categoryName}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-[#cbd5e1]">{product.title}</span>
      </nav>

      {/* 2-Column Main Buy Box */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
        {/* Left: Vertical Thumbnail Strip + Large 1:1 Image */}
        <div className="flex flex-col-reverse sm:flex-row gap-3">
          {images.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:w-[76px] shrink-0">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-[68px] h-[68px] rounded-[8px] overflow-hidden bg-[#181d27] border shrink-0 cursor-pointer ${
                    idx === activeImageIdx
                      ? 'border-[#f5b800] ring-1 ring-[#f5b800]'
                      : 'border-white/12 hover:border-white/30'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="relative flex-1 aspect-square bg-[#12161e] rounded-[12px] overflow-hidden border border-white/10">
            <img
              src={images[activeImageIdx % images.length]}
              alt={product.title}
              className="w-full h-full object-cover"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i - 1 + images.length) % images.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0b0d10]/75 border border-white/15 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0b0d10]/75 border border-white/15 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: Product Info & Buy Box */}
        <div>
          <h1 className="font-display text-[32px] md:text-[40px] font-bold uppercase text-white leading-tight tracking-wide">
            {product.title}
          </h1>

          {/* Price */}
          <div className="flex items-baseline gap-3 mt-3 font-mono-tech">
            {compareAt != null && Number(compareAt) > price && (
              <del className="text-[20px] text-[#64748b] font-normal">
                {currency}
                {Number(compareAt).toFixed(2)}
              </del>
            )}
            <span className="text-[30px] font-bold text-[#f5b800]">
              {currency}
              {price.toFixed(2)}
            </span>
          </div>

          {product.shortDescription && (
            <p className="text-[14.5px] text-[#98a2b3] mt-3 leading-relaxed">
              {product.shortDescription}
            </p>
          )}

          {/* Variant / Spec Swatches */}
          {variants.length > 0 && (
            <div className="mt-6">
              <p className="text-[13.5px] font-semibold text-white mb-2.5">
                Specification:{' '}
                <span className="font-normal text-[#f5b800]">{activeVariant?.name}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {variants.map((v, idx) => {
                  const active = idx === selectedVariantIdx;
                  return (
                    <button
                      key={v.id || v.name}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`px-4 py-2 rounded-full text-[13px] font-medium border transition-all cursor-pointer ${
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
              <p className="font-mono-tech text-[12px] text-[#98a2b3] mt-2.5">
                {stock > 0 ? (
                  <span className="text-emerald-400 font-medium">In stock ({stock} units)</span>
                ) : (
                  <span className="text-red-400 font-medium">Out of stock</span>
                )}
                {activeVariant?.sku && <span className="ml-3">SKU: {activeVariant.sku}</span>}
              </p>
            </div>
          )}

          {/* Quantity Stepper */}
          <div className="mt-5">
            <p className="text-[13.5px] font-semibold text-white mb-2">Quantity</p>
            <div className="inline-flex items-center bg-[#12161e] border border-white/12 rounded-full px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-8 h-8 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono-tech text-[14.5px] font-semibold text-white">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                className="w-8 h-8 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stacked Full-Width Pill Buttons */}
          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={stock <= 0}
              onClick={() => handleAddToCart(false)}
              className="w-full py-3.5 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] disabled:bg-neutral-700 disabled:text-neutral-400 text-[#0b0d10] font-tech text-[14.5px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Add to Cart – {currency}
              {(price * qty).toFixed(2)}
            </button>
            <button
              type="button"
              disabled={stock <= 0}
              onClick={() => handleAddToCart(true)}
              className="w-full py-3.5 rounded-full bg-white hover:bg-[#e2e8f0] disabled:bg-neutral-700 text-[#0b0d10] font-tech text-[14.5px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Buy Now with PayPal
            </button>
            <a
              href={buildWhatsAppUrl(
                `Hi AutoTransPro, I'm interested in: ${product.title}${
                  activeVariant?.name ? ` (${activeVariant.name})` : ''
                }${activeVariant?.sku ? ` [SKU: ${activeVariant.sku}]` : ''} - ${
                  typeof window !== 'undefined' ? window.location.href : ''
                }`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-tech text-[14px] font-bold uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-2"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span>Inquire on WhatsApp</span>
            </a>
          </div>

          {/* Utility Row: Ask a question & Share */}
          <div className="flex items-center gap-6 mt-5 pt-4 border-t border-white/10 text-[13px] font-medium text-[#cbd5e1]">
            <button
              type="button"
              onClick={() => setAskOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#f5b800] cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#f5b800]" />
              <span>Ask a technical question</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 hover:text-[#f5b800] cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#f5b800]" />
              <span>Share</span>
            </button>
          </div>

          {/* Two Bordered Trust Boxes */}
          <div className="mt-5 space-y-3">
            <div className="bg-[#12161e] border border-white/10 rounded-[10px] px-5 py-4 text-center">
              <Truck className="w-5 h-5 mx-auto text-[#f5b800] mb-1.5" />
              <p className="text-[13px] text-[#cbd5e1]">
                Express Worldwide Dispatch: <strong className="text-white">Tracked Priority Shipping</strong>
              </p>
            </div>
            <div className="bg-[#12161e] border border-white/10 rounded-[10px] px-5 py-4 text-center">
              <RotateCcw className="w-5 h-5 mx-auto text-[#f5b800] mb-1.5" />
              <p className="text-[13px] text-[#cbd5e1]">
                <strong className="text-white">30-Day Return &amp; Quality Warranty</strong> on all unused OEM-spec parts
              </p>
            </div>
          </div>

          {/* Guaranteed Safe Checkout */}
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2">
            <span className="text-[12.5px] font-semibold text-[#98a2b3]">
              Guaranteed Safe Checkout
            </span>
            <PaymentBadges />
          </div>
        </div>
      </div>

      {/* Below the Fold: Description & Return Policies Tabs */}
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
            Technical Description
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
            Warranty &amp; Returns
          </button>
        </div>

        <div className="py-7 max-w-3xl text-[14.5px] text-[#cbd5e1] leading-[1.85] space-y-4">
          {activeTab === 'description' ? (
            <>
              {(product.description || product.shortDescription).split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              {(product.issuanceInfo || product.originInfo) && (
                <div className="pt-3 border-t border-white/10 text-[13.5px] space-y-1 text-[#cbd5e1]">
                  {product.issuanceInfo && (
                    <p>
                      <strong className="text-white">Specification / Series:</strong> {product.issuanceInfo}
                    </p>
                  )}
                  {product.originInfo && (
                    <p>
                      <strong className="text-white">Origin:</strong> {product.originInfo}
                    </p>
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
          <div className="max-w-[1240px] mx-auto px-6 py-3 flex items-center justify-between gap-4">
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
            <button
              type="button"
              onClick={() => handleAddToCart(false)}
              className="px-7 py-2.5 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider shrink-0 cursor-pointer"
            >
              Add to Cart
            </button>
          </div>
        </div>
      )}

      {/* Ask a Question Modal */}
      {askOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
