import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, API_BASE_URL, ApiError } from './api/client'
import { ApproveSaveStep } from './components/ApproveSaveStep'
import { Header, type WorkspaceTab } from './components/Header'
import { PasteAnalyzeStep } from './components/PasteAnalyzeStep'
import { QuestionsReplyStep } from './components/QuestionsReplyStep'
import { ReviewStep } from './components/ReviewStep'
import { SavedBriefsView } from './components/SavedBriefsView'
import { StageStepper, type WorkflowStage } from './components/StageStepper'
import type {
  BriefRecord,
  ChecklistItem,
  Contradiction,
  Finding,
  HealthResponse,
  ProcessingInfo,
} from './types/api'
import {
  computeReadiness,
  DEFAULT_CHECKLIST_QUESTIONS,
  toBriefItem,
} from './utils/brief'

export default function App() {
  // Workspace navigation
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('workflow')
  const [stage, setStage] = useState<WorkflowStage>(1)

  // Metadata from backend
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [healthError, setHealthError] = useState(false)
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])

  // Stage 1: Raw message & analysis state
  const [message, setMessage] = useState('')
  const [analyzedMessage, setAnalyzedMessage] = useState('')
  const [projectType, setProjectType] = useState('website')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState<string | null>(null)
  const [analyzeNetworkError, setAnalyzeNetworkError] = useState(false)

  // Stage 2: Review state
  const [hasAnalysis, setHasAnalysis] = useState(false)
  const [findings, setFindings] = useState<Finding[]>([])
  const [exclusions, setExclusions] = useState<Finding[]>([])
  const [contradictions, setContradictions] = useState<Contradiction[]>([])
  const [processingInfo, setProcessingInfo] = useState<ProcessingInfo | null>(null)
  const [lastMergedReply, setLastMergedReply] = useState<string | null>(null)

  // Stage 3: Questions & Reply state
  const [questionOverrides, setQuestionOverrides] = useState<Record<string, string>>({})
  const [replyMessage, setReplyMessage] = useState('')
  const [isIncorporating, setIsIncorporating] = useState(false)
  const [incorporateError, setIncorporateError] = useState<string | null>(null)
  const [mergeNotice, setMergeNotice] = useState<string | null>(null)

  // Stage 4: Approve & Save form state
  const [projectTitle, setProjectTitle] = useState('')
  const [clientName, setClientName] = useState('')
  const [approvedBy, setApprovedBy] = useState('')
  const [parentBriefId, setParentBriefId] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Saved Briefs state
  const [savedBriefs, setSavedBriefs] = useState<BriefRecord[]>([])
  const [selectedBrief, setSelectedBrief] = useState<BriefRecord | null>(null)
  const [isLoadingBriefs, setIsLoadingBriefs] = useState(false)
  const [isLoadingBriefDetail, setIsLoadingBriefDetail] = useState(false)
  const [briefsError, setBriefsError] = useState<string | null>(null)
  const [savedBanner, setSavedBanner] = useState<string | null>(null)

  const readiness = useMemo(() => computeReadiness(findings), [findings])

  const loadHealthAndChecklist = useCallback(async () => {
    setHealthError(false)
    try {
      const [h, c] = await Promise.all([api.getHealth(), api.getChecklist('website')])
      setHealth(h)
      setChecklist(c)
    } catch {
      setHealth(null)
      setHealthError(true)
    }
  }, [])

  const loadBriefs = useCallback(async (preferredId?: number) => {
    setIsLoadingBriefs(true)
    setBriefsError(null)
    try {
      const list = await api.listBriefs(50)
      setSavedBriefs(list)
      if (list.length === 0) {
        setSelectedBrief(null)
        return
      }
      const targetId = preferredId ?? list[0].id
      const match = list.find((b) => b.id === targetId) ?? list[0]
      setSelectedBrief(match)
    } catch (err) {
      setBriefsError(
        err instanceof Error ? err.message : 'Unable to load saved briefs from the API.',
      )
    } finally {
      setIsLoadingBriefs(false)
    }
  }, [])

  useEffect(() => {
    void loadHealthAndChecklist()
    void loadBriefs()
  }, [loadHealthAndChecklist, loadBriefs])

  const goToStage = (next: WorkflowStage) => {
    setStage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleAnalyze = async () => {
    const trimmed = message.trim()
    if (!trimmed) return

    setIsAnalyzing(true)
    setAnalyzeError(null)
    setAnalyzeNetworkError(false)
    setMergeNotice(null)
    setLastMergedReply(null)
    setIncorporateError(null)

    try {
      const result = await api.analyze({ message: trimmed, project_type: projectType })
      setAnalyzedMessage(trimmed)
      setProjectType(result.project_type)
      setFindings(result.findings)
      setExclusions(result.exclusions)
      setContradictions(result.contradictions)
      setProcessingInfo(result.processing_info)
      setQuestionOverrides({})
      setHasAnalysis(true)
      setHealthError(false)
      goToStage(2)
    } catch (err) {
      if (err instanceof ApiError) {
        setAnalyzeError(err.message)
        setAnalyzeNetworkError(err.isNetworkError)
      } else {
        setAnalyzeError('Unexpected error while analyzing the message.')
      }
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleUpdateFinding = (
    category: string,
    patch: Partial<Pick<Finding, 'status' | 'value' | 'needs_review'>>,
  ) => {
    setFindings((prev) =>
      prev.map((f) => {
        if (f.category !== category) return f
        const updated: Finding = { ...f, ...patch }
        if (patch.status && patch.status !== 'confirmed' && !updated.question) {
          updated.question = DEFAULT_CHECKLIST_QUESTIONS[f.category] ?? null
        }
        return updated
      }),
    )
  }

  const handleAddExclusion = (value: string) => {
    setExclusions((prev) => [
      ...prev,
      {
        category: 'pages_features',
        label: 'Manual Exclusion',
        status: 'confirmed',
        value,
        quote: '',
        quote_verified: true,
        quote_span: null,
        needs_review: false,
        question: null,
        is_exclusion: true,
      },
    ])
  }

  const handleRemoveExclusion = (index: number) => {
    setExclusions((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleIncorporateReply = async () => {
    const trimmed = replyMessage.trim()
    if (!trimmed) return

    setIsIncorporating(true)
    setIncorporateError(null)
    setMergeNotice(null)

    const prevConfirmed = readiness.confirmed_count
    const prevExclusionsCount = exclusions.length

    try {
      const result = await api.incorporateReply({
        previous_findings: findings,
        previous_exclusions: exclusions,
        reply_message: trimmed,
        project_type: projectType,
      })

      setFindings(result.findings)
      setExclusions(result.exclusions)
      setProcessingInfo(result.processing_info)
      setLastMergedReply(trimmed)
      setReplyMessage('')

      if (result.contradictions.length > 0) {
        setContradictions((prev) => {
          const existing = new Set(prev.map((c) => `${c.topic}::${c.message}`))
          const additions = result.contradictions.filter(
            (c) => !existing.has(`${c.topic}::${c.message}`),
          )
          return [...prev, ...additions]
        })
      }

      const newlyConfirmed = result.readiness.confirmed_count - prevConfirmed
      const newlyExcluded = result.exclusions.length - prevExclusionsCount
      const parts: string[] = []
      if (newlyConfirmed > 0) {
        parts.push(`${newlyConfirmed} new item${newlyConfirmed === 1 ? '' : 's'} confirmed`)
      }
      if (newlyExcluded > 0) {
        parts.push(`${newlyExcluded} new exclusion${newlyExcluded === 1 ? '' : 's'} added`)
      }
      if (result.contradictions.length > 0) {
        parts.push(
          `${result.contradictions.length} contradiction${
            result.contradictions.length === 1 ? '' : 's'
          } flagged — review Stage 2`,
        )
      }
      setMergeNotice(
        parts.length > 0
          ? `Client reply merged: ${parts.join(', ')}.`
          : 'Client reply merged. No additional items reached confirmed status—check Stage 2 to adjust manually.',
      )
    } catch (err) {
      setIncorporateError(
        err instanceof Error ? err.message : 'Unable to incorporate client reply.',
      )
    } finally {
      setIsIncorporating(false)
    }
  }

  const handleSaveBrief = async () => {
    const title = projectTitle.trim()
    if (!title) return

    setIsSaving(true)
    setSaveError(null)

    const openQuestions = findings
      .filter((f) => f.status !== 'confirmed')
      .map(
        (f) =>
          questionOverrides[f.category]?.trim() ||
          f.question?.trim() ||
          DEFAULT_CHECKLIST_QUESTIONS[f.category] ||
          `Clarify ${f.label}`,
      )

    try {
      const created = await api.createBrief({
        project_title: title,
        client_name: clientName.trim(),
        project_type: projectType,
        approved_by: approvedBy.trim(),
        items: findings.map(toBriefItem),
        exclusions: exclusions.map(toBriefItem),
        open_questions: openQuestions,
        parent_brief_id: parentBriefId,
      })

      setSavedBanner(
        `Saved "${created.project_title}" (v${created.version}) to SQLite.`,
      )
      await loadBriefs(created.id)
      setSelectedBrief(created)
      setActiveTab('briefs')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save the approved brief.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleSelectBrief = async (briefId: number) => {
    setIsLoadingBriefDetail(true)
    try {
      const detail = await api.getBrief(briefId)
      setSelectedBrief(detail)
    } catch (err) {
      setBriefsError(
        err instanceof Error ? err.message : 'Failed to load brief details.',
      )
    } finally {
      setIsLoadingBriefDetail(false)
    }
  }

  const handleLoadAsNewVersion = (brief: BriefRecord) => {
    setProjectType(brief.project_type)
    setFindings(
      brief.items.map((item) => ({
        category: item.category,
        label: item.label,
        status: item.status,
        value: item.value,
        quote: '',
        quote_verified: false,
        quote_span: null,
        needs_review: false,
        question:
          item.status === 'confirmed'
            ? null
            : (DEFAULT_CHECKLIST_QUESTIONS[item.category] ?? null),
        is_exclusion: false,
      })),
    )
    setExclusions(
      brief.exclusions.map((exc) => ({
        category: exc.category,
        label: exc.label,
        status: exc.status,
        value: exc.value,
        quote: '',
        quote_verified: false,
        quote_span: null,
        needs_review: false,
        question: null,
        is_exclusion: true,
      })),
    )
    setContradictions([])
    setAnalyzedMessage('')
    setLastMergedReply(null)
    setMergeNotice(null)
    setQuestionOverrides({})
    setProjectTitle(brief.project_title)
    setClientName(brief.client_name)
    setApprovedBy(brief.approved_by)
    setParentBriefId(brief.id)
    setHasAnalysis(true)
    setActiveTab('workflow')
    goToStage(2)
  }

  const handleStartNewBrief = () => {
    setMessage('')
    setAnalyzedMessage('')
    setFindings([])
    setExclusions([])
    setContradictions([])
    setLastMergedReply(null)
    setMergeNotice(null)
    setQuestionOverrides({})
    setReplyMessage('')
    setProjectTitle('')
    setClientName('')
    setApprovedBy('')
    setParentBriefId(null)
    setSaveError(null)
    setAnalyzeError(null)
    setHasAnalysis(false)
    setActiveTab('workflow')
    goToStage(1)
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FB] text-[#1E1B24]">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab)
          if (tab === 'briefs') {
            void loadBriefs(selectedBrief?.id)
          }
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        savedCount={savedBriefs.length}
        health={health}
        healthError={healthError}
        onRetryHealth={() => void loadHealthAndChecklist()}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === 'workflow' ? (
          <>
            <StageStepper
              currentStage={stage}
              hasAnalysis={hasAnalysis}
              openDecisionsCount={readiness.open_decisions_count}
              contradictionsCount={contradictions.length}
              onSelectStage={goToStage}
            />

            {stage === 1 && (
              <PasteAnalyzeStep
                message={message}
                onMessageChange={setMessage}
                onAnalyze={() => void handleAnalyze()}
                isAnalyzing={isAnalyzing}
                error={analyzeError}
                isNetworkError={analyzeNetworkError}
                processingInfo={processingInfo}
                health={health}
                checklist={checklist}
              />
            )}

            {stage === 2 && (
              <ReviewStep
                sourceMessage={analyzedMessage}
                lastMergedReply={lastMergedReply}
                findings={findings}
                exclusions={exclusions}
                contradictions={contradictions}
                readiness={readiness}
                processingInfo={processingInfo}
                onUpdateFinding={handleUpdateFinding}
                onAddExclusion={handleAddExclusion}
                onRemoveExclusion={handleRemoveExclusion}
                onBack={() => goToStage(1)}
                onNext={(target) => goToStage(target)}
              />
            )}

            {stage === 3 && (
              <QuestionsReplyStep
                findings={findings}
                readiness={readiness}
                questionOverrides={questionOverrides}
                onQuestionChange={(category, q) =>
                  setQuestionOverrides((prev) => ({ ...prev, [category]: q }))
                }
                replyMessage={replyMessage}
                onReplyMessageChange={setReplyMessage}
                onIncorporateReply={() => void handleIncorporateReply()}
                isIncorporating={isIncorporating}
                incorporateError={incorporateError}
                mergeNotice={mergeNotice}
                onBack={() => goToStage(2)}
                onNext={() => goToStage(4)}
              />
            )}

            {stage === 4 && (
              <ApproveSaveStep
                findings={findings}
                exclusions={exclusions}
                readiness={readiness}
                questionOverrides={questionOverrides}
                projectTitle={projectTitle}
                clientName={clientName}
                approvedBy={approvedBy}
                parentBriefId={parentBriefId}
                savedBriefs={savedBriefs}
                onProjectTitleChange={setProjectTitle}
                onClientNameChange={setClientName}
                onApprovedByChange={setApprovedBy}
                onParentBriefIdChange={setParentBriefId}
                onSave={() => void handleSaveBrief()}
                isSaving={isSaving}
                saveError={saveError}
                onBack={() => goToStage(3)}
              />
            )}
          </>
        ) : (
          <SavedBriefsView
            briefs={savedBriefs}
            selectedBrief={selectedBrief}
            isLoadingList={isLoadingBriefs}
            isLoadingDetail={isLoadingBriefDetail}
            listError={briefsError}
            savedBanner={savedBanner}
            onDismissBanner={() => setSavedBanner(null)}
            onRefresh={() => void loadBriefs(selectedBrief?.id)}
            onSelectBrief={(id) => void handleSelectBrief(id)}
            onStartNewBrief={handleStartNewBrief}
            onLoadAsNewVersion={handleLoadAsNewVersion}
          />
        )}
      </main>

      <footer className="border-t border-[#E9E2EE] bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[#887D93] sm:px-6">
          <span>
            <strong className="font-semibold text-[#2D1E2F]">BriefReady</strong> — Raw client
            messages are never stored.
          </span>
          <span className="font-mono text-[11px]">API: {API_BASE_URL}</span>
        </div>
      </footer>
    </div>
  )
}
