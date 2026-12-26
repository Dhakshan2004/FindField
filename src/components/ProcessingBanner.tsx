import { RefreshCw } from 'lucide-react';

interface ProcessingBannerProps {
  visible: boolean;
  label: string;
  progress: number;
}

export function ProcessingBanner({ visible, label, progress }: ProcessingBannerProps) {
  if (!visible) return null;

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-xl mt-gutter-sm no-print">
      <div className="p-gutter-md rounded-lg studio-glass border border-light-primary/30 shadow-md">
        <div className="flex items-center justify-between gap-gutter-md mb-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <RefreshCw className="w-4 h-4 text-light-primary animate-spin" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">{label}</span>
          </div>
          <span className="font-mono text-mono-md text-light-primary tabular-nums">{progress}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
