import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Tag,
  AlertCircle,
  ExternalLink,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';

declare global {
  interface Window {
    paypal?: any;
  }
}

export function CheckoutPage() {
  const { cart, cartSubtotal, clearCart, store, paypal, showToast } = useStore();
  const currency = store?.currencySymbol || '$';

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
    notes: '',
  });
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState('');

  // Order & PayPal state
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [demoModal, setDemoModal] = useState<{
    orderNumber: string;
    paypalOrderId: string;
    amount: number;
  } | null>(null);
  const [capturingDemo, setCapturingDemo] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<{
    orderNumber: string;
    paypalOrderId: string;
    paypalCaptureId: string;
    mode: string;
    total: number;
    email: string;
  } | null>(null);

  const paypalContainerRef = useRef<HTMLDivElement>(null);
  const [sdkReady, setSdkReady] = useState(false);

  const threshold = Number(store?.freeShippingThreshold ?? 49.99);
  const standardFee = Number(store?.standardShippingFee ?? 4.95);
  const expressFee = Number(store?.expressShippingFee ?? 14.95);
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const afterDiscount = Math.max(0, cartSubtotal - discount);
  const shippingFee =
    shippingMethod === 'express' ? expressFee : afterDiscount >= threshold ? 0 : standardFee;
  const grandTotal = Number((afterDiscount + shippingFee).toFixed(2));

  // Keep latest checkout state in ref so PayPal Smart Buttons do not unmount on every keystroke
  const checkoutStateRef = useRef({ form, shippingMethod, appliedCoupon, cart, grandTotal });
  useEffect(() => {
    checkoutStateRef.current = { form, shippingMethod, appliedCoupon, cart, grandTotal };
  }, [form, shippingMethod, appliedCoupon, cart, grandTotal]);

  // Automatically load official PayPal JS SDK when real credentials are configured in Admin
  useEffect(() => {
    if (!paypal?.isConfigured || !paypal.clientId) {
      setSdkReady(false);
      return;
    }
    const scriptId = 'paypal-sdk-script';
    const expectedSrc = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      paypal.clientId
    )}&currency=${encodeURIComponent(paypal.currency || 'USD')}&intent=capture`;
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (existing) {
      if (existing.src === expectedSrc && window.paypal) {
        setSdkReady(true);
        return;
      }
      existing.remove();
      setSdkReady(false);
    }
    const script = document.createElement('script');
    script.id = scriptId;
    script.src = expectedSrc;
    script.async = true;
    script.onload = () => setSdkReady(true);
    script.onerror = () => setCheckoutError('Failed to load PayPal SDK. Please check your network or Client ID.');
    document.body.appendChild(script);
  }, [paypal?.isConfigured, paypal?.clientId, paypal?.currency]);

  const validateAddress = (currentForm = form) => {
    if (
      !currentForm.customerName.trim() ||
      !currentForm.customerEmail.trim() ||
      !currentForm.line1.trim() ||
      !currentForm.city.trim()
    ) {
      setCheckoutError('Please complete your Name, Email, Street Address, and City before paying.');
      return false;
    }
    setCheckoutError('');
    return true;
  };

  const createStoreOrder = async (state = { form, shippingMethod, appliedCoupon, cart }) => {
    const res = await apiRequest<{ order: { orderNumber: string; total: number } }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName: state.form.customerName,
        customerEmail: state.form.customerEmail,
        customerPhone: state.form.customerPhone,
        shippingAddress: {
          line1: state.form.line1,
          line2: state.form.line2,
          city: state.form.city,
          state: state.form.state,
          postalCode: state.form.postalCode,
          country: state.form.country,
        },
        shippingMethod: state.shippingMethod,
        items: state.cart.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          variantName: i.variantName,
          quantity: i.quantity,
        })),
        couponCode: state.appliedCoupon?.code || '',
        notes: state.form.notes,
      }),
    });
    return res.order;
  };

  // Mount live PayPal Smart Payment Buttons once SDK is ready (stable across form edits)
  useEffect(() => {
    if (!sdkReady || !paypal?.isConfigured || !paypalContainerRef.current || !window.paypal) return;
    const container = paypalContainerRef.current;
    container.innerHTML = '';
    let activeOrderNumber = '';

    const buttons = window.paypal.Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal', height: 46 },
      createOrder: async () => {
        const latest = checkoutStateRef.current;
        if (!validateAddress(latest.form)) {
          throw new Error('Please fill in all required shipping fields.');
        }
        const created = await createStoreOrder(latest);
        activeOrderNumber = created.orderNumber;
        const pp = await apiRequest<{ paypalOrderId: string }>('/api/payments/paypal/create-order', {
          method: 'POST',
          body: JSON.stringify({ orderNumber: created.orderNumber }),
        });
        return pp.paypalOrderId;
      },
      onApprove: async (data: any) => {
        const latest = checkoutStateRef.current;
        const cap = await apiRequest<any>('/api/payments/paypal/capture-order', {
          method: 'POST',
          body: JSON.stringify({
            orderNumber: activeOrderNumber,
            paypalOrderId: data.orderID,
          }),
        });
        setCompletedOrder({
          orderNumber: cap.orderNumber,
          paypalOrderId: cap.paypalOrderId,
          paypalCaptureId: cap.paypalCaptureId,
          mode: cap.mode,
          total: latest.grandTotal,
          email: latest.form.customerEmail,
        });
        clearCart();
      },
      onCancel: () => {
        setCheckoutError('PayPal checkout was canceled. Your cart is still saved.');
      },
      onError: (err: any) => {
        setCheckoutError(err?.message || 'PayPal checkout encountered an error.');
      },
    });

    buttons.render(container);
    return () => {
      try {
        buttons.close?.();
      } catch {
        // ignore close errors during unmount
      }
    };
  }, [sdkReady, paypal?.isConfigured, paypal?.clientId, paypal?.currency]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{ code: string; discount: number; message: string }>(
        '/api/coupons/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
        }
      );
      setAppliedCoupon(res);
      showToast(res.message);
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(err.message || 'Invalid coupon');
    }
  };

  // Reserved PayPal Demo Simulation trigger
  const handleDemoPayPalClick = async () => {
    if (!validateAddress()) return;
    setSubmitting(true);
    try {
      const created = await createStoreOrder();
      const pp = await apiRequest<{ paypalOrderId: string; amount: number }>(
        '/api/payments/paypal/create-order',
        {
          method: 'POST',
          body: JSON.stringify({ orderNumber: created.orderNumber }),
        }
      );
      setDemoModal({
        orderNumber: created.orderNumber,
        paypalOrderId: pp.paypalOrderId,
        amount: created.total,
      });
    } catch (err: any) {
      setCheckoutError(err.message || 'Could not start checkout');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDemoPayPal = async () => {
    if (!demoModal) return;
    setCapturingDemo(true);
    try {
      const cap = await apiRequest<any>('/api/payments/paypal/capture-order', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber: demoModal.orderNumber,
          paypalOrderId: demoModal.paypalOrderId,
        }),
      });
      setCompletedOrder({
        orderNumber: cap.orderNumber,
        paypalOrderId: cap.paypalOrderId,
        paypalCaptureId: cap.paypalCaptureId,
        mode: cap.mode,
        total: demoModal.amount,
        email: form.customerEmail,
      });
      setDemoModal(null);
      clearCart();
    } catch (err: any) {
      setCheckoutError(err.message || 'Capture failed');
      setDemoModal(null);
    } finally {
      setCapturingDemo(false);
    }
  };

  const inputClass =
    'w-full bg-[#0b0e14] border border-[#2a3342] text-[#f3f5f8] placeholder:text-[#64748b] rounded-[8px] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#f5b800] focus:ring-1 focus:ring-[#f5b800]/35 transition-colors';
  const labelClass = 'block text-[12.5px] font-medium text-[#cbd5e1] mb-1.5';
  const cardClass =
    'bg-[#12161d] border border-[#242c3a] rounded-[12px] p-6 shadow-lg shadow-black/20';

  // Order Completed Confirmation Screen
  if (completedOrder) {
    return (
      <div className="max-w-xl mx-auto px-5 py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="text-[28px] font-semibold text-[#f3f5f8]">Thank You for Your Order!</h1>
        <p className="text-[14px] text-[#94a3b8] mt-2">
          Your payment via PayPal ({completedOrder.mode.toUpperCase()}) has been confirmed.
        </p>

        <div className="mt-7 border border-[#242c3a] rounded-[12px] p-6 text-left space-y-3 text-[13.5px] bg-[#12161d]">
          <div className="flex justify-between gap-4">
            <span className="text-[#94a3b8]">Order Number</span>
            <span className="font-bold text-[#f5b800]">{completedOrder.orderNumber}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#94a3b8]">Confirmation Email</span>
            <span className="font-medium text-[#f3f5f8]">{completedOrder.email}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#94a3b8]">PayPal Order ID</span>
            <span className="font-mono text-[12px] text-[#e2e8f0]">{completedOrder.paypalOrderId}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#94a3b8]">PayPal Capture ID</span>
            <span className="font-mono text-[12px] text-[#e2e8f0]">{completedOrder.paypalCaptureId}</span>
          </div>
          <div className="flex justify-between pt-3 border-t border-[#242c3a]">
            <span className="font-semibold text-[#f3f5f8]">Total Paid</span>
            <span className="font-bold text-[#f5b800] text-[17px]">
              {currency}
              {completedOrder.total.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to={`/track-order?orderNumber=${encodeURIComponent(
              completedOrder.orderNumber
            )}&email=${encodeURIComponent(completedOrder.email)}`}
            className="px-6 py-2.5 rounded-[8px] bg-[#f5b800] hover:bg-[#ffc71f] text-[#0b0d10] text-[13.5px] font-semibold transition-colors"
          >
            Track This Order
          </Link>
          <Link
            to="/shop"
            className="px-6 py-2.5 rounded-[8px] border border-[#2a3342] text-[#e2e8f0] text-[13.5px] font-semibold hover:bg-[#191f2a] transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center">
        <h1 className="text-2xl font-semibold text-[#f3f5f8]">Your cart is empty</h1>
        <p className="text-[14px] text-[#94a3b8] mt-2">Add parts to your cart before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-block mt-6 px-6 py-2.5 rounded-[8px] bg-[#f5b800] hover:bg-[#ffc71f] text-[#0b0d10] text-sm font-semibold transition-colors"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 text-[#f3f5f8]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-7 pb-4 border-b border-[#1f2633]">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#f3f5f8]">Secure Checkout</h1>
          <p className="text-[13px] text-[#94a3b8] mt-0.5">
            Fast, encrypted checkout powered by PayPal
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[12px] text-emerald-400 font-medium px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25">
          <Lock className="w-3.5 h-3.5" />
          <span>256-Bit SSL Encrypted</span>
        </div>
      </div>

      {checkoutError && (
        <div className="mb-6 p-4 rounded-[10px] bg-red-500/10 border border-red-500/30 text-red-300 text-[13.5px] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{checkoutError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-7 items-start">
        {/* Left: Shipping & Payment Form */}
        <div className="space-y-6">
          {/* Contact Information */}
          <div className={cardClass}>
            <div className="flex items-center gap-2.5 mb-5">
              <span className="w-6 h-6 rounded-full bg-[#f5b800]/15 border border-[#f5b800]/35 text-[#f5b800] text-[12px] font-bold flex items-center justify-center">
                1
              </span>
              <h2 className="text-[16px] font-semibold text-[#f3f5f8]">Contact Information</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="Jane Doe"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  placeholder="jane@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phone Number (Optional)</label>
                <input
                  type="tel"
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  placeholder="(626) 555-0194"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className={cardClass}>
            <div className="flex items-center gap-2.5 mb-5">
              <span className="w-6 h-6 rounded-full bg-[#f5b800]/15 border border-[#f5b800]/35 text-[#f5b800] text-[12px] font-bold flex items-center justify-center">
                2
              </span>
              <h2 className="text-[16px] font-semibold text-[#f3f5f8]">Shipping Address</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>Street Address *</label>
                <input
                  type="text"
                  required
                  value={form.line1}
                  onChange={(e) => setForm({ ...form, line1: e.target.value })}
                  placeholder="1014 Mission St"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Apartment, Suite, Unit (Optional)</label>
                <input
                  type="text"
                  value={form.line2}
                  onChange={(e) => setForm({ ...form, line2: e.target.value })}
                  placeholder="Suite 200"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>City *</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="South Pasadena"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="CA"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>ZIP</label>
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    placeholder="91030"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Shipping Method */}
          <div className={cardClass}>
            <div className="flex items-center gap-2.5 mb-5">
              <span className="w-6 h-6 rounded-full bg-[#f5b800]/15 border border-[#f5b800]/35 text-[#f5b800] text-[12px] font-bold flex items-center justify-center">
                3
              </span>
              <h2 className="text-[16px] font-semibold text-[#f3f5f8]">Shipping Method</h2>
            </div>
            <div className="space-y-3">
              <label
                className={`flex items-center justify-between p-4 rounded-[10px] border cursor-pointer transition-colors ${
                  shippingMethod === 'standard'
                    ? 'border-[#f5b800] bg-[#f5b800]/10'
                    : 'border-[#242c3a] bg-[#0e1218] hover:border-[#374357]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingMethod === 'standard'}
                    onChange={() => setShippingMethod('standard')}
                    className="accent-[#f5b800] w-4 h-4"
                  />
                  <div>
                    <p className="text-[14px] font-medium text-[#f3f5f8]">
                      Standard Tracked Shipping (1–5 Business Days)
                    </p>
                    <p className="text-[12px] text-[#94a3b8] mt-0.5">
                      Free on orders over {currency}
                      {threshold.toFixed(2)}
                    </p>
                  </div>
                </div>
                <span className="text-[14px] font-semibold text-[#f3f5f8]">
                  {afterDiscount >= threshold ? (
                    <span className="text-emerald-400">FREE</span>
                  ) : (
                    `${currency}${standardFee.toFixed(2)}`
                  )}
                </span>
              </label>

              <label
                className={`flex items-center justify-between p-4 rounded-[10px] border cursor-pointer transition-colors ${
                  shippingMethod === 'express'
                    ? 'border-[#f5b800] bg-[#f5b800]/10'
                    : 'border-[#242c3a] bg-[#0e1218] hover:border-[#374357]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingMethod === 'express'}
                    onChange={() => setShippingMethod('express')}
                    className="accent-[#f5b800] w-4 h-4"
                  />
                  <div>
                    <p className="text-[14px] font-medium text-[#f3f5f8]">
                      Priority Express Shipping (1–2 Business Days)
                    </p>
                    <p className="text-[12px] text-[#94a3b8] mt-0.5">
                      Insured expedited handling &amp; tracking
                    </p>
                  </div>
                </div>
                <span className="text-[14px] font-semibold text-[#f3f5f8]">
                  {currency}
                  {expressFee.toFixed(2)}
                </span>
              </label>
            </div>
          </div>

          {/* 4. PayPal Payment Section (Live SDK OR Reserved Demo Mode) */}
          <div className={cardClass}>
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#f5b800]/15 border border-[#f5b800]/35 text-[#f5b800] text-[12px] font-bold flex items-center justify-center">
                  4
                </span>
                <h2 className="text-[16px] font-semibold text-[#f3f5f8]">Payment via PayPal</h2>
              </div>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                  paypal?.isConfigured
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                {paypal?.isConfigured
                  ? `PayPal ${paypal.mode.toUpperCase()} Active`
                  : 'PayPal Reserved · Demo Mode'}
              </span>
            </div>

            {paypal?.isConfigured ? (
              <div>
                <p className="text-[13px] text-[#94a3b8] mb-4">
                  Complete your purchase securely with your PayPal balance or Debit/Credit Card.
                </p>
                <div className="bg-[#1b2230] rounded-[10px] p-4 border border-[#2d3748]">
                  <div ref={paypalContainerRef} className="min-h-[52px]" />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-[10px] bg-[#0e1218] border border-[#242c3a] text-[13px] text-[#cbd5e1] leading-relaxed">
                  <p className="font-semibold text-[#f5b800] mb-1">
                    PayPal 支付接口已就绪（当前为演示模式）
                  </p>
                  <p className="text-[#94a3b8]">
                    系统已内置完整的 PayPal REST API v2 创建订单、扣款捕获与 Webhook 验签接口。前往{' '}
                    <Link to="/admin/settings" className="text-[#f5b800] underline font-medium">
                      后台 → 支付设置
                    </Link>{' '}
                    填入 Live Client ID 与 Client Secret 即可切换为正式收款。
                  </p>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDemoPayPalClick}
                  className="w-full py-3.5 rounded-full bg-[#ffc439] hover:bg-[#f4b828] text-[#003087] font-bold text-[15px] shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Initializing PayPal Checkout...'
                      : `Pay ${currency}${grandTotal.toFixed(2)} with PayPal (Demo Mode)`}
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary + Coupon */}
        <aside className="bg-[#12161d] border border-[#242c3a] rounded-[12px] p-6 lg:sticky lg:top-24 space-y-5 shadow-lg shadow-black/25">
          <h2 className="text-[17px] font-semibold text-[#f3f5f8]">Order Summary ({cart.length})</h2>

          <div className="space-y-3.5 max-h-[280px] overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.key} className="flex items-center gap-3">
                <div className="relative w-14 h-14 rounded-[8px] bg-[#1b212d] border border-[#2a3342] overflow-hidden shrink-0">
                  <img src={item.image} alt="" className="w-full h-full object-cover" />
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#f5b800] text-[#0b0d10] text-[10px] font-bold flex items-center justify-center shadow">
                    {item.quantity}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-medium text-[#f3f5f8] truncate">{item.title}</p>
                  <p className="text-[12px] text-[#94a3b8]">{item.variantName}</p>
                </div>
                <span className="text-[14px] font-semibold text-[#f3f5f8] tabular-nums">
                  {currency}
                  {(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Form */}
          <form onSubmit={handleApplyCoupon} className="pt-4 border-t border-[#242c3a]">
            <label className="text-[12.5px] font-medium text-[#cbd5e1] flex items-center gap-1.5 mb-2">
              <Tag className="w-3.5 h-3.5 text-[#f5b800]" />
              <span>Promo Code</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter promo code"
                className="flex-1 bg-[#0b0e14] border border-[#2a3342] text-[#f3f5f8] placeholder:text-[#64748b] rounded-[8px] px-3 py-2 text-[13px] uppercase outline-none focus:border-[#f5b800]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-[8px] bg-[#f5b800] hover:bg-[#ffc71f] text-[#0b0d10] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponError && <p className="text-[12px] text-red-400 mt-1.5">{couponError}</p>}
            {appliedCoupon && (
              <p className="text-[12px] text-emerald-400 font-medium mt-1.5">
                {appliedCoupon.message} (-{currency}
                {appliedCoupon.discount.toFixed(2)})
              </p>
            )}
          </form>

          {/* Totals */}
          <div className="space-y-2.5 pt-4 border-t border-[#242c3a] text-[14px]">
            <div className="flex justify-between">
              <span className="text-[#94a3b8]">Subtotal</span>
              <span className="text-[#e2e8f0] font-medium tabular-nums">
                {currency}
                {cartSubtotal.toFixed(2)}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount ({appliedCoupon?.code})</span>
                <span className="font-medium tabular-nums">
                  -{currency}
                  {discount.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#94a3b8]">Shipping</span>
              <span className="text-[#e2e8f0] font-medium tabular-nums">
                {shippingFee === 0 ? (
                  <span className="text-emerald-400">FREE</span>
                ) : (
                  `${currency}${shippingFee.toFixed(2)}`
                )}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-3.5 border-t border-[#242c3a]">
              <span className="text-[16px] font-semibold text-[#f3f5f8]">Total</span>
              <span className="text-[22px] font-bold text-[#f5b800] tabular-nums">
                {currency}
                {grandTotal.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[12px] text-[#94a3b8] pt-2 border-t border-[#1f2633]">
            <ShieldCheck className="w-4 h-4 text-[#f5b800] shrink-0" />
            <span>Protected by PayPal Buyer Protection &amp; 30-Day Guarantee</span>
          </div>
        </aside>
      </div>

      {/* Simulated PayPal Checkout Modal (when PayPal credentials are reserved) */}
      {demoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/55" onClick={() => !capturingDemo && setDemoModal(null)} />
          <div className="relative z-10 bg-white rounded-[14px] max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#003087] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[19px] italic tracking-tight">PayPal</span>
                <span className="text-[11px] bg-white/15 px-2 py-0.5 rounded-full">
                  Reserved Demo Window
                </span>
              </div>
              <button
                type="button"
                disabled={capturingDemo}
                onClick={() => setDemoModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#efefef]">
                <div>
                  <p className="text-[12px] text-[#666]">Merchant</p>
                  <p className="text-[15px] font-semibold text-[#1a1a1a]">{store?.name || 'StampsBox'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[12px] text-[#666]">Amount</p>
                  <p className="text-[20px] font-bold text-[#003087]">
                    {currency}
                    {demoModal.amount.toFixed(2)} {paypal?.currency || 'USD'}
                  </p>
                </div>
              </div>

              <div className="text-[12.5px] text-[#555] space-y-1 bg-[#f8fafc] p-3.5 rounded-[8px]">
                <p>
                  <strong>Store Order:</strong> {demoModal.orderNumber}
                </p>
                <p>
                  <strong>PayPal Token:</strong>{' '}
                  <span className="font-mono">{demoModal.paypalOrderId}</span>
                </p>
                <p>
                  <strong>Ship To:</strong> {form.customerName}, {form.line1}, {form.city}
                </p>
              </div>

              <button
                type="button"
                disabled={capturingDemo}
                onClick={handleConfirmDemoPayPal}
                className="w-full py-3 rounded-full bg-[#0070ba] hover:bg-[#005ea6] text-white font-semibold text-[14.5px] transition-colors cursor-pointer"
              >
                {capturingDemo ? 'Capturing Payment...' : 'Approve & Pay Now (Simulate PayPal)'}
              </button>
              <button
                type="button"
                disabled={capturingDemo}
                onClick={() => setDemoModal(null)}
                className="w-full py-2 text-[13px] text-[#666] hover:text-[#1a1a1a] cursor-pointer"
              >
                Cancel and return to checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
