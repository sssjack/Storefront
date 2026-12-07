import React, { useEffect, useRef, useState } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';

declare global {
  interface Window {
    google?: any;
    googleTranslateElementInit?: () => void;
  }
}

interface LangOption {
  code: string;
  short: string;
  label: string;
  region: string;
}

const LANGUAGES: LangOption[] = [
  { code: 'en', short: 'EN', label: 'English', region: 'US / Canada' },
  { code: 'es', short: 'ES', label: 'Español', region: 'US / México' },
  { code: 'fr', short: 'FR', label: 'Français', region: 'Canada' },
  { code: 'zh-CN', short: '中文', label: '简体中文', region: 'Chinese' },
];

const STORAGE_KEY = 'atp_store_lang';

function readCookieLang(): string {
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (match && match[1]) {
    const parts = decodeURIComponent(match[1]).split('/');
    const target = parts[parts.length - 1];
    if (target && LANGUAGES.some((l) => l.code === target)) {
      return target;
    }
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
    // ignore
  }
  return 'en';
}

function setGoogTransCookie(langCode: string) {
  const host = window.location.hostname;
  const rootDomain = host.includes('.') ? `.${host.replace(/^www\./, '')}` : '';
  if (langCode === 'en') {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    if (rootDomain) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${rootDomain}`;
    }
  } else {
    const val = `/en/${langCode}`;
    document.cookie = `googtrans=${val}; path=/; max-age=31536000`;
    if (rootDomain) {
      document.cookie = `googtrans=${val}; path=/; domain=${rootDomain}; max-age=31536000`;
    }
  }
}

function ensureGoogleTranslateScript(): Promise<void> {
  return new Promise((resolve) => {
    if (document.querySelector('.goog-te-combo')) {
      resolve();
      return;
    }

    const initWidget = () => {
      const mount = document.getElementById('google_translate_element');
      if (mount && !mount.hasChildNodes() && window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: 'en,es,fr,zh-CN',
            autoDisplay: false,
          },
          'google_translate_element'
        );
      }
      resolve();
    };

    if (window.google?.translate?.TranslateElement) {
      initWidget();
      return;
    }

    window.googleTranslateElementInit = initWidget;

    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      script.onerror = () => resolve();
      document.body.appendChild(script);
    }

    // Fallback resolve if already loading
    setTimeout(resolve, 1800);
  });
}

function applyComboLanguage(langCode: string, attempts = 16) {
  const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
  if (combo) {
    combo.value = langCode;
    combo.dispatchEvent(new Event('change'));
    return;
  }
  if (attempts > 0) {
    setTimeout(() => applyComboLanguage(langCode, attempts - 1), 250);
  }
}

export function LanguageSwitcher() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<string>(() => readCookieLang());
  const wrapRef = useRef<HTMLDivElement>(null);

  // If user previously chose a non-English language, restore translation on load
  useEffect(() => {
    if (lang !== 'en') {
      setGoogTransCookie(lang);
      ensureGoogleTranslateScript().then(() => applyComboLanguage(lang));
    }
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  const handleSelect = async (code: string) => {
    setOpen(false);
    if (code === lang) return;

    const wasTranslated = lang !== 'en';
    setLang(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
    setGoogTransCookie(code);

    if (code === 'en') {
      // Cleanly restore original English DOM without residual translate wrappers
      if (wasTranslated) {
        window.location.reload();
      }
      return;
    }

    await ensureGoogleTranslateScript();
    applyComboLanguage(code);
  };

  return (
    <div ref={wrapRef} className="relative notranslate">
      {/* Hidden Google Translate mount container */}
      <div id="google_translate_element" className="hidden" aria-hidden="true" />

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full border border-white/15 hover:border-[#f5b800] bg-white/5 text-[#e2e8f0] hover:text-[#f5b800] text-[12px] font-tech font-semibold tracking-wider transition-colors cursor-pointer"
        aria-label="Select Language"
        title="Translate Site Language"
      >
        <Globe className="w-3.5 h-3.5 text-[#f5b800] shrink-0" />
        <span>{current.short}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 rounded-[10px] bg-[#12161e] border border-[#2a3342] shadow-2xl shadow-black/60 py-1.5 z-50">
          <div className="px-3 py-1.5 text-[10.5px] font-tech uppercase tracking-wider text-[#64748b] border-b border-white/8">
            Site Language
          </div>
          {LANGUAGES.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => handleSelect(item.code)}
                className={`w-full px-3 py-2 text-left flex items-center justify-between text-[13px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#f5b800]/12 text-[#f5b800] font-semibold'
                    : 'text-[#e2e8f0] hover:bg-white/6 hover:text-white'
                }`}
              >
                <div>
                  <div>{item.label}</div>
                  <div className="text-[11px] text-[#94a3b8] font-normal">{item.region}</div>
                </div>
                {active && <Check className="w-4 h-4 text-[#f5b800] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
