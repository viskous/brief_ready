import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  GitCompareArrows,
  Loader2,
  PlusCircle,
  RefreshCw,
  User,
} from 'lucide-react'
import { api } from '../api/client'
import type { BriefItem, BriefRecord, ChangeCheckResponse } from '../types/api'
import {
  copyToClipboard,
  formatBriefAsMarkdown,
  formatUtcTimestamp,
  getChangeTypeMeta,
  toBriefItem,
} from '../utils/brief'
import { AsciiMatrixBackdrop } from './AsciiMatrixBackdrop'
import { StatusBadge } from './StatusBadge'

interface SavedBriefsViewProps {
  briefs: BriefRecord[]
  selectedBrief: BriefRecord | null
  isLoadingList: boolean
  isLoadingDetail: boolean
  listError: string | null
  savedBanner: string | null
  onDismissBanner: () => void
  onRefresh: () => void
  onSelectBrief: (briefId: number) => void
  onStartNewBrief: () => void
  onLoadAsNewVersion: (brief: BriefRecord) => void
}

export function SavedBriefsView({
  briefs,
  selectedBrief,
  isLoadingList,
  isLoadingDetail,
  listError,
  savedBanner,
  onDismissBanner,
  onRefresh,
  onSelectBrief,
  onStartNewBrief,
  onLoadAsNewVersion,
}: SavedBriefsViewProps) {
  const [copiedMd, setCopiedMd] = useState(false)
  const [followUpMessage, setFollowUpMessage] = useState('')
  const [keepBaselineExclusions, setKeepBaselineExclusions] = useState(true)
  const [isChecking, setIsChecking] = useState(false)
  const [checkError, setCheckError] = useState<string | null>(null)
  const [checkResult, setCheckResult] = useState<ChangeCheckResponse | null>(null)
  const [lastCheckedBriefId, setLastCheckedBriefId] = useState<number | null>(null)

  const activeCheckResult =
    selectedBrief && lastCheckedBriefId === selectedBrief.id ? checkResult : null

  const handleCopyMarkdown = async () => {
    if (!selectedBrief) return
    const ok = await copyToClipboard(formatBriefAsMarkdown(selectedBrief))
    if (ok) {
      setCopiedMd(true)
      window.setTimeout(() => setCopiedMd(false), 2000)
    }
  }

  const handleCheckChanges = async () => {
    if (!selectedBrief || !followUpMessage.trim()) return
    setIsChecking(true)
    setCheckError(null)
    setCheckResult(null)

    try {
      const analysis = await api.analyze({
        message: followUpMessage.trim(),
        project_type: selectedBrief.project_type,
      })

      const incomingItems: BriefItem[] = analysis.findings.map(toBriefItem)
      const incomingExclusions: BriefItem[] = analysis.exclusions.map(toBriefItem)

      let mergedExclusions = incomingExclusions
      if (keepBaselineExclusions && selectedBrief.exclusions.length > 0) {
        const seen = new Set(
          incomingExclusions.map((e) => e.value.trim().toLowerCase()),
        )
        mergedExclusions = [
          ...selectedBrief.exclusions.filter(
            (e) => !seen.has(e.value.trim().toLowerCase()),
          ),
          ...incomingExclusions,
        ]
      }

      const diff = await api.checkChanges(selectedBrief.id, {
        items: incomingItems,
        exclusions: mergedExclusions,
      })

      setCheckResult(diff)
      setLastCheckedBriefId(selectedBrief.id)
    } catch (err) {
      setCheckError(
        err instanceof Error ? err.message : 'Unable to check changes right now.',
      )
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Light TEXTMODE Banner */}
      <section className="relative overflow-hidden border border-[#070709] bg-[#ECECE8] p-5 sm:p-6">
        <AsciiMatrixBackdrop variant="light" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#ECECE8]/90 via-[#ECECE8]/55 to-transparent"
        />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1.5 font-pixel text-[11px] tracking-widest text-[#52525B] uppercase">
              05 / SAVED BRIEFS &amp; SCOPE DIFF
            </p>
            <h1 className="font-pixel text-2xl tracking-wide text-[#070709] uppercase sm:text-3xl">
              Saved Briefs
            </h1>
            <p className="mt-1.5 text-sm text-[#52525B]">
              Review approved brief versions and spot new scope whenever follow-up messages arrive.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoadingList}
              className="inline-flex items-center gap-1.5 border border-[#070709] bg-white px-3.5 py-2 font-mono text-xs font-medium text-[#070709] uppercase hover:bg-[#F7F7F4]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingList ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onStartNewBrief}
              className="inline-flex items-center gap-1.5 border border-[#070709] bg-[#070709] px-3.5 py-2 font-mono text-xs font-semibold text-[#ECECE8] uppercase hover:bg-[#22222A]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              New Brief
            </button>
          </div>
        </div>
      </section>

      {savedBanner && (
        <div className="flex items-center justify-between gap-3 border border-[#070709] bg-white px-4 py-3 text-sm text-[#070709]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
            <span>{savedBanner}</span>
          </div>
          <button
            type="button"
            onClick={onDismissBanner}
            className="font-mono text-xs font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {listError && (
        <div className="flex items-start gap-2.5 border border-[#991B1B] bg-[#FDF2F4] px-4 py-3 text-sm text-[#991B1B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{listError}</span>
        </div>
      )}

      {briefs.length === 0 && !isLoadingList ? (
        <div className="flex flex-col items-center justify-center border border-[#070709] bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center border border-[#C8C8C0] bg-[#F7F7F4] text-[#070709]">
            <FileText className="h-6 w-6" />
          </div>
          <h2 className="font-pixel text-base text-[#070709] uppercase">
            No approved briefs yet
          </h2>
          <p className="mt-2 max-w-sm text-sm text-[#52525B]">
            Analyze a client message, resolve open questions, and save your first agreed brief to
            track versions and scope changes.
          </p>
          <button
            type="button"
            onClick={onStartNewBrief}
            className="mt-5 inline-flex items-center gap-2 border border-[#070709] bg-[#070709] px-5 py-2.5 font-mono text-xs font-semibold text-[#ECECE8] uppercase hover:bg-[#22222A]"
          >
            Start Your First Brief
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* Briefs Sidebar List */}
          <aside className="space-y-2 lg:col-span-4">
            <p className="px-1 font-mono text-[11px] font-medium tracking-wider text-[#52525B] uppercase">
              {briefs.length} saved brief{briefs.length === 1 ? '' : 's'}
            </p>
            <div className="border-t border-l border-[#070709]">
              {briefs.map((b) => {
                const isSelected = selectedBrief?.id === b.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBrief(b.id)}
                    className={`w-full border-r border-b border-[#070709] p-4 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#070709] text-[#ECECE8]'
                        : 'bg-white text-[#070709] hover:bg-[#F7F7F4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className={`text-sm font-bold ${
                          isSelected ? 'text-[#ECECE8]' : 'text-[#070709]'
                        }`}
                      >
                        {b.project_title}
                      </h3>
                      <span
                        className={`shrink-0 px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          isSelected
                            ? 'bg-[#ECECE8] text-[#070709]'
                            : 'border border-[#C8C8C0] bg-[#F7F7F4] text-[#070709]'
                        }`}
                      >
                        v{b.version}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        isSelected ? 'text-[#B4B4BC]' : 'text-[#52525B]'
                      }`}
                    >
                      {b.client_name || 'No client specified'}
                    </p>
                    <p
                      className={`mt-2 font-mono text-[11px] ${
                        isSelected ? 'text-[#9E9EA8]' : 'text-[#71717A]'
                      }`}
                    >
                      {formatUtcTimestamp(b.approved_at)}
                    </p>
                  </button>
                )
              })}
            </div>
          </aside>

          {/* Detail & Check Changes Panel */}
          <div className="space-y-5 lg:col-span-8">
            {isLoadingDetail ? (
              <div className="flex items-center justify-center border border-[#070709] bg-white py-20 text-sm text-[#52525B]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#070709]" />
                Loading brief...
              </div>
            ) : selectedBrief ? (
              <>
                <article className="border border-[#070709] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D4D4CC] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold text-[#070709]">
                          {selectedBrief.project_title}
                        </h2>
                        <span className="border border-[#070709] bg-[#F7F7F4] px-2 py-0.5 font-mono text-xs font-semibold text-[#070709]">
                          v{selectedBrief.version}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52525B]">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-[#71717A]" />
                          Client:{' '}
                          <strong className="text-[#070709]">
                            {selectedBrief.client_name || '—'}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5 text-[#71717A]" />
                          <span className="font-mono">
                            {formatUtcTimestamp(selectedBrief.approved_at)}
                          </span>
                        </span>
                        {selectedBrief.approved_by && (
                          <span>
                            Approved by:{' '}
                            <strong className="text-[#070709]">
                              {selectedBrief.approved_by}
                            </strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyMarkdown}
                        className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                          copiedMd
                            ? 'border-[#070709] bg-[#070709] text-[#ECECE8]'
                            : 'border-[#070709] bg-white text-[#070709] hover:bg-[#F7F7F4]'
                        }`}
                      >
                        {copiedMd ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Brief
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onLoadAsNewVersion(selectedBrief)}
                        className="inline-flex items-center gap-1.5 border border-[#070709] bg-[#070709] px-3 py-1.5 font-mono text-xs font-semibold text-[#ECECE8] hover:bg-[#22222A]"
                      >
                        Revise as v{selectedBrief.version + 1}
                      </button>
                    </div>
                  </div>

                  {/* Agreed Items */}
                  <div className="mt-4">
                    <h3 className="mb-2 font-mono text-[11px] font-semibold tracking-wider text-[#52525B] uppercase">
                      Agreed Scope Items
                    </h3>
                    <div className="divide-y divide-[#D4D4CC] border border-[#C8C8C0]">
                      {selectedBrief.items.map((item) => (
                        <div
                          key={item.category}
                          className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#070709]">{item.label}</p>
                            <p className="mt-0.5 text-sm text-[#52525B]">
                              {item.value || (
                                <span className="italic text-[#8C8C86]">Not specified</span>
                              )}
                            </p>
                          </div>
                          <StatusBadge status={item.status} size="sm" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Exclusions */}
                  <div className="mt-5">
                    <h3 className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#52525B] uppercase">
                      <Ban className="h-3.5 w-3.5 text-[#070709]" />
                      Exclusions ({selectedBrief.exclusions.length})
                    </h3>
                    {selectedBrief.exclusions.length === 0 ? (
                      <p className="text-xs text-[#71717A]">None recorded.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {selectedBrief.exclusions.map((exc, i) => (
                          <li
                            key={`${exc.category}-${i}`}
                            className="flex items-center justify-between gap-2 border border-[#C8C8C0] bg-[#F7F7F4] px-3 py-2 text-sm text-[#070709]"
                          >
                            <span>{exc.value}</span>
                            <span className="border border-[#C8C8C0] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#52525B]">
                              {exc.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Saved Open Questions */}
                  {selectedBrief.open_questions.length > 0 && (
                    <div className="mt-5 border border-[#C8C8C0] bg-[#F7F7F4] p-4">
                      <h3 className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-[#070709] uppercase">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                        Open Questions at Approval ({selectedBrief.open_questions.length})
                      </h3>
                      <ul className="space-y-1 text-xs text-[#52525B]">
                        {selectedBrief.open_questions.map((q, i) => (
                          <li key={i}>
                            {i + 1}. {q}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>

                {/* Check Changes Panel */}
                <section className="border border-[#070709] bg-[#F7F7F4] p-5 sm:p-6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center border border-[#070709] bg-white text-[#070709]">
                      <GitCompareArrows className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#070709]">
                        Check Changes Against v{selectedBrief.version}
                      </h3>
                      <p className="text-xs text-[#52525B]">
                        Paste a follow-up client message to spot added, modified, or removed
                        scope.
                      </p>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={followUpMessage}
                    onChange={(e) => setFollowUpMessage(e.target.value)}
                    placeholder="Paste follow-up client message..."
                    className="mt-4 w-full resize-y border border-[#C8C8C0] bg-white px-4 py-3 text-sm text-[#070709] placeholder:text-[#8C8C86] focus:border-[#070709] focus:outline-none"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#52525B]">
                      <input
                        type="checkbox"
                        checked={keepBaselineExclusions}
                        onChange={(e) => setKeepBaselineExclusions(e.target.checked)}
                        className="h-3.5 w-3.5 border-[#070709] accent-[#070709]"
                      />
                      <span>Keep existing exclusions if not repeated in follow-up</span>
                    </label>

                    <button
                      type="button"
                      disabled={!followUpMessage.trim() || isChecking}
                      onClick={handleCheckChanges}
                      className="inline-flex items-center gap-2 border border-[#070709] bg-[#070709] px-4 py-2 font-mono text-xs font-semibold text-[#ECECE8] uppercase transition-colors hover:bg-[#22222A] disabled:cursor-not-allowed disabled:border-[#C8C8C0] disabled:bg-[#D4D4CC] disabled:text-[#71717A]"
                    >
                      {isChecking ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Checking...
                        </>
                      ) : (
                        <>
                          <GitCompareArrows className="h-3.5 w-3.5" />
                          Analyze &amp; Check Changes
                        </>
                      )}
                    </button>
                  </div>

                  {checkError && (
                    <div className="mt-3 flex items-start gap-2 border border-[#991B1B] bg-[#FDF2F4] px-3.5 py-2.5 text-xs text-[#991B1B]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{checkError}</span>
                    </div>
                  )}

                  {activeCheckResult && (
                    <div className="mt-4 border-t border-[#C8C8C0] pt-4">
                      {!activeCheckResult.has_changes ? (
                        <div className="flex items-center gap-2 border border-[#070709] bg-white px-4 py-3 text-sm text-[#070709]">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                          <span>
                            No scope changes detected compared to v
                            {activeCheckResult.brief_version}.
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-[#070709]">
                              {activeCheckResult.changes.length} Scope Change
                              {activeCheckResult.changes.length === 1 ? '' : 's'} Detected
                            </p>
                            <span className="font-mono text-xs text-[#52525B]">
                              vs. v{activeCheckResult.brief_version}
                            </span>
                          </div>

                          <div className="space-y-2.5">
                            {activeCheckResult.changes.map((chg, idx) => {
                              const meta = getChangeTypeMeta(chg.change_type)
                              return (
                                <div
                                  key={`${chg.change_type}-${chg.category}-${idx}`}
                                  className={`border border-[#070709] border-l-4 bg-white p-3.5 ${meta.borderClass}`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-sm font-semibold text-[#070709]">
                                      {chg.label}
                                    </span>
                                    <span
                                      className={`border px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.badgeClass}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </div>

                                  <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                                    <div className="border border-[#D4D4CC] bg-[#F7F7F4] px-3 py-2">
                                      <p className="font-mono text-[10px] text-[#71717A] uppercase">
                                        Previous
                                      </p>
                                      <p className="mt-0.5 text-[#52525B]">
                                        {chg.previous_value || (
                                          <span className="italic text-[#8C8C86]">None</span>
                                        )}
                                      </p>
                                    </div>
                                    <div className="border border-[#D4D4CC] bg-[#F7F7F4] px-3 py-2">
                                      <p className="font-mono text-[10px] text-[#71717A] uppercase">
                                        New
                                      </p>
                                      <p className="mt-0.5 font-medium text-[#070709]">
                                        {chg.new_value || (
                                          <span className="italic text-[#991B1B]">Removed</span>
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </>
            ) : (
              <div className="flex items-center justify-center border border-[#070709] bg-white py-20 text-sm text-[#71717A]">
                Select a brief on the left to inspect it.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
