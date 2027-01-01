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
    classes: 'bg-[#EAF4EE] text-[#215737] border-[#C1DECB]',
    dotClass: 'bg-[#2E7D4F]',
    activePill: 'bg-[#215737] text-white border-[#215737]',
  },
  unclear: {
    label: 'Unclear',
    classes: 'bg-[#FCF3E1] text-[#85530E] border-[#EED29A]',
    dotClass: 'bg-[#C48216]',
    activePill: 'bg-[#85530E] text-white border-[#85530E]',
  },
  missing: {
    label: 'Missing',
    classes: 'bg-[#FCECEB] text-[#962B2B] border-[#EFC1BD]',
    dotClass: 'bg-[#B83B35]',
    activePill: 'bg-[#962B2B] text-white border-[#962B2B]',
  },
}

interface StatusBadgeProps {
  status: FindingStatus
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status]
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${sizeClass} ${cfg.classes}`}
    >
      {status === 'confirmed' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
      {status === 'unclear' && <HelpCircle className="h-3.5 w-3.5 shrink-0" />}
      {status === 'missing' && <CircleDashed className="h-3.5 w-3.5 shrink-0" />}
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
      <span className="inline-flex items-center gap-1 rounded-full border border-[#C1DECB] bg-[#F3FAF5] px-2 py-0.5 text-[11px] font-medium text-[#215737]">
        <ShieldCheck className="h-3 w-3 shrink-0" />
        Quote Verified
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#ECB8BC] bg-[#FBEAEA] px-2 py-0.5 text-[11px] font-medium text-[#8E2028]">
      <AlertTriangle className="h-3 w-3 shrink-0" />
      {verified ? 'Needs Review' : 'Unmatched Quote'}
    </span>
  )
}
