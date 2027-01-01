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
import { AsciiMatrixBackdrop } from './AsciiMatrixBackdrop'
import { QuoteHighlighter } from './QuoteHighlighter'
import { QuoteCheckBadge, STATUS_CONFIG } from './StatusBadge'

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
      {/* Light TEXTMODE Stage Banner */}
      <section className="relative overflow-hidden border border-[#070709] bg-[#ECECE8] p-5 sm:p-6">
        <AsciiMatrixBackdrop variant="light" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#ECECE8]/90 via-[#ECECE8]/55 to-transparent"
        />
        <div className="relative z-10">
          <p className="mb-1.5 font-pixel text-[11px] tracking-widest text-[#52525B] uppercase">
            02 / CHECK &amp; VERIFY
          </p>
          <h2 className="font-pixel text-xl tracking-wide text-[#070709] uppercase sm:text-2xl">
            Verify findings against client words
          </h2>
        </div>
      </section>

      {/* Unified Readiness Summary Strip */}
      <section className="border border-[#070709] bg-white">
        <div className="grid grid-cols-2 sm:grid-cols-5">
          <div className="border-r border-b border-[#C8C8C0] px-5 py-4 sm:border-b-0">
            <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
              Confirmed
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#070709]">
              {readiness.confirmed_count}
            </p>
          </div>
          <div className="border-b border-[#C8C8C0] px-5 py-4 sm:border-r sm:border-b-0">
            <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
              Unclear
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#070709]">
              {readiness.unclear_count}
            </p>
          </div>
          <div className="border-r border-[#C8C8C0] px-5 py-4">
            <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
              Missing
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#991B1B]">
              {readiness.missing_count}
            </p>
          </div>
          <div className="px-5 py-4 sm:border-r sm:border-[#C8C8C0]">
            <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
              Open Decisions
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#070709]">
              {readiness.open_decisions_count}
            </p>
          </div>
          <div className="col-span-2 flex items-center justify-between border-t border-[#C8C8C0] bg-[#F7F7F4] px-5 py-4 sm:col-span-1 sm:justify-center sm:border-t-0">
            <span
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-semibold ${
                readiness.ready_for_approval
                  ? 'border-[#070709] bg-[#070709] text-[#ECECE8]'
                  : 'border-[#070709] bg-white text-[#070709]'
              }`}
            >
              {readiness.ready_for_approval ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ready
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                  {readiness.open_decisions_count} Open
                </>
              )}
            </span>
          </div>
        </div>

        <div className="h-[2px] w-full bg-[#E2E2DA]">
          <div
            className="h-full bg-[#070709] transition-all duration-300"
            style={{ width: `${confirmedPct}%` }}
          />
        </div>
      </section>

      {/* Contradictions Banner */}
      {contradictions.length > 0 && (
        <section
          role="alert"
          className="border border-[#991B1B] bg-[#FDF2F4] p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" />
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#7F1D1D]">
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
                    className="border border-[#DFB5BC] bg-white px-4 py-3"
                  >
                    <p className="font-mono text-[11px] font-semibold tracking-wider text-[#991B1B] uppercase">
                      {c.topic}
                    </p>
                    <p className="mt-1 text-sm text-[#070709]">{c.message}</p>
                    {c.quotes.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {c.quotes.map((q, qIdx) => (
                          <span
                            key={`${q}-${qIdx}`}
                            className="border border-[#DFB5BC] bg-[#FDF2F4] px-2 py-0.5 font-mono text-xs text-[#7F1D1D]"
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

      {/* Side-by-Side Review Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <QuoteHighlighter
            sourceMessage={sourceMessage}
            findings={findings}
            exclusions={exclusions}
            activeCategory={activeCategory}
            onSelectTarget={(id) => setActiveCategory((prev) => (prev === id ? null : id))}
          />

          {lastMergedReply && (
            <div className="border border-[#070709] bg-[#F7F7F4] px-4 py-3 text-xs text-[#070709]">
              <strong className="font-semibold">Merged reply:</strong>{' '}
              <span>&ldquo;{lastMergedReply}&rdquo;</span>
            </div>
          )}

          {/* Exclusions Card */}
          <section className="border border-[#070709] bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <Ban className="h-4 w-4 text-[#070709]" />
              <h3 className="text-sm font-semibold text-[#070709]">
                Out of Scope ({exclusions.length})
              </h3>
            </div>

            {exclusions.length > 0 && (
              <ul className="divide-y divide-[#D4D4CC] border border-[#C8C8C0]">
                {exclusions.map((exc, idx) => {
                  const targetId = `exclusion-${idx}`
                  const isSelected = activeCategory === targetId
                  return (
                    <li
                      key={`${exc.category}-${exc.value}-${idx}`}
                      onClick={() => setActiveCategory(targetId)}
                      className={`flex cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                        isSelected
                          ? 'bg-[#ECECE8]'
                          : 'bg-[#F7F7F4] hover:bg-[#EFEFEA]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-medium text-[#070709]">{exc.value}</span>
                        {exc.quote && (
                          <p className="mt-0.5 font-mono text-[11px] text-[#52525B]">
                            &ldquo;{exc.quote}&rdquo;
                          </p>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1.5"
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
                          className="p-1 text-[#71717A] transition-colors hover:bg-[#FDF2F4] hover:text-[#991B1B]"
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
                placeholder="Add exclusion (e.g., No payments)"
                className="flex-1 border-0 border-b border-[#C8C8C0] bg-transparent px-0 py-2 text-xs text-[#070709] placeholder:text-[#71717A] focus:border-[#070709] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddExclusion}
                disabled={!newExclusionText.trim()}
                className="inline-flex items-center gap-1 border border-[#070709] bg-[#070709] px-3 py-2 font-mono text-xs font-medium text-[#ECECE8] transition-colors hover:bg-[#22222A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </section>
        </div>

        {/* Seamless 2-Column Hairline Checklist Grid */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#070709]">
              Checklist Findings ({findings.length})
            </h3>
            <span className="font-mono text-[11px] text-[#52525B]">
              Edit summaries or override statuses
            </span>
          </div>

          <div className="grid border border-[#070709] bg-white sm:grid-cols-2">
            {findings.map((finding, idx) => {
              const isActive = activeCategory === finding.category
              const isLeftCol = idx % 2 === 0
              const lastRowCount = findings.length % 2 === 0 ? 2 : 1
              const isLastRowSm = idx >= findings.length - lastRowCount
              const isLastMobile = idx === findings.length - 1

              return (
                <article
                  key={finding.category}
                  onClick={() => setActiveCategory(finding.category)}
                  className={`flex flex-col justify-between border-[#D4D4CC] p-5 transition-colors ${
                    isLeftCol ? 'sm:border-r' : ''
                  } ${!isLastMobile ? 'border-b' : ''} ${
                    isLastRowSm ? 'sm:border-b-0' : 'sm:border-b'
                  } ${
                    isActive
                      ? 'bg-[#F7F7F4] ring-1 ring-inset ring-[#070709]'
                      : 'bg-white hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div>
                    {/* Header Row: Title + Inline Borderless Status Selector */}
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
                      <h4 className="text-sm font-bold text-[#070709]">
                        {finding.label}
                      </h4>

                      <div
                        className="flex items-center gap-2.5"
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
                                  needs_review:
                                    opt === 'confirmed' ? false : finding.needs_review,
                                })
                              }
                              className={`inline-flex items-center gap-1 text-[11px] transition-colors ${
                                selected
                                  ? 'font-semibold text-[#070709]'
                                  : 'text-[#71717A] hover:text-[#070709]'
                              }`}
                            >
                              {selected && (
                                <span
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_CONFIG[opt].dotClass}`}
                                />
                              )}
                              <span>{STATUS_CONFIG[opt].label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Underline-Only Editable Value */}
                    <div className="mt-4" onClick={(e) => e.stopPropagation()}>
                      <label
                        htmlFor={`finding-val-${finding.category}`}
                        className="mb-1 block font-mono text-[10px] tracking-wider text-[#52525B] uppercase"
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
                            ? 'Not mentioned yet — ask or type detail'
                            : 'Enter concise scope detail'
                        }
                        className="w-full border-0 border-b border-[#D4D4CC] bg-transparent px-0 py-1.5 text-sm text-[#070709] placeholder:text-[#8C8C86] focus:border-[#070709] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Clean Footer: Quote + Borderless Verification */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                    {finding.quote ? (
                      <p className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#71717A]">
                        &ldquo;{finding.quote}&rdquo;
                      </p>
                    ) : (
                      <span className="font-mono text-[11px] text-[#8C8C86]">
                        No quote found
                      </span>
                    )}

                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {finding.needs_review && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFinding(finding.category, { needs_review: false })
                          }
                          className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#070709] underline underline-offset-2 hover:text-[#52525B]"
                        >
                          <RotateCcw className="h-2.5 w-2.5" />
                          Mark OK
                        </button>
                      )}
                      <QuoteCheckBadge
                        quote={finding.quote}
                        verified={finding.quote_verified}
                        needsReview={finding.needs_review}
                      />
                    </div>
                  </div>
                </article>
              )
            })}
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
          Back to Paste
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!readiness.ready_for_approval && (
            <button
              type="button"
              onClick={() => onNext(4)}
              className="border border-[#070709] bg-white px-4 py-2.5 font-mono text-xs font-medium text-[#52525B] uppercase hover:text-[#070709]"
            >
              Skip to Approve
            </button>
          )}
          <button
            type="button"
            onClick={() => onNext(readiness.ready_for_approval ? 4 : 3)}
            className="inline-flex items-center gap-2 border border-[#070709] bg-[#070709] px-5 py-2.5 font-mono text-xs font-semibold tracking-wider text-[#ECECE8] uppercase transition-colors hover:bg-[#22222A]"
          >
            {readiness.ready_for_approval
              ? 'Continue to Approve'
              : `Ask ${readiness.open_decisions_count} Question${
                  readiness.open_decisions_count === 1 ? '' : 's'
                }`}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
