import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Ban,
  Loader2,
  Save,
  ShieldCheck,
} from 'lucide-react'
import type { BriefRecord, Finding, ReadinessSummary } from '../types/api'
import { DEFAULT_CHECKLIST_QUESTIONS } from '../utils/brief'
import { AsciiMatrixBackdrop } from './AsciiMatrixBackdrop'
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
      {/* Light TEXTMODE Stage Banner */}
      <section className="relative overflow-hidden border border-[#070709] bg-[#ECECE8] p-5 sm:p-6">
        <AsciiMatrixBackdrop variant="light" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#ECECE8]/90 via-[#ECECE8]/55 to-transparent"
        />
        <div className="relative z-10">
          <p className="mb-1.5 font-pixel text-[11px] tracking-widest text-[#52525B] uppercase">
            04 / AGREE &amp; SAVE
          </p>
          <h2 className="font-pixel text-xl tracking-wide text-[#070709] uppercase sm:text-2xl">
            Lock in the agreed project brief
          </h2>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Saves a dated, versioned brief to your library. Only structured decisions are saved—raw
            client messages are never kept.
          </p>
        </div>
      </section>

      {!readiness.ready_for_approval && (
        <div className="flex items-start gap-2.5 border border-[#070709] bg-[#F7F7F4] px-4 py-3 text-sm text-[#070709]">
          <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#D97706]" />
          <div>
            <p className="font-semibold">
              {readiness.open_decisions_count} checklist item
              {readiness.open_decisions_count === 1 ? ' is' : 's are'} still open
            </p>
            <p className="mt-0.5 text-xs text-[#52525B]">
              You can still save this brief as a working snapshot; remaining open questions will
              be attached to it.
            </p>
          </div>
        </div>
      )}

      {/* Unified Split Frame: Brief Form (Left) + Scope Summary (Right) */}
      <div className="grid border border-[#070709] bg-white lg:grid-cols-12">
        {/* Approval Form */}
        <section className="border-b border-[#070709] bg-[#F7F7F4] p-5 sm:p-6 lg:col-span-5 lg:border-r lg:border-b-0">
          <h3 className="text-base font-bold text-[#070709]">Brief Details</h3>
          <p className="mt-0.5 text-xs text-[#52525B]">
            Used to identify this brief in your Saved Briefs library.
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
                className="mb-1 block font-mono text-[11px] font-medium text-[#070709] uppercase"
              >
                Project Title <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="project-title"
                type="text"
                required
                maxLength={200}
                value={projectTitle}
                onChange={(e) => onProjectTitleChange(e.target.value)}
                placeholder="e.g., Sunrise Bakery Website"
                className="w-full border border-[#C8C8C0] bg-white px-3.5 py-2.5 text-sm text-[#070709] placeholder:text-[#8C8C86] focus:border-[#070709] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="client-name"
                className="mb-1 block font-mono text-[11px] font-medium text-[#070709] uppercase"
              >
                Client Name
              </label>
              <input
                id="client-name"
                type="text"
                value={clientName}
                onChange={(e) => onClientNameChange(e.target.value)}
                placeholder="e.g., Maya Patel"
                className="w-full border border-[#C8C8C0] bg-white px-3.5 py-2.5 text-sm text-[#070709] placeholder:text-[#8C8C86] focus:border-[#070709] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="approved-by"
                className="mb-1 block font-mono text-[11px] font-medium text-[#070709] uppercase"
              >
                Approved By
              </label>
              <input
                id="approved-by"
                type="text"
                value={approvedBy}
                onChange={(e) => onApprovedByChange(e.target.value)}
                placeholder="e.g., Maya Patel & Alex Chen"
                className="w-full border border-[#C8C8C0] bg-white px-3.5 py-2.5 text-sm text-[#070709] placeholder:text-[#8C8C86] focus:border-[#070709] focus:outline-none"
              />
            </div>

            {savedBriefs.length > 0 && (
              <div>
                <label
                  htmlFor="parent-brief"
                  className="mb-1 block font-mono text-[11px] font-medium text-[#070709] uppercase"
                >
                  Version of existing brief (optional)
                </label>
                <select
                  id="parent-brief"
                  value={parentBriefId ?? ''}
                  onChange={(e) =>
                    onParentBriefIdChange(e.target.value ? Number(e.target.value) : null)
                  }
                  className="w-full border border-[#C8C8C0] bg-white px-3.5 py-2.5 text-sm text-[#070709] focus:border-[#070709] focus:outline-none"
                >
                  <option value="">Save as new brief (v1)</option>
                  {savedBriefs.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.project_title} (v{b.version})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {saveError && (
              <div className="flex items-start gap-2 border border-[#991B1B] bg-[#FDF2F4] px-3.5 py-2.5 text-xs text-[#991B1B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!projectTitle.trim() || isSaving}
              className="flex w-full items-center justify-center gap-2 border border-[#070709] bg-[#070709] px-5 py-3 font-mono text-xs font-semibold tracking-wider text-[#ECECE8] uppercase transition-colors hover:bg-[#22222A] disabled:cursor-not-allowed disabled:border-[#C8C8C0] disabled:bg-[#D4D4CC] disabled:text-[#71717A]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Approve &amp; Save Brief
                </>
              )}
            </button>

            <div className="flex items-center gap-2 border border-[#C8C8C0] bg-white px-3 py-2 text-[11px] text-[#52525B]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
              <span>Original client message text is never saved.</span>
            </div>
          </form>
        </section>

        {/* Structured Scope Preview */}
        <section className="divide-y divide-[#070709] lg:col-span-7">
          <div className="p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#070709]">Scope Summary</h3>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#070709]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                {readiness.confirmed_count}/{findings.length} confirmed
              </span>
            </div>

            <div className="divide-y divide-[#D4D4CC]">
              {findings.map((f) => (
                <div
                  key={f.category}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#070709]">{f.label}</p>
                    <p className="mt-0.5 text-sm text-[#52525B]">
                      {f.value.trim() || (
                        <span className="italic text-[#8C8C86]">Not specified</span>
                      )}
                    </p>
                  </div>
                  <StatusBadge status={f.status} size="sm" />
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 sm:px-6">
            <div className="mb-2.5 flex items-center gap-2">
              <Ban className="h-4 w-4 text-[#070709]" />
              <h4 className="text-sm font-semibold text-[#070709]">
                Exclusions ({exclusions.length})
              </h4>
            </div>
            {exclusions.length === 0 ? (
              <p className="text-xs text-[#71717A]">No explicit exclusions recorded.</p>
            ) : (
              <ul className="space-y-1.5 text-sm text-[#52525B]">
                {exclusions.map((e, i) => (
                  <li key={`${e.category}-${i}`} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 bg-[#070709]" />
                    <span>{e.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {openQuestions.length > 0 && (
            <div className="bg-[#F7F7F4] p-5 sm:px-6">
              <h4 className="mb-2 flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider text-[#070709] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                Saved Open Questions ({openQuestions.length})
              </h4>
              <ul className="space-y-1 text-xs text-[#52525B]">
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

      <div className="flex items-center justify-between border-t border-[#070709] pt-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 border border-[#070709] bg-white px-4 py-2.5 font-mono text-xs font-medium text-[#070709] uppercase hover:bg-[#F7F7F4]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Ask
        </button>
      </div>
    </div>
  )
}
