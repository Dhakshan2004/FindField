import type {
  AspectItem,
  EmotionAxis,
  HistorySession,
  TimelinePoint,
  VocalTranscriptItem,
} from '../data/studioData';

export interface TextApiResponse {
  score: number;
  conf: string;
  sarcasmDetected: boolean;
  posCount: number;
  negCount: number;
  summaryVerdict: string;
  mismatchExplanation: string;
  aspects: AspectItem[];
  emotions: EmotionAxis[];
  positiveKeywords: string[];
  negativeKeywords: string[];
}

export interface AudioApiResponse {
  voiceScore: number;
  meanPitch: string;
  vocalEnergy: string;
  speakingRate: string;
  pauseFreq: string;
  summary: string;
  transcript: VocalTranscriptItem[];
}

export interface VideoApiResponse {
  videoScore: number;
  dominantEmotion: string;
  confidence: string;
  auCodes: string;
  summary: string;
  timeline: TimelinePoint[];
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }
  return payload;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read media file.'));
    reader.readAsDataURL(blob);
  });
}

export async function analyzeTextApi(text: string): Promise<TextApiResponse> {
  return postJson<TextApiResponse>('/api/analyze/text', { text });
}

export async function analyzeAudioApi(blob: Blob, mimeType?: string): Promise<AudioApiResponse> {
  const dataBase64 = await blobToBase64(blob);
  return postJson<AudioApiResponse>('/api/analyze/audio', {
    mimeType: mimeType || blob.type || 'audio/webm',
    dataBase64,
  });
}

export async function analyzeVideoApi(blob: Blob, mimeType?: string): Promise<VideoApiResponse> {
  const dataBase64 = await blobToBase64(blob);
  return postJson<VideoApiResponse>('/api/analyze/video', {
    mimeType: mimeType || blob.type || 'video/mp4',
    dataBase64,
  });
}

export async function fetchSessionsApi(): Promise<HistorySession[]> {
  const response = await fetch('/api/sessions');
  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    sessions?: HistorySession[];
  };
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }
  return Array.isArray(payload.sessions) ? payload.sessions : [];
}

export async function saveSessionApi(session: HistorySession): Promise<HistorySession> {
  const data = await postJson<{ session: HistorySession }>('/api/sessions', session);
  return data.session;
}

export async function deleteSessionApi(id: string): Promise<void> {
  const response = await fetch(`/api/sessions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const payload = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }
}
