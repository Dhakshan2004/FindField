import { useEffect, useRef, useState } from 'react';
import { Mic, Square, FileAudio, RefreshCw } from 'lucide-react';
import { INITIAL_VOCAL_TRANSCRIPT, type VocalTranscriptItem } from '../data/studioData';
import { analyzeAudioApi } from '../lib/api';

interface VoiceLabViewProps {
  onVoiceScoreUpdate: (score: number) => void;
}

const DEFAULT_BARS = Array.from({ length: 28 }, (_, i) => 20 + Math.round(Math.sin(i * 0.6) * 28 + 24));

export function VoiceLabView({ onVoiceScoreUpdate }: VoiceLabViewProps) {
  const [bars, setBars] = useState<number[]>(DEFAULT_BARS);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [micStatus, setMicStatus] = useState('Ready for MediaRecorder capture');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState<string | null>(null);
  const [meanPitch, setMeanPitch] = useState('168 Hz');
  const [vocalEnergy, setVocalEnergy] = useState('-14.2 dB');
  const [speakingRate, setSpeakingRate] = useState('142 WPM');
  const [pauseFreq, setPauseFreq] = useState('4.2 / min');
  const [transcript, setTranscript] = useState<VocalTranscriptItem[]>(INITIAL_VOCAL_TRANSCRIPT);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const chunksRef = useRef<Blob[]>([]);

  const cleanupCapture = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupCapture();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const sendAudioToBackend = async (blob: Blob, label: string) => {
    setApiError(null);
    setIsAnalyzing(true);
    setMicStatus(`Analyzing ${label} on server...`);
    try {
      const result = await analyzeAudioApi(blob, blob.type || 'audio/webm');
      setMeanPitch(result.meanPitch);
      setVocalEnergy(result.vocalEnergy);
      setSpeakingRate(result.speakingRate);
      setPauseFreq(result.pauseFreq);
      if (result.transcript.length > 0) {
        setTranscript(result.transcript);
      }
      onVoiceScoreUpdate(result.voiceScore);
      setMicStatus(result.summary || `Analyzed ${label}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze audio.';
      setApiError(msg);
      setMicStatus('Audio analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleRecord = async () => {
    setApiError(null);
    if (isRecording) {
      cleanupCapture();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setApiError('Microphone capture is unavailable in this browser. Upload an .mp3 or .wav file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      startTimeRef.current = Date.now();

      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          setAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
          setAudioName('Recorded Microphone Clip');
          void sendAudioToBackend(blob, 'recorded clip');
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      setIsRecording(true);
      setMicStatus('Capturing live audio prosody...');

      const draw = () => {
        analyser.getByteFrequencyData(data);
        const nextBars = Array.from({ length: 28 }, (_, i) => {
          const val = data[i % data.length] ?? 0;
          return Math.max(12, Math.round((val / 255) * 84));
        });
        setBars(nextBars);
        rafRef.current = requestAnimationFrame(draw);
      };
      rafRef.current = requestAnimationFrame(draw);
    } catch {
      setApiError('Microphone permission denied. Please allow mic access or upload an .mp3 / .wav file.');
    }
  };

  const handleAudioUpload = (file: File | undefined) => {
    if (!file) return;
    setApiError(null);
    const url = URL.createObjectURL(file);
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setAudioName(file.name);
    setBars(Array.from({ length: 28 }, (_, i) => 18 + Math.round(Math.abs(Math.sin(i * 0.45)) * 62)));
    void sendAudioToBackend(file, file.name);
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
        <article className="lg:col-span-5 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Voice &amp; Prosody Lab
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Record live microphone audio or upload .mp3 / .wav
            </p>
          </header>

          <div className="p-gutter-md rounded-md bg-gradient-to-br from-light-primary/10 via-light-surface-container-low to-light-secondary/15 border border-light-outline-variant/40 flex flex-col items-center gap-gutter-md">
            <div className="w-full h-24 flex items-center justify-center gap-1" aria-hidden="true">
              {bars.map((h, i) => (
                <div
                  key={i}
                  className="w-1.5 rounded-full bg-gradient-to-t from-light-primary to-light-secondary transition-all duration-150"
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void handleToggleRecord()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary shadow-md hover:opacity-95 disabled:opacity-60 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                {isAnalyzing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : isRecording ? (
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="font-label text-label-lg">
                  {isAnalyzing ? 'Analyzing...' : isRecording ? 'Stop & Analyze' : 'Start Recording'}
                </span>
              </button>

              <label
                htmlFor="audio-file-upload"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low cursor-pointer transition-colors"
              >
                <FileAudio className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <span className="font-label text-label-lg">Upload .mp3/.wav</span>
                <input
                  id="audio-file-upload"
                  type="file"
                  accept=".mp3,.wav,audio/*"
                  className="hidden"
                  onChange={(e) => handleAudioUpload(e.target.files?.[0])}
                />
              </label>
            </div>

            <p className="font-label text-label-sm text-light-on-surface-variant text-center">
              {micStatus}
            </p>

            {audioUrl && (
              <div className="w-full pt-gutter-xs">
                {audioName && (
                  <span className="block font-label text-label-sm text-light-on-surface mb-1 truncate">
                    {audioName}
                  </span>
                )}
                <audio controls src={audioUrl} className="w-full h-9" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="p-gutter-sm rounded-md bg-light-surface-container-low">
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Mean Pitch
              </span>
              <span className="font-title text-title-lg text-light-primary tabular-nums">
                {meanPitch}
              </span>
            </div>
            <div className="p-gutter-sm rounded-md bg-light-surface-container-low">
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Vocal Energy
              </span>
              <span className="font-title text-title-lg text-light-secondary tabular-nums">
                {vocalEnergy}
              </span>
            </div>
            <div className="p-gutter-sm rounded-md bg-light-surface-container-low">
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Speaking Rate
              </span>
              <span className="font-title text-title-lg text-light-on-surface tabular-nums">
                {speakingRate}
              </span>
            </div>
            <div className="p-gutter-sm rounded-md bg-light-surface-container-low">
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Pause Frequency
              </span>
              <span className="font-title text-title-lg text-on-warning-amber tabular-nums">
                {pauseFreq}
              </span>
            </div>
          </div>
        </article>

        <article className="lg:col-span-7 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Timestamped Vocal Transcript
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Prosody tags aligned to spoken segments
            </p>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            {transcript.map((item, idx) => (
              <div
                key={`${item.ts}-${idx}`}
                className="p-gutter-sm rounded-md bg-light-surface-container-lowest/85 border border-light-outline-variant/40 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-md text-light-primary tabular-nums">
                    {item.ts}
                  </span>
                  <span className="font-label text-label-sm px-2 py-0.5 rounded-full bg-light-surface-container text-light-secondary tabular-nums">
                    {item.tone}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface">{item.text}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
