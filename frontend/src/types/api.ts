export type FindingStatus = 'confirmed' | 'unclear' | 'missing'

export type ChangeType =
  | 'added_scope'
  | 'modified_scope'
  | 'added_exclusion'
  | 'removed_exclusion'

export interface HealthResponse {
  status: string
  app: string
  version: string
  extractor_backend: string
  processing_location?: string
  raw_messages_stored: boolean
}

export interface ChecklistItem {
  id: string
  label: string
  description: string
  required: boolean
  default_question: string
  vague_terms: string[]
}

export interface QuoteSpan {
  start: number
  end: number
  matched_text: string
}

export interface Finding {
  category: string
  label: string
  status: FindingStatus
  value: string
  quote: string
  quote_verified: boolean
  quote_span: QuoteSpan | null
  needs_review: boolean
  question: string | null
  is_exclusion: boolean
}

export interface Contradiction {
  topic: string
  message: string
  quotes: string[]
}

export interface ReadinessSummary {
  confirmed_count: number
  unclear_count: number
  missing_count: number
  open_decisions_count: number
  ready_for_approval: boolean
}

export interface ProcessingInfo {
  backend: string
  location: string
  raw_message_stored: boolean
}

export interface AnalyzeRequest {
  message: string
  project_type?: string
}

export interface IncorporateReplyRequest {
  previous_findings: Finding[]
  previous_exclusions: Finding[]
  reply_message: string
  project_type?: string
}

export interface AnalyzeResponse {
  project_type: string
  findings: Finding[]
  exclusions: Finding[]
  contradictions: Contradiction[]
  readiness: ReadinessSummary
  processing_info: ProcessingInfo
}

export interface BriefItem {
  category: string
  label: string
  status: FindingStatus
  value: string
  is_exclusion: boolean
}

export interface BriefCreate {
  project_title: string
  client_name?: string
  project_type?: string
  approved_by?: string
  items: BriefItem[]
  exclusions?: BriefItem[]
  open_questions?: string[]
  parent_brief_id?: number | null
}

export interface BriefRecord {
  id: number
  version: number
  parent_brief_id: number | null
  project_title: string
  client_name: string
  project_type: string
  approved_by: string
  approved_at: string
  items: BriefItem[]
  exclusions: BriefItem[]
  open_questions: string[]
}

export interface ScopeChange {
  change_type: ChangeType | string
  category: string
  label: string
  previous_value: string
  new_value: string
}

export interface ChangeCheckRequest {
  items: BriefItem[]
  exclusions?: BriefItem[]
}

export interface ChangeCheckResponse {
  brief_id: number
  brief_version: number
  has_changes: boolean
  changes: ScopeChange[]
}
