import { useRef } from 'react'
import { ArrowUpRight, Terminal } from 'lucide-react'
import type { ChecklistItem } from '../types/api'
import { SAMPLE_MESSAGES } from '../utils/brief'
import { AsciiMatrixBackdrop } from './AsciiMatrixBackdrop'
import type { GenieOriginRect } from './FloatingMessageWindow'

interface PasteAnalyzeStepProps {
  message: string
  isAnalyzing: boolean
  isWindowOpen: boolean
  isWindowMinimized: boolean
  onOpenWindow: (originRect: GenieOriginRect) => void
  onLoadSampleAndOpen: (text: string, originRect: GenieOriginRect) => void
  checklist: ChecklistItem[]
}

export function PasteAnalyzeStep({
  message,
  isAnalyzing,
  isWindowOpen,
  isWindowMinimized,
  onOpenWindow,
  onLoadSampleAndOpen,
  checklist,
}: PasteAnalyzeStepProps) {
  const launcherBtnRef = useRef<HTMLButtonElement | null>(null)
  const sampleBtnRef = useRef<HTMLButtonElement | null>(null)

  const getBtnRect = (btn: HTMLButtonElement | null): GenieOriginRect => {
    if (!btn) {
      return { left: 200, top: 360, width: 260, height: 48 }
    }
    const r = btn.getBoundingClientRect()
    return { left: r.left, top: r.top, width: r.width, height: r.height }
  }

  const buttonLabel = isWindowMinimized
    ? `Restore Message Window${message.trim() ? ` (${message.length})` : ''}`
    : isWindowOpen
      ? 'Message Window Active'
      : 'Open Message Window'

  return (
    <div className="space-y-8">
      {/* Dark TEXTMODE Interactive ASCII Matrix Hero */}
      <section className="border border-[#070709] bg-[#070709]">
        <div className="relative flex min-h-[320px] flex-col justify-between overflow-hidden border-b border-[#222226] p-6 sm:min-h-[380px] sm:p-8">
          <AsciiMatrixBackdrop variant="dark" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070709]/85 via-[#070709]/45 to-transparent"
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-widest text-[#8A8985] uppercase">
            <span>01 / PASTE CLIENT MESSAGE</span>
            <span>IN-MEMORY / ZERO STORAGE</span>
          </div>

          <div className="relative z-10 my-auto py-8">
            <h1 className="font-pixel text-3xl leading-[1.08] tracking-wide text-[#F2F1EE] uppercase sm:text-5xl lg:text-[56px]">
              AGREE BEFORE
              <br />
              YOU BUILD.
            </h1>
          </div>
        </div>

        {/* TEXTMODE Split Bottom Action Strip */}
        <div className="grid items-center gap-4 bg-[#0B0B0E] p-5 sm:p-6 lg:grid-cols-12">
          <p className="text-sm leading-relaxed text-[#A1A1AA] lg:col-span-5">
            Open the floating console to paste an email, Slack note, or WhatsApp chat. Every
            finding is checked against the client&apos;s exact words before work starts.
          </p>

          <div className="flex flex-wrap items-center gap-3 lg:col-span-7 lg:justify-end">
            <button
              ref={launcherBtnRef}
              type="button"
              onClick={() => onOpenWindow(getBtnRect(launcherBtnRef.current))}
              className="inline-flex items-center gap-3 border border-[#ECECE8] bg-[#ECECE8] px-5 py-3.5 font-mono text-xs font-semibold tracking-wider text-[#070709] uppercase transition-colors hover:bg-white"
            >
              <span
                className={`h-2 w-2 animate-textmode-blink ${
                  isAnalyzing ? 'bg-[#DC2626]' : 'bg-[#16A34A]'
                }`}
              />
              <Terminal className="h-3.5 w-3.5" />
              <span>{buttonLabel}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              ref={sampleBtnRef}
              type="button"
              onClick={() =>
                onLoadSampleAndOpen(
                  SAMPLE_MESSAGES[0].text,
                  getBtnRect(sampleBtnRef.current),
                )
              }
              className="inline-flex items-center gap-2 border border-[#3F3F46] bg-[#070709] px-5 py-3.5 font-mono text-xs font-medium tracking-wider text-[#F2F1EE] uppercase transition-colors hover:border-[#ECECE8] hover:bg-[#141418]"
            >
              <span>Try Sample Brief</span>
            </button>
          </div>
        </div>
      </section>

      {/* Open Borderless Checklist Grid */}
      {checklist.length > 0 && (
        <section className="pt-2">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-pixel text-xs tracking-wider text-[#070709] uppercase">
              00 / CHECKLIST CRITERIA ({checklist.length})
            </h2>
          </div>
          <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {checklist.map((item, idx) => (
              <div key={item.id} className="space-y-2.5">
                <div className="font-mono text-[11px] tracking-widest text-[#71717A]">
                  [{String(idx + 1).padStart(2, '0')}]
                </div>
                <h3 className="font-mono text-base font-medium tracking-[0.05em] text-[#070709] uppercase sm:text-lg">
                  {item.label}
                </h3>
                <p className="font-mono text-xs leading-relaxed text-[#52525B]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
