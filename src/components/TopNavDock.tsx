import { AudioLines, PlayCircle, Plus } from 'lucide-react';
import type { ViewName } from '../data/studioData';

interface TopNavDockProps {
  activeView: ViewName;
  onSelectView: (view: ViewName) => void;
  onRunDemo: () => void;
  onNewAnalysis: () => void;
}

const NAV_ITEMS: { key: ViewName; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'text', label: 'Text Lab' },
  { key: 'voice', label: 'Voice Lab' },
  { key: 'video', label: 'Video Lab' },
  { key: 'history', label: 'History' },
];

export function TopNavDock({
  activeView,
  onSelectView,
  onRunDemo,
  onNewAnalysis,
}: TopNavDockProps) {
  return (
    <header className="sticky top-0 z-30 px-gutter-md lg:px-gutter-xl pt-gutter-md pb-gutter-sm no-print">
      <div className="max-w-7xl mx-auto px-gutter-md py-gutter-sm rounded-full studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-wrap items-center justify-between gap-gutter-sm">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectView('overview')}
          className="flex items-center gap-gutter-sm shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-full"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-light-primary via-light-primary-container to-light-secondary flex items-center justify-center text-light-on-primary shadow-md shrink-0">
            <AudioLines className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-title text-title-lg text-light-on-surface whitespace-nowrap">
            FindField
          </span>
        </button>

        {/* Centered Pill Navigation */}
        <nav
          aria-label="Studio Navigation"
          className="flex flex-wrap items-center gap-gutter-xs p-1 rounded-full bg-light-surface-container-low/90 border border-light-outline-variant/40"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectView(item.key)}
                className={`px-gutter-md py-1.5 rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  active
                    ? 'bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Global Quick Actions */}
        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={onRunDemo}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/60 text-light-primary hover:bg-light-surface-container-low transition-colors duration-150 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <PlayCircle className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">Demo</span>
          </button>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary shadow-md hover:opacity-95 transition-opacity duration-150 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">New</span>
          </button>
        </div>
      </div>
    </header>
  );
}
