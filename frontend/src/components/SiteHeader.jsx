import { LayoutDashboard, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import Logo from './Logo.jsx'

export default function SiteHeader({ workspace = false }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className={`site-header ${workspace ? 'site-header-workspace' : ''}`}>
      <div className="header-inner">
        <Logo />
        <button className="mobile-menu-button" onClick={() => setOpen((value) => !value)} aria-label="Toggle navigation" aria-expanded={open} aria-controls="main-navigation">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={`header-nav ${open ? 'is-open' : ''}`} id="main-navigation" aria-label="Main navigation">
          {!workspace && (
            <>
              <NavLink to="/" end>Product</NavLink>
              <a href="/#features">Features</a>
              <NavLink to="/pricing">Pricing</NavLink>
            </>
          )}
          {user ? (
            <>
              <Link className="credit-pill" to="/pricing"><span>{user.credits}</span> credits</Link>
              <Link className="button button-quiet button-small" to="/app">
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <button className="icon-button header-logout" onClick={handleLogout} title="Sign out" aria-label="Sign out">
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <Link className="text-link" to="/login">Sign in</Link>
              <Link className="button button-primary button-small" to="/signup">Start building</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

