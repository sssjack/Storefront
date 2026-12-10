export function isHtmlContent(text: string): boolean {
  return /<(p|div|h[1-6]|ul|ol|li|table|img|br|section|article|strong|b|span|a|hr)\b[^>]*>/i.test(
    text || ''
  );
}

export function sanitizeRichHtml(raw: string): string {
  return String(raw || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed|form|input|button)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(iframe|object|embed|input)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '$1="#"');
}

export function toPreviewHtml(raw: string): string {
  const val = String(raw || '');
  if (!val.trim()) {
    return '<p style="color:#64748b">暂无内容预览…</p>';
  }
  if (isHtmlContent(val)) {
    return sanitizeRichHtml(val);
  }
  return val
    .split('\n\n')
    .map((para) => `<p>${para.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')}</p>`)
    .join('');
}
