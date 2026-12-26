import { useEffect, useRef, useState } from 'react';
import { FileVideo, SkipForward, Camera, CameraOff, ScanFace, RefreshCw, Activity } from 'lucide-react';
import type { TimelinePoint } from '../data/studioData';
import { analyzeVideoApi } from '../lib/api';

interface VideoLabViewProps {
  sessionTitle: string;
  timeline: TimelinePoint[];
  onVideoAnalysisUpdate: (videoScore: number, timeline?: TimelinePoint[]) => void;
}

const SAMPLE_SUBJECT_SRC = '/src/assets/images/onboarding_interview_subject_1798252878574.jpg';

const FRAME_STATES = [
  { time: '00:08 / 00:45', label: 'Happy · 92%', au: 'AU6 + AU12' },
  { time: '00:18 / 00:45', label: 'Angry · 82%', au: 'AU4 + AU12' },
  { time: '00:28 / 00:45', label: 'Neutral · 68%', au: 'AU1 + AU4' },
  { time: '00:38 / 00:45', label: 'Surprised · 74%', au: 'AU1 + AU2 + AU5' },
];

export function VideoLabView({ sessionTitle, timeline, onVideoAnalysisUpdate }: VideoLabViewProps) {
  const [showOverlay, setShowOverlay] = useState(true);
  const [frameIdx, setFrameIdx] = useState(3);
  const [liveBadge, setLiveBadge] = useState<{ label: string; au: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [webcamActive, setWebcamActive] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [activeIdx, setActiveIdx] = useState(2);

  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (webcamVideoRef.current) {
      webcamVideoRef.current.srcObject = null;
    }
    setWebcamActive(false);
  };

  const runVideoBackend = async (blob: Blob, mimeType?: string) => {
    setApiError(null);
    setIsAnalyzing(true);
    try {
      const result = await analyzeVideoApi(blob, mimeType);
      setLiveBadge({
        label: `${result.dominantEmotion} · ${result.confidence}`,
        au: result.auCodes,
      });
      onVideoAnalysisUpdate(
        result.videoScore,
        result.timeline.length > 0 ? result.timeline : undefined
      );
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to analyze video or frame.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeActiveFrame = async () => {
    setApiError(null);
    if (webcamActive && webcamVideoRef.current) {
      const v = webcamVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = v.videoWidth || 640;
      canvas.height = v.videoHeight || 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) void runVideoBackend(blob, 'image/jpeg');
      }, 'image/jpeg', 0.85);
      return;
    }

    try {
      const resp = await fetch(SAMPLE_SUBJECT_SRC);
      const blob = await resp.blob();
      await runVideoBackend(blob, blob.type || 'image/jpeg');
    } catch {
      setApiError('Unable to load frame image for analysis.');
    }
  };

  const handleToggleWebcam = async () => {
    setApiError(null);
    if (webcamActive) {
      stopWebcam();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setApiError('Webcam API is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setWebcamActive(true);
      setVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      requestAnimationFrame(() => {
        if (webcamVideoRef.current) {
          webcamVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setApiError('Camera permission denied. Use Step Frame or upload a video.');
    }
  };

  const handleVideoUpload = (file: File | undefined) => {
    if (!file) return;
    stopWebcam();
    setApiError(null);
    const url = URL.createObjectURL(file);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setVideoName(file.name);
    void runVideoBackend(file, file.type || 'video/mp4');
  };

  const currentFrame = FRAME_STATES[frameIdx];
  const overlayLabel = liveBadge ? liveBadge.label : currentFrame.label;
  const overlayAu = liveBadge ? liveBadge.au : currentFrame.au;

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
        <article className="lg:col-span-7 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">
                Video &amp; Facial Expression Lab
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Upload .mp4/.webm or toggle live webcam stream
              </p>
            </div>
            <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
              <input
                type="checkbox"
                checked={showOverlay}
                onChange={(e) => setShowOverlay(e.target.checked)}
                className="rounded text-light-secondary focus:ring-light-secondary"
              />
              <span className="font-label text-label-lg text-light-on-surface">Facial Overlay</span>
            </label>
          </header>

          <div className="relative w-full aspect-video rounded-md overflow-hidden bg-gradient-to-br from-light-primary via-light-primary-container to-light-secondary flex items-center justify-center">
            {webcamActive ? (
              <video
                ref={webcamVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : videoUrl ? (
              <video src={videoUrl} controls className="w-full h-full object-contain bg-light-on-surface" />
            ) : !imageError ? (
              <>
                <img
                  src={SAMPLE_SUBJECT_SRC}
                  alt={`Sample subject for ${sessionTitle}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-gutter-md flex items-end justify-between text-white">
                  <span className="font-title text-title-md">
                    Sample Subject: {sessionTitle}
                  </span>
                  <span className="font-mono text-mono-md opacity-90 tabular-nums">
                    {currentFrame.time}
                  </span>
                </div>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-light-on-primary p-gutter-lg text-center">
                <ScanFace className="w-12 h-12 opacity-80 mb-gutter-xs" aria-hidden="true" />
                <span className="font-title text-title-md">Sample Subject: {sessionTitle}</span>
                <span className="font-mono text-mono-md opacity-80 tabular-nums mt-gutter-xs">
                  {currentFrame.time}
                </span>
              </div>
            )}

            {showOverlay && !videoUrl && (
              <div
                className="absolute w-36 h-40 sm:w-44 sm:h-48 border-2 border-light-surface-container-lowest rounded-md pointer-events-none flex flex-col justify-between p-gutter-xs shadow-lg"
                style={{ top: '12%', left: '41%' }}
              >
                <span className="font-label text-label-sm px-gutter-xs py-0.5 rounded bg-light-secondary text-light-on-secondary self-start tabular-nums">
                  {overlayLabel}
                </span>
                <span className="font-label text-label-sm px-gutter-xs py-0.5 rounded bg-light-on-surface/75 text-light-surface self-end tabular-nums">
                  {overlayAu}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <label
                htmlFor="video-file-upload"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low cursor-pointer transition-colors"
              >
                <FileVideo className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <span className="font-label text-label-lg">
                  {videoName ? 'Replace Video' : 'Upload .mp4/.webm'}
                </span>
                <input
                  id="video-file-upload"
                  type="file"
                  accept=".mp4,.webm,video/*"
                  className="hidden"
                  onChange={(e) => handleVideoUpload(e.target.files?.[0])}
                />
              </label>

              <button
                type="button"
                onClick={() => void handleToggleWebcam()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                {webcamActive ? (
                  <CameraOff className="w-4 h-4 text-negative" aria-hidden="true" />
                ) : (
                  <Camera className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                )}
                <span className="font-label text-label-lg">
                  {webcamActive ? 'Stop Webcam' : 'Live Webcam'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void handleAnalyzeActiveFrame()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low disabled:opacity-60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                {isAnalyzing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Activity className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="font-label text-label-lg">
                  {isAnalyzing ? 'Analyzing...' : 'Analyze Frame'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLiveBadge(null);
                  setFrameIdx((prev) => (prev + 1) % FRAME_STATES.length);
                }}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary shadow-sm hover:opacity-95 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <SkipForward className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-label-lg">Step Frame</span>
              </button>
            </div>
          </div>
        </article>

        <article className="lg:col-span-5 p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-title text-title-lg text-light-on-surface">Dual-Stream Sync</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Facial expressions paired with extracted audio
            </p>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            {timeline.map((pt, i) => {
              const selected = i === activeIdx;
              return (
                <button
                  key={pt.time}
                  type="button"
                  onClick={() => {
                    setActiveIdx(i);
                    setLiveBadge(null);
                    setFrameIdx(i % FRAME_STATES.length);
                  }}
                  className={`text-left p-gutter-sm rounded-md border flex flex-col gap-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    selected
                      ? 'bg-light-surface-container-lowest border-light-primary shadow-sm'
                      : 'bg-light-surface-container-lowest/85 border-light-outline-variant/40 hover:bg-light-surface-container-lowest'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-md text-light-primary tabular-nums">
                      {pt.time}
                    </span>
                    <span className="font-label text-label-sm text-light-secondary">
                      {pt.emotion}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface">{pt.sentence}</p>
                </button>
              );
            })}
          </div>
        </article>
      </div>
    </section>
  );
}
