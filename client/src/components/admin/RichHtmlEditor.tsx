import React, { useRef, useState } from 'react';
import { Upload, Code2, Eye, Columns2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toPreviewHtml } from '../../lib/html';

interface RichHtmlEditorProps {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  altFallback?: string;
}

export function RichHtmlEditor({
  label,
  value,
  onChange,
  placeholder = '支持直接粘贴或编写 HTML 代码（如 <h2>、<p>、<table>、<img>），或使用上方工具栏快速插入…',
  rows = 9,
  required = false,
  altFallback = 'Image',
}: RichHtmlEditorProps) {
  const [mode, setMode] = useState<'code' | 'split' | 'preview'>('code');
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertSnippet = (before: string, after = '', defaultInner = '') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(value ? `${value}\n${before}${defaultInner}${after}` : `${before}${defaultInner}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || defaultInner;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const tags: string[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await apiRequest<{ url: string }>(
          '/api/admin/media/upload',
          { method: 'POST', body: fd },
          true
        );
        tags.push(`<p><img src="${res.url}" alt="${altFallback}" loading="lazy" /></p>`);
      }
      insertSnippet(tags.join('\n') + '\n');
    } catch (err: any) {
      alert(err.message || '图片上传失败');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {label && (
          <label className="text-[12px] font-semibold text-[#444]">{label}</label>
        )}
        <div className="inline-flex rounded-[6px] border border-[#dcdcdc] overflow-hidden text-[11.5px] bg-white">
          <button
            type="button"
            onClick={() => setMode('code')}
            className={`px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
              mode === 'code' ? 'bg-[#17263b] text-white' : 'text-[#555] hover:bg-[#f5f7fa]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>HTML 源码</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            className={`px-2.5 py-1 inline-flex items-center gap-1 border-x border-[#dcdcdc] cursor-pointer ${
              mode === 'split' ? 'bg-[#17263b] text-white' : 'text-[#555] hover:bg-[#f5f7fa]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>分栏预览</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
              mode === 'preview' ? 'bg-[#17263b] text-white' : 'text-[#555] hover:bg-[#f5f7fa]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>效果预览</span>
          </button>
        </div>
      </div>

      {/* Formatting Toolbar */}
      {mode !== 'preview' && (
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-t-[6px] border border-b-0 border-[#dcdcdc] bg-[#f8fafc] text-[11.5px]">
          <button
            type="button"
            onClick={() => insertSnippet('<h2>', '</h2>\n', 'Section Heading')}
            className="px-2 py-1 rounded bg-white border border-[#e2e8f0] hover:border-[#17263b] font-semibold text-[#17263b] cursor-pointer"
          >
            H2 标题
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('<h3>', '</h3>\n', 'Subheading')}
            className="px-2 py-1 rounded bg-white border border-[#e2e8f0] hover:border-[#17263b] font-semibold text-[#17263b] cursor-pointer"
          >
            H3 小标题
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('<strong>', '</strong>', '加粗文字')}
            className="px-2 py-1 rounded bg-white border border-[#e2e8f0] hover:border-[#17263b] font-bold text-[#17263b] cursor-pointer"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('<p>', '</p>\n', '段落正文')}
            className="px-2 py-1 rounded bg-white border border-[#e2e8f0] hover:border-[#17263b] text-[#334155] cursor-pointer"
          >
            段落
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('<ul>\n  <li>', '</li>\n  <li>要点二</li>\n</ul>\n', '要点一')}
            className="px-2 py-1 rounded bg-white border border-[#e2e8f0] hover:border-[#17263b] text-[#334155] cursor-pointer"
          >
            列表
          </button>
          <button
            type="button"
            onClick={() =>
              insertSnippet(
                '<table><tbody>\n  <tr><th>OEM Part Number</th><td>-</td></tr>\n  <tr><th>Condition</th><td>New</td></tr>\n  <tr><th>Fitment</th><td>Direct Replacement</td></tr>\n</tbody></table>\n'
              )
            }
            className="px-2 py-1 rounded bg-white border border-[#e2e8f0] hover:border-[#17263b] text-[#334155] cursor-pointer"
          >
            + 参数表
          </button>
          <label className="px-2.5 py-1 rounded bg-[#17263b] text-white hover:bg-[#0f172a] font-medium inline-flex items-center gap-1 cursor-pointer ml-auto">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? '上传中...' : '上传插图'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUploadImages(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      )}

      {/* Editor / Preview Area */}
      <div className={mode === 'split' ? 'grid grid-cols-1 lg:grid-cols-2 gap-3' : ''}>
        {mode !== 'preview' && (
          <textarea
            ref={textareaRef}
            rows={rows}
            required={required}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`w-full border border-[#dcdcdc] ${
              mode === 'code' ? 'rounded-b-[6px]' : 'rounded-[6px]'
            } px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed outline-none focus:border-[#17263b]`}
          />
        )}

        {mode !== 'code' && (
          <div className="rounded-[8px] bg-[#0f131b] border border-[#2a3140] p-4 max-h-[420px] overflow-y-auto">
            <div
              className="rich-product-detail"
              dangerouslySetInnerHTML={{ __html: toPreviewHtml(value) }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
