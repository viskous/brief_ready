import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Eraser,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import type { ChecklistItem } from '../types/api'
import { SAMPLE_MESSAGES } from '../utils/brief'

interface PasteAnalyzeStepProps {
  message: string
  onMessageChange: (value: string) => void
  onAnalyze: () => void
  isAnalyzing: boolean
  error: string | null
  isNetworkError: boolean
  onRetryConnection: () => void
  checklist: ChecklistItem[]
}

export function PasteAnalyzeStep({
  message,
  onMessageChange,
  onAnalyze,
  isAnalyzing,
  error,
  isNetworkError,
  onRetryConnection,
  checklist,
}: PasteAnalyzeStepProps) {
  return (
    <div className="space-y-8">
      {/* Architectural Split Hero */}
      <section className="relative overflow-hidden border border-[#EAEAF0] fabric-wash">
        {/* Subtle Vermilion Wireframe Mesh Accent */}
        <svg
          viewBox="0 0 320 320"
          className="pointer-events-none absolute -top-12 -right-10 h-64 w-64 text-[#F2542D]/25 sm:-right-4 sm:h-80 sm:w-80"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.75"
          aria-hidden="true"
        >
          <ellipse cx="160" cy="160" rx="135" ry="90" transform="rotate(-18 160 160)" />
          <ellipse cx="160" cy="160" rx="135" ry="60" transform="rotate(14 160 160)" />
          <ellipse cx="160" cy="160" rx="95" ry="132" transform="rotate(-32 160 160)" />
          <ellipse cx="160" cy="160" rx="70" ry="132" transform="rotate(28 160 160)" />
          <circle cx="160" cy="160" r="118" />
          <circle cx="160" cy="160" r="82" />
          <path d="M40 160 Q160 70 280 160 Q160 250 40 160Z" />
          <path d="M80 60 Q190 160 80 260" />
          <path d="M240 60 Q130 160 240 260" />
        </svg>

        <div className="relative grid lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-8">
            <p className="mb-3 text-xs font-medium tracking-[0.12em] text-[#F2542D] uppercase">
              Client Clarification Workspace
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#121318] uppercase sm:text-4xl">
              Agree before you build.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5C5E6B] sm:text-[15px]">
              Turn messy emails, Slack notes, or WhatsApp chats into a verified project brief.
              Every decision is checked against the client&apos;s exact words before work begins.
            </p>
          </div>

          <div className="grid grid-cols-2 border-t border-[#EAEAF0] lg:col-span-4 lg:grid-cols-1 lg:border-t-0 lg:border-l">
            <button
              type="button"
              onClick={() => onMessageChange(SAMPLE_MESSAGES[0].text)}
              className="flex items-center justify-between border-r border-[#EAEAF0] px-5 py-4 text-left transition-colors hover:bg-white/70 lg:border-r-0 lg:border-b"
            >
              <div>
                <p className="text-xs font-semibold text-[#121318]">Try Vague Brief</p>
                <p className="mt-0.5 text-[11px] text-[#5C5E6B]">See gap detection</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#121318]" />
            </button>
            <button
              type="button"
              onClick={() => onMessageChange(SAMPLE_MESSAGES[2].text)}
              className="flex items-center justify-between px-5 py-4 text-left transition-colors hover:bg-white/70"
            >
              <div>
                <p className="text-xs font-semibold text-[#121318]">Try Conflict Case</p>
                <p className="mt-0.5 text-[11px] text-[#5C5E6B]">Catch contradictions</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#121318]" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Message Input Panel */}
      <section className="border border-[#EAEAF0] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-[#5C5E6B]">Examples:</span>
            {SAMPLE_MESSAGES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onMessageChange(sample.text)}
                className="text-xs font-medium text-[#121318] underline decoration-[#D4D4DF] underline-offset-4 transition-colors hover:text-[#F2542D] hover:decoration-[#F2542D]"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-[#166534]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Private · raw messages are not saved
          </span>
        </div>

        <label htmlFor="client-message" className="sr-only">
          Client message
        </label>
        <textarea
          id="client-message"
          rows={6}
          value={message}
          maxLength={10000}
          onChange={(e) => onMessageChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && message.trim() && !isAnalyzing) {
              e.preventDefault()
              onAnalyze()
            }
          }}
          placeholder="Paste an email, Slack note, WhatsApp message, or discovery call summary here..."
          className="w-full resize-y border border-[#D4D4DF] bg-[#FAFAFC] px-4 py-3.5 text-[15px] leading-relaxed text-[#121318] transition-colors placeholder:text-[#8C8F9C] focus:border-[#F2542D] focus:bg-white focus:outline-none"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C8F9C]">
          <span>{message.length.toLocaleString()} / 10,000 characters</span>
          {message && (
            <button
              type="button"
              onClick={() => onMessageChange('')}
              className="inline-flex items-center gap-1 text-[#5C5E6B] hover:text-[#121318]"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
            {isNetworkError && (
              <button
                type="button"
                onClick={onRetryConnection}
                className="inline-flex items-center gap-1.5 border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FFF5F5]"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#EAEAF0] pt-4">
          <p className="text-xs text-[#5C5E6B]">
            Checked against 6 essential project decisions.
          </p>

          <button
            type="button"
            disabled={!message.trim() || isAnalyzing}
            onClick={onAnalyze}
            className="inline-flex items-center gap-2 rounded-sm bg-[#121318] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#F2542D] disabled:cursor-not-allowed disabled:bg-[#C0C2CE]"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing message...
              </>
            ) : (
              <>
                Analyze Message
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </section>

      {/* Hairline Checklist Grid */}
      {checklist.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xs font-semibold tracking-[0.1em] text-[#5C5E6B] uppercase">
              What BriefReady Checks ({checklist.length})
            </h2>
          </div>
          <div className="grid border-t border-l border-[#EAEAF0] sm:grid-cols-2 lg:grid-cols-3">
            {checklist.map((item, idx) => (
              <div
                key={item.id}
                className="border-r border-b border-[#EAEAF0] bg-white px-4 py-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[#121318]">
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] text-[#8C8F9C]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5E6B]">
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
