import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import type { Product } from '../../types';

export function SearchModal() {
  const { searchOpen, setSearchOpen, store } = useStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  useEffect(() => {
    if (!searchOpen) return;
    const handle = setTimeout(async () => {
      setLoading(true);
      try {
        const params = query.trim()
          ? `?search=${encodeURIComponent(query.trim())}&limit=8`
          : `?bestseller=true&limit=6`;
        const data = await apiRequest<{ items: Product[] }>(`/api/products${params}`);
        setResults(data.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(handle);
  }, [query, searchOpen]);

  if (!searchOpen) return null;
  const currency = store?.currencySymbol || '$';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={() => setSearchOpen(false)}
      />
      <div className="relative z-10 w-full max-w-2xl bg-[#12161e] border border-white/12 text-white rounded-[14px] shadow-2xl overflow-hidden">
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
          <Search className="w-5 h-5 text-[#f5b800]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transmission parts, valve bodies, solenoids, OEM numbers..."
            className="flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-[#64748b]"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-full bg-[#f5b800] text-[#0b0d10] font-tech text-[12px] font-bold uppercase tracking-wider cursor-pointer"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="w-8 h-8 rounded-full hover:bg-white/10 text-[#cbd5e1] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        <div className="p-5 max-h-[65vh] overflow-y-auto">
          <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[#98a2b3] mb-3">
            {query.trim() ? `Results for "${query}"` : 'Popular Parts'}
          </p>
          {loading ? (
            <p className="text-[13px] text-[#98a2b3] py-8 text-center">Searching catalog...</p>
          ) : results.length === 0 ? (
            <p className="text-[13px] text-[#98a2b3] py-8 text-center">
              No matching parts found. Try another keyword or OEM code.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {results.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-3 p-2.5 rounded-[10px] bg-[#181d27] border border-white/10 hover:border-[#f5b800] transition-colors"
                >
                  <img
                    src={p.images[0] || '/images/hero-transmission.jpg'}
                    alt={p.title}
                    className="w-14 h-14 rounded-[6px] bg-[#0b0d10] object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-white truncate">{p.title}</p>
                    <p className="font-mono-tech text-[12px] text-[#f5b800] font-semibold mt-0.5">
                      {p.variants.length > 1 ? 'From ' : ''}
                      {currency}
                      {(p.minPrice ?? p.basePrice).toFixed(2)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
