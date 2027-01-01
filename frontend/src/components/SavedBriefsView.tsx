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

  // Change-checking state keyed per brief interaction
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
      // 1. Analyze the follow-up client message in memory
      const analysis = await api.analyze({
        message: followUpMessage.trim(),
        project_type: selectedBrief.project_type,
      })

      const incomingItems: BriefItem[] = analysis.findings.map(toBriefItem)
      const incomingExclusions: BriefItem[] = analysis.exclusions.map(toBriefItem)

      // Optionally keep baseline exclusions unless the new message explicitly drops them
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

      // 2. Diff against the saved approved brief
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
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-xs font-medium tracking-wider text-[#6B4C7A] uppercase">
            Approved Briefs &amp; Change Tracking
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#2D1E2F] sm:text-3xl">
            Saved Briefs
          </h1>
          <p className="mt-1 text-sm text-[#5F5669]">
            Inspect approved versioned briefs and detect scope creep whenever follow-up messages
            arrive.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoadingList}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CDE0] bg-white px-3.5 py-2 text-xs font-semibold text-[#2D1E2F] hover:bg-[#F5F1FA]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingList ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={onStartNewBrief}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D1E2F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#432D47]"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            New Brief
          </button>
        </div>
      </div>

      {/* Saved Toast Banner */}
      {savedBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C1DECB] bg-[#EAF4EE] px-4 py-3 text-sm text-[#215737]">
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
        <div className="flex items-start gap-2.5 rounded-xl border border-[#EFC1BD] bg-[#FCECEB] px-4 py-3 text-sm text-[#8E2028]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{listError}</span>
        </div>
      )}

      {briefs.length === 0 && !isLoadingList ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8CDE0] bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE7F6] text-[#6B4C7A]">
            <FileText className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#2D1E2F]">
            No approved briefs yet
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#5F5669]">
            Analyze a client message, confirm every checklist item, and save your first agreed
            brief to start tracking versions and scope changes.
          </p>
          <button
            type="button"
            onClick={onStartNewBrief}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2D1E2F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#432D47]"
          >
            Start Your First Brief
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Briefs Sidebar List */}
          <aside className="space-y-2 lg:col-span-4">
            <p className="px-1 font-mono text-[11px] font-medium text-[#887D93] uppercase">
              {briefs.length} saved record{briefs.length === 1 ? '' : 's'}
            </p>
            <div className="space-y-2">
              {briefs.map((b) => {
                const isSelected = selectedBrief?.id === b.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBrief(b.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-[#6B4C7A] bg-white ring-1 ring-[#6B4C7A]/20'
                        : 'border-[#E9E2EE] bg-white/80 hover:border-[#D0C1DA] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#2D1E2F]">
                        {b.project_title}
                      </h3>
                      <span className="shrink-0 rounded-full bg-[#EDE7F6] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#563A63]">
                        v{b.version}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5F5669]">
                      {b.client_name || 'No client specified'}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#887D93]">
                      <span>#{b.id}</span>
                      <span>·</span>
                      <span>{formatUtcTimestamp(b.approved_at)}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </aside>

          {/* Detail & Check Changes Panel */}
          <div className="space-y-5 lg:col-span-8">
            {isLoadingDetail ? (
              <div className="flex items-center justify-center rounded-2xl border border-[#E9E2EE] bg-white py-20 text-sm text-[#5F5669]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#6B4C7A]" />
                Loading brief…
              </div>
            ) : selectedBrief ? (
              <>
                {/* Approved Brief Record Card */}
                <article className="rounded-2xl border border-[#E9E2EE] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0EAF4] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-[#2D1E2F]">
                          {selectedBrief.project_title}
                        </h2>
                        <span className="rounded-full border border-[#D8CDE0] bg-[#EDE7F6] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#563A63]">
                          v{selectedBrief.version}
                        </span>
                        {selectedBrief.parent_brief_id !== null && (
                          <span className="rounded-full bg-[#F5F1FA] px-2 py-0.5 font-mono text-[10px] text-[#6B4C7A]">
                            from #{selectedBrief.parent_brief_id}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5F5669]">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-[#887D93]" />
                          Client: <strong className="text-[#2D1E2F]">{selectedBrief.client_name || '—'}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5 text-[#887D93]" />
                          <span className="font-mono">{formatUtcTimestamp(selectedBrief.approved_at)}</span>
                        </span>
                        {selectedBrief.approved_by && (
                          <span>
                            Approved by:{' '}
                            <strong className="text-[#2D1E2F]">{selectedBrief.approved_by}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyMarkdown}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          copiedMd
                            ? 'border-[#C1DECB] bg-[#EAF4EE] text-[#215737]'
                            : 'border-[#D8CDE0] bg-[#FAF8FB] text-[#2D1E2F] hover:bg-[#F5F1FA]'
                        }`}
                      >
                        {copiedMd ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied MD
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Markdown
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onLoadAsNewVersion(selectedBrief)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CDE0] bg-white px-3 py-1.5 text-xs font-semibold text-[#6B4C7A] hover:bg-[#F5F1FA]"
                      >
                        Revise as v{selectedBrief.version + 1}
                      </button>
                    </div>
                  </div>

                  {/* Agreed Items */}
                  <div className="mt-4">
                    <h3 className="mb-2 font-display text-xs font-bold tracking-wider text-[#887D93] uppercase">
                      Agreed Scope Items
                    </h3>
                    <div className="divide-y divide-[#F0EAF4] rounded-xl border border-[#EAE3EE]">
                      {selectedBrief.items.map((item) => (
                        <div
                          key={item.category}
                          className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-sm font-semibold text-[#2D1E2F]">
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-sm text-[#5F5669]">
                              {item.value || (
                                <span className="italic text-[#9A8FA6]">Not specified</span>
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
                    <h3 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold tracking-wider text-[#887D93] uppercase">
                      <Ban className="h-3.5 w-3.5 text-[#6B4C7A]" />
                      Exclusions ({selectedBrief.exclusions.length})
                    </h3>
                    {selectedBrief.exclusions.length === 0 ? (
                      <p className="text-xs text-[#887D93]">None recorded.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {selectedBrief.exclusions.map((exc, i) => (
                          <li
                            key={`${exc.category}-${i}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#EAE3EE] bg-[#FAF8FB] px-3 py-2 text-sm text-[#2D1E2F]"
                          >
                            <span>{exc.value}</span>
                            <span className="rounded bg-[#EDE7F6] px-1.5 py-0.5 font-mono text-[10px] text-[#563A63]">
                              {exc.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Saved Open Questions */}
                  {selectedBrief.open_questions.length > 0 && (
                    <div className="mt-5 rounded-xl border border-[#EED29A] bg-[#FFFAF0] p-4">
                      <h3 className="mb-1.5 font-display text-xs font-bold tracking-wider text-[#85530E] uppercase">
                        Open Questions at Approval ({selectedBrief.open_questions.length})
                      </h3>
                      <ul className="space-y-1 text-xs text-[#7A4B0A]">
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
                <section className="rounded-2xl border border-[#D8CDE0] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDE7F6] text-[#6B4C7A]">
                        <GitCompareArrows className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold text-[#2D1E2F]">
                          Check Changes Against v{selectedBrief.version}
                        </h3>
                        <p className="text-xs text-[#5F5669]">
                          Paste a new follow-up message from the client to spot added, modified,
                          or removed scope.
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-[#887D93]">
                      POST /briefs/{selectedBrief.id}/check-changes
                    </span>
                  </div>

                  <textarea
                    rows={3}
                    value={followUpMessage}
                    onChange={(e) => setFollowUpMessage(e.target.value)}
                    placeholder="Paste follow-up client message (e.g., Actually we need an e-commerce store launched ASAP and a user login portal.)"
                    className="mt-4 w-full resize-y rounded-xl border border-[#DDD4E4] bg-[#FAF8FB] px-4 py-3 text-sm text-[#1E1B24] placeholder:text-[#988CA3] focus:border-[#6B4C7A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4C7A]/15"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#5F5669]">
                      <input
                        type="checkbox"
                        checked={keepBaselineExclusions}
                        onChange={(e) => setKeepBaselineExclusions(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-[#C9B8D4] accent-[#6B4C7A]"
                      />
                      <span>Keep existing exclusions if not repeated in follow-up</span>
                    </label>

                    <button
                      type="button"
                      disabled={!followUpMessage.trim() || isChecking}
                      onClick={handleCheckChanges}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#6B4C7A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#563A63] disabled:cursor-not-allowed disabled:bg-[#BFAEC8]"
                    >
                      {isChecking ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Checking changes…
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
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#EFC1BD] bg-[#FCECEB] px-3.5 py-2.5 text-xs text-[#8E2028]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{checkError}</span>
                    </div>
                  )}

                  {/* Change Diff Results */}
                  {activeCheckResult && (
                    <div className="mt-4 border-t border-[#F0EAF4] pt-4">
                      {!activeCheckResult.has_changes ? (
                        <div className="flex items-center gap-2 rounded-xl border border-[#C1DECB] bg-[#EAF4EE] px-4 py-3 text-sm text-[#215737]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>
                            No scope changes detected compared to v
                            {activeCheckResult.brief_version}.
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-display text-sm font-bold text-[#2D1E2F]">
                              {activeCheckResult.changes.length} Scope Change
                              {activeCheckResult.changes.length === 1 ? '' : 's'} Detected
                            </p>
                            <span className="font-mono text-[11px] text-[#887D93]">
                              vs. brief #{activeCheckResult.brief_id} v
                              {activeCheckResult.brief_version}
                            </span>
                          </div>

                          <div className="space-y-2.5">
                            {activeCheckResult.changes.map((chg, idx) => {
                              const meta = getChangeTypeMeta(chg.change_type)
                              return (
                                <div
                                  key={`${chg.change_type}-${chg.category}-${idx}`}
                                  className={`rounded-xl border border-[#EAE3EE] border-l-4 bg-[#FAF8FB] p-3.5 ${meta.borderClass}`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-display text-sm font-semibold text-[#2D1E2F]">
                                      {chg.label}
                                    </span>
                                    <span
                                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.badgeClass}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </div>

                                  <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                                    <div className="rounded-lg border border-[#EAE3EE] bg-white px-3 py-2">
                                      <p className="font-mono text-[10px] text-[#887D93] uppercase">
                                        Previous
                                      </p>
                                      <p className="mt-0.5 text-[#5F5669]">
                                        {chg.previous_value || (
                                          <span className="italic text-[#A398AD]">None</span>
                                        )}
                                      </p>
                                    </div>
                                    <div className="rounded-lg border border-[#EAE3EE] bg-white px-3 py-2">
                                      <p className="font-mono text-[10px] text-[#887D93] uppercase">
                                        New
                                      </p>
                                      <p className="mt-0.5 font-medium text-[#2D1E2F]">
                                        {chg.new_value || (
                                          <span className="italic text-[#962B2B]">Removed</span>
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
              <div className="flex items-center justify-center rounded-2xl border border-[#E9E2EE] bg-white py-20 text-sm text-[#887D93]">
                Select a brief on the left to inspect it.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
