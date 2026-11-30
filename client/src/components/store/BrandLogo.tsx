import React from 'react';

interface BrandLogoProps {
  name?: string;
  logoUrl?: string;
  dark?: boolean;
  compact?: boolean;
}

export function BrandLogo({
  name = 'AutoTransPro',
  logoUrl,
  dark = true,
  compact = false,
}: BrandLogoProps) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={compact ? 'h-9 w-auto object-contain' : 'h-11 md:h-12 w-auto object-contain'}
      />
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      {/* Precision Planetary Transmission Gear Emblem */}
      <svg
        width={compact ? 34 : 40}
        height={compact ? 34 : 40}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="10"
          fill="#12161F"
          stroke="#F5B800"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Outer precision gear ring */}
        <path
          d="M24 9.5L26 12.2C27.1 12.4 28.2 12.8 29.1 13.4L32.3 12.3L35.1 15.1L34 18.3C34.6 19.2 35 20.3 35.2 21.4L38 23.4V27.4L35.2 29.4C35 30.5 34.6 31.6 34 32.5L35.1 35.7L32.3 38.5L29.1 37.4C28.2 38 27.1 38.4 26 38.6L24 41.3L22 38.6C20.9 38.4 19.8 38 18.9 37.4L15.7 38.5L12.9 35.7L14 32.5C13.4 31.6 13 30.5 12.8 29.4L10 27.4V23.4L12.8 21.4C13 20.3 13.4 19.2 14 18.3L12.9 15.1L15.7 12.3L18.9 13.4C19.8 12.8 20.9 12.4 22 12.2L24 9.5Z"
          stroke="#F5B800"
          strokeWidth="1.8"
          strokeLinejoin="round"
          fill="#1B2130"
        />
        {/* Inner machined shaft bore */}
        <circle cx="24" cy="25.4" r="5.5" stroke="#F3F5F8" strokeWidth="1.8" fill="#0B0D10" />
        <circle cx="24" cy="25.4" r="2" fill="#F5B800" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display uppercase tracking-[0.04em] font-extrabold ${
            compact ? 'text-[20px]' : 'text-[25px]'
          } ${dark ? 'text-white' : 'text-[#0b0d10]'}`}
        >
          {name}
        </span>
        <span className="font-mono-tech text-[9px] font-semibold uppercase tracking-[0.2em] mt-0.5 text-[#f5b800]">
          TRANSMISSION TECH
        </span>
      </div>
    </div>
  );
}

export function PaymentBadges() {
  const badges = [
    { label: 'VISA', bg: '#1A1F71', color: '#FFFFFF' },
    { label: 'Mastercard', bg: '#22262F', color: '#FFFFFF' },
    { label: 'AMEX', bg: '#2E77BC', color: '#FFFFFF' },
    { label: 'DISCOVER', bg: '#D95D14', color: '#FFFFFF' },
    { label: 'PayPal', bg: '#003087', color: '#FFFFFF' },
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {badges.map((b) => (
        <span
          key={b.label}
          style={{ backgroundColor: b.bg, color: b.color }}
          className="inline-flex items-center justify-center px-2.5 py-1 rounded-[4px] border border-white/10 text-[10px] font-bold tracking-wider shadow-xs"
        >
          {b.label}
        </span>
      ))}
    </div>
  );
}
