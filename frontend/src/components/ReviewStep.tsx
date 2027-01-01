import { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import type {
  Contradiction,
  Finding,
  FindingStatus,
  ProcessingInfo,
  ReadinessSummary,
} from '../types/api'
import { QuoteHighlighter } from './QuoteHighlighter'
import { QuoteCheckBadge, STATUS_CONFIG, StatusBadge } from './StatusBadge'

interface ReviewStepProps {
  sourceMessage: string
  lastMergedReply: string | null
  findings: Finding[]
  exclusions: Finding[]
  contradictions: Contradiction[]
  readiness: ReadinessSummary
  processingInfo: ProcessingInfo | null
  onUpdateFinding: (
    category: string,
    patch: Partial<Pick<Finding, 'status' | 'value' | 'needs_review'>>,
  ) => void
  onAddExclusion: (value: string) => void
  onRemoveExclusion: (index: number) => void
  onBack: () => void
  onNext: (target: 3 | 4) => void
}

const STATUS_OPTIONS: FindingStatus[] = ['confirmed', 'unclear', 'missing']

export function ReviewStep({
  sourceMessage,
  lastMergedReply,
  findings,
  exclusions,
  contradictions,
  readiness,
  processingInfo,
  onUpdateFinding,
  onAddExclusion,
  onRemoveExclusion,
  onBack,
  onNext,
}: ReviewStepProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [newExclusionText, setNewExclusionText] = useState('')

  const totalCount = findings.length || 6
  const confirmedPct = Math.round((readiness.confirmed_count / totalCount) * 100)

  const handleAddExclusion = () => {
    const trimmed = newExclusionText.trim()
    if (!trimmed) return
    onAddExclusion(trimmed)
    setNewExclusionText('')
  }

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-xs font-medium tracking-wider text-[#6B4C7A] uppercase">
            Review &amp; Quote Verification · Stage 2 of 4
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#2D1E2F] sm:text-3xl">
            Check findings against the original message
          </h2>
        </div>

        {processingInfo && (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E9E2EE] bg-white px-3 py-1 font-mono text-[11px] text-[#5F5669]">
            <span>{processingInfo.backend}</span>
            <span className="text-[#D8CDE0]">·</span>
            <span className="text-[#215737]">raw stored: false</span>
          </div>
        )}
      </div>

      {/* Readiness View Bar */}
      <section className="rounded-2xl border border-[#E9E2EE] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid grid-cols-2 gap-4 sm:flex sm:items-center sm:gap-7">
            <div>
              <p className="text-[11px] font-medium tracking-wide text-[#887D93] uppercase">
                Confirmed
              </p>
              <p className="font-display text-2xl font-bold text-[#215737]">
                {readiness.confirmed_count}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-wide text-[#887D93] uppercase">
                Unclear
              </p>
              <p className="font-display text-2xl font-bold text-[#85530E]">
                {readiness.unclear_count}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-wide text-[#887D93] uppercase">
                Missing
              </p>
              <p className="font-display text-2xl font-bold text-[#962B2B]">
                {readiness.missing_count}
              </p>
            </div>
            <div className="sm:border-l sm:border-[#EAE3EE] sm:pl-6">
              <p className="text-[11px] font-medium tracking-wide text-[#887D93] uppercase">
                Open Decisions
              </p>
              <p className="font-display text-2xl font-bold text-[#2D1E2F]">
                {readiness.open_decisions_count}
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${
              readiness.ready_for_approval
                ? 'border-[#C1DECB] bg-[#EAF4EE] text-[#215737]'
                : 'border-[#EED29A] bg-[#FCF3E1] text-[#85530E]'
            }`}
          >
            {readiness.ready_for_approval ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Ready for Approval
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4" />
                {readiness.open_decisions_count} Decision
                {readiness.open_decisions_count === 1 ? '' : 's'} Open
              </>
            )}
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F1ECF4]">
          <div
            className="h-full rounded-full bg-[#2E7D4F] transition-all duration-300"
            style={{ width: `${confirmedPct}%` }}
          />
        </div>
      </section>

      {/* Contradictions Banner */}
      {contradictions.length > 0 && (
        <section
          role="alert"
          className="rounded-2xl border border-[#ECB8BC] bg-[#FBEAEA] p-5"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#8E2028] border border-[#ECB8BC]">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[#7A1B22]">
                  {contradictions.length} Contradiction
                  {contradictions.length === 1 ? '' : 's'} Detected
                </h3>
                <p className="text-xs text-[#8E2028]">
                  Resolve conflicting statements before approving the brief.
                </p>
              </div>
              <div className="space-y-2.5">
                {contradictions.map((c, idx) => (
                  <div
                    key={`${c.topic}-${idx}`}
                    className="rounded-xl border border-[#EBC4C7] bg-white px-4 py-3"
                  >
                    <p className="font-display text-xs font-bold tracking-wide text-[#8E2028] uppercase">
                      {c.topic}
                    </p>
                    <p className="mt-1 text-sm text-[#2D1E2F]">{c.message}</p>
                    {c.quotes.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {c.quotes.map((q, qIdx) => (
                          <span
                            key={`${q}-${qIdx}`}
                            className="inline-flex items-center rounded-md border border-[#ECB8BC] bg-[#FDF3F3] px-2 py-0.5 font-mono text-xs text-[#7A1B22]"
                          >
                            &ldquo;{q}&rdquo;
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Original Message Quote Highlighter */}
      <QuoteHighlighter
        sourceMessage={sourceMessage}
        findings={findings}
        exclusions={exclusions}
        activeCategory={activeCategory}
        onSelectTarget={(id) => setActiveCategory((prev) => (prev === id ? null : id))}
      />

      {lastMergedReply && (
        <div className="rounded-xl border border-[#D8CDE0] bg-[#F5F1FA] px-4 py-3 text-xs text-[#563A63]">
          <strong className="font-semibold text-[#2D1E2F]">Client reply incorporated:</strong>{' '}
          <span className="font-mono">&ldquo;{lastMergedReply}&rdquo;</span> — spans shown above
          reflect the initial message; verify any newly updated items below.
        </div>
      )}

      {/* Editable Findings Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[#2D1E2F]">
            Checklist Findings ({findings.length})
          </h3>
          <span className="text-xs text-[#887D93]">
            Override any status or edit the agreed summary directly
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {findings.map((finding) => {
            const isActive = activeCategory === finding.category
            const borderAccent =
              finding.status === 'confirmed'
                ? 'border-l-[#2E7D4F]'
                : finding.status === 'unclear'
                  ? 'border-l-[#C48216]'
                  : 'border-l-[#B83B35]'

            return (
              <article
                key={finding.category}
                onClick={() => setActiveCategory(finding.category)}
                className={`rounded-2xl border border-l-4 bg-white p-4 transition-all ${borderAccent} ${
                  isActive
                    ? 'border-[#6B4C7A] ring-1 ring-[#6B4C7A]/20'
                    : 'border-[#E9E2EE] hover:border-[#D4C6DF]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-display text-sm font-bold text-[#2D1E2F]">
                        {finding.label}
                      </h4>
                      <span className="font-mono text-[10px] text-[#887D93]">
                        {finding.category}
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={finding.status} size="sm" />
                </div>

                {/* Status Override Pills */}
                <div
                  className="mt-3 flex flex-wrap items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {STATUS_OPTIONS.map((opt) => {
                    const selected = finding.status === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          onUpdateFinding(finding.category, {
                            status: opt,
                            needs_review: opt === 'confirmed' ? false : finding.needs_review,
                          })
                        }
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          selected
                            ? STATUS_CONFIG[opt].activePill
                            : 'border-[#E5DDE9] bg-[#FAF8FB] text-[#5F5669] hover:border-[#C9B8D4] hover:text-[#2D1E2F]'
                        }`}
                      >
                        {STATUS_CONFIG[opt].label}
                      </button>
                    )
                  })}

                  {finding.needs_review && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateFinding(finding.category, { needs_review: false })
                      }
                      className="ml-auto inline-flex items-center gap-1 rounded-full border border-[#ECB8BC] bg-[#FBEAEA] px-2.5 py-0.5 text-[11px] font-medium text-[#8E2028] hover:bg-[#F5D6D8]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Mark reviewed
                    </button>
                  )}
                </div>

                {/* Editable Value */}
                <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                  <label
                    htmlFor={`finding-val-${finding.category}`}
                    className="mb-1 block text-[11px] font-medium text-[#887D93]"
                  >
                    Agreed summary / detail
                  </label>
                  <input
                    id={`finding-val-${finding.category}`}
                    type="text"
                    value={finding.value}
                    onChange={(e) =>
                      onUpdateFinding(finding.category, { value: e.target.value })
                    }
                    placeholder={
                      finding.status === 'missing'
                        ? 'Not mentioned yet — ask client or enter agreed detail'
                        : 'Enter concise scope detail'
                    }
                    className="w-full rounded-lg border border-[#E2DAE8] bg-[#FAF8FB] px-3 py-2 text-sm text-[#1E1B24] placeholder:text-[#A398AD] focus:border-[#6B4C7A] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Quote Verification Footer */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2ECF5] pt-2.5">
                  {finding.quote ? (
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-[11px] text-[#5F5669]">
                        &ldquo;{finding.quote}&rdquo;
                        {finding.quote_span && (
                          <span className="ml-1.5 text-[#887D93]">
                            [{finding.quote_span.start}:{finding.quote_span.end}]
                          </span>
                        )}
                      </p>
                    </div>
                  ) : (
                    <span className="text-[11px] text-[#9A8FA6]">No quote extracted</span>
                  )}

                  <QuoteCheckBadge
                    quote={finding.quote}
                    verified={finding.quote_verified}
                    needsReview={finding.needs_review}
                  />
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Exclusions Card */}
      <section className="rounded-2xl border border-[#E9E2EE] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-[#6B4C7A]" />
            <h3 className="font-display text-base font-semibold text-[#2D1E2F]">
              Out of Scope / Exclusions
            </h3>
            <span className="rounded-full bg-[#F2EFF5] px-2 py-0.5 font-mono text-[11px] font-medium text-[#563A63]">
              {exclusions.length}
            </span>
          </div>
          <span className="text-xs text-[#887D93]">
            Explicitly documented so scope stays bounded
          </span>
        </div>

        {exclusions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#DFD6E6] bg-[#FAF8FB] px-4 py-3 text-xs text-[#887D93]">
            No exclusions detected in the message. Add any items that are explicitly out of scope
            below.
          </p>
        ) : (
          <ul className="space-y-2">
            {exclusions.map((exc, idx) => {
              const targetId = `exclusion-${idx}`
              const isSelected = activeCategory === targetId
              return (
                <li
                  key={`${exc.category}-${exc.value}-${idx}`}
                  onClick={() => setActiveCategory(targetId)}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#6B4C7A] bg-[#F5F1FA]'
                      : 'border-[#EAE3EE] bg-[#FAF8FB] hover:border-[#D4C6DF]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-[#2D1E2F]">{exc.value}</span>
                      <span className="rounded bg-[#EDE7F6] px-1.5 py-0.5 font-mono text-[10px] text-[#563A63]">
                        {exc.label}
                      </span>
                    </div>
                    {exc.quote && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#6E637A]">
                        &ldquo;{exc.quote}&rdquo;
                      </p>
                    )}
                  </div>

                  <div
                    className="flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <QuoteCheckBadge
                      quote={exc.quote}
                      verified={exc.quote_verified}
                      needsReview={exc.needs_review}
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveExclusion(idx)}
                      className="rounded-lg p-1.5 text-[#887D93] transition-colors hover:bg-[#FCECEB] hover:text-[#962B2B]"
                      aria-label={`Remove exclusion ${exc.value}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {/* Quick Add Exclusion */}
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newExclusionText}
            onChange={(e) => setNewExclusionText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddExclusion()
              }
            }}
            placeholder="Add exclusion (e.g., No online payments or checkout)"
            className="flex-1 rounded-lg border border-[#E2DAE8] bg-[#FAF8FB] px-3 py-2 text-sm text-[#1E1B24] placeholder:text-[#A398AD] focus:border-[#6B4C7A] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddExclusion}
            disabled={!newExclusionText.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CDE0] bg-white px-3.5 py-2 text-xs font-semibold text-[#2D1E2F] transition-colors hover:bg-[#F5F1FA] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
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
          Back to Paste
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!readiness.ready_for_approval && (
            <button
              type="button"
              onClick={() => onNext(4)}
              className="rounded-xl border border-[#D8CDE0] bg-white px-4 py-2.5 text-sm font-medium text-[#5F5669] hover:text-[#2D1E2F]"
            >
              Skip to Approve
            </button>
          )}
          <button
            type="button"
            onClick={() => onNext(readiness.ready_for_approval ? 4 : 3)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2D1E2F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#432D47]"
          >
            {readiness.ready_for_approval
              ? 'Continue to Approve Brief'
              : `Ask ${readiness.open_decisions_count} Focused Question${
                  readiness.open_decisions_count === 1 ? '' : 's'
                }`}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
