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
    return 'bg-[#EDE7F6] text-[#2D1E2F] border-b-2 border-[#6B4C7A]'
  }
  if (target.status === 'confirmed') {
    return 'bg-[#DFF0E5] text-[#1A452B] border-b-2 border-[#2E7D4F]'
  }
  if (target.status === 'unclear') {
    return 'bg-[#FBEAC8] text-[#6B4109] border-b-2 border-[#C48216]'
  }
  return 'bg-[#F8DADA] text-[#7B1E1E] border-b-2 border-[#B83B35]'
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
    <section className="rounded-2xl border border-[#E9E2EE] bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#6B4C7A]" />
          <h3 className="font-display text-sm font-semibold text-[#2D1E2F]">{label}</h3>
          <span className="rounded-full bg-[#F5F1FA] px-2 py-0.5 font-mono text-[10px] font-medium text-[#6B4C7A]">
            {targets.length} verified span{targets.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5F5669]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#DFF0E5] border border-[#2E7D4F]/50" />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#FBEAC8] border border-[#C48216]/50" />
            Unclear
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#EDE7F6] border border-[#6B4C7A]/50" />
            Exclusion
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-[#EDE8F1] bg-[#FAF8FB] px-4 py-3.5 text-[15px] leading-relaxed text-[#1E1B24] whitespace-pre-wrap break-words">
        {segments.map((seg, i) => {
          if (seg.highlights.length === 0) {
            return <span key={`${seg.start}-${i}`}>{seg.text}</span>
          }

          const primary =
            seg.highlights.find((h) => h.id === activeCategory) ?? seg.highlights[0]
          const isActive = seg.highlights.some((h) => h.id === activeCategory)
          const title = seg.highlights
            .map((h) => `${h.label} [${h.start}:${h.end}]`)
            .join(' · ')

          return (
            <mark
              key={`${seg.start}-${i}`}
              title={title}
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
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#5F5669]">
          <span className="font-medium text-[#2D1E2F]">{activeTarget.label}</span>
          <span className="font-mono text-[11px] text-[#6B4C7A]">
            span [{activeTarget.start}..{activeTarget.end}]
          </span>
          <span className="font-mono text-[11px] text-[#887D93]">
            "{activeTarget.matchedText}"
          </span>
        </div>
      ) : (
        <p className="mt-2.5 text-xs text-[#887D93]">
          Click any highlighted phrase or finding card to cross-check exact character spans.
        </p>
      )}
    </section>
  )
}
