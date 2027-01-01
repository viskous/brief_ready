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
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-medium tracking-[0.12em] text-[#F2542D] uppercase">
            Approved Briefs &amp; Scope Diff
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#121318] sm:text-3xl">
            Saved Briefs
          </h1>
          <p className="mt-1 text-sm text-[#5C5E6B]">
            Review approved brief versions and spot new scope whenever follow-up messages arrive.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoadingList}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#D4D4DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#121318] hover:border-[#121318]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingList ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={onStartNewBrief}
            className="inline-flex items-center gap-1.5 rounded-sm bg-[#121318] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#F2542D]"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            New Brief
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="flex items-center justify-between gap-3 border border-[#BBF7D0] bg-[#EEF9F2] px-4 py-3 text-sm text-[#166534]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
          <button
            type="button"
            onClick={onDismissBanner}
            className="text-xs font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {listError && (
        <div className="flex items-start gap-2.5 border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{listError}</span>
        </div>
      )}

      {briefs.length === 0 && !isLoadingList ? (
        <div className="flex flex-col items-center justify-center border border-dashed border-[#D4D4DF] bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center bg-[#F4F4F8] text-[#121318]">
            <FileText className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#121318]">
            No approved briefs yet
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#5C5E6B]">
            Analyze a client message, resolve open questions, and save your first agreed brief to
            track versions and scope changes.
          </p>
          <button
            type="button"
            onClick={onStartNewBrief}
            className="mt-5 inline-flex items-center gap-2 rounded-sm bg-[#121318] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#F2542D]"
          >
            Start Your First Brief
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Briefs Sidebar List */}
          <aside className="space-y-2 lg:col-span-4">
            <p className="px-1 text-[11px] font-medium tracking-wider text-[#8C8F9C] uppercase">
              {briefs.length} saved brief{briefs.length === 1 ? '' : 's'}
            </p>
            <div className="space-y-2">
              {briefs.map((b) => {
                const isSelected = selectedBrief?.id === b.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBrief(b.id)}
                    className={`w-full border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#121318] bg-white'
                        : 'border-[#EAEAF0] bg-[#FAFAFC] hover:border-[#C5C7D4] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#121318]">
                        {b.project_title}
                      </h3>
                      <span className="shrink-0 bg-[#121318] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                        v{b.version}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5C5E6B]">
                      {b.client_name || 'No client specified'}
                    </p>
                    <p className="mt-2 text-[11px] text-[#8C8F9C]">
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
              <div className="flex items-center justify-center border border-[#EAEAF0] bg-white py-20 text-sm text-[#5C5E6B]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F2542D]" />
                Loading brief...
              </div>
            ) : selectedBrief ? (
              <>
                <article className="border border-[#EAEAF0] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAEAF0] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-[#121318]">
                          {selectedBrief.project_title}
                        </h2>
                        <span className="bg-[#121318] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                          v{selectedBrief.version}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C5E6B]">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-[#8C8F9C]" />
                          Client:{' '}
                          <strong className="text-[#121318]">
                            {selectedBrief.client_name || '—'}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5 text-[#8C8F9C]" />
                          <span>{formatUtcTimestamp(selectedBrief.approved_at)}</span>
                        </span>
                        {selectedBrief.approved_by && (
                          <span>
                            Approved by:{' '}
                            <strong className="text-[#121318]">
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
                        className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          copiedMd
                            ? 'border-[#BBF7D0] bg-[#EEF9F2] text-[#166534]'
                            : 'border-[#D4D4DF] bg-white text-[#121318] hover:border-[#121318]'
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
                        className="inline-flex items-center gap-1.5 rounded-sm border border-[#D4D4DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#121318] hover:border-[#F2542D] hover:text-[#F2542D]"
                      >
                        Revise as v{selectedBrief.version + 1}
                      </button>
                    </div>
                  </div>

                  {/* Agreed Items */}
                  <div className="mt-4">
                    <h3 className="mb-2 font-display text-xs font-bold tracking-wider text-[#8C8F9C] uppercase">
                      Agreed Scope Items
                    </h3>
                    <div className="divide-y divide-[#EAEAF0] border border-[#EAEAF0]">
                      {selectedBrief.items.map((item) => (
                        <div
                          key={item.category}
                          className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-sm font-semibold text-[#121318]">
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-sm text-[#5C5E6B]">
                              {item.value || (
                                <span className="italic text-[#8C8F9C]">Not specified</span>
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
                    <h3 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold tracking-wider text-[#8C8F9C] uppercase">
                      <Ban className="h-3.5 w-3.5 text-[#F2542D]" />
                      Exclusions ({selectedBrief.exclusions.length})
                    </h3>
                    {selectedBrief.exclusions.length === 0 ? (
                      <p className="text-xs text-[#8C8F9C]">None recorded.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {selectedBrief.exclusions.map((exc, i) => (
                          <li
                            key={`${exc.category}-${i}`}
                            className="flex items-center justify-between gap-2 border border-[#EAEAF0] bg-[#FAFAFC] px-3 py-2 text-sm text-[#121318]"
                          >
                            <span>{exc.value}</span>
                            <span className="rounded-sm bg-[#ECE9FF] px-1.5 py-0.5 text-[10px] font-medium text-[#121318]">
                              {exc.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Saved Open Questions */}
                  {selectedBrief.open_questions.length > 0 && (
                    <div className="mt-5 border border-[#FED7AA] bg-[#FFF7ED] p-4">
                      <h3 className="mb-1.5 font-display text-xs font-bold tracking-wider text-[#9A3412] uppercase">
                        Open Questions at Approval ({selectedBrief.open_questions.length})
                      </h3>
                      <ul className="space-y-1 text-xs text-[#9A3412]">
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
                <section className="border border-[#EAEAF0] bg-white p-5 sm:p-6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center bg-[#FFF0EC] text-[#F2542D]">
                      <GitCompareArrows className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#121318]">
                        Check Changes Against v{selectedBrief.version}
                      </h3>
                      <p className="text-xs text-[#5C5E6B]">
                        Paste a follow-up client message to spot added, modified, or removed
                        scope.
                      </p>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={followUpMessage}
                    onChange={(e) => setFollowUpMessage(e.target.value)}
                    placeholder="Paste follow-up client message (e.g., Actually we need an e-commerce store launched ASAP and a user login portal.)"
                    className="mt-4 w-full resize-y border border-[#D4D4DF] bg-[#FAFAFC] px-4 py-3 text-sm text-[#121318] placeholder:text-[#8C8F9C] focus:border-[#F2542D] focus:bg-white focus:outline-none"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#5C5E6B]">
                      <input
                        type="checkbox"
                        checked={keepBaselineExclusions}
                        onChange={(e) => setKeepBaselineExclusions(e.target.checked)}
                        className="h-3.5 w-3.5 border-[#D4D4DF] accent-[#F2542D]"
                      />
                      <span>Keep existing exclusions if not repeated in follow-up</span>
                    </label>

                    <button
                      type="button"
                      disabled={!followUpMessage.trim() || isChecking}
                      onClick={handleCheckChanges}
                      className="inline-flex items-center gap-2 rounded-sm bg-[#121318] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2542D] disabled:cursor-not-allowed disabled:bg-[#C0C2CE]"
                    >
                      {isChecking ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Checking changes...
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
                    <div className="mt-3 flex items-start gap-2 border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{checkError}</span>
                    </div>
                  )}

                  {activeCheckResult && (
                    <div className="mt-4 border-t border-[#EAEAF0] pt-4">
                      {!activeCheckResult.has_changes ? (
                        <div className="flex items-center gap-2 border border-[#BBF7D0] bg-[#EEF9F2] px-4 py-3 text-sm text-[#166534]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>
                            No scope changes detected compared to v
                            {activeCheckResult.brief_version}.
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-display text-sm font-bold text-[#121318]">
                              {activeCheckResult.changes.length} Scope Change
                              {activeCheckResult.changes.length === 1 ? '' : 's'} Detected
                            </p>
                            <span className="text-xs text-[#8C8F9C]">
                              vs. v{activeCheckResult.brief_version}
                            </span>
                          </div>

                          <div className="space-y-2.5">
                            {activeCheckResult.changes.map((chg, idx) => {
                              const meta = getChangeTypeMeta(chg.change_type)
                              return (
                                <div
                                  key={`${chg.change_type}-${chg.category}-${idx}`}
                                  className={`border border-[#EAEAF0] border-l-4 bg-[#FAFAFC] p-3.5 ${meta.borderClass}`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-display text-sm font-semibold text-[#121318]">
                                      {chg.label}
                                    </span>
                                    <span
                                      className={`rounded-sm border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </div>

                                  <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                                    <div className="border border-[#EAEAF0] bg-white px-3 py-2">
                                      <p className="text-[10px] font-medium text-[#8C8F9C] uppercase">
                                        Previous
                                      </p>
                                      <p className="mt-0.5 text-[#5C5E6B]">
                                        {chg.previous_value || (
                                          <span className="italic text-[#8C8F9C]">None</span>
                                        )}
                                      </p>
                                    </div>
                                    <div className="border border-[#EAEAF0] bg-white px-3 py-2">
                                      <p className="text-[10px] font-medium text-[#8C8F9C] uppercase">
                                        New
                                      </p>
                                      <p className="mt-0.5 font-medium text-[#121318]">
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
              <div className="flex items-center justify-center border border-[#EAEAF0] bg-white py-20 text-sm text-[#8C8F9C]">
                Select a brief on the left to inspect it.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
