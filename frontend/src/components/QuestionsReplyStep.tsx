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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-medium tracking-[0.12em] text-[#F2542D] uppercase">
            Focused Questions · Step 3 of 4
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#121318] sm:text-3xl">
            Ask only what&apos;s missing or unclear
          </h2>
          <p className="mt-1 text-sm text-[#5C5E6B]">
            One concise question per open decision. Copy and send manually—nothing is ever sent
            automatically.
          </p>
        </div>

        <div className="flex items-center gap-2 border border-[#EAEAF0] bg-white px-3.5 py-1.5 text-xs">
          <span className="font-semibold text-[#166534]">
            {readiness.confirmed_count} confirmed
          </span>
          <span className="text-[#D4D4DF]">·</span>
          <span className="font-semibold text-[#9A3412]">
            {readiness.open_decisions_count} open
          </span>
        </div>
      </div>

      {mergeNotice && (
        <div className="flex items-start gap-2.5 border border-[#BBF7D0] bg-[#EEF9F2] px-4 py-3 text-sm text-[#166534]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{mergeNotice}</p>
        </div>
      )}

      {/* Focused Questions */}
      <section className="border border-[#EAEAF0] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-[#121318]">
            Questions for Your Client ({openFindings.length})
          </h3>

          {openFindings.length > 0 && (
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3.5 py-2 text-xs font-semibold transition-colors ${
                copied
                  ? 'border-[#BBF7D0] bg-[#EEF9F2] text-[#166534]'
                  : 'border-[#D4D4DF] bg-white text-[#121318] hover:border-[#121318]'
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
          <div className="flex flex-col items-center justify-center border border-[#BBF7D0] bg-[#EEF9F2] px-6 py-10 text-center">
            <CheckCircle2 className="mb-2 h-7 w-7 text-[#166534]" />
            <h4 className="font-display text-base font-bold text-[#166534]">
              All checklist items are confirmed
            </h4>
            <p className="mt-1 max-w-md text-xs text-[#166534]/80">
              No open questions left. Continue to approve and save your brief—or paste an
              additional client note below.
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
                  className="border border-[#EAEAF0] bg-[#FAFAFC] p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-[#121318] font-mono text-[11px] font-semibold text-white">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-display text-sm font-semibold text-[#121318]">
                        {finding.label}
                      </span>
                    </div>
                    <StatusBadge status={finding.status} size="sm" />
                  </div>

                  {finding.value && (
                    <p className="mb-2 text-xs text-[#5C5E6B]">
                      Current note: <span className="font-medium">{finding.value}</span>
                    </p>
                  )}

                  <input
                    type="text"
                    aria-label={`Question for ${finding.label}`}
                    value={currentQuestion}
                    onChange={(e) => onQuestionChange(finding.category, e.target.value)}
                    className="w-full border border-[#D4D4DF] bg-white px-3 py-2 text-sm text-[#121318] focus:border-[#F2542D] focus:outline-none"
                  />
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {/* Paste Client Reply Box */}
      <section className="border border-[#EAEAF0] bg-white p-5 sm:p-6">
        <div className="mb-2 flex items-center gap-2">
          <MessageSquarePlus className="h-4.5 w-4.5 text-[#F2542D]" />
          <h3 className="font-display text-base font-semibold text-[#121318]">
            Paste Client Reply
          </h3>
        </div>

        <p className="mb-3 text-xs text-[#5C5E6B]">
          When your client replies, paste their message here to update open items while keeping
          confirmed items intact.
        </p>

        <textarea
          rows={4}
          value={replyMessage}
          onChange={(e) => onReplyMessageChange(e.target.value)}
          placeholder="Example: We want a portfolio website with Home, Work, and Contact pages. No login required. Live by June 10."
          className="w-full resize-y border border-[#D4D4DF] bg-[#FAFAFC] px-4 py-3 text-sm leading-relaxed text-[#121318] placeholder:text-[#8C8F9C] focus:border-[#F2542D] focus:bg-white focus:outline-none"
        />

        {incorporateError && (
          <div className="mt-3 flex items-start gap-2 border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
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
            className="text-xs font-medium text-[#121318] underline decoration-[#D4D4DF] underline-offset-4 hover:text-[#F2542D] hover:decoration-[#F2542D]"
          >
            Insert sample reply
          </button>

          <button
            type="button"
            disabled={!replyMessage.trim() || isIncorporating}
            onClick={onIncorporateReply}
            className="inline-flex items-center gap-2 rounded-sm bg-[#F2542D] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#D9431F] disabled:cursor-not-allowed disabled:bg-[#C0C2CE]"
          >
            {isIncorporating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Merging reply...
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAEAF0] pt-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-sm border border-[#D4D4DF] bg-white px-4 py-2.5 text-sm font-medium text-[#121318] hover:border-[#121318]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Review
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-sm bg-[#121318] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#F2542D]"
        >
          Continue to Approve Brief
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
