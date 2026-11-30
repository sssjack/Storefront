import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, Truck, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useStore } from '../../context/StoreContext';

const STATUS_STEPS = ['pending', 'paid', 'processing', 'shipped', 'delivered'];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { store } = useStore();
  const currency = store?.currencySymbol || '$';

  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLookup = async (num: string, em: string) => {
    if (!num.trim() || !em.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ order: any }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(num.trim())}&email=${encodeURIComponent(em.trim())}`
      );
      setOrder(res.order);
    } catch (err: any) {
      setOrder(null);
      setError(err.message || 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qNum = searchParams.get('orderNumber');
    const qEm = searchParams.get('email');
    if (qNum && qEm) performLookup(qNum, qEm);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(orderNumber, email);
  };

  const currentStepIdx = order ? STATUS_STEPS.indexOf(order.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-5 py-12">
      <div className="text-center mb-8">
        <PackageSearch className="w-10 h-10 mx-auto text-[#f5b800] mb-3" />
        <h1 className="font-display text-[36px] font-bold uppercase text-white">
          Track Your Order
        </h1>
        <p className="text-[14px] text-[#98a2b3] mt-1.5">
          Enter your order number and email address to see real-time fulfillment and shipping status.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border border-white/10 rounded-[12px] p-6 bg-[#12161e] grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number"
          className="bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          className="bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-[8px] bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[13.5px] font-bold uppercase tracking-wider cursor-pointer"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && (
        <div className="mt-5 p-4 rounded-[8px] bg-red-950/50 border border-red-500/30 text-red-300 text-[13.5px] text-center">
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 bg-[#12161e] border border-white/10 rounded-[12px] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <p className="text-[12px] text-[#98a2b3]">Order Number</p>
              <h2 className="font-mono-tech text-[20px] font-bold text-white">
                {order.orderNumber}
              </h2>
            </div>
            <span className="px-3.5 py-1 rounded-full font-mono-tech text-[12px] font-bold uppercase tracking-wider bg-[#f5b800]/15 text-[#f5b800] border border-[#f5b800]/30">
              {order.status}
            </span>
          </div>

          {currentStepIdx >= 0 && (
            <div className="grid grid-cols-5 gap-2 text-center">
              {STATUS_STEPS.map((st, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div key={st} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                        done
                          ? 'bg-[#f5b800] text-[#0b0d10]'
                          : 'bg-[#181d27] border border-white/15 text-[#64748b]'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    <span className="text-[11px] capitalize font-medium text-[#cbd5e1]">{st}</span>
                  </div>
                );
              })}
            </div>
          )}

          {order.trackingNumber && (
            <div className="p-4 rounded-[8px] bg-[#181d27] border border-white/10 flex items-center gap-3">
              <Truck className="w-5 h-5 text-[#f5b800]" />
              <div className="text-[13.5px]">
                <span className="font-semibold text-white">
                  {order.trackingCarrier || 'Express Carrier'}:
                </span>{' '}
                <span className="font-mono-tech text-[#f5b800]">{order.trackingNumber}</span>
              </div>
            </div>
          )}

          <div className="divide-y divide-white/10">
            {order.items.map((it: any, idx: number) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-medium text-white">{it.title}</p>
                  <p className="text-[12px] text-[#98a2b3]">
                    {it.variantName} × {it.quantity}
                  </p>
                </div>
                <span className="font-mono-tech text-[14px] font-semibold text-white">
                  {currency}
                  {(it.unitPrice * it.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-white/10 flex justify-between font-bold text-[16px]">
            <span className="text-white">Total Paid</span>
            <span className="font-mono-tech text-[#f5b800]">
              {currency}
              {Number(order.total).toFixed(2)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
