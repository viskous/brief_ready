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
      {/* Heading */}
      <div>
        <p className="mb-1 text-xs font-medium tracking-[0.12em] text-[#F2542D] uppercase">
          Review &amp; Verify · Step 2 of 4
        </p>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#121318] sm:text-3xl">
          Check findings against the client&apos;s words
        </h2>
      </div>

      {/* Readiness Summary Strip */}
      <section className="border border-[#EAEAF0] bg-white">
        <div className="grid grid-cols-2 sm:grid-cols-5">
          <div className="border-r border-b border-[#EAEAF0] px-5 py-4 sm:border-b-0">
            <p className="text-[11px] font-medium tracking-wider text-[#8C8F9C] uppercase">
              Confirmed
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[#166534]">
              {readiness.confirmed_count}
            </p>
          </div>
          <div className="border-b border-[#EAEAF0] px-5 py-4 sm:border-r sm:border-b-0">
            <p className="text-[11px] font-medium tracking-wider text-[#8C8F9C] uppercase">
              Unclear
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[#9A3412]">
              {readiness.unclear_count}
            </p>
          </div>
          <div className="border-r border-[#EAEAF0] px-5 py-4">
            <p className="text-[11px] font-medium tracking-wider text-[#8C8F9C] uppercase">
              Missing
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[#991B1B]">
              {readiness.missing_count}
            </p>
          </div>
          <div className="px-5 py-4 sm:border-r sm:border-[#EAEAF0]">
            <p className="text-[11px] font-medium tracking-wider text-[#8C8F9C] uppercase">
              Open Decisions
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[#121318]">
              {readiness.open_decisions_count}
            </p>
          </div>
          <div className="col-span-2 flex items-center justify-between border-t border-[#EAEAF0] px-5 py-4 sm:col-span-1 sm:justify-center sm:border-t-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold ${
                readiness.ready_for_approval
                  ? 'border-[#BBF7D0] bg-[#EEF9F2] text-[#166534]'
                  : 'border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]'
              }`}
            >
              {readiness.ready_for_approval ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ready
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {readiness.open_decisions_count} Open
                </>
              )}
            </span>
          </div>
        </div>

        <div className="h-1 w-full bg-[#F2F2F7]">
          <div
            className="h-full bg-[#16A34A] transition-all duration-300"
            style={{ width: `${confirmedPct}%` }}
          />
        </div>
      </section>

      {/* Contradictions Banner */}
      {contradictions.length > 0 && (
        <section
          role="alert"
          className="border border-[#FECACA] bg-[#FEF2F2] p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" />
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[#7F1D1D]">
                  {contradictions.length} Contradiction
                  {contradictions.length === 1 ? '' : 's'} Detected
                </h3>
                <p className="text-xs text-[#991B1B]">
                  Resolve conflicting statements before approving the brief.
                </p>
              </div>
              <div className="space-y-2">
                {contradictions.map((c, idx) => (
                  <div
                    key={`${c.topic}-${idx}`}
                    className="border border-[#FECACA] bg-white px-4 py-3"
                  >
                    <p className="text-xs font-semibold tracking-wider text-[#991B1B] uppercase">
                      {c.topic}
                    </p>
                    <p className="mt-1 text-sm text-[#121318]">{c.message}</p>
                    {c.quotes.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {c.quotes.map((q, qIdx) => (
                          <span
                            key={`${q}-${qIdx}`}
                            className="border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-xs text-[#7F1D1D]"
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
        <div className="border border-[#D4D0F5] bg-[#F5F3FF] px-4 py-3 text-xs text-[#121318]">
          <strong className="font-semibold">Client reply merged:</strong>{' '}
          <span>&ldquo;{lastMergedReply}&rdquo;</span>
        </div>
      )}

      {/* Editable Findings Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[#121318]">
            Checklist Requirements ({findings.length})
          </h3>
          <span className="text-xs text-[#8C8F9C]">
            Adjust any status or edit the agreed summary directly
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {findings.map((finding) => {
            const isActive = activeCategory === finding.category
            const borderAccent =
              finding.status === 'confirmed'
                ? 'border-l-[#16A34A]'
                : finding.status === 'unclear'
                  ? 'border-l-[#F2542D]'
                  : 'border-l-[#DC2626]'

            return (
              <article
                key={finding.category}
                onClick={() => setActiveCategory(finding.category)}
                className={`border border-l-4 bg-white p-4 transition-colors ${borderAccent} ${
                  isActive
                    ? 'border-[#121318]'
                    : 'border-[#EAEAF0] hover:border-[#C5C7D4]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#121318]">
                    {finding.label}
                  </h4>
                  <StatusBadge status={finding.status} size="sm" />
                </div>

                {/* Status Override Controls */}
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
                        className={`rounded-sm border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          selected
                            ? STATUS_CONFIG[opt].activePill
                            : 'border-[#EAEAF0] bg-[#FAFAFC] text-[#5C5E6B] hover:border-[#121318] hover:text-[#121318]'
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
                      className="ml-auto inline-flex items-center gap-1 rounded-sm border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-medium text-[#991B1B] hover:bg-[#FEE2E2]"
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
                    className="mb-1 block text-[11px] font-medium text-[#8C8F9C]"
                  >
                    Agreed detail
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
                        ? 'Not mentioned yet — ask client or enter detail'
                        : 'Enter concise scope detail'
                    }
                    className="w-full border border-[#D4D4DF] bg-[#FAFAFC] px-3 py-2 text-sm text-[#121318] placeholder:text-[#8C8F9C] focus:border-[#F2542D] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Quote Verification Footer */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F0F5] pt-2.5">
                  {finding.quote ? (
                    <p className="min-w-0 flex-1 truncate text-xs text-[#5C5E6B]">
                      &ldquo;{finding.quote}&rdquo;
                    </p>
                  ) : (
                    <span className="text-[11px] text-[#8C8F9C]">No quote found</span>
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
      <section className="border border-[#EAEAF0] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-[#F2542D]" />
            <h3 className="font-display text-base font-semibold text-[#121318]">
              Out of Scope / Exclusions ({exclusions.length})
            </h3>
          </div>
          <span className="text-xs text-[#8C8F9C]">
            Explicitly documented so scope stays bounded
          </span>
        </div>

        {exclusions.length === 0 ? (
          <p className="border border-dashed border-[#D4D4DF] bg-[#FAFAFC] px-4 py-3 text-xs text-[#8C8F9C]">
            No exclusions detected. Add anything explicitly out of scope below.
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
                  className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 border px-3.5 py-2.5 transition-colors ${
                    isSelected
                      ? 'border-[#121318] bg-[#F5F3FF]'
                      : 'border-[#EAEAF0] bg-[#FAFAFC] hover:border-[#C5C7D4]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-[#121318]">{exc.value}</span>
                      <span className="rounded-sm bg-[#ECE9FF] px-1.5 py-0.5 text-[10px] font-medium text-[#121318]">
                        {exc.label}
                      </span>
                    </div>
                    {exc.quote && (
                      <p className="mt-0.5 text-xs text-[#5C5E6B]">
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
                      className="p-1.5 text-[#8C8F9C] transition-colors hover:bg-[#FEF2F2] hover:text-[#991B1B]"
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
            className="flex-1 border border-[#D4D4DF] bg-[#FAFAFC] px-3 py-2 text-sm text-[#121318] placeholder:text-[#8C8F9C] focus:border-[#F2542D] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddExclusion}
            disabled={!newExclusionText.trim()}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#D4D4DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#121318] transition-colors hover:border-[#121318] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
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
          Back to Paste
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!readiness.ready_for_approval && (
            <button
              type="button"
              onClick={() => onNext(4)}
              className="rounded-sm border border-[#D4D4DF] bg-white px-4 py-2.5 text-sm font-medium text-[#5C5E6B] hover:border-[#121318] hover:text-[#121318]"
            >
              Skip to Approve
            </button>
          )}
          <button
            type="button"
            onClick={() => onNext(readiness.ready_for_approval ? 4 : 3)}
            className="inline-flex items-center gap-2 rounded-sm bg-[#121318] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#F2542D]"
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
