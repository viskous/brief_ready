import { Check } from 'lucide-react'

export type WorkflowStage = 1 | 2 | 3 | 4

interface StageStepperProps {
  currentStage: WorkflowStage
  hasAnalysis: boolean
  openDecisionsCount: number
  contradictionsCount: number
  onSelectStage: (stage: WorkflowStage) => void
}

const STAGES: { id: WorkflowStage; verb: string; subtitle: string }[] = [
  { id: 1, verb: 'Paste', subtitle: 'Client message' },
  { id: 2, verb: 'Check', subtitle: 'Verify quotes' },
  { id: 3, verb: 'Ask', subtitle: 'Resolve gaps' },
  { id: 4, verb: 'Agree', subtitle: 'Save brief' },
]

export function StageStepper({
  currentStage,
  hasAnalysis,
  openDecisionsCount,
  contradictionsCount,
  onSelectStage,
}: StageStepperProps) {
  return (
    <div className="mb-8">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {STAGES.map((stage) => {
          const isCurrent = currentStage === stage.id
          const isDisabled = stage.id > 1 && !hasAnalysis
          const isCompleted = hasAnalysis && stage.id < currentStage

          return (
            <li key={stage.id}>
              <button
                type="button"
                disabled={isDisabled}
                onClick={() => onSelectStage(stage.id)}
                className={`group flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  isCurrent
                    ? 'border-[#6B4C7A] bg-white ring-1 ring-[#6B4C7A]/20'
                    : isDisabled
                      ? 'cursor-not-allowed border-[#EDE8F1] bg-[#F6F3F8]/70 opacity-60'
                      : 'border-[#E9E2EE] bg-white/80 hover:border-[#C9B8D4] hover:bg-white'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-[#6B4C7A] text-white'
                      : isCompleted
                        ? 'bg-[#EAF4EE] text-[#215737]'
                        : 'bg-[#EDE7F6] text-[#563A63]'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : stage.id}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-display text-sm font-semibold ${
                        isCurrent ? 'text-[#2D1E2F]' : 'text-[#4C4356]'
                      }`}
                    >
                      {stage.verb}
                    </span>
                    {stage.id === 2 && hasAnalysis && contradictionsCount > 0 && (
                      <span
                        className="h-2 w-2 rounded-full bg-[#B83B35]"
                        title={`${contradictionsCount} contradiction(s) detected`}
                      />
                    )}
                    {stage.id === 3 && hasAnalysis && openDecisionsCount > 0 && (
                      <span className="rounded-full bg-[#FCF3E1] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-[#85530E]">
                        {openDecisionsCount}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[#887D93]">{stage.subtitle}</p>
                </div>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
