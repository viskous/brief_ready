import { Eye } from 'lucide-react'
import type { Finding } from '../types/api'
import { buildHighlightSegments, type HighlightTarget } from '../utils/brief'

interface QuoteHighlighterProps {
  sourceMessage: string
  findings: Finding[]
  exclusions: Finding[]
  activeCategory: string | null
  onSelectTarget: (targetId: string) => void
  label?: string
}

function getHighlightClasses(target: HighlightTarget): string {
  if (target.isExclusion) {
    return 'bg-[#EDE9FE]/65 text-[#070709] border-b-2 border-[#6D28D9]'
  }
  if (target.status === 'confirmed') {
    return 'bg-[#DCFCE7]/55 text-[#070709] border-b-2 border-[#16A34A]'
  }
  if (target.status === 'unclear') {
    return 'bg-[#FEF3C7]/65 text-[#070709] border-b-2 border-[#D97706]'
  }
  return 'bg-[#FEE2E2]/65 text-[#070709] border-b-2 border-[#DC2626]'
}

export function QuoteHighlighter({
  sourceMessage,
  findings,
  exclusions,
  activeCategory,
  onSelectTarget,
  label = 'Original Client Message',
}: QuoteHighlighterProps) {
  const targets: HighlightTarget[] = []

  for (const f of findings) {
    if (f.quote_span) {
      targets.push({
        id: f.category,
        label: f.label,
        status: f.status,
        isExclusion: false,
        start: f.quote_span.start,
        end: f.quote_span.end,
        matchedText: f.quote_span.matched_text,
      })
    }
  }

  exclusions.forEach((exc, idx) => {
    if (exc.quote_span) {
      targets.push({
        id: `exclusion-${idx}`,
        label: `Exclusion: ${exc.label}`,
        status: exc.status,
        isExclusion: true,
        start: exc.quote_span.start,
        end: exc.quote_span.end,
        matchedText: exc.quote_span.matched_text,
      })
    }
  })

  const segments = buildHighlightSegments(sourceMessage, targets)
  const activeTarget = activeCategory
    ? targets.find((t) => t.id === activeCategory)
    : undefined

  return (
    <section className="border border-[#070709] bg-white p-5">
      <div className="mb-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#070709]" />
            <h3 className="text-sm font-semibold text-[#070709]">{label}</h3>
          </div>
          <span className="font-mono text-xs text-[#52525B]">
            {targets.length} verified
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#52525B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
            Unclear
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6D28D9]" />
            Exclusion
          </span>
        </div>
      </div>

      <div className="border-l-2 border-[#D4D4CC] py-1 pl-4 text-[15px] leading-relaxed whitespace-pre-wrap break-words text-[#070709]">
        {segments.map((seg, i) => {
          if (seg.highlights.length === 0) {
            return <span key={`${seg.start}-${i}`}>{seg.text}</span>
          }

          const primary =
            seg.highlights.find((h) => h.id === activeCategory) ?? seg.highlights[0]
          const isActive = seg.highlights.some((h) => h.id === activeCategory)

          return (
            <mark
              key={`${seg.start}-${i}`}
              title={seg.highlights.map((h) => h.label).join(' · ')}
              onClick={() => onSelectTarget(primary.id)}
              className={`quote-mark cursor-pointer ${getHighlightClasses(primary)} ${
                isActive ? 'quote-mark-active' : ''
              }`}
            >
              {seg.text}
            </mark>
          )
        })}
      </div>

      {activeTarget ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
          <span className="font-semibold text-[#070709]">{activeTarget.label}:</span>
          <span className="font-mono text-[#070709]">
            &ldquo;{activeTarget.matchedText}&rdquo;
          </span>
        </div>
      ) : (
        <p className="mt-4 text-xs text-[#71717A]">
          Click any highlighted phrase or requirement card to cross-check it.
        </p>
      )}
    </section>
  )
}
