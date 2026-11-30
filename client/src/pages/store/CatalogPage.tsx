import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { ProductCard } from '../../components/store/ProductCard';
import type { Product } from '../../types';

export function CatalogPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const sort = searchParams.get('sort') || 'default';
  const bestseller = searchParams.get('bestseller') === 'true';
  const search = searchParams.get('search') || '';

  const currentCategory = slug ? categories.find((c) => c.slug === slug) : null;

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (slug) qs.set('category', slug);
        if (bestseller) qs.set('bestseller', 'true');
        if (search) qs.set('search', search);
        if (sort) qs.set('sort', sort);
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
  }, [slug, bestseller, search, sort]);

  const pageTitle = currentCategory
    ? currentCategory.name
    : bestseller
      ? 'Best Selling Parts'
      : 'All Transmission Parts';

  const handleSortChange = (nextSort: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('sort', nextSort);
    setSearchParams(next);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 md:px-6 pt-8 pb-16">
      {/* Breadcrumb */}
      <div className="font-mono-tech text-[12px] text-[#64748b] mb-4 flex items-center gap-1.5 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#f5b800] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#cbd5e1]">{pageTitle}</span>
      </div>

      {/* Centered Tech Catalog Header */}
      <div className="text-center max-w-2xl mx-auto mb-8">
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          PRECISION CATALOG
        </p>
        <h1 className="font-display text-[36px] md:text-[46px] font-bold uppercase tracking-[0.03em] text-white">
          {pageTitle}
        </h1>
        {currentCategory?.description && (
          <p className="text-[14px] text-[#98a2b3] mt-2 leading-relaxed">
            {currentCategory.description}
          </p>
        )}
      </div>

      {/* Category Pills Row */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-7">
        <Link
          to="/shop"
          className={`px-4 py-1.5 rounded-full font-tech text-[12.5px] font-semibold uppercase tracking-wider border transition-colors ${
            !slug && !bestseller
              ? 'border-[#f5b800] text-[#0b0d10] bg-[#f5b800]'
              : 'border-white/12 text-[#cbd5e1] bg-[#12161e] hover:border-[#f5b800] hover:text-white'
          }`}
        >
          All Parts
        </Link>
        <Link
          to="/shop?bestseller=true"
          className={`px-4 py-1.5 rounded-full font-tech text-[12.5px] font-semibold uppercase tracking-wider border transition-colors ${
            !slug && bestseller
              ? 'border-[#f5b800] text-[#0b0d10] bg-[#f5b800]'
              : 'border-white/12 text-[#cbd5e1] bg-[#12161e] hover:border-[#f5b800] hover:text-white'
          }`}
        >
          Best Sellers
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/collections/${cat.slug}`}
            className={`px-4 py-1.5 rounded-full font-tech text-[12.5px] font-semibold uppercase tracking-wider border transition-colors ${
              slug === cat.slug
                ? 'border-[#f5b800] text-[#0b0d10] bg-[#f5b800]'
                : 'border-white/12 text-[#cbd5e1] bg-[#12161e] hover:border-[#f5b800] hover:text-white'
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {/* Horizontal Utility Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-3.5 border-y border-white/10 mb-7">
        <p className="font-mono-tech text-[12.5px] text-[#98a2b3]">
          {loading ? 'Loading inventory...' : `Showing ${total} precision items`}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="catalog-sort" className="text-[13px] text-[#98a2b3]">
            Sort by:
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => handleSortChange(e.target.value)}
            className="border border-white/15 rounded-[6px] px-3 py-1.5 text-[13px] text-white bg-[#12161e] outline-none focus:border-[#f5b800]"
          >
            <option value="default">Default sorting</option>
            <option value="popularity">Sort by popularity</option>
            <option value="latest">Sort by latest</option>
            <option value="price_asc">Sort by price: low to high</option>
            <option value="price_desc">Sort by price: high to low</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="aspect-[3/4] bg-[#12161e] border border-white/10 rounded-[10px]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-white/15 bg-[#12161e]/50 rounded-[12px]">
          <p className="text-[15px] text-[#98a2b3]">No parts found in this category yet.</p>
          <Link
            to="/shop"
            className="inline-block mt-4 px-7 py-2.5 rounded-full bg-[#f5b800] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider"
          >
            Browse All Parts
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 md:gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
