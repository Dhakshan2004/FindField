import { useEffect, useRef, useState } from 'react';
import { TopNavDock } from './components/TopNavDock';
import { ProcessingBanner } from './components/ProcessingBanner';
import { OverviewView } from './components/OverviewView';
import { TextLabView } from './components/TextLabView';
import { VoiceLabView } from './components/VoiceLabView';
import { VideoLabView } from './components/VideoLabView';
import { HistoryView } from './components/HistoryView';
import { ExportModal } from './components/ExportModal';
import {
  analyzeText,
  formatScore,
  getVerdictLabel,
  INITIAL_EMOTIONS,
  INITIAL_HISTORY,
  TEXT_PRESETS,
  type EmotionAxis,
  type HistorySession,
  type ModalityScores,
  type ModalityWeights,
  type TextAnalysisResult,
  type TimelinePoint,
  type ViewName,
} from './data/studioData';
import {
  analyzeTextApi,
  deleteSessionApi,
  fetchSessionsApi,
  saveSessionApi,
} from './lib/api';

const HISTORY_STORAGE_KEY = 'findfield_history';

function loadSavedHistory(): HistorySession[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return INITIAL_HISTORY;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Ensure loaded entries have required fields; fall back to defaults for missing properties
      return parsed.map((item) => {
        const base =
          INITIAL_HISTORY.find((h) => h.id === item.id) ?? INITIAL_HISTORY[0];
        return {
          ...base,
          ...item,
          scores: item.scores ?? base.scores,
          emotions: item.emotions ?? base.emotions,
          timeline: item.timeline ?? base.timeline,
          positiveMoment: item.positiveMoment ?? base.positiveMoment,
          negativeMoment: item.negativeMoment ?? base.negativeMoment,
        } as HistorySession;
      });
    }
  } catch {
    // Ignore storage errors
  }
  return INITIAL_HISTORY;
}

function saveHistory(items: HistorySession[]) {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewName>('overview');
  const [history, setHistory] = useState<HistorySession[]>(() => loadSavedHistory());
  const [activeSessionId, setActiveSessionId] = useState<string>(() => loadSavedHistory()[0]?.id ?? 'FF-204');
  const [weights, setWeights] = useState<ModalityWeights>({ text: 40, voice: 30, video: 30 });
  const [scores, setScores] = useState<ModalityScores>({ text: 0.68, voice: 0.18, video: 0.05 });
  const [emotions, setEmotions] = useState<EmotionAxis[]>(INITIAL_EMOTIONS);
  const [activeTimestampIdx, setActiveTimestampIdx] = useState<number>(2);

  const [quickText, setQuickText] = useState('Oh, fantastic, another 45-minute CSV setup step!');
  const [textInput, setTextInput] = useState(TEXT_PRESETS.sarcastic.text);
  const [textAnalysis, setTextAnalysis] = useState<TextAnalysisResult>(() =>
    analyzeText(TEXT_PRESETS.sarcastic.text, 'sarcastic')
  );

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);

  const [processing, setProcessing] = useState<{ visible: boolean; label: string; progress: number }>({
    visible: false,
    label: '',
    progress: 0,
  });
  const pipelineTimerRef = useRef<number | null>(null);
  const pipelineDoneRef = useRef<number | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);

  const [exportModal, setExportModal] = useState<{
    open: boolean;
    title: string;
    content: string;
    filename: string;
    mimeType: string;
    isPrintReport: boolean;
  }>({
    open: false,
    title: '',
    content: '',
    filename: 'findfield-export.json',
    mimeType: 'application/json',
    isPrintReport: false,
  });

  useEffect(() => {
    let active = true;
    fetchSessionsApi()
      .then((sessions) => {
        if (!active) return;
        setDbError(null);
        if (sessions.length > 0) {
          setHistory(sessions);
          setActiveSessionId(sessions[0].id);
          saveHistory(sessions);
        }
      })
      .catch((err) => {
        if (!active) return;
        setDbError(err instanceof Error ? err.message : 'Unable to connect to MongoDB.');
      });

    return () => {
      active = false;
      if (pipelineTimerRef.current) window.clearInterval(pipelineTimerRef.current);
      if (pipelineDoneRef.current) window.clearTimeout(pipelineDoneRef.current);
    };
  }, []);

  const activeSession =
    history.find((h) => h.id === activeSessionId) ?? history[0] ?? INITIAL_HISTORY[0];

  const runPipeline = (label: string, onDone: () => void) => {
    if (pipelineTimerRef.current) window.clearInterval(pipelineTimerRef.current);
    if (pipelineDoneRef.current) window.clearTimeout(pipelineDoneRef.current);

    let pct = 10;
    setProcessing({ visible: true, label, progress: pct });

    pipelineTimerRef.current = window.setInterval(() => {
      pct += 30;
      if (pct >= 100) {
        if (pipelineTimerRef.current) {
          window.clearInterval(pipelineTimerRef.current);
          pipelineTimerRef.current = null;
        }
        setProcessing({ visible: true, label, progress: 100 });
        pipelineDoneRef.current = window.setTimeout(() => {
          setProcessing({ visible: false, label: '', progress: 0 });
          onDone();
        }, 180);
      } else {
        setProcessing({ visible: true, label, progress: pct });
      }
    }, 120);
  };

  const handleRunDemo = () => {
    runPipeline('Running multimodal fusion...', () => {
      const demo = INITIAL_HISTORY[0];
      setActiveSessionId(demo.id);
      setScores(demo.scores);
      setEmotions(demo.emotions);
      setActiveTimestampIdx(2);
      setActiveView('overview');
    });
  };

  const handleNewAnalysis = () => {
    setActiveView('text');
    window.setTimeout(() => {
      textAreaRef.current?.focus();
    }, 60);
  };

  const handleQuickPreset = (key: 'sarcastic' | 'glowing' | 'angry') => {
    const preset = TEXT_PRESETS[key];
    setQuickText(preset.text);
    setTextInput(preset.text);
    setTextAnalysis(analyzeText(preset.text, key));
    setScores((prev) => ({ ...prev, text: preset.score }));
  };

  const executeTextAnalysis = async (value: string, label: string, navigateToText: boolean) => {
    setApiError(null);
    if (pipelineTimerRef.current) window.clearInterval(pipelineTimerRef.current);
    if (pipelineDoneRef.current) window.clearTimeout(pipelineDoneRef.current);

    let pct = 15;
    setProcessing({ visible: true, label, progress: pct });
    pipelineTimerRef.current = window.setInterval(() => {
      pct = Math.min(88, pct + 18);
      setProcessing({ visible: true, label, progress: pct });
    }, 180);

    try {
      const result = await analyzeTextApi(value);
      if (pipelineTimerRef.current) {
        window.clearInterval(pipelineTimerRef.current);
        pipelineTimerRef.current = null;
      }
      setProcessing({ visible: true, label, progress: 100 });
      setTextInput(value);
      setTextAnalysis(result);
      setScores((prev) => ({ ...prev, text: result.score }));
      if (result.emotions?.length) {
        setEmotions(result.emotions);
      }
      pipelineDoneRef.current = window.setTimeout(() => {
        setProcessing({ visible: false, label: '', progress: 0 });
        if (navigateToText) setActiveView('text');
      }, 160);
    } catch (err) {
      if (pipelineTimerRef.current) {
        window.clearInterval(pipelineTimerRef.current);
        pipelineTimerRef.current = null;
      }
      setProcessing({ visible: false, label: '', progress: 0 });
      setApiError(err instanceof Error ? err.message : 'Failed to analyze text.');
      if (navigateToText) setActiveView('text');
    }
  };

  const handleQuickAnalyze = () => {
    const current = quickText.trim() || TEXT_PRESETS.sarcastic.text;
    void executeTextAnalysis(current, 'Scoring quick studio input...', true);
  };

  const handleTextPreset = (key: 'sarcastic' | 'glowing' | 'angry') => {
    setApiError(null);
    const preset = TEXT_PRESETS[key];
    setTextInput(preset.text);
    setQuickText(preset.text);
    const result = analyzeText(preset.text, key);
    setTextAnalysis(result);
    setScores((prev) => ({ ...prev, text: preset.score }));
  };

  const handleAnalyzeText = (overrideText?: string) => {
    const value = (overrideText ?? textInput).trim();
    if (!value) {
      setApiError('Please enter some text before analyzing.');
      return;
    }
    void executeTextAnalysis(value, 'Analyzing text with studio backend...', false);
  };

  const handleSaveTextRun = () => {
    const snippet = textInput.trim().slice(0, 44) || 'Custom Text Analysis';
    const id = `FF-${Math.floor(205 + Math.random() * 790)}`;
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const newSession: HistorySession = {
      id,
      title: snippet.length === 44 ? `${snippet}...` : snippet,
      modalities: 'Text + Fusion',
      score: textAnalysis.score,
      verdict: getVerdictLabel(textAnalysis.score, textAnalysis.sarcasmDetected),
      date: today,
      mismatchTime: textAnalysis.sarcasmDetected ? '00:18' : undefined,
      mismatchExplanation:
        textAnalysis.mismatchExplanation ||
        (textAnalysis.sarcasmDetected
          ? 'Ironic phrasing detected in submitted copy — polarity adjusted downward to reflect sarcastic intent.'
          : `Submitted copy scored ${formatScore(textAnalysis.score)} with ${textAnalysis.conf} confidence across ${textAnalysis.posCount} positive and ${textAnalysis.negCount} negative cue tokens.`),
      summaryVerdict:
        textAnalysis.summaryVerdict ||
        `${getVerdictLabel(textAnalysis.score, textAnalysis.sarcasmDetected)}: derived from live Text Lab analysis (${textAnalysis.conf} confidence).`,
      positiveMoment: {
        time: '00:08',
        desc: `Primary positive cue aspect: ${textAnalysis.aspects.find((a) => a.tone === 'positive')?.name ?? 'Overall phrasing'}.`,
      },
      negativeMoment: {
        time: '00:22',
        desc: `Primary friction aspect: ${textAnalysis.aspects.find((a) => a.tone === 'negative')?.name ?? 'No major negative cues'}.`,
      },
      scores: { ...scores, text: textAnalysis.score },
      emotions: [...emotions],
      timeline: activeSession.timeline,
    };

    const next = [newSession, ...history];
    setHistory(next);
    setActiveSessionId(newSession.id);
    saveHistory(next);
    saveSessionApi(newSession)
      .then(() => setDbError(null))
      .catch((err) => {
        setDbError(err instanceof Error ? err.message : 'Failed to save session to MongoDB.');
      });
  };

  const handleOpenSession = (id: string) => {
    const found = history.find((h) => h.id === id);
    if (!found) return;
    setActiveSessionId(found.id);
    setScores(found.scores);
    setEmotions(found.emotions);
    setActiveTimestampIdx(2);
    setActiveView('overview');
  };

  const handleDeleteSession = (id: string) => {
    const next = history.filter((h) => h.id !== id);
    setHistory(next);
    saveHistory(next);
    setCompareIds((prev) => prev.filter((x) => x !== id));
    if (activeSessionId === id && next.length > 0) {
      setActiveSessionId(next[0].id);
    }
    deleteSessionApi(id)
      .then(() => setDbError(null))
      .catch((err) => {
        setDbError(err instanceof Error ? err.message : 'Failed to delete session from MongoDB.');
      });
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      const next = prev.length >= 2 ? prev.slice(1) : [...prev];
      next.push(id);
      return next;
    });
  };

  const computeFusedScore = () => {
    const totalW = weights.text + weights.voice + weights.video || 1;
    return (scores.text * weights.text + scores.voice * weights.voice + scores.video * weights.video) / totalW;
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        app: 'FindField',
        session: activeSession.id,
        title: activeSession.title,
        weights,
        scores,
        emotions,
        timeline: activeSession.timeline,
      },
      null,
      2
    );
    setExportModal({
      open: true,
      title: 'Export JSON',
      content: payload,
      filename: `findfield-${activeSession.id.toLowerCase()}.json`,
      mimeType: 'application/json',
      isPrintReport: false,
    });
  };

  const handleExportCsv = () => {
    const rows = [
      'time,text_polarity,voice_polarity,video_polarity,emotion,sentence',
      ...activeSession.timeline.map(
        (r) => `${r.time},${r.text},${r.voice},${r.video},"${r.emotion}","${r.sentence.replace(/"/g, '""')}"`
      ),
    ].join('\n');
    setExportModal({
      open: true,
      title: 'Export CSV',
      content: rows,
      filename: `findfield-${activeSession.id.toLowerCase()}.csv`,
      mimeType: 'text/csv;charset=utf-8',
      isPrintReport: false,
    });
  };

  const handleExportReport = () => {
    const fused = computeFusedScore();
    const report = [
      'FINDFIELD MULTIMODAL SENTIMENT REPORT',
      `Session: ${activeSession.title} (#${activeSession.id})`,
      `Fused Polarity: ${formatScore(fused)}`,
      `Weights: Text ${weights.text}% / Voice ${weights.voice}% / Video ${weights.video}%`,
      '',
      'EXECUTIVE VERDICT:',
      activeSession.summaryVerdict,
      '',
      `TOP POSITIVE (${activeSession.positiveMoment.time}):`,
      activeSession.positiveMoment.desc,
      '',
      `TOP NEGATIVE (${activeSession.negativeMoment.time}):`,
      activeSession.negativeMoment.desc,
    ].join('\n');
    setExportModal({
      open: true,
      title: 'Executive Print Report — FindField',
      content: report,
      filename: `findfield-${activeSession.id.toLowerCase()}-report.txt`,
      mimeType: 'text/plain;charset=utf-8',
      isPrintReport: true,
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopNavDock
        activeView={activeView}
        onSelectView={setActiveView}
        onRunDemo={handleRunDemo}
        onNewAnalysis={handleNewAnalysis}
      />

      <ProcessingBanner
        visible={processing.visible}
        label={processing.label}
        progress={processing.progress}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
        {activeView === 'overview' && (
          <OverviewView
            session={activeSession}
            weights={weights}
            scores={scores}
            emotions={emotions}
            activeTimestampIdx={activeTimestampIdx}
            quickText={quickText}
            onQuickTextChange={setQuickText}
            onSelectQuickPreset={handleQuickPreset}
            onQuickAnalyze={handleQuickAnalyze}
            onWeightChange={(key, val) => setWeights((prev) => ({ ...prev, [key]: val }))}
            onSelectTimestamp={setActiveTimestampIdx}
          />
        )}

        {activeView === 'text' && (
          <TextLabView
            textInput={textInput}
            analysis={textAnalysis}
            apiError={apiError}
            onTextChange={setTextInput}
            onSelectPreset={handleTextPreset}
            onAnalyze={handleAnalyzeText}
            onSaveToHistory={handleSaveTextRun}
            textareaRef={textAreaRef}
          />
        )}

        {activeView === 'voice' && (
          <VoiceLabView
            onVoiceScoreUpdate={(nextScore) =>
              setScores((prev) => ({ ...prev, voice: nextScore }))
            }
          />
        )}

        {activeView === 'video' && (
          <VideoLabView
            sessionTitle={activeSession.title}
            timeline={activeSession.timeline}
            onVideoAnalysisUpdate={(videoScore: number, nextTimeline?: TimelinePoint[]) => {
              setScores((prev) => ({ ...prev, video: videoScore }));
              if (nextTimeline && nextTimeline.length > 0) {
                setHistory((prev) =>
                  prev.map((item) =>
                    item.id === activeSession.id ? { ...item, timeline: nextTimeline } : item
                  )
                );
              }
            }}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            history={history}
            compareIds={compareIds}
            dbError={dbError}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => setCompareIds([])}
            onOpenSession={handleOpenSession}
            onDeleteSession={handleDeleteSession}
            onExportJson={handleExportJson}
            onExportCsv={handleExportCsv}
            onExportReport={handleExportReport}
          />
        )}
      </main>

      <ExportModal
        open={exportModal.open}
        title={exportModal.title}
        content={exportModal.content}
        filename={exportModal.filename}
        mimeType={exportModal.mimeType}
        isPrintReport={exportModal.isPrintReport}
        onClose={() => setExportModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
