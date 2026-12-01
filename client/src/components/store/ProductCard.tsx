import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import type { Product } from '../../types';
import { useStore } from '../../context/StoreContext';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, setQuickViewProduct, store } = useStore();
  const navigate = useNavigate();
  const currency = store?.currencySymbol || '$';
  const coverImage = product.images[0] || '/images/hero-transmission.jpg';

  const defaultVariant = product.variants[0];
  const minPrice =
    product.minPrice ??
    (product.variants.length
      ? Math.min(...product.variants.map((v) => Number(v.price)))
      : Number(product.basePrice));
  const hasMultiple = product.variants.length > 1;
  const compareAt =
    !hasMultiple && defaultVariant?.compareAtPrice
      ? defaultVariant.compareAtPrice
      : product.compareAtPrice;
  const isOnSale = compareAt != null && compareAt > minPrice;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const v = product.variants[0];
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      variantId: v?.id || '',
      variantName: v?.name || 'Standard',
      unitPrice: v ? Number(v.price) : Number(product.basePrice),
      quantity: 1,
      image: coverImage,
    });
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  return (
    <div className="sb-pcard group bg-[#12161e] border border-white/10 rounded-[10px] overflow-hidden flex flex-col">
      <Link to={`/product/${product.slug}`} className="block relative p-2.5 pb-0">
        <div className="relative aspect-square bg-[#181d27] rounded-[8px] overflow-hidden border border-white/5">
          <img
            src={coverImage}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Sale badge */}
          {isOnSale && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[4px] bg-[#f5b800] text-[#0b0d10] font-mono-tech text-[10px] font-bold uppercase tracking-wider">
              SALE
            </span>
          )}

          {/* Desktop Quick View circular icon */}
          <button
            type="button"
            onClick={handleQuickView}
            title="Quick view"
            aria-label="Quick view"
            className="sb-quick-view hidden md:flex items-center justify-center absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#0b0d10]/85 text-white border border-white/15 shadow-sm hover:bg-[#f5b800] hover:text-[#0b0d10] hover:border-[#f5b800] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          {/* Desktop Quick Add slide-up bar */}
          <button
            type="button"
            onClick={handleQuickAdd}
            className="sb-quick-add hidden md:block absolute inset-x-0 bottom-0 bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[11.5px] font-bold uppercase tracking-[0.1em] py-2.5 text-center cursor-pointer"
          >
            Quick Add +
          </button>
        </div>
      </Link>

      <Link
        to={`/product/${product.slug}`}
        className="px-3.5 pt-3 pb-4 text-center flex-1 flex flex-col justify-between"
      >
        <h3 className="text-[13px] md:text-[13.5px] font-medium leading-[1.4] text-[#eef2f6] line-clamp-2 min-h-[38px] group-hover:text-[#f5b800] transition-colors">
          {product.title}
        </h3>
        {product.tags && product.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1">
            {product.tags.slice(0, 3).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  navigate(`/shop?tags=${encodeURIComponent(tag)}`);
                }}
                className="px-1.5 py-0.5 rounded bg-white/6 hover:bg-[#f5b800] hover:text-[#0b0d10] border border-white/10 text-[10px] text-[#cbd5e1] transition-colors cursor-pointer"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
        <div className="mt-2.5 font-mono-tech text-[14px] font-semibold flex items-center justify-center gap-2 flex-wrap">
          {hasMultiple ? (
            <>
              <span className="text-[11px] font-normal uppercase tracking-wider text-[#8a94a6]">
                From
              </span>
              <span className="text-[#f5b800]">
                {currency}
                {minPrice.toFixed(2)}
              </span>
            </>
          ) : isOnSale ? (
            <>
              <del className="text-[12px] font-normal text-[#6b7280]">
                {currency}
                {Number(compareAt).toFixed(2)}
              </del>
              <span className="text-[#f5b800]">
                {currency}
                {minPrice.toFixed(2)}
              </span>
            </>
          ) : (
            <span className="text-white">
              {currency}
              {minPrice.toFixed(2)}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
