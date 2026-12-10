import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { isHtmlContent, sanitizeRichHtml } from '../../lib/html';
import { useStore } from '../../context/StoreContext';
import {
  WhatsAppIcon,
  buildWhatsAppUrl,
  DEFAULT_WHATSAPP_DISPLAY,
} from '../../components/store/WhatsAppButton';
import type { Article, FAQItem, CustomPage } from '../../types';

export function BlogPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  useEffect(() => {
    apiRequest<{ items: Article[] }>('/api/articles?limit=30')
      .then((d) => setArticles(d.items))
      .catch(console.error);
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-5 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          ENGINEERING KNOWLEDGEBASE
        </p>
        <h1 className="font-display text-[36px] md:text-[44px] font-bold uppercase text-white">
          Technical Guides &amp; Diagnostics
        </h1>
        <p className="text-[14px] text-[#98a2b3] mt-2">
          In-depth technical references on automatic transmission rebuilds, valve body diagnostics,
          and OEM fitment standards.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
        {articles.map((art) => (
          <Link
            key={art.id}
            to={`/blog/${art.slug}`}
            className="group bg-[#12161e] border border-white/10 hover:border-[#f5b800]/50 rounded-[12px] overflow-hidden flex flex-col transition-all"
          >
            <div className="aspect-[3/2] overflow-hidden bg-[#181d27]">
              <img
                src={
                  !art.cover_image || art.cover_image.startsWith('/uploads/seed/hero-')
                    ? '/images/hero-transmission.jpg'
                    : art.cover_image
                }
                alt={art.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="font-mono-tech text-[11px] uppercase tracking-wider font-semibold text-[#f5b800]">
                {art.category_tag}
              </p>
              <h2 className="font-tech text-[17px] font-semibold text-white group-hover:text-[#f5b800] mt-1 leading-snug">
                {art.title}
              </h2>
              <p className="text-[13.5px] text-[#98a2b3] mt-2 line-clamp-2 flex-1">{art.excerpt}</p>
              <span className="inline-flex items-center gap-1 mt-3 font-tech text-[12.5px] font-semibold uppercase tracking-wider text-[#f5b800]">
                Read more <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ArticleDetailPage() {
  const { slug } = useParams();
  const [article, setArticle] = useState<Article | null>(null);
  useEffect(() => {
    apiRequest<{ article: Article }>(`/api/articles/${slug}`)
      .then((d) => setArticle(d.article))
      .catch(() => setArticle(null));
  }, [slug]);

  if (!article) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-20 text-center">
        <h1 className="text-2xl font-medium text-white">Article not found</h1>
        <Link to="/blog" className="inline-block mt-4 text-[#f5b800] underline text-sm">
          Back to Technical Guides
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-5 py-12">
      <Link to="/blog" className="font-mono-tech text-[12.5px] text-[#98a2b3] hover:text-[#f5b800]">
        ← Back to Technical Guides
      </Link>
      <p className="font-mono-tech text-[11.5px] font-semibold uppercase tracking-widest text-[#f5b800] mt-4">
        {article.category_tag}
      </p>
      <h1 className="font-display text-[36px] md:text-[44px] font-bold uppercase text-white mt-2 leading-tight">
        {article.title}
      </h1>
      {article.cover_image && (
        <img
          src={
            article.cover_image.startsWith('/uploads/seed/hero-')
              ? '/images/hero-transmission.jpg'
              : article.cover_image
          }
          alt={article.title}
          className="w-full aspect-[16/9] object-cover rounded-[12px] my-7 border border-white/10"
        />
      )}
      {isHtmlContent(article.content || '') ? (
        <div
          className="rich-product-detail"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(article.content || '') }}
        />
      ) : (
        <div className="space-y-5 text-[15.5px] text-[#cbd5e1] leading-[1.9]">
          {article.content.split('\n\n').map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      )}
    </article>
  );
}

export function FaqPage() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<{ items: FAQItem[] }>('/api/faqs')
      .then((d) => {
        setFaqs(d.items);
        if (d.items[0]) setOpenId(d.items[0].id);
      })
      .catch(console.error);
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-5 py-12">
      <div className="text-center mb-10">
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          TECHNICAL SUPPORT
        </p>
        <h1 className="font-display text-[36px] md:text-[44px] font-bold uppercase text-white">
          Frequently Asked Questions
        </h1>
        <p className="text-[14px] text-[#98a2b3] mt-2">
          Everything you need to know about transmission part compatibility, warranty, and worldwide
          shipping.
        </p>
      </div>
      <div className="divide-y divide-white/10 border-y border-white/10">
        {faqs.map((f) => {
          const isOpen = openId === f.id;
          return (
            <div key={f.id} className="py-4">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : f.id)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-tech text-[15.5px] font-semibold text-white">{f.question}</span>
                <ChevronDown
                  className={`w-5 h-5 text-[#f5b800] shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="mt-3 text-[14px] text-[#98a2b3] leading-relaxed pr-6">{f.answer}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CustomPageView({ defaultSlug }: { defaultSlug?: string }) {
  const params = useParams();
  const slug = defaultSlug || params.slug || '';
  const [page, setPage] = useState<CustomPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ page: CustomPage }>(`/api/pages/${encodeURIComponent(slug)}`)
      .then((d) => {
        if (active) setPage(d.page);
      })
      .catch(() => {
        if (active) setPage(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-16 space-y-4 animate-pulse">
        <div className="h-8 bg-[#12161e] rounded w-2/3 mx-auto" />
        <div className="h-4 bg-[#12161e] rounded w-full" />
        <div className="h-4 bg-[#12161e] rounded w-5/6" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-20 text-center">
        <h1 className="text-2xl font-medium text-white">Page Not Found</h1>
        <p className="text-[14px] text-[#98a2b3] mt-2">This page is unpublished or does not exist.</p>
        <Link
          to="/"
          className="inline-block mt-5 px-7 py-2.5 rounded-full bg-[#f5b800] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const blocks = (page.content || '').split(/\n\s*\n/).filter(Boolean);

  return (
    <div className="max-w-3xl mx-auto px-5 py-14 space-y-6">
      <div className="text-center space-y-2.5">
        {page.kicker && (
          <p className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.2em] text-[#f5b800]">
            {page.kicker}
          </p>
        )}
        <h1 className="font-display text-[36px] md:text-[44px] font-bold uppercase text-white leading-tight">
          {page.title}
        </h1>
        {page.subtitle && (
          <p className="text-[15px] text-[#98a2b3] max-w-2xl mx-auto leading-relaxed">
            {page.subtitle}
          </p>
        )}
      </div>

      {page.coverImage && (
        <img
          src={
            page.coverImage.startsWith('/uploads/seed/hero-')
              ? '/images/hero-transmission.jpg'
              : page.coverImage
          }
          alt={page.title}
          className="w-full aspect-[16/9] object-cover rounded-[12px] border border-white/10"
        />
      )}

      {isHtmlContent(page.content || '') ? (
        <div
          className="rich-product-detail pt-2"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(page.content || '') }}
        />
      ) : (
        <div className="space-y-4 text-[15px] text-[#cbd5e1] leading-[1.9] pt-2">
          {blocks.map((block, idx) => {
            const trimmed = block.trim();
            if (trimmed.startsWith('## ')) {
              return (
                <h2 key={idx} className="font-tech text-[20px] font-bold text-[#f5b800] pt-3">
                  {trimmed.slice(3)}
                </h2>
              );
            }
            if (trimmed.startsWith('### ')) {
              return (
                <h3 key={idx} className="font-tech text-[17px] font-semibold text-white pt-2">
                  {trimmed.slice(4)}
                </h3>
              );
            }
            return (
              <p key={idx} className="whitespace-pre-line">
                {trimmed}
              </p>
            );
          })}
        </div>
      )}

      {page.ctaText && (
        <div className="pt-5 text-center">
          <Link
            to={page.ctaLink || '/shop'}
            className="inline-block px-8 py-3 rounded-full bg-white hover:bg-[#f5b800] text-[#0b0d10] font-tech text-[13px] font-bold uppercase tracking-wider transition-colors"
          >
            {page.ctaText}
          </Link>
        </div>
      )}
    </div>
  );
}

export function AboutPage() {
  return <CustomPageView defaultSlug="about" />;
}

export function ContactPage() {
  const { store, showToast } = useStore();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ name: '', email: '', subject: '', message: '' });
      showToast(res.message);
    } catch (err: any) {
      showToast(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 py-12 grid grid-cols-1 md:grid-cols-2 gap-10">
      <div>
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#f5b800] mb-2">
          DIRECT ENGINEERING DESK
        </p>
        <h1 className="font-display text-[36px] md:text-[42px] font-bold uppercase text-white">
          Contact Us
        </h1>
        <p className="text-[14px] text-[#98a2b3] mt-2 leading-relaxed">
          Need OEM part cross-referencing, wholesale quotes, or shipping updates? Send us a message
          and our transmission specialists will respond within 1 business day.
        </p>
        <div className="mt-7 space-y-4 text-[14px] text-[#cbd5e1]">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#f5b800] shrink-0 mt-0.5" />
            <span>{store?.address}</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-[#f5b800] shrink-0" />
            <span>{store?.email}</span>
          </div>
          {store?.phone && (
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-[#f5b800] shrink-0" />
              <span className="font-mono-tech">{store.phone}</span>
            </div>
          )}
          <div className="pt-2">
            <a
              href={buildWhatsAppUrl('Hi AutoTransPro, I have a question about your transmission parts.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-tech text-[13.5px] font-bold tracking-wide transition-colors shadow-lg"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span>Chat on WhatsApp ({DEFAULT_WHATSAPP_DISPLAY})</span>
            </a>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#12161e] border border-white/10 rounded-[14px] p-6 space-y-4"
      >
        <input
          type="text"
          required
          placeholder="Your Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
        />
        <input
          type="email"
          required
          placeholder="Email Address"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
        />
        <input
          type="text"
          placeholder="Subject / OEM Part Number"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="w-full bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
        />
        <textarea
          required
          rows={4}
          placeholder="How can we help?"
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full bg-[#0b0d10] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#64748b] outline-none focus:border-[#f5b800]"
        />
        <button
          type="submit"
          disabled={sending}
          className="w-full py-3 rounded-full bg-[#f5b800] hover:bg-[#ffcc29] text-[#0b0d10] font-tech text-[14px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

export function PoliciesPage() {
  return <CustomPageView defaultSlug="policies" />;
}
