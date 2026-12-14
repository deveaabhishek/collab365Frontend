import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { AudienceSection, FinalCTASection, HeroSection, RegistrationSection } from '../../features/homepage'

export default function HomePage() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash])
  return <main><HeroSection /><RegistrationSection /><AudienceSection /><FinalCTASection /></main>
}
