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
    return 'bg-[#ECE9FF] text-[#121318] border-b-2 border-[#6D5DF6]'
  }
  if (target.status === 'confirmed') {
    return 'bg-[#DCFCE7] text-[#14532D] border-b-2 border-[#16A34A]'
  }
  if (target.status === 'unclear') {
    return 'bg-[#FFEDD5] text-[#7C2D12] border-b-2 border-[#F2542D]'
  }
  return 'bg-[#FEE2E2] text-[#7F1D1D] border-b-2 border-[#DC2626]'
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
    <section className="border border-[#EAEAF0] bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#F2542D]" />
          <h3 className="font-display text-sm font-semibold text-[#121318]">{label}</h3>
          <span className="rounded-sm bg-[#F4F4F8] px-2 py-0.5 text-[11px] font-medium text-[#5C5E6B]">
            {targets.length} verified quote{targets.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5C5E6B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 border border-[#16A34A]/50 bg-[#DCFCE7]" />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 border border-[#F2542D]/50 bg-[#FFEDD5]" />
            Unclear
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 border border-[#6D5DF6]/50 bg-[#ECE9FF]" />
            Exclusion
          </span>
        </div>
      </div>

      <div className="border border-[#EAEAF0] bg-[#FAFAFC] px-4 py-3.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words text-[#121318]">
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
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#5C5E6B]">
          <span className="font-semibold text-[#121318]">{activeTarget.label}:</span>
          <span className="rounded-sm bg-[#F4F4F8] px-2 py-0.5 text-[#121318]">
            &ldquo;{activeTarget.matchedText}&rdquo;
          </span>
        </div>
      ) : (
        <p className="mt-2.5 text-xs text-[#8C8F9C]">
          Click any highlighted phrase or requirement card below to cross-check it.
        </p>
      )}
    </section>
  )
}
