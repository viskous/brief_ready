import { AlertTriangle, Check } from 'lucide-react'
import type { FindingStatus } from '../types/api'

export const STATUS_CONFIG: Record<
  FindingStatus,
  {
    label: string
    classes: string
    dotClass: string
    activePill: string
  }
> = {
  confirmed: {
    label: 'Confirmed',
    classes: 'text-[#070709]',
    dotClass: 'bg-[#16A34A]',
    activePill: 'bg-[#070709] text-[#ECECE8] font-semibold',
  },
  unclear: {
    label: 'Unclear',
    classes: 'text-[#070709]',
    dotClass: 'bg-[#D97706]',
    activePill: 'bg-[#070709] text-[#ECECE8] font-semibold',
  },
  missing: {
    label: 'Missing',
    classes: 'text-[#7F1D1D]',
    dotClass: 'bg-[#DC2626]',
    activePill: 'bg-[#070709] text-[#ECECE8] font-semibold',
  },
}

interface StatusBadgeProps {
  status: FindingStatus
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status]
  const sizeClass = size === 'sm' ? 'text-[11px]' : 'text-xs'

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-medium ${sizeClass} ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dotClass}`} />
      <span>{cfg.label}</span>
    </span>
  )
}

interface QuoteCheckBadgeProps {
  quote: string
  verified: boolean
  needsReview: boolean
}

export function QuoteCheckBadge({ quote, verified, needsReview }: QuoteCheckBadgeProps) {
  if (!quote.trim() && !needsReview) {
    return null
  }

  if (verified && !needsReview) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#15803D]">
        <Check className="h-3 w-3 shrink-0 text-[#16A34A]" />
        Verified
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#991B1B]">
      <AlertTriangle className="h-3 w-3 shrink-0 text-[#DC2626]" />
      {verified ? 'Needs Review' : 'Check Quote'}
    </span>
  )
}
