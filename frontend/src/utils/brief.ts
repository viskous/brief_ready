import type {
  BriefItem,
  BriefRecord,
  Finding,
  FindingStatus,
  ReadinessSummary,
} from '../types/api'

export interface SampleMessage {
  id: string
  label: string
  tag: string
  text: string
}

export const SAMPLE_MESSAGES: SampleMessage[] = [
  {
    id: 'vague',
    label: 'Vague request',
    tag: 'Flags unclear & missing',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'bakery',
    label: 'Bakery website + exclusion',
    tag: 'Extracts out-of-scope',
    text: 'Need a bakery website with Home, Menu, and Contact pages. No login needed. Live by May 15.',
  },
  {
    id: 'contradiction',
    label: 'Conflicting page structure',
    tag: 'Triggers contradiction',
    text: 'I want a one page site with separate pages for About, Menu, and Contact.',
  },
]

export const DEFAULT_CHECKLIST_QUESTIONS: Record<string, string> = {
  project_type: 'What kind of website are you looking to build?',
  style: 'Can you share two websites whose style you like?',
  timeline: 'What exact date must the website be live?',
  pages_features: 'Which pages do you need, and what should visitors be able to do?',
  content_assets: 'Who will provide the text, logo, and photos?',
  completion_criteria: 'What must be true for you to consider the project finished?',
}

export function computeReadiness(findings: Finding[]): ReadinessSummary {
  const confirmed_count = findings.filter((f) => f.status === 'confirmed').length
  const unclear_count = findings.filter((f) => f.status === 'unclear').length
  const missing_count = findings.filter((f) => f.status === 'missing').length
  const open_decisions_count = unclear_count + missing_count
  const hasUnreviewed = findings.some((f) => f.needs_review)

  return {
    confirmed_count,
    unclear_count,
    missing_count,
    open_decisions_count,
    ready_for_approval: open_decisions_count === 0 && !hasUnreviewed,
  }
}

export function toBriefItem(finding: Finding): BriefItem {
  return {
    category: finding.category,
    label: finding.label,
    status: finding.status,
    value: finding.value.trim(),
    is_exclusion: finding.is_exclusion,
  }
}

export function formatUtcTimestamp(iso: string): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) {
    return iso
  }
  return (
    parsed.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
      hour12: false,
    }) + ' UTC'
  )
}

export function formatQuestionsForCopy(
  findings: Finding[],
  questionOverrides: Record<string, string> = {},
): string {
  const open = findings.filter((f) => f.status !== 'confirmed')
  if (open.length === 0) return ''

  const lines = open.map((finding, index) => {
    const q =
      questionOverrides[finding.category]?.trim() ||
      finding.question?.trim() ||
      DEFAULT_CHECKLIST_QUESTIONS[finding.category] ||
      `Could you clarify ${finding.label.toLowerCase()}?`
    return `${index + 1}. ${finding.label}: ${q}`
  })

  return [
    'Thanks for reaching out! Before I start building, could you quickly confirm these details so we stay aligned?',
    '',
    ...lines,
    '',
    'Once these are confirmed, I will send over the agreed project brief.',
  ].join('\n')
}

export function formatBriefAsMarkdown(brief: BriefRecord): string {
  const lines: string[] = [
    `# ${brief.project_title} (v${brief.version})`,
    '',
    `- **Client:** ${brief.client_name || '—'}`,
    `- **Project Type:** ${brief.project_type}`,
    `- **Approved By:** ${brief.approved_by || '—'}`,
    `- **Approved At:** ${formatUtcTimestamp(brief.approved_at)}`,
    '',
    '## Agreed Scope',
    '',
  ]

  for (const item of brief.items) {
    lines.push(
      `- **${item.label}** (${item.status}): ${item.value || '_Not specified_'}`,
    )
  }

  lines.push('', '## Out of Scope / Exclusions', '')
  if (brief.exclusions.length === 0) {
    lines.push('- _None recorded._')
  } else {
    for (const exc of brief.exclusions) {
      lines.push(`- ${exc.value}`)
    }
  }

  if (brief.open_questions.length > 0) {
    lines.push('', '## Open Questions', '')
    for (const q of brief.open_questions) {
      lines.push(`- ${q}`)
    }
  }

  return lines.join('\n')
}

export interface HighlightTarget {
  id: string
  label: string
  status: FindingStatus
  isExclusion: boolean
  start: number
  end: number
  matchedText: string
}

export interface TextSegment {
  text: string
  start: number
  end: number
  highlights: HighlightTarget[]
}

export function buildHighlightSegments(
  sourceText: string,
  targets: HighlightTarget[],
): TextSegment[] {
  if (!sourceText) return []

  const valid = targets.filter(
    (t) =>
      Number.isInteger(t.start) &&
      Number.isInteger(t.end) &&
      t.start >= 0 &&
      t.end > t.start &&
      t.end <= sourceText.length,
  )

  if (valid.length === 0) {
    return [{ text: sourceText, start: 0, end: sourceText.length, highlights: [] }]
  }

  const boundaries = new Set<number>([0, sourceText.length])
  for (const t of valid) {
    boundaries.add(t.start)
    boundaries.add(t.end)
  }

  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b)
  const segments: TextSegment[] = []

  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i]
    const end = sortedPoints[i + 1]
    if (end <= start) continue

    const covering = valid.filter((t) => t.start <= start && t.end >= end)
    segments.push({
      text: sourceText.slice(start, end),
      start,
      end,
      highlights: covering,
    })
  }

  return segments
}

export interface ChangeTypeMeta {
  label: string
  badgeClass: string
  borderClass: string
}

export function getChangeTypeMeta(changeType: string): ChangeTypeMeta {
  switch (changeType) {
    case 'added_scope':
      return {
        label: 'Added Scope',
        badgeClass: 'bg-[#EAF4EE] text-[#215737] border-[#C1DECB]',
        borderClass: 'border-l-[#3E8E5E]',
      }
    case 'modified_scope':
      return {
        label: 'Modified Scope',
        badgeClass: 'bg-[#FCF3E1] text-[#85530E] border-[#EED29A]',
        borderClass: 'border-l-[#C98821]',
      }
    case 'added_exclusion':
      return {
        label: 'Added Exclusion',
        badgeClass: 'bg-[#F2EFF5] text-[#4A3F55] border-[#D8CDE0]',
        borderClass: 'border-l-[#6B4C7A]',
      }
    case 'removed_exclusion':
      return {
        label: 'Removed Exclusion',
        badgeClass: 'bg-[#FCECEB] text-[#962B2B] border-[#EFC1BD]',
        borderClass: 'border-l-[#C44943]',
      }
    default:
      return {
        label: changeType.replace(/_/g, ' '),
        badgeClass: 'bg-[#F5F1FA] text-[#563A63] border-[#D8CDE0]',
        borderClass: 'border-l-[#6B4C7A]',
      }
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall back below
    }
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}
