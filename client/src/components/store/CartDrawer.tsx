import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, ShoppingBag, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    store,
  } = useStore();
  const navigate = useNavigate();

  if (!cartOpen) return null;

  const currency = store?.currencySymbol || '$';
  const threshold = Number(store?.freeShippingThreshold ?? 49.99);
  const remaining = Math.max(0, threshold - cartSubtotal);
  const progress = Math.min(100, (cartSubtotal / threshold) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
        onClick={() => setCartOpen(false)}
      />

      {/* Drawer panel */}
      <aside className="relative z-10 w-full max-w-[420px] bg-[#11151d] border-l border-white/10 text-white h-full flex flex-col shadow-[-8px_0_36px_rgba(0,0,0,0.6)]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <h2 className="font-tech text-[17px] font-bold uppercase tracking-wider text-white">
              Your Cart
            </h2>
            <span className="font-mono-tech text-xs font-bold px-2 py-0.5 rounded-full bg-[#f5b800] text-[#0b0d10]">
              {cartCount}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 text-[#cbd5e1] cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping meter */}
        <div className="px-5 py-3 bg-[#161b25] border-b border-white/10">
          <div className="flex items-center gap-2 text-[12.5px] text-[#cbd5e1] mb-1.5">
            <Truck className="w-4 h-4 text-[#f5b800] shrink-0" />
            {remaining > 0 ? (
              <span>
                Add{' '}
                <strong className="font-mono-tech text-[#f5b800]">
                  {currency}
                  {remaining.toFixed(2)}
                </strong>{' '}
                more for <strong className="text-white">Free Shipping</strong>
              </span>
            ) : (
              <span className="text-emerald-400 font-medium">
                You unlocked Free Priority Shipping!
              </span>
            )}
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                backgroundColor: remaining === 0 ? '#10b981' : '#f5b800',
              }}
            />
          </div>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-white/10">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-3 text-[#f5b800]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-tech text-[16px] font-semibold text-white">Your cart is empty</p>
              <p className="text-[13px] text-[#98a2b3] mt-1 max-w-[240px]">
                Browse OEM-grade transmission assemblies, valve bodies, and rebuild kits.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-5 px-6 py-2.5 bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-xs font-bold uppercase tracking-wider rounded-full transition-colors cursor-pointer"
              >
                Explore Catalog
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.key} className="py-4 first:pt-1 flex gap-3.5">
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setCartOpen(false)}
                  className="w-20 h-20 rounded-[8px] bg-[#181d27] border border-white/10 overflow-hidden shrink-0"
                >
                  <img
                    src={item.image || '/images/hero-transmission.jpg'}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="text-[13.5px] font-medium text-white hover:text-[#f5b800] line-clamp-2 leading-snug"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      className="w-6 h-6 rounded-full border border-white/15 flex items-center justify-center text-[#98a2b3] hover:text-[#f5b800] hover:border-[#f5b800] shrink-0 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[12px] text-[#98a2b3] mt-0.5">{item.variantName}</p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center bg-[#181d27] border border-white/10 rounded-full px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, item.quantity - 1)}
                        className="w-6 h-6 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center font-mono-tech text-[12.5px] font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, item.quantity + 1)}
                        className="w-6 h-6 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono-tech text-[14px] font-semibold text-[#f5b800]">
                      {currency}
                      {(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="border-t border-white/10 p-5 bg-[#0d1016] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-[#98a2b3]">Subtotal</span>
              <span className="font-mono-tech text-[18px] font-bold text-white">
                {currency}
                {cartSubtotal.toFixed(2)}
              </span>
            </div>
            <p className="text-[11.5px] text-[#64748b]">
              Taxes, promo codes, and shipping calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="py-2.5 px-4 rounded-full border border-white/25 text-white hover:border-[#f5b800] hover:text-[#f5b800] font-tech text-[12.5px] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-2.5 px-4 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[12.5px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
