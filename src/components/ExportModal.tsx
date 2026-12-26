import { useState } from 'react';
import { X, Copy, Download, Printer } from 'lucide-react';
import { downloadTextFile } from '../data/studioData';

interface ExportModalProps {
  open: boolean;
  title: string;
  content: string;
  filename: string;
  mimeType: string;
  isPrintReport?: boolean;
  onClose: () => void;
}

export function ExportModal({
  open,
  title,
  content,
  filename,
  mimeType,
  isPrintReport = false,
  onClose,
}: ExportModalProps) {
  const [copyFeedback, setCopyFeedback] = useState('');

  if (!open) return null;

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(content)
        .then(() => setCopyFeedback('Copied to clipboard'))
        .catch(() => setCopyFeedback('Copy unavailable in this context'));
    } else {
      setCopyFeedback('Copy unavailable in this context');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/40 backdrop-blur-sm flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-xl studio-glass border border-light-surface-container-lowest shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-2">
          <h3 id="export-modal-title" className="font-title text-title-lg text-light-on-surface">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="w-8 h-8 rounded-full bg-light-surface-container-low flex items-center justify-center text-light-on-surface hover:bg-light-surface-container transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <pre className="max-h-80 overflow-auto p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant/50 font-mono text-mono-md text-light-on-surface whitespace-pre-wrap">
          {content}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-on-positive">{copyFeedback}</span>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {isPrintReport && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-label-lg">Print</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadTextFile(filename, content, mimeType)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-lg">Download</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary shadow-sm hover:opacity-95 transition-opacity"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-lg">Copy Output</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
