import { ArrowDown, ArrowUpRight, Check, CodeXml, Eye } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { useAuth } from '../hooks/useAuth.js'

const sampleCode = [
  '<main class="fieldwork">',
  '  <p>Architecture & Design</p>',
  '  <h1>Space to think.</h1>',
  '  <img src="/studio-architecture.webp"',
  '       alt="Axel Towers, Copenhagen" />',
  '</main>',
].join('\n')

function StudioDemo() {
  const [mode, setMode] = useState('preview')

  return (
    <figure className="studio-demo">
      <div className="demo-toolbar">
        <span className="demo-file"><CodeXml size={17} aria-hidden="true" /> fieldwork / index.html</span>
        <div className="demo-toggle" role="group" aria-label="Sample view">
          <button type="button" aria-pressed={mode === 'preview'} onClick={() => setMode('preview')}><Eye size={14} /> Preview</button>
          <button type="button" aria-pressed={mode === 'source'} onClick={() => setMode('source')}>Source</button>
        </div>
      </div>
      {mode === 'preview' ? (
        <div className="demo-output">
          <img src="/studio-architecture.webp" alt="A monochrome view of the curved Axel Towers in Copenhagen" width="1100" height="1467" fetchPriority="high" />
          <div className="demo-print">
            <span>FIELDWORK</span>
            <strong>Space to <em>think.</em></strong>
            <span>ARCHITECTURE & DESIGN</span>
          </div>
        </div>
      ) : (
        <pre className="demo-source" tabIndex="0"><code>{sampleCode}</code></pre>
      )}
      <figcaption>Sample project <span>Photo by <a href="https://unsplash.com/photos/Q0fYUnxYxtY" target="_blank" rel="noreferrer">Vladimir Malyavko</a></span></figcaption>
    </figure>
  )
}

const steps = [
  { title: 'Describe the site', copy: 'Give the builder a brief with the audience, content, and visual direction.' },
  { title: 'Edit and preview', copy: 'Open the HTML, CSS, and JavaScript. Make edits directly or ask for a focused revision, then check it at different screen sizes.' },
  { title: 'Export your files', copy: 'Download the source as a ZIP when you’re ready to host the site yourself.' },
]

export default function LandingPage() {
  const { user } = useAuth()
  const destination = user ? '/app' : '/signup'

  return (
    <div className="marketing-page">
      <SiteHeader />
      <main>
        <section className="hero section-shell" aria-labelledby="hero-heading">
          <div className="hero-copy">
            <p className="eyebrow hero-kicker">AI website builder</p>
            <h1 id="hero-heading">
              <span><span>Build it.</span></span>
              <span><em>Make it yours.</em></span>
            </h1>
            <p className="hero-lead">Start with a brief. Generate a working website, edit the code, and export it when it’s ready.</p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" to={destination}>Open the studio <ArrowUpRight size={17} /></Link>
              <a className="demo-jump" href="#features">How it works <ArrowDown size={15} /></a>
            </div>
            <p className="hero-proof"><Check size={15} /> Five free generations. No card required.</p>
          </div>
          <StudioDemo />
        </section>

        <section className="workflow-section" id="features" aria-labelledby="workflow-title">
          <div className="section-shell workflow-inner">
            <div>
              <div className="eyebrow workflow-kicker">The workflow</div>
              <h2 id="workflow-title">From brief<br /> to <em>build.</em></h2>
            </div>
            <ol className="workflow-steps" id="how-it-works">
              {steps.map((step) => (
                <li key={step.title}><h3>{step.title}</h3><p>{step.copy}</p></li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer className="site-footer section-shell">
        <strong>O-CD Wallah</strong>
        <nav aria-label="Footer"><Link to="/pricing">Pricing</Link><Link to="/login">Sign in</Link><a href="mailto:hello@ocdwallah.dev">Contact</a></nav>
        <p>© {new Date().getFullYear()} O-CD Wallah</p>
      </footer>
    </div>
  )
}
