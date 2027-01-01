import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Eraser,
  Loader2,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import type { ChecklistItem, HealthResponse, ProcessingInfo } from '../types/api'
import { SAMPLE_MESSAGES } from '../utils/brief'

interface PasteAnalyzeStepProps {
  message: string
  onMessageChange: (value: string) => void
  onAnalyze: () => void
  isAnalyzing: boolean
  error: string | null
  isNetworkError: boolean
  processingInfo: ProcessingInfo | null
  health: HealthResponse | null
  checklist: ChecklistItem[]
}

export function PasteAnalyzeStep({
  message,
  onMessageChange,
  onAnalyze,
  isAnalyzing,
  error,
  isNetworkError,
  processingInfo,
  health,
  checklist,
}: PasteAnalyzeStepProps) {
  const activeBackend = processingInfo?.backend ?? health?.extractor_backend ?? 'pending connection'
  const activeLocation =
    processingInfo?.location ?? health?.processing_location ?? 'in-memory processing'
  const rawStored = processingInfo?.raw_message_stored ?? health?.raw_messages_stored ?? false

  return (
    <div className="space-y-6">
      {/* Editorial Hero */}
      <div className="max-w-2xl">
        <p className="mb-2 font-mono text-xs font-medium tracking-wider text-[#6B4C7A] uppercase">
          Client Intake · Stage 1 of 4
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#2D1E2F] sm:text-4xl">
          Agree before you build.
        </h1>
        <p className="mt-2.5 text-[15px] leading-relaxed text-[#5F5669]">
          Paste a vague client message below. BriefReady checks it against a structured website
          checklist, verifies every quote against the original text, and turns gaps into focused
          questions—before you write a single line of code.
        </p>
      </div>

      {/* Main Input Card */}
      <div className="rounded-2xl border border-[#E9E2EE] bg-white p-5 sm:p-6">
        {/* Sample Messages */}
        <div className="mb-4">
          <p className="mb-2 text-xs font-medium text-[#5F5669]">Try a sample client message:</p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_MESSAGES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onMessageChange(sample.text)}
                className="group inline-flex items-center gap-2 rounded-lg border border-[#E9E2EE] bg-[#FAF8FB] px-3 py-1.5 text-left text-xs transition-colors hover:border-[#C6B3D2] hover:bg-[#F5F1FA]"
              >
                <span className="font-medium text-[#2D1E2F]">{sample.label}</span>
                <span className="hidden rounded bg-[#EDE7F6] px-1.5 py-0.5 text-[10px] font-medium text-[#563A63] sm:inline">
                  {sample.tag}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Textarea */}
        <div className="relative">
          <label htmlFor="client-message" className="sr-only">
            Raw client message
          </label>
          <textarea
            id="client-message"
            rows={6}
            value={message}
            maxLength={10000}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="Paste an email, Slack note, WhatsApp message, or discovery call summary here…"
            className="w-full resize-y rounded-xl border border-[#DDD4E4] bg-[#FAF8FB] px-4 py-3.5 text-[15px] leading-relaxed text-[#1E1B24] placeholder:text-[#988CA3] transition-colors focus:border-[#6B4C7A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4C7A]/15"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#887D93]">
            <span className="font-mono">{message.length.toLocaleString()} / 10,000 chars</span>
            {message && (
              <button
                type="button"
                onClick={() => onMessageChange('')}
                className="inline-flex items-center gap-1 text-[#5F5669] hover:text-[#2D1E2F]"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear message
              </button>
            )}
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#EFC1BD] bg-[#FCECEB] p-4 text-sm text-[#7D2222]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#962B2B]" />
              <div className="space-y-2">
                <p className="font-medium text-[#8E2028]">{error}</p>
                {isNetworkError && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#E8C5C2] bg-white/80 px-3 py-2 font-mono text-xs text-[#2D1E2F]">
                    <Terminal className="h-3.5 w-3.5 shrink-0 text-[#6B4C7A]" />
                    <span>cd backend &amp;&amp; uvicorn app.main:app --reload</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EAF4] pt-4">
          <p className="text-xs text-[#887D93]">
            Analyzed in memory against the 6-point <strong className="font-medium text-[#5F5669]">website</strong> checklist.
          </p>

          <button
            type="button"
            disabled={!message.trim() || isAnalyzing}
            onClick={onAnalyze}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2D1E2F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#432D47] disabled:cursor-not-allowed disabled:bg-[#B8AEBE]"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing message…
              </>
            ) : (
              <>
                Analyze Message
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Trust & Privacy Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DED4E6] bg-[#F5F1FA] px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D4C6DF] bg-white text-[#215737]">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-sm font-semibold text-[#2D1E2F]">
                Privacy by design
              </p>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#C1DECB] bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-medium text-[#215737]">
                <CheckCircle2 className="h-3 w-3" />
                {rawStored ? 'Raw storage enabled' : 'Raw client messages are not stored'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#5F5669]">
              Messages are processed strictly in memory. Only structured briefs you explicitly
              approve are saved to SQLite.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD1E5] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#2D1E2F]">
            <Cpu className="h-3.5 w-3.5 text-[#6B4C7A]" />
            <span>{activeBackend}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD1E5] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#5F5669]">
            {activeLocation}
          </span>
        </div>
      </div>

      {/* Checklist Preview */}
      {checklist.length > 0 && (
        <section className="pt-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#2D1E2F]">
              What BriefReady checks ({checklist.length} criteria)
            </h2>
            <span className="font-mono text-[11px] text-[#887D93]">GET /checklist</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#EAE3EE] bg-white px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[#2D1E2F]">
                    {item.label}
                  </span>
                  <span className="font-mono text-[10px] text-[#887D93]">{item.id}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5F5669]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
