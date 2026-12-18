import { useEffect, type CSSProperties } from 'react'
import creator from '../../assets/images/homepage/creators.webp'
import influencer from '../../assets/images/homepage/influencers.webp'
import brand from '../../assets/images/homepage/brands.webp'
import manager from '../../assets/images/homepage/brand-managers.webp'
import { clamp, precisePointerQuery, publicMotionEnabled, reducedMotionQuery, useMotionViewport } from '../homepage/motion'

const photos = [
  { id: 'creator', label: 'Creators', src: creator },
  { id: 'influencer', label: 'Influencers', src: influencer },
  { id: 'brand', label: 'Brands', src: brand },
  { id: 'manager', label: 'Brand Managers', src: manager },
]

const sparks = Array.from({ length: 18 }, (_, index) => ({
  '--spark-x': `${4 + (index * 37 + 5) % 92}%`,
  '--spark-y': `${4 + (index * 53 + 2) % 90}%`,
  '--spark-size': `${index % 4 === 0 ? 3 : 2}px`,
  '--spark-delay': `${-(index % 9)}s`,
  '--spark-duration': `${8 + index % 5}s`,
} as CSSProperties))

export default function AuthCollage() {
  const panel = useMotionViewport<HTMLElement>()

  useEffect(() => {
    const element = panel.current
    if (!element || !publicMotionEnabled || typeof window.matchMedia !== 'function') return
    const surface = element
    const pointer = window.matchMedia(`${precisePointerQuery} and (min-width: 1024px)`)
    const reducedMotion = window.matchMedia(reducedMotionQuery)
    let frame = 0

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !pointer.matches || reducedMotion.matches || document.hidden) return
      const { clientX, clientY } = event
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const bounds = surface.getBoundingClientRect()
        const x = clamp((clientX - bounds.left) / bounds.width * 2 - 1, -1, 1)
        const y = clamp((clientY - bounds.top) / bounds.height * 2 - 1, -1, 1)
        surface.style.setProperty('--auth-pointer-x', x.toFixed(3))
        surface.style.setProperty('--auth-pointer-y', y.toFixed(3))
      })
    }

    function reset() {
      window.cancelAnimationFrame(frame)
      surface.style.removeProperty('--auth-pointer-x')
      surface.style.removeProperty('--auth-pointer-y')
    }

    function resetIfMotionUnavailable() {
      if (!pointer.matches || reducedMotion.matches) reset()
    }

    element.addEventListener('pointermove', move, { passive: true })
    element.addEventListener('pointerleave', reset)
    element.addEventListener('pointercancel', reset)
    pointer.addEventListener('change', resetIfMotionUnavailable)
    reducedMotion.addEventListener('change', resetIfMotionUnavailable)
    document.addEventListener('visibilitychange', reset)
    return () => {
      reset()
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', reset)
      element.removeEventListener('pointercancel', reset)
      pointer.removeEventListener('change', resetIfMotionUnavailable)
      reducedMotion.removeEventListener('change', resetIfMotionUnavailable)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [panel])

  return (
    <aside ref={panel} className="auth-collage" aria-labelledby="auth-collage-title">
      <div className="auth-collage-stage" aria-hidden="true">
        <div className="auth-collage-light" />
        {publicMotionEnabled && <div className="auth-collage-sparks">
          {sparks.map((style, index) => <span key={index} style={style} />)}
        </div>}
        {photos.map(photo => <div key={photo.id} className={`auth-collage-layer auth-collage-layer--${photo.id}`}>
          <figure className="auth-collage-photo">
            <img src={photo.src} alt="" loading="lazy" decoding="async" />
            <figcaption>{photo.label}</figcaption>
          </figure>
        </div>)}
      </div>
      <div className="auth-collage-message">
        <h2 id="auth-collage-title">Where great collaborations begin.</h2>
        <p>Connect with creators, influencers, brands, and opportunities in one place.</p>
      </div>
    </aside>
  )
}
