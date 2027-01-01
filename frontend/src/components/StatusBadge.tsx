import { AlertTriangle, CheckCircle2, CircleDashed, HelpCircle, ShieldCheck } from 'lucide-react'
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
    classes: 'bg-[#EEF9F2] text-[#166534] border-[#BBF7D0]',
    dotClass: 'bg-[#16A34A]',
    activePill: 'bg-[#121318] text-white border-[#121318]',
  },
  unclear: {
    label: 'Unclear',
    classes: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
    dotClass: 'bg-[#F2542D]',
    activePill: 'bg-[#F2542D] text-white border-[#F2542D]',
  },
  missing: {
    label: 'Missing',
    classes: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    dotClass: 'bg-[#DC2626]',
    activePill: 'bg-[#991B1B] text-white border-[#991B1B]',
  },
}

interface StatusBadgeProps {
  status: FindingStatus
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status]
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border font-medium ${sizeClass} ${cfg.classes}`}
    >
      {status === 'confirmed' && <CheckCircle2 className="h-3 w-3 shrink-0" />}
      {status === 'unclear' && <HelpCircle className="h-3 w-3 shrink-0" />}
      {status === 'missing' && <CircleDashed className="h-3 w-3 shrink-0" />}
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
      <span className="inline-flex items-center gap-1 rounded-sm border border-[#BBF7D0] bg-[#EEF9F2] px-2 py-0.5 text-[11px] font-medium text-[#166534]">
        <ShieldCheck className="h-3 w-3 shrink-0" />
        Verified Quote
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#991B1B]">
      <AlertTriangle className="h-3 w-3 shrink-0" />
      {verified ? 'Needs Review' : 'Check Quote'}
    </span>
  )
}
