import { useEffect, useRef, type PointerEvent } from 'react'

export const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
export const precisePointerQuery = '(hover: hover) and (pointer: fine)'
export const publicMotionEnabled = import.meta.env.VITE_DISABLE_DECORATIVE_MOTION !== 'true'
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function useMotionViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element?.closest('[data-public-motion]') || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute('data-motion-active', entry.isIntersecting)
      if (entry.isIntersecting) element.setAttribute('data-motion-revealed', '')
    }, { threshold: 0.08 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return ref
}

export function useCardTilt() {
  const pendingFrame = useRef(0)
  const pointer = useRef<MediaQueryList | null>(null)
  const reducedMotion = useRef<MediaQueryList | null>(null)
  useEffect(() => {
    pointer.current = window.matchMedia(precisePointerQuery)
    reducedMotion.current = window.matchMedia(reducedMotionQuery)
    return () => window.cancelAnimationFrame(pendingFrame.current)
  }, [])

  function onPointerMove(event: PointerEvent<HTMLAnchorElement>) {
    const card = event.currentTarget
    if (event.pointerType !== 'mouse' || !pointer.current?.matches || reducedMotion.current?.matches ||
      !card.closest('[data-public-motion]')) return
    const { clientX, clientY } = event
    window.cancelAnimationFrame(pendingFrame.current)
    pendingFrame.current = window.requestAnimationFrame(() => {
      // The list item keeps its geometry while the link tilts.
      const bounds = (card.parentElement ?? card).getBoundingClientRect()
      const x = clamp((clientX - bounds.left) / bounds.width - 0.5, -0.5, 0.5)
      const y = clamp((clientY - bounds.top) / bounds.height - 0.5, -0.5, 0.5)
      card.style.setProperty('--card-rotate-x', `${-8 * y}deg`)
      card.style.setProperty('--card-rotate-y', `${8 * x}deg`)
    })
  }

  function onPointerLeave(event: PointerEvent<HTMLAnchorElement>) {
    window.cancelAnimationFrame(pendingFrame.current)
    event.currentTarget.style.removeProperty('--card-rotate-x')
    event.currentTarget.style.removeProperty('--card-rotate-y')
  }

  return { onPointerMove, onPointerLeave }
}
