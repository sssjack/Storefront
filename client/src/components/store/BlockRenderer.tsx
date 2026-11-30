import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Award,
  Wrench,
  Handshake,
  Cpu,
} from 'lucide-react';
import type { PageBlock, Category, Product, Article, HeroSlide } from '../../types';
import { ProductCard } from './ProductCard';

interface BlockRendererProps {
  blocks: PageBlock[];
  categories: Category[];
  products: Product[];
  articles: Article[];
}

const LEGACY_HERO_PREFIX = '/uploads/seed/hero-';

function resolveHeroImage(imageUrl?: string): string {
  if (!imageUrl || imageUrl.startsWith(LEGACY_HERO_PREFIX)) {
    return '/images/hero-transmission.jpg';
  }
  return imageUrl;
}

export function BlockRenderer({ blocks, categories, products, articles }: BlockRendererProps) {
  return (
    <div className="space-y-16 md:space-y-24">
      {blocks
        .filter((b) => b.visible !== false)
        .map((block) => {
          switch (block.type) {
            case 'hero_slider':
              return <HeroSliderBlock key={block.id} props={block.props} />;
            case 'category_grid':
              return <CategoryGridBlock key={block.id} props={block.props} categories={categories} />;
            case 'product_showcase':
              return (
                <ProductShowcaseBlock
                  key={block.id}
                  props={block.props}
                  categories={categories}
                  products={products}
                />
              );
            case 'promo_banner':
              return <PromoBannerBlock key={block.id} props={block.props} />;
            case 'editorial_grid':
              return <EditorialGridBlock key={block.id} props={block.props} articles={articles} />;
            case 'brand_story':
              return <BrandStoryBlock key={block.id} props={block.props} />;
            case 'trust_badges':
              return <TrustBadgesBlock key={block.id} props={block.props} />;
            default:
              return null;
          }
        })}
    </div>
  );
}

/* 1. Full-Bleed Precision Transmission Tech Hero + Golden-Amber 3-Icon Feature Bar */
function HeroSliderBlock({ props }: { props: Record<string, any> }) {
  const slides: HeroSlide[] =
    Array.isArray(props.slides) && props.slides.length
      ? props.slides
      : [
          {
            id: 'default-1',
            tabLabel: 'Transmission Assemblies',
            title: 'WELCOME TO AUTOTRANSPRO',
            subtitle:
              'Precision CNC-machined automatic transmission assemblies, valve bodies, solenoids, and OEM-grade rebuild kits engineered for peak torque.',
            ctaText: 'EXPLORE PARTS CATALOG',
            ctaLink: '/shop',
            imageUrl: '/images/hero-transmission.jpg',
          },
        ];

  const [activeIdx, setActiveIdx] = useState(0);
  const autoplayMs = Number(props.autoplayMs || 6500);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((i) => (i + 1) % slides.length);
    }, autoplayMs);
    return () => clearInterval(timer);
  }, [slides.length, autoplayMs]);

  const current = slides[activeIdx % slides.length];

  return (
    <section className="w-full">
      {/* Full-bleed mechanical tech hero stage */}
      <div className="relative w-full min-h-[520px] sm:min-h-[580px] md:min-h-[640px] flex flex-col justify-center overflow-hidden bg-[#07090c]">
        {/* Background photography layer */}
        {slides.map((s, idx) => (
          <img
            key={s.id || idx}
            src={resolveHeroImage(s.imageUrl)}
            alt={s.title}
            loading={idx === 0 ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={idx === 0 ? 'high' : 'low'}
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ${
              idx === activeIdx
                ? 'opacity-80 scale-100'
                : 'opacity-0 scale-105 pointer-events-none'
            }`}
          />
        ))}

        {/* Blueprint CNC micro-grid + dramatic dark vignette for crisp text contrast */}
        <div className="absolute inset-0 atp-tech-grid opacity-50 pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 75% 65% at 50% 45%, rgba(11,13,16,0.38) 0%, rgba(11,13,16,0.78) 70%, rgba(11,13,16,0.95) 100%)',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#161920] via-[#161920]/45 to-transparent pointer-events-none" />

        {/* Subtle Mechanical HUD Corner Telemetry (Desktop) */}
        <div className="hidden md:flex items-center justify-between absolute top-7 inset-x-8 z-10 pointer-events-none font-mono-tech text-[11px] uppercase tracking-[0.18em] text-white/45">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#f5b800] shadow-[0_0_10px_#f5b800]" />
            <span>DRIVETRAIN // CNC GEARBOX SERIES</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[#38bdf8]/75">OEM TOLERANCE ±0.002MM</span>
            <span>DYNO TESTED</span>
          </div>
        </div>

        {/* Subtle corner registration brackets */}
        <div className="hidden lg:block absolute top-16 left-8 w-5 h-5 border-t border-l border-[#f5b800]/40 pointer-events-none" />
        <div className="hidden lg:block absolute top-16 right-8 w-5 h-5 border-t border-r border-[#f5b800]/40 pointer-events-none" />
        <div className="hidden lg:block absolute bottom-20 left-8 w-5 h-5 border-b border-l border-white/20 pointer-events-none" />
        <div className="hidden lg:block absolute bottom-20 right-8 w-5 h-5 border-b border-r border-white/20 pointer-events-none" />

        {/* Centered Hero Content (directly inspired by reference layout) */}
        <div className="relative z-10 max-w-[960px] mx-auto px-5 py-16 md:py-20 text-center flex flex-col items-center">
          <p className="font-tech text-[13px] md:text-[15px] font-medium uppercase tracking-[0.22em] text-[#e2e8f0] mb-4 inline-flex items-center gap-2.5">
            <span className="w-6 h-[1px] bg-[#f5b800]" />
            <span>{props.kicker || 'YOUR FULL-SERVICE TRANSMISSION PARTS PARTNER'}</span>
            <span className="w-6 h-[1px] bg-[#f5b800]" />
          </p>

          <h1 className="font-display text-[44px] sm:text-[60px] md:text-[76px] font-extrabold uppercase tracking-[0.02em] leading-[1.0] text-white drop-shadow-[0_8px_32px_rgba(0,0,0,0.75)]">
            {current.title}
          </h1>

          {current.subtitle && (
            <p className="text-[14.5px] md:text-[16.5px] text-[#cbd5e1] mt-5 max-w-2xl leading-relaxed">
              {current.subtitle}
            </p>
          )}

          {/* Signature High-Contrast Pill CTA Button */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={current.ctaLink || '/shop'}
              className="inline-flex items-center gap-2.5 rounded-full bg-white hover:bg-[#f5b800] text-[#0b0d10] font-tech text-[13.5px] md:text-[14.5px] font-bold uppercase tracking-[0.12em] px-9 py-4 shadow-[0_10px_35px_rgba(0,0,0,0.5)] transition-all duration-200 hover:-translate-y-0.5"
            >
              <span>{current.ctaText || 'Explore Catalog'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0b0d10]/55 hover:border-[#f5b800] hover:text-[#f5b800] text-white font-tech text-[13px] font-semibold uppercase tracking-[0.12em] px-7 py-4 backdrop-blur-xs transition-all"
            >
              <span>Request Technical Quote</span>
            </Link>
          </div>
        </div>

        {/* Slide Switcher Bar (when multiple slides exist) */}
        {slides.length > 1 && (
          <div className="relative z-10 max-w-[1100px] w-full mx-auto px-5 pb-7 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-5 w-full sm:w-auto justify-center">
              {slides.map((s, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className="text-left group cursor-pointer min-w-[96px] sm:min-w-[130px]"
                  >
                    <span
                      className={`block font-tech text-[11.5px] uppercase tracking-[0.1em] pb-1.5 transition-colors truncate ${
                        isActive ? 'text-[#f5b800] font-semibold' : 'text-white/55 group-hover:text-white'
                      }`}
                    >
                      0{idx + 1}. {s.tabLabel || s.title}
                    </span>
                    <div className="h-[2px] w-full bg-white/15 overflow-hidden rounded-full">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isActive ? 'w-full bg-[#f5b800]' : 'w-0 bg-white'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveIdx((i) => (i - 1 + slides.length) % slides.length)}
                className="w-9 h-9 rounded-full border border-white/20 bg-[#0b0d10]/60 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous slide"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIdx((i) => (i + 1) % slides.length)}
                className="w-9 h-9 rounded-full border border-white/20 bg-[#0b0d10]/60 hover:border-[#f5b800] hover:text-[#f5b800] text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Next slide"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Reference-Inspired Dark Charcoal 3-Icon Golden-Amber Feature Strip */}
      <div className="bg-[#161920] border-y border-white/10">
        <div className="max-w-[1240px] mx-auto px-5 py-8 md:py-10 grid grid-cols-1 md:grid-cols-3 gap-7 md:gap-6">
          <div className="flex flex-col items-center text-center group">
            <div className="w-14 h-14 rounded-2xl bg-[#f5b800]/10 border border-[#f5b800]/25 flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
              <Wrench className="w-7 h-7 text-[#f5b800]" strokeWidth={1.9} />
            </div>
            <h3 className="font-tech text-[15px] font-bold uppercase tracking-[0.08em] text-white">
              Precision Engineering
            </h3>
            <p className="text-[13px] text-[#98a2b3] mt-1 max-w-[270px]">
              CNC-machined transmission assemblies, valve bodies &amp; OEM-spec rebuild kits.
            </p>
          </div>

          <div className="flex flex-col items-center text-center group">
            <div className="w-14 h-14 rounded-2xl bg-[#f5b800]/10 border border-[#f5b800]/25 flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
              <Award className="w-7 h-7 text-[#f5b800]" strokeWidth={1.9} />
            </div>
            <h3 className="font-tech text-[15px] font-bold uppercase tracking-[0.08em] text-white">
              Dyno-Verified Quality
            </h3>
            <p className="text-[13px] text-[#98a2b3] mt-1 max-w-[270px]">
              Rigorous hydraulic pressure testing &amp; micron-level tolerance inspection.
            </p>
          </div>

          <div className="flex flex-col items-center text-center group">
            <div className="w-14 h-14 rounded-2xl bg-[#f5b800]/10 border border-[#f5b800]/25 flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
              <Handshake className="w-7 h-7 text-[#f5b800]" strokeWidth={1.9} />
            </div>
            <h3 className="font-tech text-[15px] font-bold uppercase tracking-[0.08em] text-white">
              Trusted Global Supply
            </h3>
            <p className="text-[13px] text-[#98a2b3] mt-1 max-w-[270px]">
              Dedicated workshop &amp; distributor support with rapid worldwide dispatch.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 2. Shop by Category Grid */
function CategoryGridBlock({
  props,
  categories,
}: {
  props: Record<string, any>;
  categories: Category[];
}) {
  const maxItems = Number(props.maxItems || 8);
  const cols = Number(props.columns || 4);
  const items = categories.slice(0, maxItems);

  const gridClass =
    cols === 3
      ? 'grid-cols-2 md:grid-cols-3'
      : cols === 5
        ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5'
        : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';

  return (
    <section className="max-w-[1260px] mx-auto px-4 md:px-6">
      <div className="text-center mb-10">
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          SYSTEMS &amp; ASSEMBLIES
        </p>
        <h2 className="font-display text-[32px] md:text-[42px] font-bold uppercase tracking-[0.03em] text-white">
          {props.heading || 'Shop by Category'}
        </h2>
        {props.subheading && (
          <p className="text-[14px] text-[#98a2b3] mt-2 max-w-xl mx-auto">{props.subheading}</p>
        )}
      </div>

      <div className={`grid ${gridClass} gap-4 md:gap-6`}>
        {items.map((cat, idx) => (
          <Link
            key={cat.id}
            to={`/collections/${cat.slug}`}
            className="group relative bg-[#12161e] border border-white/10 hover:border-[#f5b800]/60 rounded-[12px] p-3.5 transition-all duration-300 hover:-translate-y-1 flex flex-col"
          >
            <div className="relative w-full aspect-square rounded-[8px] overflow-hidden bg-[#181d27] border border-white/5">
              <img
                src={cat.imageUrl || '/images/hero-transmission.jpg'}
                alt={cat.name}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute top-2.5 left-2.5 font-mono-tech text-[10.5px] font-semibold px-2 py-0.5 rounded bg-[#0b0d10]/80 text-[#f5b800] border border-white/10">
                {String(idx + 1).padStart(2, '0')}
              </span>
            </div>
            <div className="mt-3.5 flex items-center justify-between gap-2 px-1">
              <h3 className="font-tech text-[14.5px] md:text-[15.5px] font-semibold text-white group-hover:text-[#f5b800] transition-colors truncate">
                {cat.name}
              </h3>
              <ArrowUpRight className="w-4 h-4 text-[#64748b] group-hover:text-[#f5b800] shrink-0 transition-colors" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* 3. Interactive Filterable Product Showcase */
function ProductShowcaseBlock({
  props,
  categories,
  products,
}: {
  props: Record<string, any>;
  categories: Category[];
  products: Product[];
}) {
  const [activeFilter, setActiveFilter] = useState<string>(props.defaultFilter || 'bestseller');
  const maxItems = Number(props.maxItems || 10);
  const cols = Number(props.columns || 5);

  const filtered = products
    .filter((p) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'bestseller') return p.isBestseller;
      return p.categorySlug === activeFilter;
    })
    .slice(0, maxItems);

  const gridColsClass =
    cols === 4
      ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
      : cols === 3
        ? 'grid-cols-2 md:grid-cols-3'
        : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

  return (
    <section className="max-w-[1320px] mx-auto px-4 md:px-6">
      <div className="text-center mb-7">
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          PRECISION INVENTORY
        </p>
        <h2 className="font-display text-[32px] md:text-[42px] font-bold uppercase tracking-[0.03em] text-white">
          {props.heading || 'Featured Transmission Parts'}
        </h2>
      </div>

      {/* Pill Filter Row */}
      {props.showFilterPills !== false && (
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {[
            { key: 'all', label: 'All Parts' },
            { key: 'bestseller', label: 'Best Sellers' },
            ...categories.map((c) => ({ key: c.slug, label: c.name })),
          ].map((pill) => {
            const active = activeFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setActiveFilter(pill.key)}
                className={`px-4 py-1.5 rounded-full font-tech text-[12.5px] font-semibold uppercase tracking-wider border transition-all cursor-pointer ${
                  active
                    ? 'border-[#f5b800] text-[#0b0d10] bg-[#f5b800] shadow-[0_0_18px_rgba(245,184,0,0.28)]'
                    : 'border-white/12 text-[#cbd5e1] bg-[#12161e] hover:border-[#f5b800]/60 hover:text-white'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-14 text-[#98a2b3] text-[14px] border border-dashed border-white/15 bg-[#12161e]/60 rounded-[12px]">
          No published products in this filter yet.
        </div>
      ) : (
        <div className={`grid ${gridColsClass} gap-3.5 md:gap-4`}>
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* Centered VIEW ALL CTA */}
      {props.ctaText && (
        <div className="text-center mt-10">
          <Link
            to={props.ctaLink || '/shop'}
            className="inline-flex items-center gap-2 bg-white hover:bg-[#f5b800] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-[0.12em] px-10 py-3.5 rounded-full transition-all hover:-translate-y-0.5 shadow-lg"
          >
            <span>{props.ctaText}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </section>
  );
}

/* 4. Promotional Banner Block (High-Tech Machined Steel) */
function PromoBannerBlock({ props }: { props: Record<string, any> }) {
  return (
    <section className="max-w-[1280px] mx-auto px-4 md:px-6">
      <div className="relative overflow-hidden rounded-[14px] border border-[#f5b800]/30 bg-gradient-to-r from-[#131823] via-[#171d2a] to-[#0f131b] px-7 py-10 md:px-12 md:py-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="absolute inset-0 atp-tech-grid opacity-45 pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          {props.badge && (
            <span className="inline-flex items-center gap-1.5 bg-[#f5b800] text-[#0b0d10] font-mono-tech text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-3.5">
              <Cpu className="w-3.5 h-3.5" />
              {props.badge}
            </span>
          )}
          <h2 className="font-display text-[30px] md:text-[40px] font-bold uppercase leading-tight tracking-wide">
            {props.title || 'Wholesale Pricing for Repair Shops & Fleet Distributors'}
          </h2>
          {props.subtitle && (
            <p className="text-[14.5px] text-[#cbd5e1] mt-2.5 leading-relaxed">{props.subtitle}</p>
          )}
        </div>
        <Link
          to={props.ctaLink || '/shop'}
          className="relative z-10 px-8 py-3.5 rounded-full bg-white text-[#0b0d10] hover:bg-[#f5b800] font-tech text-[13px] font-bold uppercase tracking-[0.1em] transition-colors shrink-0 shadow-lg"
        >
          {props.ctaText || 'Shop Bulk Deals'}
        </Link>
      </div>
    </section>
  );
}

/* 5. Editorial / Technical Guide Grid */
function EditorialGridBlock({
  props,
  articles,
}: {
  props: Record<string, any>;
  articles: Article[];
}) {
  const maxItems = Number(props.maxItems || 3);
  const shown = articles.slice(0, maxItems);
  if (shown.length === 0) return null;

  return (
    <section className="max-w-[1260px] mx-auto px-4 md:px-6">
      <div className="text-center mb-10">
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          ENGINEERING KNOWLEDGEBASE
        </p>
        <h2 className="font-display text-[32px] md:text-[42px] font-bold uppercase tracking-[0.03em] text-white">
          {props.heading || 'Technical Guides & Diagnostics'}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {shown.map((art) => (
          <Link
            key={art.id}
            to={`/blog/${art.slug}`}
            className="group bg-[#12161e] border border-white/10 hover:border-[#f5b800]/50 rounded-[12px] overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1"
          >
            <div className="aspect-[3/2] overflow-hidden bg-[#181d27]">
              <img
                src={resolveHeroImage(art.cover_image)}
                alt={art.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <h3 className="font-tech text-[16.5px] font-semibold text-white group-hover:text-[#f5b800] leading-snug transition-colors">
                {art.title}
              </h3>
              <p className="text-[13.5px] text-[#98a2b3] mt-2 line-clamp-2 leading-relaxed flex-1">
                {art.excerpt}
              </p>
              <span className="inline-flex items-center gap-1 mt-4 font-tech text-[12.5px] font-semibold uppercase tracking-wider text-[#f5b800]">
                {props.ctaText || 'Read guide'}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* 6. Brand Story / Engineering Manifesto Block */
function BrandStoryBlock({ props }: { props: Record<string, any> }) {
  const paragraphs: string[] = Array.isArray(props.paragraphs)
    ? props.paragraphs
    : [String(props.body || '')].filter(Boolean);

  return (
    <section className="max-w-[900px] mx-auto px-5 text-center">
      <div className="bg-[#12161e] border border-white/10 rounded-[16px] px-7 py-10 md:px-14 md:py-12 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#f5b800] to-transparent" />
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          ENGINEERED FOR PERFORMANCE
        </p>
        <h2 className="font-display text-[30px] md:text-[38px] font-bold uppercase tracking-[0.02em] text-white">
          {props.heading || 'Precision Transmission Parts Built for Longevity'}
        </h2>
        <div className="mt-5 space-y-4 text-[14.5px] md:text-[15.5px] text-[#98a2b3] leading-[1.85]">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {props.ctaText && (
          <div className="mt-8">
            <Link
              to={props.ctaLink || '/about'}
              className="inline-flex items-center gap-2 bg-white hover:bg-[#f5b800] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-[0.1em] px-8 py-3 rounded-full transition-colors"
            >
              <span>{props.ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

/* 7. Trust Badges / Value Props Row */
function TrustBadgesBlock({ props }: { props: Record<string, any> }) {
  const items = props.items || [
    { icon: 'truck', title: 'Fast Global Dispatch', desc: 'Express air & sea logistics worldwide' },
    { icon: 'shield', title: 'OEM-Spec Fitment', desc: '100% pressure & tolerance tested' },
    { icon: 'return', title: 'Warranty Protected', desc: 'Hassle-free returns & technical support' },
    { icon: 'award', title: 'ISO 9001 Standards', desc: 'Trusted by workshops & distributors' },
  ];

  const getIcon = (name: string) => {
    if (name === 'truck') return <Truck className="w-6 h-6 text-[#f5b800]" />;
    if (name === 'return') return <RotateCcw className="w-6 h-6 text-[#f5b800]" />;
    if (name === 'award') return <Award className="w-6 h-6 text-[#f5b800]" />;
    return <ShieldCheck className="w-6 h-6 text-[#f5b800]" />;
  };

  return (
    <section className="max-w-[1260px] mx-auto px-4 md:px-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((it: any, idx: number) => (
          <div
            key={idx}
            className="border border-white/10 rounded-[12px] p-5 bg-[#12161e] flex items-start gap-3.5 hover:border-[#f5b800]/40 transition-colors"
          >
            <div className="w-11 h-11 rounded-[10px] bg-[#f5b800]/10 border border-[#f5b800]/25 flex items-center justify-center shrink-0">
              {getIcon(it.icon)}
            </div>
            <div>
              <h3 className="font-tech text-[14.5px] font-semibold text-white">{it.title}</h3>
              <p className="text-[12.5px] text-[#98a2b3] mt-0.5 leading-snug">{it.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
