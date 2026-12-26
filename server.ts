import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  closeMongoConnection,
  getSessionsCollection,
  isMongoConfigured,
  type SessionDocument,
} from './server/mongo';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
  'audio/flac',
]);

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
]);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_TEXT_LENGTH = 12000;
const MAX_MEDIA_BASE64_LENGTH = 12 * 1024 * 1024; // ~9 MB raw binary

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clamp(n: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeString(val: unknown, maxLen = 500, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function isValidBase64(str: string): boolean {
  if (!str || str.length > MAX_MEDIA_BASE64_LENGTH) return false;
  return /^[A-Za-z0-9+/=]+$/.test(str);
}

function normalizeMime(mime: unknown): string {
  if (typeof mime !== 'string') return '';
  return mime.split(';')[0].trim().toLowerCase();
}

function handleGeminiError(err: unknown, res: Response, fallbackMessage: string) {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
      ? 403
      : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
      ? 429
      : message.includes('NOT_FOUND')
      ? 404
      : 500;

  if (status === 403) {
    return res.status(403).json({
      error: 'Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
    });
  }
  if (status === 429) {
    return res.status(429).json({
      error: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    });
  }
  console.error('[FindField API Error]', message);
  return res.status(status).json({ error: fallbackMessage });
}

function parseJsonResponse<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(getGeminiClient()),
      mongoConfigured: isMongoConfigured(),
    });
  });

  const SESSION_ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const ALLOWED_GRADS = new Set([
    'from-positive to-light-primary-container',
    'from-light-primary to-light-secondary',
    'from-light-secondary-container to-light-primary',
    'from-neutral-sentiment to-light-outline',
    'from-warning-amber to-light-secondary',
    'from-negative to-warning-amber',
  ]);

  function sanitizeSessionInput(body: unknown): Omit<SessionDocument, 'createdAt'> | null {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    const raw = body as Record<string, unknown>;
    const id = sanitizeString(raw.id, 32);
    if (!SESSION_ID_RE.test(id)) return null;

    const scoresObj = raw.scores && typeof raw.scores === 'object' ? (raw.scores as Record<string, unknown>) : {};
    const posObj =
      raw.positiveMoment && typeof raw.positiveMoment === 'object'
        ? (raw.positiveMoment as Record<string, unknown>)
        : {};
    const negObj =
      raw.negativeMoment && typeof raw.negativeMoment === 'object'
        ? (raw.negativeMoment as Record<string, unknown>)
        : {};

    const emotions = (Array.isArray(raw.emotions) ? raw.emotions : []).slice(0, 6).map((item) => {
      const e = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
      const gradStr = sanitizeString(e.grad, 80, 'from-light-primary to-light-secondary');
      return {
        name: sanitizeString(e.name, 24, 'Emotion'),
        pct: Math.round(clamp(e.pct, 0, 100, 0)),
        grad: ALLOWED_GRADS.has(gradStr) ? gradStr : 'from-light-primary to-light-secondary',
      };
    });

    const timeline = (Array.isArray(raw.timeline) ? raw.timeline : []).slice(0, 12).map((item) => {
      const t = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
      return {
        time: sanitizeString(t.time, 12, '00:00'),
        text: Number(clamp(t.text, -1, 1, 0).toFixed(2)),
        voice: Number(clamp(t.voice, -1, 1, 0).toFixed(2)),
        video: Number(clamp(t.video, -1, 1, 0).toFixed(2)),
        sentence: sanitizeString(t.sentence, 360, ''),
        emotion: sanitizeString(t.emotion, 64, 'Neutral'),
        auCodes: t.auCodes ? sanitizeString(t.auCodes, 40) : undefined,
      };
    });

    const mismatchTime = raw.mismatchTime ? sanitizeString(raw.mismatchTime, 12) : undefined;

    return {
      id,
      title: sanitizeString(raw.title, 120, 'Untitled Session'),
      modalities: sanitizeString(raw.modalities, 80, 'Text + Fusion'),
      score: Number(clamp(raw.score, -1, 1, 0).toFixed(2)),
      verdict: sanitizeString(raw.verdict, 80, 'Neutral / Mixed'),
      date: sanitizeString(raw.date, 40, new Date().toLocaleDateString('en-US')),
      ...(mismatchTime ? { mismatchTime } : {}),
      mismatchExplanation: sanitizeString(raw.mismatchExplanation, 600, ''),
      summaryVerdict: sanitizeString(raw.summaryVerdict, 400, ''),
      positiveMoment: {
        time: sanitizeString(posObj.time, 12, '00:08'),
        desc: sanitizeString(posObj.desc, 300, ''),
      },
      negativeMoment: {
        time: sanitizeString(negObj.time, 12, '00:22'),
        desc: sanitizeString(negObj.desc, 300, ''),
      },
      scores: {
        text: Number(clamp(scoresObj.text, -1, 1, 0).toFixed(2)),
        voice: Number(clamp(scoresObj.voice, -1, 1, 0).toFixed(2)),
        video: Number(clamp(scoresObj.video, -1, 1, 0).toFixed(2)),
      },
      emotions,
      timeline,
    };
  }

  function handleMongoError(err: unknown, res: Response, fallback: string) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === 'MONGO_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'MongoDB is not configured. Add MONGODB_URI in Settings > Secrets to enable database storage.',
      });
    }
    console.error('[FindField MongoDB Error]', msg);
    return res.status(500).json({ error: fallback });
  }

  // GET /api/sessions — list saved analysis sessions from MongoDB
  app.get('/api/sessions', async (_req: Request, res: Response) => {
    try {
      const col = await getSessionsCollection();
      const docs = await col
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(100)
        .toArray();
      return res.json({ sessions: docs });
    } catch (err) {
      return handleMongoError(err, res, 'Failed to load sessions from MongoDB.');
    }
  });

  // POST /api/sessions — save a new analysis session in MongoDB
  app.post('/api/sessions', async (req: Request, res: Response) => {
    const clean = sanitizeSessionInput(req.body);
    if (!clean) {
      return res.status(400).json({ error: 'Invalid session payload or ID format.' });
    }

    try {
      const col = await getSessionsCollection();
      const doc: SessionDocument = {
        ...clean,
        createdAt: new Date(),
      };
      await col.replaceOne({ id: doc.id }, doc, { upsert: true });
      return res.status(201).json({ session: clean });
    } catch (err) {
      return handleMongoError(err, res, 'Failed to save session to MongoDB.');
    }
  });

  // DELETE /api/sessions/:id — delete a saved session by exact validated ID
  app.delete('/api/sessions/:id', async (req: Request, res: Response) => {
    const id = sanitizeString(req.params.id, 32);
    if (!SESSION_ID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid session ID.' });
    }

    try {
      const col = await getSessionsCollection();
      const result = await col.deleteOne({ id });
      return res.json({ deleted: result.deletedCount > 0, id });
    } catch (err) {
      return handleMongoError(err, res, 'Failed to delete session from MongoDB.');
    }
  });

  // POST /api/analyze/text — real server-side multimodal text sentiment & sarcasm analysis
  app.post('/api/analyze/text', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const text = sanitizeString(req.body?.text, MAX_TEXT_LENGTH);
    if (!text) {
      return res.status(400).json({ error: 'Please provide non-empty text to analyze.' });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are FindField, a precise multimodal sentiment and sarcasm analysis engine. Analyze the user text strictly for polarity (-1.0 to +1.0), sarcasm cues, aspect-level sentiments (exactly 3 concise aspects), 6 core emotions (Joy, Trust, Surprise, Sadness, Fear, Anger as 0-100 integer percentages), and highlighted positive/negative keywords appearing verbatim in the text.',
        input: `Analyze this text and return structured sentiment telemetry:\n\n${text}`,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              score: { type: 'number', description: 'Polarity score from -1.0 to 1.0' },
              confidencePct: { type: 'integer', description: 'Confidence 50-99' },
              sarcasmDetected: { type: 'boolean' },
              posCount: { type: 'integer' },
              negCount: { type: 'integer' },
              summaryVerdict: { type: 'string' },
              mismatchExplanation: { type: 'string' },
              aspects: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    score: { type: 'number' },
                    tone: { type: 'string', enum: ['positive', 'negative', 'neutral'] },
                  },
                  required: ['name', 'score', 'tone'],
                },
              },
              emotions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    pct: { type: 'integer' },
                  },
                  required: ['name', 'pct'],
                },
              },
              positiveKeywords: { type: 'array', items: { type: 'string' } },
              negativeKeywords: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'score',
              'confidencePct',
              'sarcasmDetected',
              'posCount',
              'negCount',
              'summaryVerdict',
              'mismatchExplanation',
              'aspects',
              'emotions',
              'positiveKeywords',
              'negativeKeywords',
            ],
          },
        },
      });

      const data = parseJsonResponse<{
        score: number;
        confidencePct: number;
        sarcasmDetected: boolean;
        posCount: number;
        negCount: number;
        summaryVerdict: string;
        mismatchExplanation: string;
        aspects: { name: string; score: number; tone: 'positive' | 'negative' | 'neutral' }[];
        emotions: { name: string; pct: number }[];
        positiveKeywords: string[];
        negativeKeywords: string[];
      }>(interaction.output_text);

      const safeScore = Number(clamp(data.score, -1, 1, 0).toFixed(2));
      const safeConf = `${Math.round(clamp(data.confidencePct, 50, 99, 85))}%`;

      const emotionGrads: Record<string, string> = {
        Joy: 'from-positive to-light-primary-container',
        Trust: 'from-light-primary to-light-secondary',
        Surprise: 'from-light-secondary-container to-light-primary',
        Sadness: 'from-neutral-sentiment to-light-outline',
        Fear: 'from-warning-amber to-light-secondary',
        Anger: 'from-negative to-warning-amber',
      };

      const emotionNames = ['Joy', 'Trust', 'Surprise', 'Sadness', 'Fear', 'Anger'];
      const normalizedEmotions = emotionNames.map((name) => {
        const hit = Array.isArray(data.emotions)
          ? data.emotions.find((e) => e.name?.toLowerCase() === name.toLowerCase())
          : undefined;
        return {
          name,
          pct: Math.round(clamp(hit?.pct, 0, 100, 15)),
          grad: emotionGrads[name],
        };
      });

      const aspects = (Array.isArray(data.aspects) ? data.aspects : []).slice(0, 3).map((a) => {
        const s = Number(clamp(a.score, -1, 1, 0).toFixed(2));
        const tone: 'positive' | 'negative' | 'neutral' =
          a.tone === 'positive' || a.tone === 'negative' || a.tone === 'neutral'
            ? a.tone
            : s >= 0.2
            ? 'positive'
            : s <= -0.2
            ? 'negative'
            : 'neutral';
        return {
          name: sanitizeString(a.name, 40, 'Aspect'),
          score: `${s >= 0 ? '+' : ''}${s.toFixed(2)}`,
          tone,
        };
      });

      return res.json({
        score: safeScore,
        conf: safeConf,
        sarcasmDetected: Boolean(data.sarcasmDetected),
        posCount: Math.max(0, Math.round(clamp(data.posCount, 0, 200, 0))),
        negCount: Math.max(0, Math.round(clamp(data.negCount, 0, 200, 0))),
        summaryVerdict: sanitizeString(data.summaryVerdict, 260, 'Analysis completed.'),
        mismatchExplanation: sanitizeString(data.mismatchExplanation, 360, 'Evaluated via live sentiment model.'),
        aspects,
        emotions: normalizedEmotions,
        positiveKeywords: (Array.isArray(data.positiveKeywords) ? data.positiveKeywords : [])
          .slice(0, 40)
          .map((w) => sanitizeString(w, 40).toLowerCase())
          .filter(Boolean),
        negativeKeywords: (Array.isArray(data.negativeKeywords) ? data.negativeKeywords : [])
          .slice(0, 40)
          .map((w) => sanitizeString(w, 40).toLowerCase())
          .filter(Boolean),
      });
    } catch (err) {
      return handleGeminiError(err, res, 'Failed to analyze text. Please try again.');
    }
  });

  // POST /api/analyze/audio — real server-side audio transcription & vocal prosody sentiment analysis
  app.post('/api/analyze/audio', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const mimeType = normalizeMime(req.body?.mimeType);
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';

    if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
      return res.status(400).json({ error: 'Unsupported audio format. Please upload MP3, WAV, WebM, OGG, or M4A.' });
    }
    if (!isValidBase64(dataBase64)) {
      return res.status(400).json({ error: 'Audio payload is missing or exceeds the 9 MB limit.' });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are FindField Voice & Prosody Lab. Listen carefully to the audio clip, transcribe spoken segments with mm:ss timestamps, estimate vocal tone/pitch impressions, and score overall vocal sentiment polarity from -1.0 to +1.0.',
        input: [
          {
            type: 'audio',
            mime_type: mimeType,
            data: dataBase64,
          },
          {
            type: 'text',
            text: 'Analyze this audio clip for vocal sentiment, prosody cues, and timestamped transcript.',
          },
        ],
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              voiceScore: { type: 'number' },
              meanPitch: { type: 'string' },
              vocalEnergy: { type: 'string' },
              speakingRate: { type: 'string' },
              pauseFreq: { type: 'string' },
              summary: { type: 'string' },
              transcript: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    ts: { type: 'string' },
                    tone: { type: 'string' },
                    pitchHz: { type: 'integer' },
                    text: { type: 'string' },
                  },
                  required: ['ts', 'tone', 'pitchHz', 'text'],
                },
              },
            },
            required: ['voiceScore', 'meanPitch', 'vocalEnergy', 'speakingRate', 'pauseFreq', 'summary', 'transcript'],
          },
        },
      });

      const data = parseJsonResponse<{
        voiceScore: number;
        meanPitch: string;
        vocalEnergy: string;
        speakingRate: string;
        pauseFreq: string;
        summary: string;
        transcript: { ts: string; tone: string; pitchHz: number; text: string }[];
      }>(interaction.output_text);

      return res.json({
        voiceScore: Number(clamp(data.voiceScore, -1, 1, 0).toFixed(2)),
        meanPitch: sanitizeString(data.meanPitch, 24, '165 Hz'),
        vocalEnergy: sanitizeString(data.vocalEnergy, 24, '-14.0 dB'),
        speakingRate: sanitizeString(data.speakingRate, 24, '140 WPM'),
        pauseFreq: sanitizeString(data.pauseFreq, 24, '3.8 / min'),
        summary: sanitizeString(data.summary, 280, 'Audio prosody analyzed.'),
        transcript: (Array.isArray(data.transcript) ? data.transcript : []).slice(0, 12).map((item) => ({
          ts: sanitizeString(item.ts, 12, '00:00'),
          tone: sanitizeString(item.tone, 48, 'Neutral'),
          pitchHz: Math.round(clamp(item.pitchHz, 60, 450, 165)),
          text: sanitizeString(item.text, 400, ''),
        })),
      });
    } catch (err) {
      return handleGeminiError(err, res, 'Failed to analyze audio. Please try again.');
    }
  });

  // POST /api/analyze/video — real server-side facial expression & video/frame analysis
  app.post('/api/analyze/video', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const mimeType = normalizeMime(req.body?.mimeType);
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';
    const isImage = ALLOWED_IMAGE_MIMES.has(mimeType);
    const isVideo = ALLOWED_VIDEO_MIMES.has(mimeType);

    if (!isImage && !isVideo) {
      return res.status(400).json({ error: 'Unsupported media format. Please provide MP4, WebM, JPEG, PNG, or WebP.' });
    }
    if (!isValidBase64(dataBase64)) {
      return res.status(400).json({ error: 'Video/frame payload is missing or exceeds the 9 MB limit.' });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are FindField Video & Facial Expression Lab. Analyze visible facial expressions, probable FACS Action Units (e.g., AU6 + AU12), overall emotional polarity (-1.0 to +1.0), and produce up to 5 timeline observations.',
        input: [
          isImage
            ? { type: 'image', mime_type: mimeType, data: dataBase64 }
            : { type: 'video', mime_type: mimeType, data: dataBase64 },
          {
            type: 'text',
            text: 'Analyze facial expressions, emotional cues, and action unit markers in this clip or frame.',
          },
        ],
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              videoScore: { type: 'number' },
              dominantEmotion: { type: 'string' },
              confidencePct: { type: 'integer' },
              auCodes: { type: 'string' },
              summary: { type: 'string' },
              timeline: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    time: { type: 'string' },
                    text: { type: 'number' },
                    voice: { type: 'number' },
                    video: { type: 'number' },
                    sentence: { type: 'string' },
                    emotion: { type: 'string' },
                    auCodes: { type: 'string' },
                  },
                  required: ['time', 'text', 'voice', 'video', 'sentence', 'emotion', 'auCodes'],
                },
              },
            },
            required: ['videoScore', 'dominantEmotion', 'confidencePct', 'auCodes', 'summary', 'timeline'],
          },
        },
      });

      const data = parseJsonResponse<{
        videoScore: number;
        dominantEmotion: string;
        confidencePct: number;
        auCodes: string;
        summary: string;
        timeline: {
          time: string;
          text: number;
          voice: number;
          video: number;
          sentence: string;
          emotion: string;
          auCodes: string;
        }[];
      }>(interaction.output_text);

      return res.json({
        videoScore: Number(clamp(data.videoScore, -1, 1, 0).toFixed(2)),
        dominantEmotion: sanitizeString(data.dominantEmotion, 40, 'Neutral'),
        confidence: `${Math.round(clamp(data.confidencePct, 50, 99, 80))}%`,
        auCodes: sanitizeString(data.auCodes, 40, 'AU12'),
        summary: sanitizeString(data.summary, 280, 'Facial cues analyzed.'),
        timeline: (Array.isArray(data.timeline) ? data.timeline : []).slice(0, 5).map((pt) => ({
          time: sanitizeString(pt.time, 12, '00:00'),
          text: Number(clamp(pt.text, -1, 1, 0).toFixed(2)),
          voice: Number(clamp(pt.voice, -1, 1, 0).toFixed(2)),
          video: Number(clamp(pt.video, -1, 1, 0).toFixed(2)),
          sentence: sanitizeString(pt.sentence, 280, ''),
          emotion: sanitizeString(pt.emotion, 48, 'Neutral'),
          auCodes: sanitizeString(pt.auCodes, 32, 'AU12'),
        })),
      });
    } catch (err) {
      return handleGeminiError(err, res, 'Failed to analyze video or frame. Please try again.');
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`FindField server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    void closeMongoConnection().finally(() => {
      server.close(() => process.exit(0));
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start FindField server:', err);
  process.exit(1);
});
