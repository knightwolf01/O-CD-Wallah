import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, ShieldCheck, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../hooks/useAuth.js'

export default function AuthPage({ mode }) {
  const signup = mode === 'signup'
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user) navigate('/app', { replace: true })
  }, [navigate, user])

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (signup) await register(form)
      else await login({ email: form.email, password: form.password })
      navigate(location.state?.from || '/app', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-aside">
        <div className="auth-aside-top"><Logo /></div>
        <div className="auth-aside-content">
          <div className="eyebrow eyebrow-dark"><Sparkles size={14} /> Your AI product studio</div>
          <h1>Build the idea you keep thinking about.</h1>
          <p>Generate a polished site, shape every detail, and leave with production-ready source code.</p>
          <ul>
            <li><Check size={17} /> Five free AI generations</li>
            <li><Check size={17} /> Projects saved securely</li>
            <li><Check size={17} /> Code export included</li>
          </ul>
        </div>
        <div className="auth-aside-card">
          <ShieldCheck size={20} />
          <div><strong>Your keys stay on the server</strong><span>AI and payment credentials never reach the browser.</span></div>
        </div>
      </section>

      <section className="auth-form-side">
        <Link className="auth-back" to="/"><ArrowLeft size={16} /> Back home</Link>
        <div className="auth-form-wrap">
          <div className="auth-form-heading">
            <span className="auth-kicker">{signup ? 'Create your workspace' : 'Welcome back'}</span>
            <h2>{signup ? 'Start building for free' : 'Sign in to O-CD Wallah'}</h2>
            <p>{signup ? 'No card required. Your first five builds are on us.' : 'Your projects are waiting right where you left them.'}</p>
          </div>
          <form className="auth-form" onSubmit={submit}>
            {signup && (
              <label>
                <span>Name</span>
                <input name="name" value={form.name} onChange={update} minLength="2" maxLength="60" placeholder="Your name" autoComplete="name" required />
              </label>
            )}
            <label>
              <span>Email</span>
              <input type="email" name="email" value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email" required />
            </label>
            <label>
              <span>Password</span>
              <div className="password-field">
                <input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={update} minLength="8" maxLength="128" placeholder="At least 8 characters" autoComplete={signup ? 'new-password' : 'current-password'} required />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button button-primary button-large auth-submit" disabled={submitting}>
              {submitting ? 'Please wait…' : signup ? 'Create free account' : 'Sign in'} <ArrowRight size={18} />
            </button>
          </form>
          <p className="auth-switch">
            {signup ? 'Already have an account?' : 'New to O-CD Wallah?'}{' '}
            <Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'}</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

