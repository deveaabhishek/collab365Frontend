import { Outlet, useLocation } from 'react-router-dom'
import { HomeFooter, HomeHeader } from '../features/homepage'
import '../features/homepage/styles/homepage.css'

export default function PublicLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const isAuth = pathname === '/login' || pathname === '/register'

  return <div className="home-page" id="home">
    <HomeHeader />
    {isHome ? <Outlet /> : <div className={isAuth ? 'public-interior public-interior--auth' : 'public-interior public-interior--content'}><Outlet /></div>}
    <HomeFooter />
  </div>
}
