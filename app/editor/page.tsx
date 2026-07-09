'use client';

import { useState, useCallback, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { Navbar } from '@/components/Navbar';
import { BeforeAfterSlider } from '@/components/BeforeAfterSlider';
import { UploadZone } from '@/components/UploadZone';
import { StyleCard } from '@/components/StyleCard';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { STYLES, ROOM_TYPES } from '@/lib/styles-data';
import { Sparkles, Download, RotateCcw, ChevronDown, Loader2, AlertCircle, Zap } from 'lucide-react';
import { ShimmerButton } from '@/components/aceternity/shimmer-button';
import { UpgradeModal } from '@/components/UpgradeModal';

type EditorState = 'empty' | 'uploading' | 'ready' | 'rendering' | 'done' | 'error';

interface RenderResult {
  renderId: string;
  outputUrls: string[];
  isWatermarked: boolean;
}

function EditorContent() {
  const searchParams = useSearchParams();
  const initialStyle = searchParams.get('style') ?? 'modern';

  const [state, setState] = useState<EditorState>('empty');
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadedImageLocal, setUploadedImageLocal] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState(initialStyle);
  const [selectedRoom, setSelectedRoom] = useState('living-room');
  const [strength, setStrength] = useState([0.7]);
  const [numVariations, setNumVariations] = useState(1);
  const [customPrompt, setCustomPrompt] = useState('');
  const [result, setResult] = useState<RenderResult | null>(null);
  const [activeVariation, setActiveVariation] = useState(0);
  const [renderProgress, setRenderProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<'insufficient_credits' | 'daily_limit'>('insufficient_credits');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const sseRef = useRef<EventSource | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fake progress animation during rendering
  const startProgressAnimation = useCallback(() => {
    setRenderProgress(0);
    progressTimerRef.current = setInterval(() => {
      setRenderProgress((p) => {
        if (p >= 88) {
          clearInterval(progressTimerRef.current!);
          return 88;
        }
        return p + (88 - p) * 0.06;
      });
    }, 300);
  }, []);

  const stopProgressAnimation = useCallback(() => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    setRenderProgress(100);
  }, []);

  // Upload file → get presigned URL → upload to S3
  const handleFile = useCallback(async (file: File) => {
    setState('uploading');
    const localUrl = URL.createObjectURL(file);
    setUploadedImageLocal(localUrl);

    try {
      const presignRes = await fetch('/api/uploads/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType: file.type, contentLength: file.size }),
      });
      if (!presignRes.ok) throw new Error('Failed to get upload URL');

      const { uploadUrl, fileUrl } = await presignRes.json();
      const uploadRes = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      if (!uploadRes.ok) throw new Error('Upload failed');

      setUploadedImageUrl(fileUrl);
      setState('ready');
    } catch {
      toast.error('Upload failed. Please try again.');
      setState('empty');
      setUploadedImageLocal(null);
    }
  }, []);

  // Start a render
  const handleGenerate = useCallback(async () => {
    if (!uploadedImageUrl || state === 'rendering') return;

    setState('rendering');
    setResult(null);
    setErrorMsg(null);
    startProgressAnimation();

    try {
      const res = await fetch('/api/renders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputImageUrl: uploadedImageUrl,
          style: selectedStyle,
          roomType: selectedRoom,
          prompt: customPrompt || undefined,
          strength: strength[0],
          numVariations,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 402) throw new Error('out_of_credits');
        if (res.status === 429) throw new Error(data.error ?? 'rate_limit');
        throw new Error(data.error ?? 'render_failed');
      }

      const { renderId } = data;

      // Subscribe to SSE stream for status updates
      sseRef.current?.close();
      const sse = new EventSource(`/api/renders/${renderId}/stream`);
      sseRef.current = sse;

      sse.onmessage = (event) => {
        const update = JSON.parse(event.data);

        if (update.status === 'done') {
          stopProgressAnimation();
          setResult({ renderId, outputUrls: update.outputImageUrls, isWatermarked: update.isWatermarked ?? true });
          setActiveVariation(0);
          setState('done');
          sse.close();
        } else if (update.status === 'failed' || update.status === 'error') {
          stopProgressAnimation();
          setErrorMsg(update.error ?? 'Render failed. Please try again.');
          setState('error');
          sse.close();
        } else if (update.status === 'timeout') {
          stopProgressAnimation();
          setErrorMsg('Render timed out. Please try again.');
          setState('error');
          sse.close();
        }
      };

      sse.onerror = () => {
        stopProgressAnimation();
        setErrorMsg('Connection lost. Please check your render history.');
        setState('error');
        sse.close();
      };
    } catch (err) {
      const msg = (err as Error).message;
      stopProgressAnimation();
      if (msg === 'out_of_credits') {
        setErrorMsg('out_of_credits');
        setUpgradeReason('insufficient_credits');
        setShowUpgradeModal(true);
      } else if (msg === 'daily_limit' || msg === 'rate_limit') {
        setErrorMsg('daily_limit');
        setUpgradeReason('daily_limit');
        setShowUpgradeModal(true);
      } else {
        setErrorMsg('Render failed. Please try again.');
      }
      setState('error');
    }
  }, [uploadedImageUrl, state, selectedStyle, selectedRoom, customPrompt, strength, numVariations, startProgressAnimation, stopProgressAnimation]);

  // Cleanup SSE on unmount
  useEffect(() => {
    return () => {
      sseRef.current?.close();
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, []);

  const handleDownload = useCallback(async () => {
    if (!result?.outputUrls[activeVariation]) return;
    const url = result.outputUrls[activeVariation];
    const a = document.createElement('a');
    a.href = url;
    a.download = `roomly-${selectedStyle}-redesign.jpg`;
    a.target = '_blank';
    a.click();
  }, [result, activeVariation, selectedStyle]);

  const handleReset = useCallback(() => {
    sseRef.current?.close();
    setState('empty');
    setUploadedImageUrl(null);
    setUploadedImageLocal(null);
    setResult(null);
    setErrorMsg(null);
    setRenderProgress(0);
  }, []);

  const activeOutputUrl = result?.outputUrls[activeVariation] ?? null;

  /* ── Canvas Area ── */
  const renderCanvas = () => {
    if (state === 'empty') {
      return (
        <UploadZone
          onFile={handleFile}
          className="h-full min-h-[400px] flex flex-col justify-center"
        />
      );
    }

    if (state === 'uploading') {
      return (
        <div className="h-full min-h-[400px] flex flex-col items-center justify-center gap-4 bg-stone-50 rounded-2xl border-2 border-dashed border-stone-200">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
          <p className="text-stone-500 text-sm">Uploading your photo...</p>
        </div>
      );
    }

    if (state === 'rendering') {
      return (
        <div className="h-full min-h-[400px] flex flex-col items-center justify-center gap-6 bg-stone-50 rounded-2xl border border-stone-100 p-8">
          {uploadedImageLocal && (
            <div className="relative w-full max-w-md">
              <img src={uploadedImageLocal} alt="Your room" className="w-full rounded-xl object-cover max-h-48 opacity-50 blur-sm" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-white/90 backdrop-blur-sm rounded-xl px-5 py-3 shadow-md flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-amber-500 animate-spin" />
                  <span className="text-stone-700 text-sm font-medium">Redesigning your room...</span>
                </div>
              </div>
            </div>
          )}
          <div className="w-full max-w-xs space-y-2">
            <Progress value={renderProgress} className="h-1.5" />
            <div className="flex justify-between text-xs text-stone-400">
              <span>AI is working</span>
              <span>~8–15 seconds</span>
            </div>
          </div>
        </div>
      );
    }

    if (state === 'error') {
      if (errorMsg === 'out_of_credits') {
        return (
          <div className="h-full min-h-[400px] flex flex-col items-center justify-center gap-5 bg-amber-50 rounded-2xl border border-amber-100 p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center">
              <Zap className="w-7 h-7 text-amber-500" />
            </div>
            <div>
              <h3 className="text-stone-800 font-semibold text-lg">Out of credits</h3>
              <p className="text-stone-500 text-sm mt-1">Upgrade to keep redesigning rooms.</p>
            </div>
            <div className="flex gap-3">
              <Link href="/#pricing">
                <Button className="bg-amber-500 hover:bg-amber-600 text-white">View plans</Button>
              </Link>
              <Button variant="outline" onClick={() => setState('ready')}>Go back</Button>
            </div>
          </div>
        );
      }

      if (errorMsg === 'daily_limit') {
        return (
          <div className="h-full min-h-[400px] flex flex-col items-center justify-center gap-5 bg-stone-50 rounded-2xl border border-stone-100 p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-stone-100 flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-stone-400" />
            </div>
            <div>
              <h3 className="text-stone-800 font-semibold text-lg">Daily free limit reached</h3>
              <p className="text-stone-500 text-sm mt-1">You&apos;ve used your 6 free renders for today. Come back tomorrow or upgrade.</p>
            </div>
            <div className="flex gap-3">
              <Link href="/#pricing">
                <Button className="bg-amber-500 hover:bg-amber-600 text-white">Upgrade for more</Button>
              </Link>
              <Button variant="outline" onClick={() => setState('ready')}>Go back</Button>
            </div>
          </div>
        );
      }

      return (
        <div className="h-full min-h-[400px] flex flex-col items-center justify-center gap-5 bg-red-50 rounded-2xl border border-red-100 p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-100 flex items-center justify-center">
            <AlertCircle className="w-7 h-7 text-red-400" />
          </div>
          <div>
            <h3 className="text-stone-800 font-semibold text-lg">Something went wrong</h3>
            <p className="text-stone-500 text-sm mt-1">{errorMsg ?? 'Render failed. Please try again.'}</p>
          </div>
          <Button variant="outline" onClick={() => setState('ready')}>Try again</Button>
        </div>
      );
    }

    if ((state === 'ready' || state === 'done') && uploadedImageLocal) {
      if (state === 'done' && activeOutputUrl) {
        return (
          <div className="flex flex-col gap-3 h-full">
            <BeforeAfterSlider
              beforeSrc={uploadedImageLocal}
              afterSrc={activeOutputUrl}
              className="w-full rounded-2xl flex-1 min-h-[320px]"
            />
            {/* Variation thumbnails */}
            {result && result.outputUrls.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {result.outputUrls.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveVariation(i)}
                    className={`shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${activeVariation === i ? 'border-amber-500 shadow-md' : 'border-transparent hover:border-stone-200'}`}
                  >
                    <img src={url} alt={`Variation ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }

      return (
        <div className="h-full min-h-[320px] flex flex-col items-center justify-center">
          <div className="relative w-full">
            <img src={uploadedImageLocal} alt="Your room" className="w-full rounded-2xl object-cover max-h-[480px]" />
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/20 to-transparent flex items-end p-4">
              <p className="text-white text-sm font-medium">Ready to redesign</p>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 gap-6">
        {/* Canvas */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-stone-800">Room Editor</h1>
              <p className="text-sm text-stone-400">Upload a photo and pick a style</p>
            </div>
            {(state === 'ready' || state === 'done' || state === 'error') && (
              <div className="flex items-center gap-2">
                {state === 'done' && result && (
                  <Button size="sm" onClick={handleDownload} variant="outline" className="gap-1.5">
                    <Download className="w-4 h-4" />
                    Download
                    {result.isWatermarked && <Badge variant="secondary" className="text-[10px] ml-1">watermarked</Badge>}
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={handleReset} className="gap-1.5 text-stone-500">
                  <RotateCcw className="w-4 h-4" />
                  New photo
                </Button>
                {(state === 'ready' || state === 'done') && (
                  <UploadZone onFile={handleFile} compact className="hidden sm:block" />
                )}
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[380px]">
            {renderCanvas()}
          </div>

          {/* Free tier notice */}
          {state === 'done' && result?.isWatermarked && (
            <div className="flex items-center justify-between bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
              <p className="text-sm text-amber-700">Free renders include a watermark. Upgrade for HD downloads.</p>
              <Link href="/#pricing">
                <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white text-xs">Upgrade</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Controls panel */}
        <div className="w-full lg:w-[320px] shrink-0 flex flex-col gap-5 bg-white rounded-2xl border border-stone-100 p-5 shadow-sm h-fit lg:sticky lg:top-24">
          {/* Room type */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-stone-600 uppercase tracking-wider">Room type</label>
            <Select value={selectedRoom} onValueChange={(v) => { if (v !== null) setSelectedRoom(v); }}>
              <SelectTrigger className="bg-stone-50 border-stone-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROOM_TYPES.map((r) => (
                  <SelectItem key={r.slug} value={r.slug}>
                    {r.icon} {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Style */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-stone-600 uppercase tracking-wider">Design style</label>
            <div className="grid grid-cols-2 gap-2">
              {STYLES.map((s) => (
                <StyleCard
                  key={s.slug}
                  style={s}
                  selected={selectedStyle === s.slug}
                  onSelect={setSelectedStyle}
                />
              ))}
            </div>
          </div>

          {/* Strength slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-stone-600 uppercase tracking-wider">Change strength</label>
              <span className="text-xs text-stone-400">{strength[0] < 0.4 ? 'Subtle' : strength[0] < 0.7 ? 'Balanced' : 'Dramatic'}</span>
            </div>
            <Slider
              value={strength}
              onValueChange={(v) => setStrength(Array.isArray(v) ? [...(v as number[])] : [v as number])}
              min={0.2}
              max={1.0}
              step={0.05}
              className="w-full"
            />
            <div className="flex justify-between text-[10px] text-stone-400">
              <span>Subtle</span>
              <span>Dramatic</span>
            </div>
          </div>

          {/* Variations */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-stone-600 uppercase tracking-wider">Variations</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => setNumVariations(n)}
                  className={`flex-1 h-9 rounded-lg text-sm font-medium transition-all border ${numVariations === n ? 'bg-amber-500 text-white border-amber-500 shadow-sm' : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-300'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Advanced / custom prompt */}
          <div>
            <button
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-600 transition-colors"
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              Advanced options
            </button>
            {showAdvanced && (
              <div className="mt-3 space-y-2">
                <label className="text-xs font-semibold text-stone-600 uppercase tracking-wider">Custom prompt</label>
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Add specific details... (optional)"
                  rows={3}
                  className="w-full text-sm bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-700 placeholder-stone-300 resize-none focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-amber-400"
                />
              </div>
            )}
          </div>

          {/* Generate button */}
          <ShimmerButton
            onClick={handleGenerate}
            disabled={!uploadedImageUrl || state === 'rendering' || state === 'uploading'}
            background="linear-gradient(135deg, #f59e0b, #f97316)"
            shimmerColor="rgba(255,255,255,0.4)"
            borderRadius="12px"
            className="w-full h-12 text-base font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed justify-center"
          >
            {state === 'rendering' ? (
              <><Loader2 className="w-5 h-5 animate-spin" />Redesigning...</>
            ) : state === 'done' ? (
              <><Sparkles className="w-5 h-5" />Redesign again</>
            ) : (
              <><Sparkles className="w-5 h-5" />Redesign room</>
            )}
          </ShimmerButton>

          {/* Credits note */}
          <p className="text-center text-xs text-stone-400">
            First render free · No account needed
          </p>
        </div>
      </div>

      <UpgradeModal
        open={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        reason={upgradeReason}
      />
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense>
      <EditorContent />
    </Suspense>
  );
}
