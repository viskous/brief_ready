import type {
  AnalyzeRequest,
  AnalyzeResponse,
  BriefCreate,
  BriefRecord,
  ChangeCheckRequest,
  ChangeCheckResponse,
  ChecklistItem,
  HealthResponse,
  IncorporateReplyRequest,
} from '../types/api'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'
).replace(/\/+$/, '')

export class ApiError extends Error {
  status: number
  isNetworkError: boolean

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.isNetworkError = isNetworkError
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${path}`
  const headers: HeadersInit = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }

  let response: Response
  try {
    response = await fetch(url, { ...options, headers })
  } catch {
    throw new ApiError(
      `Cannot reach the BriefReady API at ${API_BASE_URL}. Make sure the FastAPI backend is running on port 8000 (uvicorn app.main:app --reload).`,
      0,
      true,
    )
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`
    try {
      const data = (await response.json()) as { detail?: unknown }
      if (typeof data.detail === 'string') {
        detail = data.detail
      } else if (Array.isArray(data.detail)) {
        detail = data.detail
          .map((item) =>
            typeof item === 'object' && item !== null && 'msg' in item
              ? String((item as { msg: unknown }).msg)
              : String(item),
          )
          .join('; ')
      }
    } catch {
      // Keep fallback message
    }
    throw new ApiError(detail, response.status, false)
  }

  return (await response.json()) as T
}

export const api = {
  getHealth(): Promise<HealthResponse> {
    return request<HealthResponse>('/health')
  },

  getChecklist(projectType = 'website'): Promise<ChecklistItem[]> {
    const params = new URLSearchParams({ project_type: projectType })
    return request<ChecklistItem[]>(`/checklist?${params.toString()}`)
  },

  analyze(payload: AnalyzeRequest): Promise<AnalyzeResponse> {
    return request<AnalyzeResponse>('/analyze', {
      method: 'POST',
      body: JSON.stringify({
        message: payload.message,
        project_type: payload.project_type ?? 'website',
      }),
    })
  },

  incorporateReply(payload: IncorporateReplyRequest): Promise<AnalyzeResponse> {
    return request<AnalyzeResponse>('/analyze/incorporate', {
      method: 'POST',
      body: JSON.stringify({
        previous_findings: payload.previous_findings,
        previous_exclusions: payload.previous_exclusions,
        reply_message: payload.reply_message,
        project_type: payload.project_type ?? 'website',
      }),
    })
  },

  createBrief(payload: BriefCreate): Promise<BriefRecord> {
    return request<BriefRecord>('/briefs', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  listBriefs(limit = 50): Promise<BriefRecord[]> {
    const params = new URLSearchParams({ limit: String(limit) })
    return request<BriefRecord[]>(`/briefs?${params.toString()}`)
  },

  getBrief(briefId: number): Promise<BriefRecord> {
    return request<BriefRecord>(`/briefs/${briefId}`)
  },

  checkChanges(
    briefId: number,
    payload: ChangeCheckRequest,
  ): Promise<ChangeCheckResponse> {
    return request<ChangeCheckResponse>(`/briefs/${briefId}/check-changes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
