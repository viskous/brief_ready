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
    <header className="sticky top-0 z-30 border-b border-[#070709] bg-[#ECECE8]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectStage(1)}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-6 w-6 items-center justify-center border border-[#070709] bg-[#070709] font-mono text-[11px] font-bold text-[#ECECE8] transition-colors group-hover:bg-[#A62334] group-hover:border-[#A62334]">
            B
          </span>
          <span className="font-pixel text-sm tracking-wider text-[#070709] uppercase">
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
                    ? 'font-semibold text-[#070709]'
                    : isDisabled
                      ? 'cursor-not-allowed text-[#A1A19A]'
                      : 'text-[#52525B] hover:text-[#070709]'
                }`}
              >
                <span>{item.label}</span>

                {item.id === 2 && hasAnalysis && contradictionsCount > 0 && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#B91C1C]"
                    title={`${contradictionsCount} contradiction(s) found`}
                  />
                )}

                {item.id === 3 && hasAnalysis && openDecisionsCount > 0 && (
                  <span className="border border-[#070709]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-[#070709]">
                    {String(openDecisionsCount).padStart(2, '0')}
                  </span>
                )}

                {isActive && (
                  <span className="absolute right-0 -bottom-[17px] left-0 h-[2px] bg-[#070709]" />
                )}
              </button>
            )
          })}

          <span className="h-3.5 w-px bg-[#C8C8C0]" aria-hidden="true" />

          <button
            type="button"
            onClick={onSelectSaved}
            className={`relative inline-flex items-center gap-1.5 py-1 text-sm transition-colors focus:outline-none ${
              activeTab === 'briefs'
                ? 'font-semibold text-[#070709]'
                : 'text-[#52525B] hover:text-[#070709]'
            }`}
          >
            <span>Saved Briefs</span>
            <span className="border border-[#070709]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-[#070709]">
              {String(savedCount).padStart(2, '0')}
            </span>
            {activeTab === 'briefs' && (
              <span className="absolute right-0 -bottom-[17px] left-0 h-[2px] bg-[#070709]" />
            )}
          </button>
        </nav>

        {/* Right Action */}
        <div className="flex items-center gap-2.5">
          {isOffline && (
            <button
              type="button"
              onClick={onRetryConnection}
              className="inline-flex items-center gap-1.5 border border-[#991B1B] bg-[#FDF2F4] px-2.5 py-1 font-mono text-[11px] text-[#991B1B] hover:bg-[#FCE7EA]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
              Offline · Retry
            </button>
          )}

          <button
            type="button"
            onClick={onStartNewBrief}
            className="inline-flex items-center gap-1.5 border border-[#070709] bg-[#070709] px-3.5 py-1.5 font-mono text-xs font-semibold tracking-wider text-[#ECECE8] uppercase transition-colors hover:bg-[#22222A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Brief</span>
          </button>
        </div>
      </div>

      {/* Mobile Unboxed Text Nav */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-4 overflow-x-auto border-t border-[#C8C8C0] px-4 py-2 md:hidden"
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
                  ? 'font-semibold text-[#070709] underline decoration-[#070709] decoration-2 underline-offset-4'
                  : isDisabled
                    ? 'cursor-not-allowed text-[#A1A19A]'
                    : 'text-[#52525B]'
              }`}
            >
              <span>{item.label}</span>
              {item.id === 3 && hasAnalysis && openDecisionsCount > 0 && (
                <span className="border border-[#070709]/25 bg-white px-1 py-0.5 font-mono text-[9px] leading-none text-[#070709]">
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
              ? 'font-semibold text-[#070709] underline decoration-[#070709] decoration-2 underline-offset-4'
              : 'text-[#52525B]'
          }`}
        >
          <span>Saved Briefs</span>
          <span className="border border-[#070709]/25 bg-white px-1 py-0.5 font-mono text-[9px] leading-none text-[#070709]">
            {savedCount}
          </span>
        </button>
      </nav>
    </header>
  )
}
