export type ViewName = 'overview' | 'text' | 'voice' | 'video' | 'history';

export interface ModalityScores {
  text: number;
  voice: number;
  video: number;
}

export interface ModalityWeights {
  text: number;
  voice: number;
  video: number;
}

export interface EmotionAxis {
  name: string;
  pct: number;
  grad: string;
}

export interface TimelinePoint {
  time: string;
  text: number;
  voice: number;
  video: number;
  sentence: string;
  emotion: string;
  auCodes?: string;
}

export interface AspectItem {
  name: string;
  score: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface TextPreset {
  key: 'sarcastic' | 'glowing' | 'angry';
  label: string;
  shortLabel: string;
  text: string;
  score: number;
  conf: string;
  toneClass: string;
  aspects: AspectItem[];
}

export interface VocalTranscriptItem {
  ts: string;
  tone: string;
  pitchHz: number;
  text: string;
}

export interface HistorySession {
  id: string;
  title: string;
  modalities: string;
  score: number;
  verdict: string;
  date: string;
  mismatchTime?: string;
  mismatchExplanation: string;
  summaryVerdict: string;
  positiveMoment: { time: string; desc: string };
  negativeMoment: { time: string; desc: string };
  scores: ModalityScores;
  emotions: EmotionAxis[];
  timeline: TimelinePoint[];
}

export const INITIAL_EMOTIONS: EmotionAxis[] = [
  { name: 'Joy', pct: 46, grad: 'from-positive to-light-primary-container' },
  { name: 'Trust', pct: 62, grad: 'from-light-primary to-light-secondary' },
  { name: 'Surprise', pct: 34, grad: 'from-light-secondary-container to-light-primary' },
  { name: 'Sadness', pct: 12, grad: 'from-neutral-sentiment to-light-outline' },
  { name: 'Fear', pct: 9, grad: 'from-warning-amber to-light-secondary' },
  { name: 'Anger', pct: 28, grad: 'from-negative to-warning-amber' },
];

export const INITIAL_TIMELINE: TimelinePoint[] = [
  {
    time: '00:00',
    text: 0.42,
    voice: 0.35,
    video: 0.3,
    sentence: 'Starting the onboarding flow looks super clean.',
    emotion: 'Happy · 84%',
    auCodes: 'AU6 + AU12',
  },
  {
    time: '00:08',
    text: 0.85,
    voice: 0.72,
    video: 0.78,
    sentence: 'Dashboard charts load almost instantaneously!',
    emotion: 'Joy · 92%',
    auCodes: 'AU6 + AU12 + AU25',
  },
  {
    time: '00:18',
    text: 0.75,
    voice: -0.48,
    video: -0.62,
    sentence: 'Oh, fantastic, another 45-minute CSV setup step!',
    emotion: 'Angry · 82% (Sarcasm)',
    auCodes: 'AU4 + AU12',
  },
  {
    time: '00:28',
    text: -0.25,
    voice: -0.15,
    video: -0.1,
    sentence: 'I wish the permissions dialog explained scopes better.',
    emotion: 'Neutral · 68%',
    auCodes: 'AU1 + AU4',
  },
  {
    time: '00:38',
    text: 0.62,
    voice: 0.46,
    video: 0.52,
    sentence: 'Once connected, the team reports are genuinely helpful.',
    emotion: 'Happy · 79%',
    auCodes: 'AU6 + AU12',
  },
];

export const INITIAL_HISTORY: HistorySession[] = [
  {
    id: 'FF-204',
    title: 'Customer Onboarding Review',
    modalities: 'Text + Voice + Video',
    score: 0.34,
    verdict: 'Mixed Positive (Sarcasm Flagged)',
    date: 'Dec 26, 2026',
    mismatchTime: '00:18',
    mismatchExplanation:
      'Text reads positive ("Oh, fantastic, another 45-minute setup!"), while vocal pitch drops flat (-18%) and facial cues register Frustrated/Angry (82%).',
    summaryVerdict:
      'Cautiously positive: strong praise for UI speed, tempered by setup friction.',
    positiveMoment: {
      time: '00:08',
      desc: 'Genuine smile & energetic vocal pitch describing dashboard speed.',
    },
    negativeMoment: {
      time: '00:22',
      desc: 'Sarcastic remark about CSV export time paired with brow furrow.',
    },
    scores: { text: 0.68, voice: 0.18, video: 0.05 },
    emotions: INITIAL_EMOTIONS,
    timeline: INITIAL_TIMELINE,
  },
  {
    id: 'FF-203',
    title: 'Q4 Support Escalation Call',
    modalities: 'Voice + Text',
    score: -0.58,
    verdict: 'Negative',
    date: 'Dec 25, 2026',
    mismatchTime: '01:12',
    mismatchExplanation:
      'Polite phrasing in transcript ("Thanks for looking into it") contrasts with elevated pitch tension and sharp pause cadence during billing discussion.',
    summaryVerdict:
      'High churn risk: repeated frustration over billing sync delays and slow escalation.',
    positiveMoment: {
      time: '02:05',
      desc: 'Relief in tone when live specialist confirmed manual invoice refund.',
    },
    negativeMoment: {
      time: '01:12',
      desc: 'Elevated vocal energy (-9.4 dB) citing double-charge outage.',
    },
    scores: { text: -0.45, voice: -0.72, video: -0.55 },
    emotions: [
      { name: 'Joy', pct: 8, grad: 'from-positive to-light-primary-container' },
      { name: 'Trust', pct: 18, grad: 'from-light-primary to-light-secondary' },
      { name: 'Surprise', pct: 42, grad: 'from-light-secondary-container to-light-primary' },
      { name: 'Sadness', pct: 39, grad: 'from-neutral-sentiment to-light-outline' },
      { name: 'Fear', pct: 31, grad: 'from-warning-amber to-light-secondary' },
      { name: 'Anger', pct: 74, grad: 'from-negative to-warning-amber' },
    ],
    timeline: [
      {
        time: '00:00',
        text: -0.35,
        voice: -0.5,
        video: -0.42,
        sentence: 'Our billing dashboard has been locked since Tuesday morning.',
        emotion: 'Angry · 76%',
        auCodes: 'AU4 + AU7',
      },
      {
        time: '00:35',
        text: -0.68,
        voice: -0.82,
        video: -0.7,
        sentence: 'We were charged twice and the bot kept sending me in circles.',
        emotion: 'Angry · 89%',
        auCodes: 'AU4 + AU23',
      },
      {
        time: '01:12',
        text: 0.12,
        voice: -0.68,
        video: -0.58,
        sentence: 'Sure, thanks for escalating it after three days.',
        emotion: 'Frustrated · 81% (Sarcasm)',
        auCodes: 'AU4 + AU14',
      },
      {
        time: '01:45',
        text: -0.22,
        voice: -0.3,
        video: -0.25,
        sentence: 'I just need confirmation that the duplicate hold is reversed.',
        emotion: 'Tense · 64%',
        auCodes: 'AU1 + AU4',
      },
      {
        time: '02:05',
        text: 0.45,
        voice: 0.28,
        video: 0.34,
        sentence: 'Alright, seeing the refund receipt helps a lot. Thank you.',
        emotion: 'Relieved · 71%',
        auCodes: 'AU12',
      },
    ],
  },
  {
    id: 'FF-202',
    title: 'Beta Launch Keynote Clip',
    modalities: 'Video + Voice + Text',
    score: 0.81,
    verdict: 'Strongly Positive',
    date: 'Dec 24, 2026',
    mismatchTime: '00:24',
    mismatchExplanation:
      'Strong alignment across all three streams: enthusiastic copy, elevated pitch contour, and sustained Duchenne smiles.',
    summaryVerdict:
      'Strongly positive: high audience resonance with live workflow demo and latency benchmarks.',
    positiveMoment: {
      time: '00:24',
      desc: 'Peak vocal warmth and genuine smile during real-time dashboard reveal.',
    },
    negativeMoment: {
      time: '00:41',
      desc: 'Brief neutral dip while mentioning beta waitlist capacity.',
    },
    scores: { text: 0.86, voice: 0.78, video: 0.79 },
    emotions: [
      { name: 'Joy', pct: 88, grad: 'from-positive to-light-primary-container' },
      { name: 'Trust', pct: 82, grad: 'from-light-primary to-light-secondary' },
      { name: 'Surprise', pct: 54, grad: 'from-light-secondary-container to-light-primary' },
      { name: 'Sadness', pct: 4, grad: 'from-neutral-sentiment to-light-outline' },
      { name: 'Fear', pct: 6, grad: 'from-warning-amber to-light-secondary' },
      { name: 'Anger', pct: 3, grad: 'from-negative to-warning-amber' },
    ],
    timeline: [
      {
        time: '00:00',
        text: 0.78,
        voice: 0.74,
        video: 0.72,
        sentence: 'We are thrilled to finally share the new studio workspace.',
        emotion: 'Joy · 86%',
        auCodes: 'AU6 + AU12',
      },
      {
        time: '00:12',
        text: 0.84,
        voice: 0.81,
        video: 0.82,
        sentence: 'Teams cut review turnaround times in half during beta.',
        emotion: 'Trust · 88%',
        auCodes: 'AU6 + AU12',
      },
      {
        time: '00:24',
        text: 0.94,
        voice: 0.89,
        video: 0.92,
        sentence: 'Everything syncs instantaneously with zero manual tagging!',
        emotion: 'Joy · 96%',
        auCodes: 'AU6 + AU12 + AU25',
      },
      {
        time: '00:41',
        text: 0.42,
        voice: 0.35,
        video: 0.38,
        sentence: 'Waitlist seats roll out in weekly cohorts starting Monday.',
        emotion: 'Neutral · 72%',
        auCodes: 'AU12',
      },
      {
        time: '00:52',
        text: 0.88,
        voice: 0.82,
        video: 0.85,
        sentence: 'We cannot wait to see what your research team builds.',
        emotion: 'Joy · 90%',
        auCodes: 'AU6 + AU12',
      },
    ],
  },
];

export const TEXT_PRESETS: Record<'sarcastic' | 'glowing' | 'angry', TextPreset> = {
  sarcastic: {
    key: 'sarcastic',
    label: 'Sarcastic Review',
    shortLabel: 'Sarcastic',
    text: 'The interface looks gorgeous and loads super fast, though the pricing tier is a bit steep for solo creators. Oh, and waiting 45 minutes for CSV export was just delightful.',
    score: 0.14,
    conf: '89%',
    toneClass: 'bg-warning-soft text-on-warning-amber',
    aspects: [
      { name: 'UI & Speed', score: '+0.82', tone: 'positive' },
      { name: 'Pricing', score: '-0.35', tone: 'negative' },
      { name: 'Export Time', score: '-0.68', tone: 'negative' },
    ],
  },
  glowing: {
    key: 'glowing',
    label: 'Glowing Feedback',
    shortLabel: 'Glowing',
    text: 'FindField transformed our customer research workflow! Setup took under five minutes, the accuracy is remarkable, and support answered our question immediately.',
    score: 0.88,
    conf: '96%',
    toneClass: 'bg-positive-soft text-on-positive',
    aspects: [
      { name: 'Setup Speed', score: '+0.91', tone: 'positive' },
      { name: 'Accuracy', score: '+0.89', tone: 'positive' },
      { name: 'Support', score: '+0.84', tone: 'positive' },
    ],
  },
  angry: {
    key: 'angry',
    label: 'Angry Support Ticket',
    shortLabel: 'Angry',
    text: 'Unacceptable downtime right before our board meeting. Billing double-charged our card and the automated chat bot kept looping without helping.',
    score: -0.79,
    conf: '94%',
    toneClass: 'bg-negative-soft text-on-negative',
    aspects: [
      { name: 'Reliability', score: '-0.88', tone: 'negative' },
      { name: 'Billing', score: '-0.82', tone: 'negative' },
      { name: 'Support Bot', score: '-0.67', tone: 'negative' },
    ],
  },
};

export const INITIAL_VOCAL_TRANSCRIPT: VocalTranscriptItem[] = [
  {
    ts: '00:04',
    tone: 'Warm · 182 Hz',
    pitchHz: 182,
    text: 'Overall the workspace feels intuitive and very responsive.',
  },
  {
    ts: '00:18',
    tone: 'Flat / Tense · 138 Hz',
    pitchHz: 138,
    text: 'Oh, fantastic, another 45-minute setup step.',
  },
  {
    ts: '00:36',
    tone: 'Energetic · 194 Hz',
    pitchHz: 194,
    text: 'Once connected, the team reports are genuinely helpful.',
  },
];

export const POSITIVE_WORDS = new Set([
  'gorgeous',
  'fast',
  'transformed',
  'remarkable',
  'immediately',
  'delightful',
  'clean',
  'helpful',
  'intuitive',
  'responsive',
  'great',
  'love',
  'amazing',
  'awesome',
  'excellent',
  'smooth',
  'fantastic',
  'thrilled',
  'happy',
  'easy',
  'wonderful',
  'super',
  'instantaneously',
  'brilliant',
  'reliable',
  'clear',
]);

export const NEGATIVE_WORDS = new Set([
  'steep',
  'waiting',
  'unacceptable',
  'downtime',
  'double-charged',
  'looping',
  'angry',
  'broken',
  'slow',
  'frustrating',
  'terrible',
  'awful',
  'worst',
  'confusing',
  'expensive',
  'error',
  'failed',
  'bug',
  'delay',
  'delays',
  'locked',
  'missing',
  'friction',
  'bad',
  'hate',
  'never',
  'circles',
]);

export const SARCASM_PHRASES = [
  'oh, fantastic',
  'just delightful',
  'oh great',
  'yeah right',
  'another 45-minute',
  'thanks for escalating',
  'love waiting',
];

export interface TextAnalysisResult {
  score: number;
  conf: string;
  sarcasmDetected: boolean;
  posCount: number;
  negCount: number;
  aspects: AspectItem[];
  positiveKeywords?: string[];
  negativeKeywords?: string[];
  summaryVerdict?: string;
  mismatchExplanation?: string;
  emotions?: EmotionAxis[];
}

export function analyzeText(raw: string, presetKey?: 'sarcastic' | 'glowing' | 'angry'): TextAnalysisResult {
  if (presetKey && TEXT_PRESETS[presetKey]) {
    const p = TEXT_PRESETS[presetKey];
    return {
      score: p.score,
      conf: p.conf,
      sarcasmDetected: presetKey === 'sarcastic',
      posCount: 3,
      negCount: presetKey === 'glowing' ? 0 : 2,
      aspects: p.aspects,
    };
  }

  const lower = raw.toLowerCase();
  const tokens = raw.split(/\s+/).filter(Boolean);
  let posCount = 0;
  let negCount = 0;

  for (const token of tokens) {
    const clean = token.toLowerCase().replace(/[^a-z-]/g, '');
    if (POSITIVE_WORDS.has(clean)) posCount += 1;
    if (NEGATIVE_WORDS.has(clean)) negCount += 1;
  }

  const sarcasmDetected = SARCASM_PHRASES.some((phrase) => lower.includes(phrase));
  let score = (posCount - negCount) * 0.28;
  if (sarcasmDetected) {
    score = Math.min(score, 0.14);
  }
  score = Math.max(-1, Math.min(1, Number(score.toFixed(2))));

  const confValue = Math.min(98, 76 + (posCount + negCount) * 4);
  const uxTone: 'positive' | 'negative' | 'neutral' =
    lower.includes('fast') || lower.includes('clean') || lower.includes('gorgeous') || lower.includes('intuitive')
      ? 'positive'
      : lower.includes('slow') || lower.includes('broken') || lower.includes('confusing')
      ? 'negative'
      : score > 0.2
      ? 'positive'
      : score < -0.2
      ? 'negative'
      : 'neutral';

  const priceTone: 'positive' | 'negative' | 'neutral' =
    lower.includes('steep') || lower.includes('expensive') || lower.includes('billing') || lower.includes('charged')
      ? 'negative'
      : lower.includes('value') || lower.includes('affordable') || lower.includes('worth')
      ? 'positive'
      : 'neutral';

  const speedTone: 'positive' | 'negative' | 'neutral' =
    lower.includes('waiting') || lower.includes('45-minute') || lower.includes('delay') || lower.includes('downtime')
      ? 'negative'
      : lower.includes('instant') || lower.includes('five minutes') || lower.includes('immediately')
      ? 'positive'
      : score > 0.15
      ? 'positive'
      : score < -0.15
      ? 'negative'
      : 'neutral';

  const fmt = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`;

  const aspects: AspectItem[] = [
    {
      name: 'Product UX',
      score: fmt(uxTone === 'positive' ? 0.64 : uxTone === 'negative' ? -0.52 : 0.08),
      tone: uxTone,
    },
    {
      name: 'Pricing',
      score: fmt(priceTone === 'negative' ? -0.44 : priceTone === 'positive' ? 0.56 : 0.02),
      tone: priceTone,
    },
    {
      name: 'Reliability',
      score: fmt(speedTone === 'negative' ? -0.68 : speedTone === 'positive' ? 0.72 : 0.15),
      tone: speedTone,
    },
  ];

  return {
    score,
    conf: `${confValue}%`,
    sarcasmDetected,
    posCount,
    negCount,
    aspects,
  };
}

export function formatScore(val: number): string {
  return `${val >= 0 ? '+' : ''}${val.toFixed(2)}`;
}

export function getScoreToneClass(score: number): string {
  if (score >= 0.2) return 'bg-positive-soft text-on-positive';
  if (score <= -0.2) return 'bg-negative-soft text-on-negative';
  return 'bg-neutral-soft text-light-on-surface';
}

export function getVerdictLabel(score: number, sarcasmFlagged = false): string {
  if (sarcasmFlagged && score > -0.25) return 'Mixed Positive (Sarcasm Flagged)';
  if (score >= 0.6) return 'Strongly Positive';
  if (score >= 0.25) return 'Positive';
  if (score <= -0.5) return 'Negative';
  if (score <= -0.25) return 'Cautiously Negative';
  return 'Neutral / Mixed';
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
