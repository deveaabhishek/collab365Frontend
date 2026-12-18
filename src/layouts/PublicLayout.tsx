import { lazy, Suspense, useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { HomeFooter, HomeHeader } from '../features/homepage'
import { publicMotionEnabled } from '../features/homepage/motion'
import '../features/homepage/styles/homepage.css'
import '../features/homepage/styles/motion.css'
import '../features/auth/split-auth.css'

const AuthCollage = lazy(() => import('../features/auth/AuthCollage'))

export default function PublicLayout() {
  const root = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const isAuth = pathname === '/login' || pathname === '/register'

  useEffect(() => {
    if (!publicMotionEnabled) return
    const element = root.current
    const updateVisibility = () => element?.toggleAttribute('data-motion-paused', document.hidden)
    updateVisibility()
    document.addEventListener('visibilitychange', updateVisibility)
    return () => document.removeEventListener('visibilitychange', updateVisibility)
  }, [])

  return <div ref={root} className="home-page" id="home" data-public-motion={publicMotionEnabled ? '' : undefined}>
    <HomeHeader />
    {isHome ? <Outlet /> : <div className={isAuth ? 'public-interior public-interior--auth auth-split' : 'public-interior public-interior--content'}>
      {isAuth && <Suspense fallback={<div className="auth-collage" aria-hidden="true" />}>
        <AuthCollage />
      </Suspense>}
      <Outlet />
    </div>}
    <HomeFooter />
  </div>
}
