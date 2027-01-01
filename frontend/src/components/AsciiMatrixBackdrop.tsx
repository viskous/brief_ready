import { useEffect, useRef } from 'react'

const GLYPHS = ' .:-=+*#%@'

interface AsciiMatrixBackdropProps {
  variant?: 'light' | 'dark'
  className?: string
}

export function AsciiMatrixBackdrop({
  variant = 'light',
  className = '',
}: AsciiMatrixBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -9999, y: -9999, active: false }
    let rafId = 0
    let lastDraw = 0
    let phase = 0

    const resize = () => {
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const onMouseMove = (e: MouseEvent) => {
      const rect = parent.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.active = true
    }

    const onMouseLeave = () => {
      pointer.active = false
    }

    const draw = (time: number) => {
      if (!reducedMotion && time - lastDraw < 42) {
        rafId = window.requestAnimationFrame(draw)
        return
      }
      lastDraw = time
      if (!reducedMotion) {
        phase += 0.03
      }

      const width = parent.clientWidth
      const height = parent.clientHeight
      if (width <= 0 || height <= 0) {
        if (!reducedMotion) rafId = window.requestAnimationFrame(draw)
        return
      }

      ctx.clearRect(0, 0, width, height)
      ctx.font = '12px "JetBrains Mono", ui-monospace, monospace'
      ctx.textBaseline = 'top'

      const cellW = 10
      const cellH = 14
      const cols = Math.ceil(width / cellW)
      const rows = Math.ceil(height / cellH)

      for (let r = 0; r < rows; r++) {
        const y = r * cellH
        for (let c = 0; c < cols; c++) {
          const x = c * cellW

          const v1 = Math.sin(c * 0.1 + phase) * Math.cos(r * 0.15 - phase * 0.65)
          const v2 = Math.sin((c + r) * 0.075 - phase * 0.5)
          const v3 = Math.cos(c * 0.045 - r * 0.085 + phase * 0.35)
          let density = (v1 + v2 * 0.75 + v3 * 0.5 + 2.25) / 4.5

          let cursorBoost = 0
          if (pointer.active) {
            const dx = x - pointer.x
            const dy = y - pointer.y
            const dist = Math.hypot(dx, dy)
            if (dist < 145) {
              const falloff = 1 - dist / 145
              const ripple = Math.sin(dist * 0.15 - phase * 4) * 0.15
              cursorBoost = falloff * 0.45 + falloff * ripple
              density = Math.min(1, density + cursorBoost)
            }
          }

          if (density < 0.22) continue

          const glyphIdx = Math.min(
            GLYPHS.length - 1,
            Math.max(1, Math.floor(density * (GLYPHS.length - 1))),
          )
          const ch = GLYPHS[glyphIdx]

          const crimsonField = Math.sin(c * 0.085 - r * 0.11 + phase * 0.4)
          const isCrimson = (crimsonField > 0.46 && density > 0.54) || cursorBoost > 0.26

          if (variant === 'light') {
            if (isCrimson) {
              ctx.fillStyle = density > 0.78 ? '#A62334' : '#B94A58'
            } else if (density > 0.85) {
              ctx.fillStyle = '#5C5C56'
            } else if (density > 0.64) {
              ctx.fillStyle = '#9A9A90'
            } else {
              ctx.fillStyle = '#CBCBC2'
            }
          } else if (isCrimson) {
            ctx.fillStyle = density > 0.78 ? '#D62E44' : '#9E1F32'
          } else if (density > 0.85) {
            ctx.fillStyle = '#D4D3CE'
          } else if (density > 0.64) {
            ctx.fillStyle = '#6A6A78'
          } else {
            ctx.fillStyle = '#363640'
          }

          ctx.fillText(ch, x, y)
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw)
      }
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(parent)
    parent.addEventListener('mousemove', onMouseMove)
    parent.addEventListener('mouseleave', onMouseLeave)

    rafId = window.requestAnimationFrame(draw)

    return () => {
      window.cancelAnimationFrame(rafId)
      ro.disconnect()
      parent.removeEventListener('mousemove', onMouseMove)
      parent.removeEventListener('mouseleave', onMouseLeave)
    }
  }, [variant])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className}`}
    />
  )
}
