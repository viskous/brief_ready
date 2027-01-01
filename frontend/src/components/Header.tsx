import { Plus } from 'lucide-react'
import type { WorkflowStage } from './StageStepper'

export type WorkspaceTab = 'workflow' | 'briefs'

interface HeaderProps {
  activeTab: WorkspaceTab
  currentStage: WorkflowStage
  hasAnalysis: boolean
  openDecisionsCount: number
  contradictionsCount: number
  savedCount: number
  isOffline: boolean
  onSelectStage: (stage: WorkflowStage) => void
  onSelectSaved: () => void
  onStartNewBrief: () => void
  onRetryConnection: () => void
}

const NAV_STAGES: { id: WorkflowStage; label: string }[] = [
  { id: 1, label: 'Paste' },
  { id: 2, label: 'Check' },
  { id: 3, label: 'Ask' },
  { id: 4, label: 'Agree' },
]

export function Header({
  activeTab,
  currentStage,
  hasAnalysis,
  openDecisionsCount,
  contradictionsCount,
  savedCount,
  isOffline,
  onSelectStage,
  onSelectSaved,
  onStartNewBrief,
  onRetryConnection,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#EAEAF0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectStage(1)}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          {/* Geometric Emblem */}
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0 text-[#121318] transition-transform duration-200 group-hover:rotate-45"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5L12 1Z" />
          </svg>
          <span className="font-display text-base font-bold tracking-[0.06em] text-[#121318] uppercase">
            BriefReady
          </span>
        </button>

        {/* Unboxed Clickable Text Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_STAGES.map((item) => {
            const isActive = activeTab === 'workflow' && currentStage === item.id
            const isDisabled = item.id > 1 && !hasAnalysis

            return (
              <button
                key={item.id}
                type="button"
                disabled={isDisabled}
                onClick={() => onSelectStage(item.id)}
                className={`relative inline-flex items-center gap-1.5 py-1 text-sm transition-colors focus:outline-none ${
                  isActive
                    ? 'font-semibold text-[#121318]'
                    : isDisabled
                      ? 'cursor-not-allowed text-[#C0C2CE]'
                      : 'text-[#5C5E6B] hover:text-[#121318]'
                }`}
              >
                <span>{item.label}</span>

                {item.id === 2 && hasAnalysis && contradictionsCount > 0 && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#F2542D]"
                    title={`${contradictionsCount} contradiction(s) found`}
                  />
                )}

                {item.id === 3 && hasAnalysis && openDecisionsCount > 0 && (
                  <span className="rounded-full bg-[#121318] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-white">
                    {String(openDecisionsCount).padStart(2, '0')}
                  </span>
                )}

                {isActive && (
                  <span className="absolute right-0 -bottom-[17px] left-0 h-[2px] bg-[#F2542D]" />
                )}
              </button>
            )
          })}

          <span className="h-3.5 w-px bg-[#EAEAF0]" aria-hidden="true" />

          <button
            type="button"
            onClick={onSelectSaved}
            className={`relative inline-flex items-center gap-1.5 py-1 text-sm transition-colors focus:outline-none ${
              activeTab === 'briefs'
                ? 'font-semibold text-[#121318]'
                : 'text-[#5C5E6B] hover:text-[#121318]'
            }`}
          >
            <span>Saved Briefs</span>
            <span className="rounded-full bg-[#121318] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-white">
              {String(savedCount).padStart(2, '0')}
            </span>
            {activeTab === 'briefs' && (
              <span className="absolute right-0 -bottom-[17px] left-0 h-[2px] bg-[#F2542D]" />
            )}
          </button>
        </nav>

        {/* Right Action */}
        <div className="flex items-center gap-2.5">
          {isOffline && (
            <button
              type="button"
              onClick={onRetryConnection}
              className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-[#991B1B] underline decoration-[#FECACA] underline-offset-4 hover:text-[#7F1D1D]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2542D]" />
              Offline · Retry
            </button>
          )}

          <button
            type="button"
            onClick={onStartNewBrief}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#D4D4DF] bg-white px-3.5 py-1.5 text-xs font-medium tracking-wider text-[#121318] uppercase transition-colors hover:border-[#121318] hover:bg-[#FAF8FD]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Brief</span>
          </button>
        </div>
      </div>

      {/* Mobile Unboxed Text Nav */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-4 overflow-x-auto border-t border-[#EAEAF0] px-4 py-2 md:hidden"
      >
        {NAV_STAGES.map((item) => {
          const isActive = activeTab === 'workflow' && currentStage === item.id
          const isDisabled = item.id > 1 && !hasAnalysis
          return (
            <button
              key={item.id}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectStage(item.id)}
              className={`inline-flex shrink-0 items-center gap-1 text-xs ${
                isActive
                  ? 'font-semibold text-[#121318] underline decoration-[#F2542D] decoration-2 underline-offset-4'
                  : isDisabled
                    ? 'cursor-not-allowed text-[#C0C2CE]'
                    : 'text-[#5C5E6B]'
              }`}
            >
              <span>{item.label}</span>
              {item.id === 3 && hasAnalysis && openDecisionsCount > 0 && (
                <span className="rounded-full bg-[#121318] px-1.5 py-0.5 font-mono text-[9px] leading-none text-white">
                  {openDecisionsCount}
                </span>
              )}
            </button>
          )
        })}

        <button
          type="button"
          onClick={onSelectSaved}
          className={`inline-flex shrink-0 items-center gap-1 text-xs ${
            activeTab === 'briefs'
              ? 'font-semibold text-[#121318] underline decoration-[#F2542D] decoration-2 underline-offset-4'
              : 'text-[#5C5E6B]'
          }`}
        >
          <span>Saved Briefs</span>
          <span className="rounded-full bg-[#121318] px-1.5 py-0.5 font-mono text-[9px] leading-none text-white">
            {savedCount}
          </span>
        </button>
      </nav>
    </header>
  )
}
