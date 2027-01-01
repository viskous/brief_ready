import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Copy,
  Eraser,
  Loader2,
  Minus,
  RefreshCw,
  Square,
  X,
} from 'lucide-react'
import { SAMPLE_MESSAGES } from '../utils/brief'

export interface GenieOriginRect {
  left: number
  top: number
  width: number
  height: number
}

interface FloatingMessageWindowProps {
  isOpen: boolean
  isMinimized: boolean
  isMaximized: boolean
  originRect: GenieOriginRect | null
  message: string
  onMessageChange: (value: string) => void
  onAnalyze: () => void
  isAnalyzing: boolean
  error: string | null
  isNetworkError: boolean
  onRetryConnection: () => void
  onMinimize: () => void
  onRestoreFromDock: (rect: GenieOriginRect) => void
  onToggleMaximize: () => void
  onCloseAndClear: () => void
}

export function FloatingMessageWindow({
  isOpen,
  isMinimized,
  isMaximized,
  originRect,
  message,
  onMessageChange,
  onAnalyze,
  isAnalyzing,
  error,
  isNetworkError,
  onRetryConnection,
  onMinimize,
  onRestoreFromDock,
  onToggleMaximize,
  onCloseAndClear,
}: FloatingMessageWindowProps) {
  const windowRef = useRef<HTMLDivElement | null>(null)
  const dockRef = useRef<HTMLButtonElement | null>(null)

  const [animState, setAnimState] = useState<'idle' | 'entering' | 'minimizing' | 'closing'>(
    'idle',
  )
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const dragStartRef = useRef<{
    mouseX: number
    mouseY: number
    startX: number
    startY: number
    minDx: number
    maxDx: number
    minDy: number
    maxDy: number
  } | null>(null)

  const showWindow = isOpen && !isMinimized

  // Apply macOS Genie squeeze-out offsets when window opens/restores
  useLayoutEffect(() => {
    if (!showWindow || !windowRef.current) return
    const el = windowRef.current
    const winRect = el.getBoundingClientRect()
    const target = originRect ?? {
      left: window.innerWidth - 180,
      top: window.innerHeight - 44,
      width: 160,
      height: 36,
    }

    const winCenterX = winRect.left + winRect.width / 2
    const winCenterY = winRect.top + winRect.height / 2
    const originCenterX = target.left + target.width / 2
    const originCenterY = target.top + target.height / 2

    el.style.setProperty('--genie-x', `${originCenterX - winCenterX}px`)
    el.style.setProperty('--genie-y', `${originCenterY - winCenterY}px`)
    el.style.setProperty('--genie-sx', `${Math.max(0.08, target.width / winRect.width)}`)
    el.style.setProperty('--genie-sy', `${Math.max(0.04, target.height / winRect.height)}`)
    setAnimState('entering')
  }, [showWindow, originRect])

  // Titlebar drag handlers (compact mode, clamped inside viewport)
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const start = dragStartRef.current
      if (!start) return
      const dx = Math.min(start.maxDx, Math.max(start.minDx, e.clientX - start.mouseX))
      const dy = Math.min(start.maxDy, Math.max(start.minDy, e.clientY - start.mouseY))
      setDragOffset({
        x: start.startX + dx,
        y: start.startY + dy,
      })
    }
    const onUp = () => {
      dragStartRef.current = null
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  // Keep window inside viewport after browser resize or zoom changes
  useEffect(() => {
    const ensureVisible = () => {
      if (!windowRef.current) return
      const r = windowRef.current.getBoundingClientRect()
      if (
        r.top < 8 ||
        r.left < 8 ||
        r.right > window.innerWidth - 8 ||
        r.bottom > window.innerHeight - 8
      ) {
        setDragOffset({ x: 0, y: 0 })
      }
    }
    window.addEventListener('resize', ensureVisible)
    return () => window.removeEventListener('resize', ensureVisible)
  }, [])

  const triggerMinimize = () => {
    if (!windowRef.current) {
      onMinimize()
      return
    }
    const el = windowRef.current
    const winRect = el.getBoundingClientRect()
    const target = originRect ?? {
      left: window.innerWidth - 190,
      top: window.innerHeight - 48,
      width: 170,
      height: 36,
    }
    const dx = target.left + target.width / 2 - (winRect.left + winRect.width / 2)
    const dy = target.top + target.height / 2 - (winRect.top + winRect.height / 2)
    el.style.setProperty('--genie-x', `${dx}px`)
    el.style.setProperty('--genie-y', `${dy}px`)
    el.style.setProperty('--genie-sx', `${Math.max(0.08, target.width / winRect.width)}`)
    el.style.setProperty('--genie-sy', `${Math.max(0.04, target.height / winRect.height)}`)
    setAnimState('minimizing')
  }

  const triggerClose = () => {
    if (!windowRef.current) {
      setDragOffset({ x: 0, y: 0 })
      onCloseAndClear()
      return
    }
    const el = windowRef.current
    el.style.setProperty('--genie-x', '0px')
    el.style.setProperty('--genie-y', '24px')
    el.style.setProperty('--genie-sx', '0.9')
    el.style.setProperty('--genie-sy', '0.9')
    setAnimState('closing')
  }

  // Minimized Persistent Dock Button (visible across ALL pages when minimized)
  if (isOpen && isMinimized) {
    return (
      <button
        ref={dockRef}
        type="button"
        onClick={() => {
          const r = dockRef.current?.getBoundingClientRect()
          onRestoreFromDock(
            r
              ? { left: r.left, top: r.top, width: r.width, height: r.height }
              : {
                  left: window.innerWidth - 220,
                  top: window.innerHeight - 56,
                  width: 200,
                  height: 40,
                },
          )
        }}
        className="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2.5 border-2 border-[#F2F1EE] bg-[#070709] px-4 py-2.5 font-pixel text-xs tracking-wide text-[#F2F1EE] shadow-[4px_4px_0px_#070709] transition-transform hover:-translate-y-0.5"
      >
        <span
          className={`h-2 w-2 animate-textmode-blink ${
            isAnalyzing ? 'bg-[#DC2626]' : 'bg-[#16A34A]'
          }`}
        />
        <span>client_message.txt</span>
        {message.trim().length > 0 && (
          <span className="font-mono text-[10px] text-[#A1A1AA]">
            ({message.length})
          </span>
        )}
      </button>
    )
  }

  if (!showWindow) {
    return null
  }

  const animClass =
    animState === 'entering'
      ? 'animate-genie-in'
      : animState === 'minimizing' || animState === 'closing'
        ? 'animate-genie-out'
        : ''

  const positionStyle = isMaximized
    ? {
        left: 'max(12px, calc(50% - min(440px, calc(50vw - 12px))))',
        top: 'max(12px, calc(50% - min(290px, calc(50dvh - 12px))))',
        width: 'min(880px, calc(100vw - 24px))',
        maxHeight: 'calc(100dvh - 24px)',
      }
    : {
        right: `${20 - dragOffset.x}px`,
        bottom: `${20 - dragOffset.y}px`,
        width: 'min(480px, calc(100vw - 24px))',
        maxHeight: 'calc(100dvh - 24px)',
      }

  const dotColorClass = isAnalyzing ? 'bg-[#DC2626]' : 'bg-[#16A34A]'

  return (
    <div
      ref={windowRef}
      style={positionStyle}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          triggerMinimize()
        }
      }}
      onAnimationEnd={() => {
        if (animState === 'minimizing') {
          setAnimState('idle')
          onMinimize()
        } else if (animState === 'closing') {
          setAnimState('idle')
          setDragOffset({ x: 0, y: 0 })
          onCloseAndClear()
        } else {
          setAnimState('idle')
        }
      }}
      role="dialog"
      aria-label="Client message input window"
      className={`fixed z-50 flex flex-col border-2 border-[#F2F1EE] bg-[#070709] p-[3px] shadow-[6px_6px_0px_#070709] ${animClass}`}
    >
      {/* Inner Framed Pixel Window */}
      <div className="flex min-h-0 flex-1 flex-col border border-[#F2F1EE] bg-[#070709]">
        {/* Retro Title Bar */}
        <div
          onMouseDown={(e) => {
            if (isMaximized || !windowRef.current) return
            if ((e.target as HTMLElement).closest('button')) return
            const r = windowRef.current.getBoundingClientRect()
            dragStartRef.current = {
              mouseX: e.clientX,
              mouseY: e.clientY,
              startX: dragOffset.x,
              startY: dragOffset.y,
              minDx: 12 - r.left,
              maxDx: window.innerWidth - 12 - r.right,
              minDy: 12 - r.top,
              maxDy: window.innerHeight - 12 - r.bottom,
            }
          }}
          className={`flex shrink-0 items-center justify-between border-b-2 border-[#F2F1EE] bg-[#0D0D10] px-2.5 py-1.5 select-none ${
            isMaximized ? '' : 'cursor-grab active:cursor-grabbing'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 animate-textmode-blink ${dotColorClass}`} />
            <span className="font-pixel text-xs tracking-normal text-[#F2F1EE]">
              client_message.txt
            </span>
          </div>

          {/* Pixel-Framed Controls: Minimize [-], View [□], Close [×] */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={triggerMinimize}
              title="Minimize to button (keeps your text)"
              aria-label="Minimize window"
              className="flex h-5 w-5 items-center justify-center border border-[#F2F1EE] bg-[#070709] text-[#F2F1EE] transition-colors hover:bg-[#F2F1EE] hover:text-[#070709]"
            >
              <Minus className="h-3 w-3 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={onToggleMaximize}
              title={isMaximized ? 'Restore compact view' : 'Expand view'}
              aria-label={isMaximized ? 'Restore compact view' : 'Maximize view'}
              className={`flex h-5 w-5 items-center justify-center border border-[#F2F1EE] transition-colors ${
                isMaximized
                  ? 'bg-[#F2F1EE] text-[#070709]'
                  : 'bg-[#070709] text-[#F2F1EE] hover:bg-[#F2F1EE] hover:text-[#070709]'
              }`}
            >
              {isMaximized ? (
                <Copy className="h-2.5 w-2.5 stroke-[2.2]" />
              ) : (
                <Square className="h-2.5 w-2.5 stroke-[2.2]" />
              )}
            </button>

            <button
              type="button"
              onClick={triggerClose}
              title="Clear text and close window"
              aria-label="Clear text and close window"
              className="flex h-5 w-5 items-center justify-center border border-[#F2F1EE] bg-[#070709] text-[#F2F1EE] transition-colors hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white"
            >
              <X className="h-3 w-3 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Inner Viewport */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-pixel text-[10px] text-[#71717A] uppercase">
                samples:
              </span>
              {SAMPLE_MESSAGES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onMessageChange(sample.text)}
                  className="font-mono text-[11px] text-[#D4D4D8] underline decoration-[#3F3F46] underline-offset-4 transition-colors hover:text-[#F2F1EE] hover:decoration-[#F2F1EE]"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            {message && (
              <button
                type="button"
                onClick={() => onMessageChange('')}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A1A1AA] hover:text-[#F2F1EE]"
              >
                <Eraser className="h-3 w-3" />
                clear
              </button>
            )}
          </div>

          <label htmlFor="floating-client-message" className="sr-only">
            Client message
          </label>
          <div className="border border-[#3F3F46] bg-[#0B0B0F] focus-within:border-[#F2F1EE]">
            <textarea
              id="floating-client-message"
              autoFocus
              rows={isMaximized ? 10 : 5}
              value={message}
              maxLength={10000}
              onChange={(e) => onMessageChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && message.trim() && !isAnalyzing) {
                  e.preventDefault()
                  onAnalyze()
                }
              }}
              placeholder="Paste an email, Slack note, or WhatsApp message here..."
              className="block max-h-[45dvh] w-full resize-y bg-transparent px-3 py-2.5 font-mono text-xs leading-relaxed text-[#F2F1EE] placeholder:text-[#52525B] focus:outline-none sm:text-[13px]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border border-[#4A1D25] bg-[#160D10] px-3 py-2 text-xs text-[#E5C7CA]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                <p>{error}</p>
              </div>
              {isNetworkError && (
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="inline-flex items-center gap-1 border border-[#4A1D25] bg-[#0D080A] px-2 py-0.5 font-mono text-[11px] text-[#E5C7CA] hover:border-[#E5C7CA]"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10px] text-[#71717A]">
              ctrl+enter to run
            </span>

            <button
              type="button"
              disabled={!message.trim() || isAnalyzing}
              onClick={onAnalyze}
              className="inline-flex items-center gap-2 border border-[#F2F1EE] bg-[#F2F1EE] px-3.5 py-1.5 font-pixel text-[11px] tracking-wide text-[#070709] uppercase transition-colors hover:bg-white disabled:cursor-not-allowed disabled:border-[#26262F] disabled:bg-[#141418] disabled:text-[#52525B]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  Analyze
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Retro Bottom Frame Bar with 3 Pixel Ticks */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#F2F1EE]/40 bg-[#0D0D10] px-2.5 py-1">
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="h-1 w-1 bg-[#F2F1EE]/80" />
            <span className="h-1 w-1 bg-[#F2F1EE]/80" />
            <span className="h-1 w-1 bg-[#F2F1EE]/80" />
          </div>
          <span className="font-pixel text-[10px] text-[#71717A]">
            {message.length.toLocaleString()}/10000
          </span>
        </div>
      </div>
    </div>
  )
}
