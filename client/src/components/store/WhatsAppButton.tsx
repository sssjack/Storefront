import React from 'react';
import { useLocation } from 'react-router-dom';

export const DEFAULT_WHATSAPP_NUMBER = '8615837832965';
export const DEFAULT_WHATSAPP_DISPLAY = '+86-15837832965';

export function buildWhatsAppUrl(message?: string, rawPhone?: string): string {
  const digits =
    (rawPhone || DEFAULT_WHATSAPP_NUMBER).replace(/[^\d]/g, '') || DEFAULT_WHATSAPP_NUMBER;
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.002 3.2C8.94 3.2 3.2 8.94 3.2 16.002c0 2.26.59 4.466 1.71 6.41L3.1 28.9l6.65-1.744a12.74 12.74 0 0 0 6.252 1.632h.005c7.06 0 12.798-5.74 12.798-12.786 0-3.416-1.33-6.628-3.746-9.044A12.71 12.71 0 0 0 16.002 3.2Zm0 23.43h-.004a10.6 10.6 0 0 1-5.405-1.48l-.388-.23-3.946 1.035 1.053-3.848-.252-.4a10.57 10.57 0 0 1-1.623-5.665c0-5.845 4.756-10.6 10.606-10.6 2.832 0 5.494 1.104 7.496 3.107a10.53 10.53 0 0 1 3.102 7.497c0 5.845-4.756 10.624-10.639 10.624Zm5.817-7.943c-.319-.16-1.886-.93-2.178-1.036-.293-.107-.505-.16-.718.16-.212.319-.824 1.036-1.01 1.25-.186.212-.372.239-.691.08-.319-.16-1.346-.496-2.564-1.582-.948-.845-1.588-1.89-1.774-2.209-.186-.319-.02-.491.14-.65.143-.143.319-.372.478-.558.16-.186.212-.319.319-.532.106-.212.053-.398-.027-.558-.08-.16-.718-1.729-.984-2.367-.259-.622-.522-.538-.718-.548l-.612-.01c-.212 0-.558.08-.85.398-.293.319-1.117 1.091-1.117 2.66s1.143 3.085 1.303 3.298c.16.212 2.25 3.436 5.45 4.818.761.329 1.355.525 1.819.672.764.243 1.46.209 2.01.127.613-.092 1.886-.771 2.152-1.515.266-.745.266-1.383.186-1.516-.08-.133-.292-.212-.611-.372Z" />
    </svg>
  );
}

export function FloatingWhatsAppButton() {
  const location = useLocation();
  const currentUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${location.pathname}${location.search}` : '';
  const message = currentUrl
    ? `Hi AutoTransPro, I'm viewing this page and would like to inquire: ${currentUrl}`
    : 'Hi AutoTransPro, I am interested in your transmission parts and would like to inquire.';

  return (
    <a
      href={buildWhatsAppUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title={`WhatsApp: ${DEFAULT_WHATSAPP_DISPLAY}`}
      className="group fixed bottom-24 right-4 md:bottom-24 md:right-6 z-[60] inline-flex items-center gap-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white pl-3.5 pr-4 py-3 shadow-[0_8px_28px_rgba(37,211,102,0.45)] hover:shadow-[0_10px_34px_rgba(37,211,102,0.6)] transition-all duration-200 hover:-translate-y-0.5"
    >
      <span className="relative flex items-center justify-center">
        <span className="absolute inline-flex h-full w-full rounded-full bg-white/40 animate-ping opacity-60" />
        <WhatsAppIcon className="w-6 h-6 relative z-10" />
      </span>
      <span className="hidden sm:inline font-tech text-[13px] font-bold tracking-wide">
        WhatsApp
      </span>
    </a>
  );
}
