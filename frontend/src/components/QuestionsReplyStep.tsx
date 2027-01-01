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
import { AsciiMatrixBackdrop } from './AsciiMatrixBackdrop'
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
      {/* Light TEXTMODE Stage Banner */}
      <section className="relative overflow-hidden border border-[#070709] bg-[#ECECE8] p-5 sm:p-6">
        <AsciiMatrixBackdrop variant="light" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#ECECE8]/90 via-[#ECECE8]/55 to-transparent"
        />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1.5 font-pixel text-[11px] tracking-widest text-[#52525B] uppercase">
              03 / ASK &amp; INCORPORATE
            </p>
            <h2 className="font-pixel text-xl tracking-wide text-[#070709] uppercase sm:text-2xl">
              Ask only what&apos;s missing or unclear
            </h2>
            <p className="mt-1.5 text-sm text-[#52525B]">
              One focused question per open decision. Copy and send manually—nothing is ever sent
              automatically.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#070709]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
              {readiness.confirmed_count} confirmed
            </span>
            <span className="text-[#C8C8C0]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#070709]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
              {readiness.open_decisions_count} open
            </span>
          </div>
        </div>
      </section>

      {mergeNotice && (
        <div className="flex items-start gap-2.5 border border-[#070709] bg-white px-4 py-3 text-sm text-[#070709]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
          <p>{mergeNotice}</p>
        </div>
      )}

      {/* Unified Split Frame: Questions (Left) + Client Reply (Right) */}
      <div className="grid border border-[#070709] bg-white lg:grid-cols-12">
        {/* Focused Questions */}
        <section className="flex flex-col border-b border-[#070709] lg:col-span-7 lg:border-r lg:border-b-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C8C8C0] bg-[#F7F7F4] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#070709]">
              Questions for Your Client ({openFindings.length})
            </h3>

            {openFindings.length > 0 && (
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                  copied
                    ? 'border-[#070709] bg-[#070709] text-[#ECECE8]'
                    : 'border-[#070709] bg-white text-[#070709] hover:bg-[#ECECE8]'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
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
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <CheckCircle2 className="mb-2 h-7 w-7 text-[#16A34A]" />
              <h4 className="text-base font-bold text-[#070709]">
                All checklist items are confirmed
              </h4>
              <p className="mt-1 max-w-md text-xs text-[#52525B]">
                No open questions left. Continue to approve and save your brief—or paste an
                additional client note on the right.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-[#D4D4CC]">
              {openFindings.map((finding, idx) => {
                const currentQuestion =
                  questionOverrides[finding.category] ??
                  finding.question ??
                  DEFAULT_CHECKLIST_QUESTIONS[finding.category] ??
                  `Could you clarify ${finding.label.toLowerCase()}?`

                return (
                  <li key={finding.category} className="p-4 sm:px-5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-[#070709] font-mono text-[11px] font-bold text-[#ECECE8]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-sm font-semibold text-[#070709]">
                          {finding.label}
                        </span>
                      </div>
                      <StatusBadge status={finding.status} size="sm" />
                    </div>

                    {finding.value && (
                      <p className="mb-2 text-xs text-[#52525B]">
                        Current note:{' '}
                        <span className="font-medium text-[#070709]">{finding.value}</span>
                      </p>
                    )}

                    <input
                      type="text"
                      aria-label={`Question for ${finding.label}`}
                      value={currentQuestion}
                      onChange={(e) => onQuestionChange(finding.category, e.target.value)}
                      className="w-full border border-[#C8C8C0] bg-[#F7F7F4] px-3 py-2 text-sm text-[#070709] focus:border-[#070709] focus:bg-white focus:outline-none"
                    />
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        {/* Paste Client Reply Box */}
        <section className="flex flex-col justify-between bg-[#F7F7F4] p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <MessageSquarePlus className="h-4.5 w-4.5 text-[#070709]" />
              <h3 className="text-sm font-semibold text-[#070709]">
                Paste Client Reply
              </h3>
            </div>

            <p className="mb-3 text-xs leading-relaxed text-[#52525B]">
              Paste your client&apos;s reply here to resolve open items while keeping confirmed
              items intact.
            </p>

            <textarea
              rows={7}
              value={replyMessage}
              onChange={(e) => onReplyMessageChange(e.target.value)}
              placeholder="Example: We want a portfolio website with Home, Work, and Contact pages. No login required. Live by June 10."
              className="w-full resize-y border border-[#C8C8C0] bg-white px-4 py-3 text-sm leading-relaxed text-[#070709] placeholder:text-[#8C8C86] focus:border-[#070709] focus:outline-none"
            />

            {incorporateError && (
              <div className="mt-3 flex items-start gap-2 border border-[#991B1B] bg-[#FDF2F4] px-3.5 py-2.5 text-xs text-[#991B1B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{incorporateError}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4D4CC] pt-4">
            <button
              type="button"
              onClick={() =>
                onReplyMessageChange(
                  'We need a portfolio website with clean examples, live soon. No login needed.',
                )
              }
              className="font-mono text-xs text-[#52525B] underline decoration-[#C8C8C0] underline-offset-4 hover:text-[#070709] hover:decoration-[#070709]"
            >
              Insert sample reply
            </button>

            <button
              type="button"
              disabled={!replyMessage.trim() || isIncorporating}
              onClick={onIncorporateReply}
              className="inline-flex items-center gap-2 border border-[#070709] bg-[#070709] px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-[#ECECE8] uppercase transition-colors hover:bg-[#22222A] disabled:cursor-not-allowed disabled:border-[#C8C8C0] disabled:bg-[#D4D4CC] disabled:text-[#71717A]"
            >
              {isIncorporating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Merging...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Incorporate Reply
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#070709] pt-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 border border-[#070709] bg-white px-4 py-2.5 font-mono text-xs font-medium text-[#070709] uppercase hover:bg-[#F7F7F4]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Check
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 border border-[#070709] bg-[#070709] px-5 py-2.5 font-mono text-xs font-semibold tracking-wider text-[#ECECE8] uppercase transition-colors hover:bg-[#22222A]"
        >
          Continue to Approve
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
