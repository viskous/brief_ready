import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Loader2,
  Save,
  ShieldCheck,
} from 'lucide-react'
import type { BriefRecord, Finding, ReadinessSummary } from '../types/api'
import { DEFAULT_CHECKLIST_QUESTIONS } from '../utils/brief'
import { StatusBadge } from './StatusBadge'

interface ApproveSaveStepProps {
  findings: Finding[]
  exclusions: Finding[]
  readiness: ReadinessSummary
  questionOverrides: Record<string, string>
  projectTitle: string
  clientName: string
  approvedBy: string
  parentBriefId: number | null
  savedBriefs: BriefRecord[]
  onProjectTitleChange: (v: string) => void
  onClientNameChange: (v: string) => void
  onApprovedByChange: (v: string) => void
  onParentBriefIdChange: (v: number | null) => void
  onSave: () => void
  isSaving: boolean
  saveError: string | null
  onBack: () => void
}

export function ApproveSaveStep({
  findings,
  exclusions,
  readiness,
  questionOverrides,
  projectTitle,
  clientName,
  approvedBy,
  parentBriefId,
  savedBriefs,
  onProjectTitleChange,
  onClientNameChange,
  onApprovedByChange,
  onParentBriefIdChange,
  onSave,
  isSaving,
  saveError,
  onBack,
}: ApproveSaveStepProps) {
  const openQuestions = findings
    .filter((f) => f.status !== 'confirmed')
    .map(
      (f) =>
        questionOverrides[f.category]?.trim() ||
        f.question?.trim() ||
        DEFAULT_CHECKLIST_QUESTIONS[f.category] ||
        `Clarify ${f.label}`,
    )

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-1 font-mono text-xs font-medium tracking-wider text-[#6B4C7A] uppercase">
          Approve &amp; Save Brief · Stage 4 of 4
        </p>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#2D1E2F] sm:text-3xl">
          Lock in the agreed project brief
        </h2>
        <p className="mt-1 text-sm text-[#5F5669]">
          Saving creates a versioned record with a UTC timestamp in SQLite. Only structured items
          are saved—never raw client messages.
        </p>
      </div>

      {!readiness.ready_for_approval && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#EED29A] bg-[#FCF3E1] px-4 py-3 text-sm text-[#7A4B0A]">
          <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#C48216]" />
          <div>
            <p className="font-semibold">
              {readiness.open_decisions_count} checklist item
              {readiness.open_decisions_count === 1 ? ' is' : 's are'} still open
            </p>
            <p className="mt-0.5 text-xs">
              You can still save this brief as a working snapshot; any remaining open questions
              will be stored alongside it so nothing falls through the cracks.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Approval Form */}
        <section className="rounded-2xl border border-[#E9E2EE] bg-white p-5 sm:p-6 lg:col-span-5">
          <h3 className="font-display text-base font-semibold text-[#2D1E2F]">
            Brief Details
          </h3>
          <p className="mt-0.5 text-xs text-[#887D93]">
            Used to identify this brief in your Saved Briefs log.
          </p>

          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (projectTitle.trim() && !isSaving) onSave()
            }}
          >
            <div>
              <label
                htmlFor="project-title"
                className="mb-1 block text-xs font-semibold text-[#2D1E2F]"
              >
                Project Title <span className="text-[#962B2B]">*</span>
              </label>
              <input
                id="project-title"
                type="text"
                required
                maxLength={200}
                value={projectTitle}
                onChange={(e) => onProjectTitleChange(e.target.value)}
                placeholder="e.g., Sunrise Bakery Website"
                className="w-full rounded-xl border border-[#DDD4E4] bg-[#FAF8FB] px-3.5 py-2.5 text-sm text-[#1E1B24] placeholder:text-[#A398AD] focus:border-[#6B4C7A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4C7A]/15"
              />
            </div>

            <div>
              <label
                htmlFor="client-name"
                className="mb-1 block text-xs font-semibold text-[#2D1E2F]"
              >
                Client Name
              </label>
              <input
                id="client-name"
                type="text"
                value={clientName}
                onChange={(e) => onClientNameChange(e.target.value)}
                placeholder="e.g., Maya Patel"
                className="w-full rounded-xl border border-[#DDD4E4] bg-[#FAF8FB] px-3.5 py-2.5 text-sm text-[#1E1B24] placeholder:text-[#A398AD] focus:border-[#6B4C7A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4C7A]/15"
              />
            </div>

            <div>
              <label
                htmlFor="approved-by"
                className="mb-1 block text-xs font-semibold text-[#2D1E2F]"
              >
                Approved By
              </label>
              <input
                id="approved-by"
                type="text"
                value={approvedBy}
                onChange={(e) => onApprovedByChange(e.target.value)}
                placeholder="e.g., Maya Patel & Alex Chen"
                className="w-full rounded-xl border border-[#DDD4E4] bg-[#FAF8FB] px-3.5 py-2.5 text-sm text-[#1E1B24] placeholder:text-[#A398AD] focus:border-[#6B4C7A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4C7A]/15"
              />
            </div>

            {savedBriefs.length > 0 && (
              <div>
                <label
                  htmlFor="parent-brief"
                  className="mb-1 block text-xs font-semibold text-[#2D1E2F]"
                >
                  Version of existing brief (optional)
                </label>
                <select
                  id="parent-brief"
                  value={parentBriefId ?? ''}
                  onChange={(e) =>
                    onParentBriefIdChange(e.target.value ? Number(e.target.value) : null)
                  }
                  className="w-full rounded-xl border border-[#DDD4E4] bg-[#FAF8FB] px-3.5 py-2.5 text-sm text-[#1E1B24] focus:border-[#6B4C7A] focus:bg-white focus:outline-none"
                >
                  <option value="">Save as new standalone brief (v1)</option>
                  {savedBriefs.map((b) => (
                    <option key={b.id} value={b.id}>
                      #{b.id} · {b.project_title} (v{b.version})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {saveError && (
              <div className="flex items-start gap-2 rounded-xl border border-[#EFC1BD] bg-[#FCECEB] px-3.5 py-2.5 text-xs text-[#8E2028]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!projectTitle.trim() || isSaving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2D1E2F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#432D47] disabled:cursor-not-allowed disabled:bg-[#B8AEBE]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving brief…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Approve &amp; Save Brief
                </>
              )}
            </button>

            <div className="flex items-center gap-2 rounded-lg bg-[#F5F1FA] px-3 py-2 text-[11px] text-[#563A63]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#215737]" />
              <span>Raw message text is excluded from the saved SQLite record.</span>
            </div>
          </form>
        </section>

        {/* Structured Preview */}
        <section className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-[#E9E2EE] bg-white p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#2D1E2F]">
                Structured Scope Preview
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EE] px-2.5 py-0.5 text-[11px] font-medium text-[#215737]">
                <CheckCircle2 className="h-3 w-3" />
                {readiness.confirmed_count}/{findings.length} confirmed
              </span>
            </div>

            <div className="divide-y divide-[#F0EAF4]">
              {findings.map((f) => (
                <div
                  key={f.category}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-semibold text-[#2D1E2F]">
                      {f.label}
                    </p>
                    <p className="mt-0.5 text-sm text-[#5F5669]">
                      {f.value.trim() || (
                        <span className="italic text-[#9A8FA6]">Not specified</span>
                      )}
                    </p>
                  </div>
                  <StatusBadge status={f.status} size="sm" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E9E2EE] bg-white p-5">
            <div className="mb-2.5 flex items-center gap-2">
              <Ban className="h-4 w-4 text-[#6B4C7A]" />
              <h4 className="font-display text-sm font-semibold text-[#2D1E2F]">
                Exclusions ({exclusions.length})
              </h4>
            </div>
            {exclusions.length === 0 ? (
              <p className="text-xs text-[#887D93]">No explicit exclusions recorded.</p>
            ) : (
              <ul className="space-y-1.5 text-sm text-[#4A3F55]">
                {exclusions.map((e, i) => (
                  <li key={`${e.category}-${i}`} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#6B4C7A]" />
                    <span>{e.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {openQuestions.length > 0 && (
            <div className="rounded-2xl border border-[#EED29A] bg-[#FFFAF0] p-5">
              <h4 className="mb-2 font-display text-sm font-semibold text-[#85530E]">
                Saved Open Questions ({openQuestions.length})
              </h4>
              <ul className="space-y-1 text-xs text-[#7A4B0A]">
                {openQuestions.map((q, i) => (
                  <li key={i}>
                    {i + 1}. {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Back Button */}
      <div className="flex items-center justify-between border-t border-[#E9E2EE] pt-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CDE0] bg-white px-4 py-2.5 text-sm font-medium text-[#2D1E2F] hover:bg-[#F5F1FA]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Questions
        </button>
      </div>
    </div>
  )
}
