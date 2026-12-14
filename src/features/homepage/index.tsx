import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, ArrowUpRight, ArrowRight } from 'lucide-react'
import logo from '../../assets/images/homepage/logo.webp'
import hero from '../../assets/images/homepage/hero-collaboration.webp'
import { audiences, type Audience } from './data/audience.data'

const navigation = [
  { label: 'Home', href: '/' },
  { label: "Who it's for", href: '/#who-its-for' },
  { label: 'How it works', href: '/#how-it-works' },
]

export function HomeHeader() {
  const [open, setOpen] = useState(false)
  return <header className="home-header"><div className="home-container home-header-inner">
    <Link to="/" className="home-logo" aria-label="Collabs Moves 365 home"><img src={logo} alt="Collabs Moves 365" /></Link>
    <button type="button" className="home-menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="home-navigation" onClick={() => setOpen(!open)}>{open ? <X size={23} /> : <Menu size={23} />}</button>
    <nav id="home-navigation" className={`home-navigation${open ? ' is-open' : ''}`} aria-label="Homepage">
      {navigation.map(({ label, href }) => <Link key={href} to={href} onClick={() => setOpen(false)}>{label}</Link>)}
      <Link to="/login" className="home-nav-login" onClick={() => setOpen(false)}>Login</Link>
      <Link to="/register" className="home-nav-signup" onClick={() => setOpen(false)}>Sign Up</Link>
    </nav>
  </div></header>
}

export function HeroSection() {
  return <section className="home-hero" aria-labelledby="home-title"><div className="home-container home-hero-inner">
    <div className="home-hero-copy">
      <p className="home-eyebrow">Influencer Marketing Platform</p>
      <h1 id="home-title">Make your next <span>collab count.</span></h1>
      <p className="home-hero-description">Find the creative partners, brands, and talent who can bring your next project to life.</p>
      <div className="home-actions"><Link className="home-button home-button-primary" to="/register">Get Started <ArrowUpRight size={18} aria-hidden="true" /></Link><a className="home-button home-button-outline" href="#who-its-for">Explore Platform <ArrowRight size={18} aria-hidden="true" /></a></div>
    </div>
    <div className="home-hero-media"><img src={hero} alt="A creator holding a cinema camera alongside her team on a campaign set" /></div>
  </div></section>
}

export function RegistrationSection() {
  return <section className="home-registration" id="how-it-works" aria-labelledby="home-registration-title"><div className="home-container home-registration-inner">
    <div><p className="home-section-kicker">A place to make your next move</p><h2 id="home-registration-title">Join the community</h2><p>Find creative partners and build meaningful collaborations.</p></div>
    <div className="home-registration-action"><p>Create your account, choose the roles that fit your work, and start connecting with the right people.</p><Link className="home-button home-button-deep" to="/register">Create your account <ArrowRight size={18} aria-hidden="true" /></Link><span>Already have an account? <Link to="/login">Login</Link></span></div>
  </div></section>
}

function AudienceCard({ audience }: { audience: Audience }) {
  const to = audience.role ? `/register?role=${audience.role}` : '/register'
  return <li><Link to={to} className="home-audience-card"><img src={audience.image} alt="" loading="lazy" /><div><h3>{audience.title}</h3><p>{audience.description}</p></div></Link></li>
}

export function AudienceSection() {
  return <section className="home-audiences" id="who-its-for" aria-labelledby="home-audiences-title"><h2 id="home-audiences-title">Find the right people<br />for your work</h2><ul className="home-audience-grid">{audiences.map(audience => <AudienceCard key={audience.title} audience={audience} />)}</ul></section>
}

export function FinalCTASection() {
  return <section className="home-final-cta" aria-labelledby="home-final-title"><div className="home-container home-final-inner"><div><h2 id="home-final-title">Ready to make your next collaboration count?</h2><p>Connect with creators, discover new opportunities and build meaningful brand collaborations.</p></div><div className="home-final-actions"><Link className="home-button home-button-primary" to="/register">Create Account <ArrowUpRight size={18} aria-hidden="true" /></Link><Link className="home-button home-button-outline" to="/login">Login</Link></div></div></section>
}

export function HomeFooter() {
  return <footer className="home-footer home-container"><span>© {new Date().getFullYear()} Collabs Moves 365</span><Link to="/#home">Back to top ↑</Link></footer>
}
