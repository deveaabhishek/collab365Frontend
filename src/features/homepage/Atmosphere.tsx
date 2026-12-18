import { useEffect, useRef } from 'react'
import { clamp, precisePointerQuery, reducedMotionQuery } from './motion'

const colors = ['#d8c1ff', '#b78df6', '#efc1f4', '#f7eeff']
const sparks = Array.from({ length: 24 }, (_, index) => ({
  x: ((index * 37 + 9) % 101) / 101,
  y: ((index * 61 + 7) % 103) / 103,
  phase: index * 2.4,
  radius: 0.65 + (index % 5) * 0.19,
  color: colors[index % colors.length],
  glint: index % 6 === 0,
}))

export default function HeroAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const hero = canvas?.closest<HTMLElement>('.home-hero')
    if (!canvas || !hero?.closest('[data-public-motion]') ||
      typeof IntersectionObserver === 'undefined' || typeof ResizeObserver === 'undefined') return
    const context = canvas.getContext('2d')
    if (!context) return
    const stage = hero
    const surface = canvas
    const painter = context

    const reduced = window.matchMedia(reducedMotionQuery)
    const finePointer = window.matchMedia(precisePointerQuery)
    let visible = false
    let width = 0
    let height = 0
    let frame = 0
    let lastPaint = 0
    let elapsed = 0
    let scroll = 0
    let pointer: { x: number; y: number } | null = null
    const light = { x: 0, y: 0, strength: 0, scroll: 0 }

    function draw(timestamp: number) {
      frame = window.requestAnimationFrame(draw)
      const delta = lastPaint ? timestamp - lastPaint : 33
      if (lastPaint && delta < (width <= 600 ? 48 : 30)) return
      lastPaint = timestamp
      elapsed += Math.min(delta, 64) / 1000
      light.x += ((pointer?.x ?? width / 2) - light.x) * 0.19
      light.y += ((pointer?.y ?? height / 2) - light.y) * 0.19
      light.strength += ((pointer ? 1 : 0) - light.strength) * 0.14
      light.scroll += (scroll - light.scroll) * 0.18

      if (finePointer.matches) {
        const x = (light.x / width - 0.5) * light.strength
        const y = (light.y / height - 0.5) * light.strength
        stage.style.setProperty('--hero-light-x', `${light.x}px`)
        stage.style.setProperty('--hero-light-y', `${light.y}px`)
        stage.style.setProperty('--hero-light-strength', String(light.strength))
        stage.style.setProperty('--hero-tilt-x', `${-4 * y}deg`)
        stage.style.setProperty('--hero-tilt-y', `${4 * x}deg`)
        stage.style.setProperty('--hero-scroll', `${light.scroll}px`)
      }

      painter.clearRect(0, 0, width, height)
      const count = width > 1050 ? 24 : width > 600 ? 14 : 6
      for (let index = 0; index < count; index++) {
        const spark = sparks[index]
        const drift = elapsed * 0.38 + spark.phase
        const startX = spark.x * width + Math.sin(drift) * 11
        const startY = spark.y * height + Math.cos(drift * 0.8) * 9 + light.scroll * 0.58
        const dx = startX - light.x
        const dy = startY - light.y
        const influence = Math.max(0, 1 - Math.hypot(dx, dy) / 125) * light.strength
        const px = startX + dx * influence * 0.22
        const py = startY + dy * influence * 0.22
        const shimmer = 0.5 + 0.5 * Math.sin(elapsed * 0.65 + spark.phase)
        painter.globalAlpha = 0.22 + shimmer * 0.33 + influence * 0.13
        painter.fillStyle = spark.color
        painter.beginPath()
        painter.arc(px, py, spark.radius, 0, Math.PI * 2)
        painter.fill()
        if (spark.glint && shimmer > 0.7) {
          const reach = 1.7 + shimmer * 1.8
          painter.globalAlpha *= 0.54
          painter.fillRect(px - reach, py - 0.35, reach * 2, 0.7)
          painter.fillRect(px - 0.35, py - reach, 0.7, reach * 2)
        }
      }
    }

    function updatePlayback() {
      if (visible && width > 0 && height > 0 && !document.hidden && !reduced.matches) {
        if (!frame) frame = window.requestAnimationFrame(draw)
      } else {
        window.cancelAnimationFrame(frame)
        frame = 0
        lastPaint = 0
        pointer = null
        light.strength = 0
        stage.style.removeProperty('--hero-light-strength')
        stage.style.removeProperty('--hero-tilt-x')
        stage.style.removeProperty('--hero-tilt-y')
      }
    }

    function resize() {
      width = reduced.matches ? 0 : stage.clientWidth
      height = reduced.matches ? 0 : stage.clientHeight
      const scale = Math.min(window.devicePixelRatio || 1, 1.5)
      surface.width = Math.round(width * scale)
      surface.height = Math.round(height * scale)
      painter.setTransform(scale, 0, 0, scale, 0, 0)
      light.x = width / 2
      light.y = height / 2
      updatePlayback()
    }

    function move(event: PointerEvent) {
      if (reduced.matches || !finePointer.matches || event.pointerType !== 'mouse') return
      const bounds = stage.getBoundingClientRect()
      pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    }
    function leave() { pointer = null }
    function changePointer() {
      leave()
      if (!finePointer.matches) stage.style.removeProperty('--hero-light-strength')
      onScroll()
    }
    function onScroll() {
      scroll = visible && !reduced.matches && finePointer.matches && width > 780
        ? clamp(-stage.getBoundingClientRect().top * 0.072, 0, 20)
        : 0
    }

    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      onScroll()
      updatePlayback()
    })
    const size = new ResizeObserver(resize)
    viewport.observe(hero)
    size.observe(hero)
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerleave', leave)
    window.addEventListener('scroll', onScroll, { passive: true })
    reduced.addEventListener('change', resize)
    finePointer.addEventListener('change', changePointer)
    document.addEventListener('visibilitychange', updatePlayback)

    return () => {
      viewport.disconnect()
      size.disconnect()
      window.cancelAnimationFrame(frame)
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', leave)
      window.removeEventListener('scroll', onScroll)
      reduced.removeEventListener('change', resize)
      finePointer.removeEventListener('change', changePointer)
      document.removeEventListener('visibilitychange', updatePlayback)
    }
  }, [])

  return <div className="hero-atmosphere" aria-hidden="true">
    <div className="hero-ambient-glow" />
    <div className="hero-pointer-glow" />
    <canvas ref={canvasRef} className="hero-sparks" />
  </div>
}
