import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function CartPage() {
  const { cart, cartSubtotal, updateCartQty, removeFromCart, store } = useStore();
  const navigate = useNavigate();
  const currency = store?.currencySymbol || '$';
  const threshold = Number(store?.freeShippingThreshold ?? 49.99);
  const standardFee = Number(store?.standardShippingFee ?? 4.95);
  const estShipping = cartSubtotal >= threshold || cartSubtotal === 0 ? 0 : standardFee;

  if (cart.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center">
        <div className="w-16 h-16 rounded-full bg-[#12161e] border border-white/10 flex items-center justify-center mx-auto text-[#f5b800] mb-4">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-display text-[32px] font-bold uppercase text-white">
          Your Shopping Cart is Empty
        </h1>
        <p className="text-[14px] text-[#98a2b3] mt-2">
          Browse our precision transmission assemblies, valve bodies, and OEM-spec parts.
        </p>
        <Link
          to="/shop"
          className="inline-block mt-6 px-8 py-3 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider transition-colors"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-[34px] font-bold uppercase text-white mb-7">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div className="bg-[#12161e] border border-white/10 rounded-[12px] overflow-hidden divide-y divide-white/10">
          {cart.map((item) => (
            <div key={item.key} className="p-4 sm:p-5 flex gap-4 items-center">
              <Link
                to={`/product/${item.slug}`}
                className="w-20 h-20 rounded-[8px] bg-[#181d27] border border-white/10 overflow-hidden shrink-0"
              >
                <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
              </Link>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/product/${item.slug}`}
                  className="text-[14.5px] font-medium text-white hover:text-[#f5b800]"
                >
                  {item.title}
                </Link>
                <p className="text-[12.5px] text-[#98a2b3] mt-0.5">{item.variantName}</p>
                <p className="font-mono-tech text-[13px] font-semibold text-[#cbd5e1] mt-1">
                  {currency}
                  {item.unitPrice.toFixed(2)} each
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3">
                <div className="inline-flex items-center bg-[#181d27] border border-white/10 rounded-full px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.key, item.quantity - 1)}
                    className="w-7 h-7 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono-tech text-[13px] font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.key, item.quantity + 1)}
                    className="w-7 h-7 flex items-center justify-center text-[#cbd5e1] hover:text-[#f5b800] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="w-24 text-right font-mono-tech text-[15px] font-semibold text-[#f5b800]">
                  {currency}
                  {(item.unitPrice * item.quantity).toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.key)}
                  className="text-[#64748b] hover:text-[#f5b800] p-1 cursor-pointer"
                  aria-label="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <div className="border border-white/10 rounded-[12px] p-6 bg-[#12161e] space-y-4">
          <h2 className="font-tech text-[17px] font-bold uppercase tracking-wider text-white">
            Order Summary
          </h2>
          <div className="space-y-2.5 text-[14px]">
            <div className="flex justify-between">
              <span className="text-[#98a2b3]">Subtotal</span>
              <span className="font-mono-tech font-medium text-white">
                {currency}
                {cartSubtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#98a2b3]">Estimated Shipping</span>
              <span
                className={
                  estShipping === 0
                    ? 'text-emerald-400 font-semibold'
                    : 'font-mono-tech font-medium text-white'
                }
              >
                {estShipping === 0 ? 'FREE' : `${currency}${estShipping.toFixed(2)}`}
              </span>
            </div>
          </div>
          <div className="border-t border-white/10 pt-3 flex justify-between items-baseline">
            <span className="text-[15px] font-semibold text-white">Estimated Total</span>
            <span className="font-mono-tech text-[20px] font-bold text-[#f5b800]">
              {currency}
              {(cartSubtotal + estShipping).toFixed(2)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-3 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[14px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-[11.5px] text-[#64748b] text-center">
            Promo codes can be entered on the checkout page.
          </p>
        </div>
      </div>
    </div>
  );
}
