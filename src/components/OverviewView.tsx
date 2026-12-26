import { useRef } from 'react';
import { Crosshair, Activity } from 'lucide-react';
import {
  formatScore,
  TEXT_PRESETS,
  type EmotionAxis,
  type HistorySession,
  type ModalityScores,
  type ModalityWeights,
} from '../data/studioData';

interface OverviewViewProps {
  session: HistorySession;
  weights: ModalityWeights;
  scores: ModalityScores;
  emotions: EmotionAxis[];
  activeTimestampIdx: number;
  quickText: string;
  onQuickTextChange: (val: string) => void;
  onSelectQuickPreset: (key: 'sarcastic' | 'glowing' | 'angry') => void;
  onQuickAnalyze: () => void;
  onWeightChange: (key: keyof ModalityWeights, val: number) => void;
  onSelectTimestamp: (idx: number) => void;
}

const TIMELINE_XS = [70, 230, 390, 550, 710];

export function OverviewView({
  session,
  weights,
  scores,
  emotions,
  activeTimestampIdx,
  quickText,
  onQuickTextChange,
  onSelectQuickPreset,
  onQuickAnalyze,
  onWeightChange,
  onSelectTimestamp,
}: OverviewViewProps) {
  const timelineRef = useRef<SVGSVGElement | null>(null);

  const totalW = weights.text + weights.voice + weights.video || 1;
  const fused = (scores.text * weights.text + scores.voice * weights.voice + scores.video * weights.video) / totalW;
  const normalized = Math.max(0.05, Math.min(1, (fused + 1) / 2));
  const strokeDashoffset = 314.16 * (1 - normalized);

  const fusionBadgeText =
    fused >= 0.25 ? 'Positive' : fused <= -0.25 ? 'Negative' : 'Neutral / Mixed';

  const yFor = (val: number) => 100 - val * 68;
  const timeline = session.timeline;

  const buildPath = (key: 'text' | 'voice' | 'video') =>
    timeline
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${TIMELINE_XS[i] ?? 70 + i * 160} ${yFor(pt[key]).toFixed(1)}`)
      .join(' ');

  const buildArea = (key: 'text' | 'voice' | 'video') => {
    const lastX = TIMELINE_XS[timeline.length - 1] ?? 710;
    return `${buildPath(key)} L ${lastX} 170 L ${TIMELINE_XS[0]} 170 Z`;
  };

  const handleJumpMismatch = () => {
    const mismatchIdx = timeline.findIndex((pt) => pt.time === session.mismatchTime);
    onSelectTimestamp(mismatchIdx >= 0 ? mismatchIdx : Math.min(2, timeline.length - 1));
    timelineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const highlightIdx = timeline.findIndex((pt) => pt.time === session.mismatchTime);
  const highlightX = highlightIdx >= 0 ? (TIMELINE_XS[highlightIdx] ?? 390) - 60 : 330;

  return (
    <section className="flex flex-col gap-gutter-lg">
      {/* Row 1: Asymmetric Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Left Stage: Quick Studio Command & Sarcasm Alert */}
        <article className="lg:col-span-7 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-primary font-label text-label-sm">
                  Session #{session.id}
                </span>
                {session.mismatchTime && (
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-soft text-on-warning-amber font-label text-label-sm tabular-nums">
                    {session.verdict.includes('Sarcasm') ? 'Sarcasm Alert' : 'Key Shift'} ·{' '}
                    {session.mismatchTime}
                  </span>
                )}
              </div>
              {session.mismatchTime && (
                <button
                  type="button"
                  onClick={handleJumpMismatch}
                  className="inline-flex items-center gap-gutter-xs text-label-lg font-label text-light-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
                >
                  <Crosshair className="w-4 h-4" aria-hidden="true" />
                  <span>Jump to {session.mismatchTime}</span>
                </button>
              )}
            </div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
              {session.title}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-prose">
              {session.mismatchExplanation}
            </p>
          </div>

          {/* Quick Inline Analyzer Bar */}
          <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest/90 border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Quick Studio Test
              </span>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {(['sarcastic', 'glowing', 'angry'] as const).map((key) => {
                  const preset = TEXT_PRESETS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectQuickPreset(key)}
                      className={`px-2.5 py-1 rounded-full font-label text-label-sm hover:opacity-85 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${preset.toneClass}`}
                    >
                      {preset.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onQuickAnalyze();
              }}
              className="flex flex-col sm:flex-row gap-gutter-sm"
            >
              <input
                type="text"
                value={quickText}
                onChange={(e) => onQuickTextChange(e.target.value)}
                className="flex-1 rounded-full border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                aria-label="Quick sentiment text input"
              />
              <button
                type="submit"
                className="shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-xs rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary shadow-md hover:opacity-95 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <Activity className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-label-lg">Analyze</span>
              </button>
            </form>
          </div>
        </article>

        {/* Right Stage: Vibrant Blue-to-Purple Gradient Fusion Card */}
        <article className="lg:col-span-5 p-gutter-lg rounded-xl bg-gradient-to-br from-light-primary via-light-primary-container to-light-secondary text-light-on-primary shadow-xl flex flex-col justify-between gap-gutter-md">
          <header className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg">Weighted Fusion Score</h2>
              <p className="font-body text-body-md text-light-on-primary-container">
                Live multimodal calibration
              </p>
            </div>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-sm shrink-0">
              {fusionBadgeText}
            </span>
          </header>

          <div className="flex flex-col sm:flex-row items-center gap-gutter-lg">
            {/* Circular Gauge */}
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="314.16"
                  strokeDashoffset={strokeDashoffset.toFixed(1)}
                  className="transition-all duration-150"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-headline text-headline-lg tabular-nums">
                  {formatScore(fused)}
                </span>
                <span className="font-label text-label-sm text-light-on-primary-container">
                  Polarity
                </span>
              </div>
            </div>

            {/* Modality Subscores */}
            <div className="flex-1 w-full flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-primary-container">Text</span>
                <span className="font-mono text-mono-md tabular-nums">
                  {formatScore(scores.text)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-primary-container">
                  Voice
                </span>
                <span className="font-mono text-mono-md tabular-nums">
                  {formatScore(scores.voice)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-primary-container">
                  Video
                </span>
                <span className="font-mono text-mono-md tabular-nums">
                  {formatScore(scores.video)}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Weight Sliders */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-surface-container-lowest/25">
            {(['text', 'voice', 'video'] as const).map((key) => (
              <div key={key} className="flex items-center gap-gutter-sm">
                <label
                  htmlFor={`weight-${key}`}
                  className="w-12 font-label text-label-sm text-light-on-primary-container capitalize"
                >
                  {key}
                </label>
                <input
                  id={`weight-${key}`}
                  type="range"
                  min={0}
                  max={100}
                  value={weights[key]}
                  onChange={(e) => onWeightChange(key, Number(e.target.value))}
                  className="flex-1 studio-slider cursor-pointer"
                />
                <span className="w-10 text-right font-mono text-label-sm tabular-nums">
                  {weights[key]}%
                </span>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* Row 2: 6-Emotion Breakdown + Synchronized Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-4 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-title text-title-lg text-light-on-surface">Emotion Breakdown</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              6-axis affective distribution
            </p>
          </header>
          <div className="flex-1 flex flex-col justify-center gap-gutter-sm">
            {emotions.map((e) => (
              <div key={e.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-on-surface">{e.name}</span>
                  <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    {e.pct}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${e.grad} transition-all duration-150`}
                    style={{ width: `${e.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="lg:col-span-8 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">
                Synchronized Timeline
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Click any point to seek &amp; highlight transcript
              </p>
            </div>
            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-light-primary" />
                Text
              </span>
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-positive" />
                Voice
              </span>
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-light-secondary" />
                Video
              </span>
            </div>
          </header>

          <div className="w-full overflow-x-auto">
            <svg
              ref={timelineRef}
              viewBox="0 0 800 210"
              className="w-full min-w-[520px] h-52 select-none"
              role="img"
              aria-label="Multimodal sentiment timeline chart"
            >
              <defs>
                <linearGradient id="areaBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="areaPurple" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8A4CFC" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#8A4CFC" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line
                x1="48"
                y1="30"
                x2="770"
                y2="30"
                stroke="#C3C6D7"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <line x1="48" y1="100" x2="770" y2="100" stroke="#737686" strokeWidth="1" />
              <line
                x1="48"
                y1="170"
                x2="770"
                y2="170"
                stroke="#C3C6D7"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text x="8" y="34" fill="#434655" fontSize="11" fontFamily="Source Code Pro">
                +1.0
              </text>
              <text x="8" y="104" fill="#434655" fontSize="11" fontFamily="Source Code Pro">
                {' '}
                0.0
              </text>
              <text x="8" y="174" fill="#434655" fontSize="11" fontFamily="Source Code Pro">
                -1.0
              </text>
              <rect
                x={highlightX}
                y="20"
                width="120"
                height="160"
                rx="8"
                fill="#FEF3C7"
                opacity="0.6"
              />

              {/* Series paths */}
              <path d={buildArea('text')} fill="url(#areaBlue)" />
              <path d={buildArea('video')} fill="url(#areaPurple)" />
              <path
                d={buildPath('text')}
                fill="none"
                stroke="#004AC6"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={buildPath('voice')}
                fill="none"
                stroke="#10B981"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={buildPath('video')}
                fill="none"
                stroke="#712AE2"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive points */}
              {timeline.map((pt, i) => {
                const x = TIMELINE_XS[i] ?? 70 + i * 160;
                const isSelected = i === activeTimestampIdx;
                return (
                  <g
                    key={pt.time}
                    className="cursor-pointer"
                    onClick={() => onSelectTimestamp(i)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Seek to ${pt.time}: ${pt.emotion}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectTimestamp(i);
                      }
                    }}
                  >
                    <rect x={x - 32} y="15" width="64" height="190" fill="transparent" />
                    <line
                      x1={x}
                      y1="22"
                      x2={x}
                      y2="180"
                      stroke={isSelected ? '#2563EB' : 'transparent'}
                      strokeWidth="2"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={x}
                      cy={yFor(pt.text)}
                      r={isSelected ? 6 : 4}
                      fill="#004AC6"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <circle
                      cx={x}
                      cy={yFor(pt.voice)}
                      r={isSelected ? 6 : 4}
                      fill="#10B981"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <circle
                      cx={x}
                      cy={yFor(pt.video)}
                      r={isSelected ? 6 : 4}
                      fill="#712AE2"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={x}
                      y="200"
                      textAnchor="middle"
                      fill={isSelected ? '#004AC6' : '#434655'}
                      fontWeight={isSelected ? '700' : '500'}
                      fontSize="11"
                      fontFamily="Source Code Pro"
                    >
                      {pt.time}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
            {timeline.slice(0, 3).map((pt, i) => {
              const active = i === activeTimestampIdx;
              return (
                <button
                  key={pt.time}
                  type="button"
                  onClick={() => onSelectTimestamp(i)}
                  className={`text-left p-gutter-sm rounded-md border transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    active
                      ? 'bg-light-surface-container-lowest border-light-primary shadow-md'
                      : 'bg-light-surface-container-low/60 border-light-outline-variant/40 hover:bg-light-surface-container-lowest'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-xs mb-1">
                    <span className="font-mono text-mono-md text-light-primary tabular-nums">
                      {pt.time}
                    </span>
                    <span className="font-label text-label-sm text-light-secondary">
                      {pt.emotion}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface text-pretty">
                    {pt.sentence}
                  </p>
                </button>
              );
            })}
          </div>
        </article>
      </div>

      {/* Row 3: Horizontal Executive Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <div className="p-gutter-md rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-primary">Overall Verdict</span>
          <p className="font-body text-body-md text-light-on-surface text-pretty">
            {session.summaryVerdict}
          </p>
        </div>
        <div className="p-gutter-md rounded-xl bg-positive-soft/80 border border-positive/30 shadow-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-positive tabular-nums">
            Top Positive Moment ({session.positiveMoment.time})
          </span>
          <p className="font-body text-body-md text-on-positive text-pretty">
            {session.positiveMoment.desc}
          </p>
        </div>
        <div className="p-gutter-md rounded-xl bg-negative-soft/80 border border-negative/30 shadow-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-negative tabular-nums">
            Top Negative Moment ({session.negativeMoment.time})
          </span>
          <p className="font-body text-body-md text-on-negative text-pretty">
            {session.negativeMoment.desc}
          </p>
        </div>
      </div>
    </section>
  );
}
