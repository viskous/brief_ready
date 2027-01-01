import { FileCheck2, Shield, Sparkles } from 'lucide-react'
import type { HealthResponse } from '../types/api'

export type WorkspaceTab = 'workflow' | 'briefs'

interface HeaderProps {
  activeTab: WorkspaceTab
  onSelectTab: (tab: WorkspaceTab) => void
  savedCount: number
  health: HealthResponse | null
  healthError: boolean
  onRetryHealth: () => void
}

export function Header({
  activeTab,
  onSelectTab,
  savedCount,
  health,
  healthError,
  onRetryHealth,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E9E2EE] bg-[#FAF8FB]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('workflow')}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D8CDE0] bg-[#EDE7F6] text-[#2D1E2F] transition-colors group-hover:bg-[#E2D8F0]">
            <FileCheck2 className="h-4.5 w-4.5" strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base font-bold tracking-tight text-[#2D1E2F]">
                BriefReady
              </span>
              <span className="hidden rounded-full bg-[#F2EFF5] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#6B4C7A] sm:inline">
                v{health?.version ?? '0.1'}
              </span>
            </div>
            <p className="text-[11px] leading-none text-[#887D93]">
              Paste. Check. Ask. Agree.
            </p>
          </div>
        </button>

        {/* Primary Tabs */}
        <nav
          aria-label="Workspace navigation"
          className="flex items-center rounded-full border border-[#E9E2EE] bg-white p-1"
        >
          <button
            type="button"
            onClick={() => onSelectTab('workflow')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              activeTab === 'workflow'
                ? 'bg-[#2D1E2F] text-white'
                : 'text-[#5F5669] hover:text-[#2D1E2F]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>New Brief</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('briefs')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              activeTab === 'briefs'
                ? 'bg-[#2D1E2F] text-white'
                : 'text-[#5F5669] hover:text-[#2D1E2F]'
            }`}
          >
            <span>Saved Briefs</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                activeTab === 'briefs'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#EDE7F6] text-[#563A63]'
              }`}
            >
              {savedCount}
            </span>
          </button>
        </nav>

        {/* Live API Status Pill */}
        <div className="hidden items-center gap-2 md:flex">
          {health ? (
            <div className="flex items-center gap-2 rounded-full border border-[#E9E2EE] bg-white px-3 py-1.5 text-xs text-[#5F5669]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#2E7D4F]" />
                <span className="font-mono text-[11px] font-medium text-[#2D1E2F]">
                  {health.extractor_backend}
                </span>
              </span>
              <span className="h-3 w-px bg-[#E9E2EE]" />
              <span className="inline-flex items-center gap-1 text-[11px] text-[#215737]">
                <Shield className="h-3 w-3" />
                No raw storage
              </span>
            </div>
          ) : healthError ? (
            <button
              type="button"
              onClick={onRetryHealth}
              className="flex items-center gap-1.5 rounded-full border border-[#EFC1BD] bg-[#FCECEB] px-3 py-1.5 text-xs font-medium text-[#962B2B] transition-colors hover:bg-[#F8DDDB]"
              title="Click to retry connecting to the FastAPI backend"
            >
              <span className="h-2 w-2 rounded-full bg-[#B83B35]" />
              API offline — retry
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-full border border-[#E9E2EE] bg-white px-3 py-1.5 text-xs text-[#887D93]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#C48216]" />
              Connecting API…
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
