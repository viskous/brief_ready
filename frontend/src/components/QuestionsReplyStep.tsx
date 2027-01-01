import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquarePlus,
  Send,
} from 'lucide-react'
import type { Finding, ReadinessSummary } from '../types/api'
import {
  copyToClipboard,
  DEFAULT_CHECKLIST_QUESTIONS,
  formatQuestionsForCopy,
} from '../utils/brief'
import { StatusBadge } from './StatusBadge'

interface QuestionsReplyStepProps {
  findings: Finding[]
  readiness: ReadinessSummary
  questionOverrides: Record<string, string>
  onQuestionChange: (category: string, question: string) => void
  replyMessage: string
  onReplyMessageChange: (value: string) => void
  onIncorporateReply: () => void
  isIncorporating: boolean
  incorporateError: string | null
  mergeNotice: string | null
  onBack: () => void
  onNext: () => void
}

export function QuestionsReplyStep({
  findings,
  readiness,
  questionOverrides,
  onQuestionChange,
  replyMessage,
  onReplyMessageChange,
  onIncorporateReply,
  isIncorporating,
  incorporateError,
  mergeNotice,
  onBack,
  onNext,
}: QuestionsReplyStepProps) {
  const [copied, setCopied] = useState(false)

  const openFindings = findings.filter((f) => f.status !== 'confirmed')

  const handleCopy = async () => {
    const formatted = formatQuestionsForCopy(findings, questionOverrides)
    if (!formatted) return
    const ok = await copyToClipboard(formatted)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    }
  }

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-xs font-medium tracking-wider text-[#6B4C7A] uppercase">
            Focused Questions &amp; Client Reply · Stage 3 of 4
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#2D1E2F] sm:text-3xl">
            Ask only what&apos;s missing or unclear
          </h2>
          <p className="mt-1 text-sm text-[#5F5669]">
            One concise question per open decision. Copy and send manually—BriefReady never
            auto-messages your clients.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-[#E9E2EE] bg-white px-3.5 py-1.5 text-xs">
          <span className="font-medium text-[#215737]">
            {readiness.confirmed_count} confirmed
          </span>
          <span className="text-[#D8CDE0]">·</span>
          <span className="font-medium text-[#85530E]">
            {readiness.open_decisions_count} open
          </span>
        </div>
      </div>

      {/* Merge Success Notice */}
      {mergeNotice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C1DECB] bg-[#EAF4EE] px-4 py-3 text-sm text-[#215737]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{mergeNotice}</p>
        </div>
      )}

      {/* Focused Questions List */}
      <section className="rounded-2xl border border-[#E9E2EE] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-base font-semibold text-[#2D1E2F]">
              Focused Questions ({openFindings.length})
            </h3>
            <span className="rounded-full bg-[#F2EFF5] px-2 py-0.5 text-[11px] font-medium text-[#563A63]">
              Manual send only
            </span>
          </div>

          {openFindings.length > 0 && (
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                copied
                  ? 'border-[#C1DECB] bg-[#EAF4EE] text-[#215737]'
                  : 'border-[#D8CDE0] bg-[#FAF8FB] text-[#2D1E2F] hover:border-[#6B4C7A] hover:bg-[#F5F1FA]'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied to Clipboard
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Questions
                </>
              )}
            </button>
          )}
        </div>

        {openFindings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#C1DECB] bg-[#F4FAF6] px-6 py-10 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF4EE] text-[#215737]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h4 className="font-display text-base font-bold text-[#215737]">
              All checklist items are confirmed
            </h4>
            <p className="mt-1 max-w-md text-xs text-[#3C6A4D]">
              You have zero open questions left. Move straight to approving and saving your
              structured brief—or paste an extra client follow-up below.
            </p>
          </div>
        ) : (
          <ol className="space-y-3">
            {openFindings.map((finding, idx) => {
              const currentQuestion =
                questionOverrides[finding.category] ??
                finding.question ??
                DEFAULT_CHECKLIST_QUESTIONS[finding.category] ??
                `Could you clarify ${finding.label.toLowerCase()}?`

              return (
                <li
                  key={finding.category}
                  className="rounded-xl border border-[#EAE3EE] bg-[#FAF8FB] p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EDE7F6] font-mono text-[11px] font-semibold text-[#563A63]">
                        {idx + 1}
                      </span>
                      <span className="font-display text-sm font-semibold text-[#2D1E2F]">
                        {finding.label}
                      </span>
                    </div>
                    <StatusBadge status={finding.status} size="sm" />
                  </div>

                  {finding.value && (
                    <p className="mb-2 text-xs text-[#5F5669]">
                      Current note: <span className="font-medium">{finding.value}</span>
                    </p>
                  )}

                  <input
                    type="text"
                    aria-label={`Question for ${finding.label}`}
                    value={currentQuestion}
                    onChange={(e) => onQuestionChange(finding.category, e.target.value)}
                    className="w-full rounded-lg border border-[#DDD4E4] bg-white px-3 py-2 text-sm text-[#1E1B24] focus:border-[#6B4C7A] focus:outline-none focus:ring-2 focus:ring-[#6B4C7A]/15"
                  />
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {/* Paste Client Reply Box */}
      <section className="rounded-2xl border border-[#E9E2EE] bg-white p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-4.5 w-4.5 text-[#6B4C7A]" />
            <h3 className="font-display text-base font-semibold text-[#2D1E2F]">
              Paste Client Reply
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#887D93]">
            POST /analyze/incorporate
          </span>
        </div>

        <p className="mb-3 text-xs text-[#5F5669]">
          Once your client responds, paste their reply here. BriefReady merges new details into
          your existing findings while keeping previously confirmed items intact.
        </p>

        <textarea
          rows={4}
          value={replyMessage}
          onChange={(e) => onReplyMessageChange(e.target.value)}
          placeholder="Example: We want a portfolio website with Home, Work, and Contact pages. No login required. Live by June 10."
          className="w-full resize-y rounded-xl border border-[#DDD4E4] bg-[#FAF8FB] px-4 py-3 text-sm leading-relaxed text-[#1E1B24] placeholder:text-[#988CA3] focus:border-[#6B4C7A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4C7A]/15"
        />

        {incorporateError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#EFC1BD] bg-[#FCECEB] px-3.5 py-2.5 text-xs text-[#8E2028]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{incorporateError}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              onReplyMessageChange(
                'We need a portfolio website with clean examples, live soon. No login needed.',
              )
            }
            className="text-xs font-medium text-[#6B4C7A] underline decoration-[#D8CDE0] underline-offset-4 hover:text-[#2D1E2F]"
          >
            Insert sample reply
          </button>

          <button
            type="button"
            disabled={!replyMessage.trim() || isIncorporating}
            onClick={onIncorporateReply}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6B4C7A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#563A63] disabled:cursor-not-allowed disabled:bg-[#BFAEC8]"
          >
            {isIncorporating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Merging reply…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Incorporate Client Reply
              </>
            )}
          </button>
        </div>
      </section>

      {/* Bottom Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E2EE] pt-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CDE0] bg-white px-4 py-2.5 text-sm font-medium text-[#2D1E2F] hover:bg-[#F5F1FA]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Review
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2D1E2F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#432D47]"
        >
          Continue to Approve Brief
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
