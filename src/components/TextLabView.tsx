import { useRef, useState } from 'react';
import { FileUp, BrainCircuit, BookmarkPlus } from 'lucide-react';
import {
  formatScore,
  getScoreToneClass,
  NEGATIVE_WORDS,
  POSITIVE_WORDS,
  TEXT_PRESETS,
  type TextAnalysisResult,
} from '../data/studioData';

interface TextLabViewProps {
  textInput: string;
  analysis: TextAnalysisResult;
  apiError?: string | null;
  onTextChange: (val: string) => void;
  onSelectPreset: (key: 'sarcastic' | 'glowing' | 'angry') => void;
  onAnalyze: (text?: string) => void;
  onSaveToHistory: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function TextLabView({
  textInput,
  analysis,
  apiError,
  onTextChange,
  onSelectPreset,
  onAnalyze,
  onSaveToHistory,
  textareaRef,
}: TextLabViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const content = await file.text();
      const cleaned = file.name.toLowerCase().endsWith('.csv')
        ? content
            .split(/\r?\n/)
            .slice(1)
            .map((line) => line.replace(/^"|"$/g, '').trim())
            .filter(Boolean)
            .join(' ') || content.trim()
        : content.trim();
      setUploadedName(file.name);
      onTextChange(cleaned);
      onAnalyze(cleaned);
    } catch {
      setUploadedName(null);
    }
  };

  const words = textInput.trim() ? textInput.trim().split(/\s+/) : [];
  const dynamicPos = analysis.positiveKeywords?.length
    ? new Set(analysis.positiveKeywords.map((w) => w.toLowerCase().replace(/[^a-z-]/g, '')))
    : POSITIVE_WORDS;
  const dynamicNeg = analysis.negativeKeywords?.length
    ? new Set(analysis.negativeKeywords.map((w) => w.toLowerCase().replace(/[^a-z-]/g, '')))
    : NEGATIVE_WORDS;

  const handleSave = () => {
    onSaveToHistory();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <section className="flex flex-col gap-gutter-lg">
      {apiError && (
        <div
          role="alert"
          className="px-gutter-md py-gutter-sm rounded-lg bg-negative-soft text-on-negative font-label text-label-sm border border-negative/30"
        >
          {apiError}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <article className="lg:col-span-6 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Text Sentiment Analyzer
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Paste copy, drop a .txt/.csv file, or load a preset
            </p>
          </header>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            {(['sarcastic', 'glowing', 'angry'] as const).map((key) => {
              const p = TEXT_PRESETS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectPreset(key)}
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm hover:opacity-85 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${p.toneClass}`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <textarea
            ref={textareaRef}
            rows={5}
            value={textInput}
            onChange={(e) => onTextChange(e.target.value)}
            aria-label="Text sentiment input"
            className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest/90 p-gutter-md font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
          />

          <label
            htmlFor="text-file-upload"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFile(e.dataTransfer.files?.[0]);
            }}
            className="p-gutter-md rounded-md border-2 border-dashed border-light-outline-variant bg-light-surface-container-low/60 hover:border-light-primary cursor-pointer flex items-center justify-center gap-gutter-sm transition-colors"
          >
            <FileUp className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
            <span className="font-body text-body-md text-light-on-surface-variant">
              {uploadedName
                ? `Loaded ${uploadedName} — click or drop to replace`
                : 'Drop .txt or .csv batch file here, or click to browse'}
            </span>
            <input
              ref={fileInputRef}
              id="text-file-upload"
              type="file"
              accept=".txt,.csv"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <BookmarkPlus className="w-4 h-4 text-light-primary" aria-hidden="true" />
              <span className="font-label text-label-lg">
                {savedNotice ? 'Saved to History' : 'Save Run'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onAnalyze()}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary shadow-md hover:opacity-95 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <BrainCircuit className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-lg">Analyze Text</span>
            </button>
          </div>
        </article>

        <article className="lg:col-span-6 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">
                Phrase &amp; Aspect Analysis
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Inline polarity highlights &amp; confidence
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <span
                className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-md tabular-nums ${getScoreToneClass(analysis.score)}`}
              >
                {formatScore(analysis.score)}
              </span>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface font-mono text-mono-md tabular-nums">
                {analysis.conf} conf
              </span>
            </div>
          </header>

          {analysis.sarcasmDetected && (
            <div className="px-gutter-md py-gutter-xs rounded-md bg-warning-soft text-on-warning-amber font-label text-label-sm">
              Sarcasm cue detected — polarity dampened to reflect ironic phrasing.
            </div>
          )}

          <div className="p-gutter-md rounded-md bg-light-surface-container-lowest/85 border border-light-outline-variant/40 font-body text-body-md leading-relaxed text-light-on-surface">
            {words.length === 0 ? (
              <span className="text-light-on-surface-variant">
                Enter text or select a preset to see phrase-level highlights.
              </span>
            ) : (
              words.map((word, idx) => {
                const clean = word.toLowerCase().replace(/[^a-z-]/g, '');
                const isPos = dynamicPos.has(clean);
                const isNeg = dynamicNeg.has(clean);
                return (
                  <span key={`${idx}-${word}`}>
                    {isPos ? (
                      <span className="px-1 rounded bg-positive-soft text-on-positive font-medium">
                        {word}
                      </span>
                    ) : isNeg ? (
                      <span className="px-1 rounded bg-negative-soft text-on-negative font-medium">
                        {word}
                      </span>
                    ) : (
                      word
                    )}{' '}
                  </span>
                );
              })
            )}
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface">Aspect Breakdown</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              {analysis.aspects.map((a) => {
                const cls =
                  a.tone === 'positive'
                    ? 'bg-positive-soft text-on-positive'
                    : a.tone === 'negative'
                    ? 'bg-negative-soft text-on-negative'
                    : 'bg-neutral-soft text-light-on-surface';
                return (
                  <div
                    key={a.name}
                    className="p-gutter-sm rounded-md border border-light-outline-variant/40 bg-light-surface-container-lowest/85 flex items-center justify-between gap-2"
                  >
                    <span className="font-label text-label-sm text-light-on-surface">
                      {a.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-label-sm tabular-nums ${cls}`}
                    >
                      {a.score}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
