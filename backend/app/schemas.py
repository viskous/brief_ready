from enum import StrEnum

from pydantic import BaseModel, Field


class FindingStatus(StrEnum):
    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"


class ChecklistItem(BaseModel):
    id: str
    label: str
    description: str
    required: bool = True
    default_question: str
    vague_terms: list[str] = Field(default_factory=list)


class ExtractedPoint(BaseModel):
    category: str
    status: FindingStatus = FindingStatus.CONFIRMED
    summary: str
    quote: str = ""
    is_exclusion: bool = False


class QuoteSpan(BaseModel):
    start: int
    end: int
    matched_text: str


class Finding(BaseModel):
    category: str
    label: str
    status: FindingStatus
    value: str = ""
    quote: str = ""
    quote_verified: bool = False
    quote_span: QuoteSpan | None = None
    needs_review: bool = False
    question: str | None = None
    is_exclusion: bool = False


class Contradiction(BaseModel):
    topic: str
    message: str
    quotes: list[str] = Field(default_factory=list)


class ReadinessSummary(BaseModel):
    confirmed_count: int
    unclear_count: int
    missing_count: int
    open_decisions_count: int
    ready_for_approval: bool


class ProcessingInfo(BaseModel):
    backend: str
    location: str
    raw_message_stored: bool = False


class AnalyzeRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    project_type: str = "website"


class IncorporateReplyRequest(BaseModel):
    previous_findings: list[Finding]
    previous_exclusions: list[Finding] = Field(default_factory=list)
    reply_message: str = Field(min_length=1, max_length=10000)
    project_type: str = "website"


class AnalyzeResponse(BaseModel):
    project_type: str
    findings: list[Finding]
    exclusions: list[Finding]
    contradictions: list[Contradiction]
    readiness: ReadinessSummary
    processing_info: ProcessingInfo


class BriefItem(BaseModel):
    category: str
    label: str
    status: FindingStatus
    value: str = ""
    is_exclusion: bool = False


class BriefCreate(BaseModel):
    project_title: str = Field(min_length=1, max_length=200)
    client_name: str = ""
    project_type: str = "website"
    approved_by: str = ""
    items: list[BriefItem]
    exclusions: list[BriefItem] = Field(default_factory=list)
    open_questions: list[str] = Field(default_factory=list)
    parent_brief_id: int | None = None


class BriefRecord(BaseModel):
    id: int
    version: int
    parent_brief_id: int | None = None
    project_title: str
    client_name: str
    project_type: str
    approved_by: str
    approved_at: str
    items: list[BriefItem]
    exclusions: list[BriefItem]
    open_questions: list[str]


class ScopeChange(BaseModel):
    change_type: str
    category: str
    label: str
    previous_value: str = ""
    new_value: str = ""


class ChangeCheckRequest(BaseModel):
    items: list[BriefItem]
    exclusions: list[BriefItem] = Field(default_factory=list)


class ChangeCheckResponse(BaseModel):
    brief_id: int
    brief_version: int
    has_changes: bool
    changes: list[ScopeChange]
