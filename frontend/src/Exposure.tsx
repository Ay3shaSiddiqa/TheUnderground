import { useEffect, useLayoutEffect, useRef } from 'react'
import { environment, sound } from './sound'

export function Exposure({ ruins, remaining }: { ruins: boolean; remaining: number }) {
  const edge = useRef<HTMLDivElement>(null)
  const deadline = useRef(0)
  useLayoutEffect(() => {
    deadline.current = performance.now() + remaining
  }, [remaining])
  useEffect(() => {
    let frame: number
    function update() {
      const ms = Math.max(0, deadline.current - performance.now())
      const urgency = Math.max(0, 1 - ms / 60000)
      const pulse = (1 + Math.cos((ms * Math.PI * 2) / (ruins ? 6800 : 4100))) / 2
      const opacity = ruins ? 0.48 + 0.26 * pulse : 0.31 + 0.31 * urgency + 0.31 * pulse
      if (edge.current) edge.current.style.opacity = String(opacity)
      environment(ruins, pulse, urgency)
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [ruins])
  return <div ref={edge} aria-hidden className={'exposure ' + (ruins ? 'toxic' : 'raid')} />
}

export function HealthBar({ health }: { health: number }) {
  const last = useRef(health)
  const bar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const loss = last.current - health
    last.current = health
    if (loss <= 0 || !bar.current) return
    sound('hurt')
    const intensity = Math.min(1, 0.4 + loss / 12)
    const flash = bar.current.animate(
      [
        { boxShadow: 'none' },
        { boxShadow: `0 0 16px 6px rgba(255,36,14,${intensity})`, offset: 0.13 },
        { boxShadow: 'none' },
      ],
      540,
    )
    return () => flash.cancel()
  }, [health])
  return (
    <div
      className="exposure-health"
      ref={bar}
      role="meter"
      aria-label="Health"
      aria-valuenow={health}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div style={{ transform: `scaleX(${health / 100})` }} />
    </div>
  )
}
