import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  Package,
  Store,
  ArrowUp,
  Settings2,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { BrandLogo, PaymentBadges } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CartDrawer } from './CartDrawer';
import { SearchModal } from './SearchModal';
import { QuickViewModal } from './QuickViewModal';
import {
  FloatingWhatsAppButton,
  WhatsAppIcon,
  buildWhatsAppUrl,
  DEFAULT_WHATSAPP_DISPLAY,
} from './WhatsAppButton';

export function StoreLayout() {
  const { store, categories, cartCount, setCartOpen, setSearchOpen, toast, showToast } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [announceIdx, setAnnounceIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const [headerQuery, setHeaderQuery] = useState(searchParams.get('search') || '');
  const [headerCategory, setHeaderCategory] = useState('');

  useEffect(() => {
    setHeaderQuery(searchParams.get('search') || '');
  }, [searchParams]);

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    const basePath = headerCategory ? `/collections/${headerCategory}` : '/shop';
    const qs = new URLSearchParams();
    if (q) qs.set('search', q);
    navigate(qs.toString() ? `${basePath}?${qs.toString()}` : basePath);
  };

  const announcements = store?.announcements?.length
    ? store.announcements
    : ['OEM-Grade Transmission & Drivetrain Parts • Fast Worldwide Shipping'];

  const navItems = (
    store?.navItems?.length
      ? store.navItems
      : [
          { id: 'nav-home', label: 'Home', url: '/', type: 'link' as const, visible: true },
          { id: 'nav-cats', label: 'Parts Catalog', url: '/shop', type: 'categories_dropdown' as const, visible: true },
          { id: 'nav-best', label: 'Best Sellers', url: '/shop?bestseller=true', type: 'link' as const, visible: true },
          { id: 'nav-blog', label: 'Tech Guide', url: '/blog', type: 'link' as const, visible: true },
          { id: 'nav-about', label: 'About Us', url: '/page/about', type: 'page' as const, visible: true },
          { id: 'nav-contact', label: 'Contact Us', url: '/contact', type: 'link' as const, visible: true },
        ]
  ).filter((item) => item.visible !== false);

  const isExternalUrl = (url: string) => /^https?:\/\//i.test(url);

  const socialLinks = [
    { label: 'FB', href: store?.social?.facebook || '' },
    { label: 'X', href: store?.social?.twitter || '' },
    { label: 'IG', href: store?.social?.instagram || '' },
    { label: 'TH', href: store?.social?.threads || '' },
  ].filter((s) => s.href.trim() !== '');

  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (announcements.length <= 1) return;
    const t = setInterval(() => {
      setAnnounceIdx((i) => (i + 1) % announcements.length);
    }, 5000);
    return () => clearInterval(t);
  }, [announcements.length]);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      setNewsletterEmail('');
      showToast(res.message);
    } catch (err: any) {
      showToast(err.message || 'Subscription failed');
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0d10] text-[#f3f5f8] pb-16 md:pb-0">
      {/* Top Industrial Telemetry Bar */}
      <div className="bg-[#12161e] text-[#cbd5e1] border-b border-white/8 font-tech">
        <div className="max-w-[1400px] mx-auto px-4 h-9 flex items-center justify-center gap-4 text-[12px] md:text-[13px] font-medium tracking-[0.04em]">
          <button
            type="button"
            onClick={() =>
              setAnnounceIdx((i) => (i - 1 + announcements.length) % announcements.length)
            }
            className="text-white/50 hover:text-[#f5b800] transition-colors cursor-pointer"
            aria-label="Previous announcement"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="inline-flex items-center gap-2 text-center truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-[#f5b800] shrink-0" />
            <span className="truncate">{announcements[announceIdx % announcements.length]}</span>
          </span>
          <button
            type="button"
            onClick={() => setAnnounceIdx((i) => (i + 1) % announcements.length)}
            className="text-white/50 hover:text-[#f5b800] transition-colors cursor-pointer"
            aria-label="Next announcement"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Sticky Header (Dark Precision Carbon + eBay-style Search Bar) */}
      <header className="sticky top-0 z-40 bg-[#0b0d10]/95 backdrop-blur-md border-b border-white/10">
        {/* Top Row: Logo + Prominent Global Fuzzy Search Bar + Utility Icons */}
        <div className="max-w-[1360px] mx-auto px-4 md:px-6 h-[68px] flex items-center justify-between gap-3 md:gap-5">
          {/* Left: Mobile menu button + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 flex items-center justify-center text-white hover:text-[#f5b800]"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link to="/" className="shrink-0">
              <BrandLogo name={store?.name} logoUrl={store?.logoUrl} dark compact />
            </Link>
          </div>

          {/* Center: Prominent eBay-style Fuzzy Search Bar (Desktop/Tablet) */}
          <form
            onSubmit={handleHeaderSearch}
            className="hidden sm:flex flex-1 max-w-[760px] items-center gap-2"
          >
            <div className="flex flex-1 items-center bg-[#12161e] border border-white/18 focus-within:border-[#f5b800] rounded-full overflow-hidden h-[42px] pl-4 pr-1 transition-colors">
              <Search className="w-4 h-4 text-[#98a2b3] shrink-0 mr-2.5" />
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search parts, OEM codes, models (e.g. JF011E, 6HP21, solenoid)..."
                className="flex-1 min-w-0 bg-transparent text-[13.5px] text-white placeholder:text-[#64748b] outline-none"
              />
              {headerQuery && (
                <button
                  type="button"
                  onClick={() => setHeaderQuery('')}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#98a2b3] hover:text-white mr-1 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="hidden md:flex items-center border-l border-white/12 pl-2.5 pr-1 h-6">
                <select
                  value={headerCategory}
                  onChange={(e) => setHeaderCategory(e.target.value)}
                  aria-label="Category"
                  className="bg-[#12161e] text-[#cbd5e1] text-[12.5px] outline-none cursor-pointer pr-1 max-w-[140px]"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="h-[42px] px-6 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Right: Utility Icons (No top WhatsApp) */}
          <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="sm:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] hover:bg-white/8 transition-colors cursor-pointer"
              aria-label="Search"
              title="Search Parts"
            >
              <Search className="w-[19px] h-[19px]" />
            </button>

            <Link
              to="/track-order"
              className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] hover:bg-white/8 transition-colors"
              aria-label="Track Order"
              title="Track Order"
            >
              <Package className="w-[19px] h-[19px]" />
            </Link>

            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 hover:border-[#f5b800] text-[11.5px] font-tech font-semibold uppercase tracking-wider text-[#e2e8f0] hover:text-[#f5b800] bg-white/5 transition-colors"
              title="Open Store Admin Panel"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] hover:bg-white/8 transition-colors cursor-pointer"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-[20px] h-[20px]" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f5b800] text-[#0b0d10] font-mono-tech text-[10.5px] font-bold flex items-center justify-center leading-none">
                  {cartCount}
                </span>
              )}
            </button>

            <LanguageSwitcher />
          </div>
        </div>

        {/* Secondary Compact Nav Bar (Desktop) */}
        <div className="hidden lg:block border-t border-white/8 bg-[#0e1117]">
          <nav className="max-w-[1360px] mx-auto px-6 h-[42px] flex items-center justify-center gap-8 font-tech text-[13px] font-semibold tracking-[0.07em] uppercase text-[#cbd5e1]">
            {navItems.map((item) => {
              if (item.type === 'categories_dropdown') {
                return (
                  <div
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => setDropdownOpen(true)}
                    onMouseLeave={() => setDropdownOpen(false)}
                  >
                    <Link
                      to={item.url || '/shop'}
                      className="inline-flex items-center gap-1 hover:text-white transition-colors py-2 border-b-2 border-transparent hover:border-[#f5b800]"
                    >
                      {item.label}
                      <ChevronDown className="w-3.5 h-3.5 text-[#f5b800]" />
                    </Link>
                    {dropdownOpen && (
                      <div className="absolute left-0 top-full pt-1 w-64 z-50">
                        <div className="bg-[#12161e] border border-white/12 rounded-[10px] shadow-2xl py-2 normal-case tracking-normal">
                          <Link
                            to="/shop"
                            className="block px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-white/5 hover:text-[#f5b800]"
                          >
                            All Parts &amp; Assemblies
                          </Link>
                          <div className="my-1 border-t border-white/10" />
                          {categories.map((cat) => (
                            <Link
                              key={cat.id}
                              to={`/collections/${cat.slug}`}
                              className="flex items-center justify-between px-4 py-2 text-[13.5px] text-[#cbd5e1] hover:bg-white/5 hover:text-[#f5b800]"
                            >
                              <span>{cat.name}</span>
                              <span className="font-mono-tech text-[11px] text-[#64748b]">
                                {cat.productCount}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              if (isExternalUrl(item.url)) {
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors py-2 border-b-2 border-transparent hover:border-[#f5b800]"
                  >
                    {item.label}
                  </a>
                );
              }

              const active =
                item.url === '/'
                  ? location.pathname === '/'
                  : location.pathname === item.url ||
                    (item.url === '/page/about' && location.pathname === '/about');

              return (
                <Link
                  key={item.id}
                  to={item.url || '/'}
                  className={`transition-colors py-2 border-b-2 ${
                    active
                      ? 'text-white border-[#f5b800]'
                      : 'border-transparent hover:text-white hover:border-white/40'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Slide-In Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-[300px] max-w-[85vw] bg-[#11151d] border-r border-white/10 h-full flex flex-col shadow-2xl text-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <BrandLogo name={store?.name} logoUrl={store?.logoUrl} dark compact />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-1 text-[14.5px] font-medium">
              {navItems.map((item) => (
                <React.Fragment key={item.id}>
                  {isExternalUrl(item.url) ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block py-2.5 border-b border-white/8 text-[#e2e8f0] hover:text-[#f5b800]"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      to={item.url || '/'}
                      className="block py-2.5 border-b border-white/8 text-[#e2e8f0] hover:text-[#f5b800]"
                    >
                      {item.label}
                    </Link>
                  )}
                  {item.type === 'categories_dropdown' && (
                    <div className="pl-3 py-1 space-y-1 text-[13.5px] font-normal text-[#94a3b8]">
                      {categories.map((c) => (
                        <Link
                          key={c.id}
                          to={`/collections/${c.slug}`}
                          className="block py-1.5 hover:text-[#f5b800]"
                        >
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </React.Fragment>
              ))}
              <Link to="/contact" className="block py-2.5 border-b border-white/8 text-[#e2e8f0]">
                Contact Us
              </Link>
              <Link to="/track-order" className="block py-2.5 border-b border-white/8 text-[#e2e8f0]">
                Track Order
              </Link>
              <Link to="/admin" className="block py-2.5 text-[#f5b800] font-semibold">
                Admin Dashboard →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Precision Dark Carbon Footer */}
      <footer className="bg-[#07090c] text-[#98a2b3] border-t border-white/10 mt-20">
        <div className="max-w-[1280px] mx-auto px-5 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: Brand & Contact */}
          <div>
            <BrandLogo name={store?.name} logoUrl={store?.logoUrl} dark compact />
            <p className="text-[13px] leading-relaxed text-[#94a3b8] mt-4">
              {store?.address || 'Precision Drivetrain & Transmission Parts Distribution Center'}
            </p>
            <p className="text-[13px] text-white mt-2 font-medium">
              {store?.email || 'support@autotranspro.com'}
            </p>
            {store?.phone && (
              <p className="font-mono-tech text-[12.5px] text-[#f5b800] mt-1">{store.phone}</p>
            )}
            <a
              href={buildWhatsAppUrl('Hi AutoTransPro, I would like to inquire about your auto parts.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-3 px-3.5 py-1.5 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366] hover:text-white text-[12.5px] font-semibold transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span className="font-mono-tech">{DEFAULT_WHATSAPP_DISPLAY}</span>
            </a>
            {socialLinks.length > 0 && (
              <div className="flex items-center gap-2.5 mt-5">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-full border border-white/15 hover:border-[#f5b800] hover:text-[#f5b800] flex items-center justify-center text-[11px] font-semibold transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Column 2: Categories */}
          <div>
            <h4 className="font-tech text-white text-[13.5px] font-bold uppercase tracking-[0.12em] mb-4">
              Product Lines
            </h4>
            <ul className="space-y-2 text-[13px]">
              {categories.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/collections/${c.slug}`}
                    className="hover:text-[#f5b800] transition-colors"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Useful Links */}
          <div>
            <h4 className="font-tech text-white text-[13.5px] font-bold uppercase tracking-[0.12em] mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/" className="hover:text-[#f5b800] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#f5b800] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#f5b800] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-[#f5b800] transition-colors">
                  Technical Guides
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#f5b800] transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-[#f5b800] transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/policies" className="hover:text-[#f5b800] transition-colors">
                  Shipping &amp; Warranty Policy
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-[#f5b800] hover:text-white transition-colors">
                  Merchant Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter & Payments */}
          <div>
            <h4 className="font-tech text-white text-[13.5px] font-bold uppercase tracking-[0.12em] mb-4">
              Technical Bulletins &amp; Deals
            </h4>
            <p className="text-[13px] text-[#94a3b8] leading-relaxed">
              Receive stock alerts on OEM transmission rebuild kits, valve bodies, solenoids, and
              wholesale pricing tiers.
            </p>
            <form onSubmit={handleNewsletter} className="mt-4 flex gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter email address"
                className="flex-1 min-w-0 bg-[#12161e] border border-white/15 focus:border-[#f5b800] text-white placeholder:text-[#64748b] px-3.5 py-2.5 rounded-[6px] text-[13px] outline-none"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="px-4 py-2.5 rounded-[6px] bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[12.5px] font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
              >
                {submittingNews ? '...' : 'Join'}
              </button>
            </form>
            <div className="mt-5">
              <p className="text-[11px] uppercase tracking-wider text-[#64748b] mb-2">
                Guaranteed Safe Checkout
              </p>
              <PaymentBadges />
            </div>
          </div>
        </div>

        <div className="border-t border-white/8">
          <div className="max-w-[1280px] mx-auto px-5 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#64748b]">
            <span>{store?.footerCopyright || '© 2026 AUTOTRANSPRO. ALL RIGHTS RESERVED.'}</span>
            <span>Secured by PayPal Checkout &amp; SSL Encryption</span>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#11151d]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 h-15">
        <Link
          to="/shop"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#cbd5e1] hover:text-[#f5b800]"
        >
          <Store className="w-5 h-5" />
          <span>Catalog</span>
        </Link>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#cbd5e1] hover:text-[#f5b800]"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#f5b800] text-[#0b0d10] text-[9.5px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
        <Link
          to="/track-order"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#cbd5e1] hover:text-[#f5b800]"
        >
          <Package className="w-5 h-5" />
          <span>Orders</span>
        </Link>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#cbd5e1] hover:text-[#f5b800]"
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>
      </nav>

      {/* Back to top button */}
      {showBackTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="hidden md:flex fixed bottom-6 right-6 z-30 w-11 h-11 rounded-full bg-[#141923] text-white border border-white/15 shadow-[0_4px_20px_rgba(0,0,0,0.45)] hover:bg-[#f5b800] hover:text-[#0b0d10] hover:border-[#f5b800] items-center justify-center transition-colors cursor-pointer"
          aria-label="Back to top"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* Global Toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#f5b800] text-[#0b0d10] text-[13px] font-semibold px-5 py-2.5 rounded-full shadow-2xl">
          {toast}
        </div>
      )}

      {/* Floating WhatsApp Direct Chat */}
      <FloatingWhatsAppButton />

      {/* Modals & Drawers */}
      <CartDrawer />
      <SearchModal />
      <QuickViewModal />
    </div>
  );
}
