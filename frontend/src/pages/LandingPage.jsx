import {
  ArrowUpRight,
  Blocks,
  Check,
  Code2,
  Gauge,
  Layers3,
  MousePointer2,
  ShieldCheck,
  Sparkles,
  WandSparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { useAuth } from '../hooks/useAuth.js'

const features = [
  {
    icon: WandSparkles,
    title: 'Prompt to product',
    copy: 'Describe the mood, business, and outcome. Get a complete responsive website—not a disconnected mockup.',
  },
  {
    icon: Code2,
    title: 'Own every line',
    copy: 'Edit HTML, CSS, and JavaScript directly. Preview instantly and export a clean ZIP whenever you are ready.',
  },
  {
    icon: Layers3,
    title: 'Projects that remember',
    copy: 'Every generation and refinement stays attached to your account in MongoDB, ready for the next session.',
  },
  {
    icon: ShieldCheck,
    title: 'Built with boundaries',
    copy: 'Server-side AI keys, signed sessions, sandboxed previews, rate limits, and verified Razorpay payments.',
  },
  {
    icon: Gauge,
    title: 'One-click Render deploy',
    copy: 'One web service serves the app and API together, removing CORS drift and broken production proxy paths.',
  },
  {
    icon: Blocks,
    title: 'Refine, don’t restart',
    copy: 'Ask for a bolder hero, a pricing section, or better mobile layout. The AI evolves your existing files.',
  },
]

const showcasePrompts = [
  'A cinematic portfolio for a documentary filmmaker',
  'A high-converting landing page for a fitness coach',
  'A playful launch site for an indie productivity app',
]

export default function LandingPage() {
  const { user } = useAuth()
  const destination = user ? '/app' : '/signup'

  return (
    <div className="marketing-page">
      <SiteHeader />
      <main>
        <section className="hero section-shell">
          <div className="hero-glow hero-glow-one" />
          <div className="hero-glow hero-glow-two" />
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={14} /> AI website studio</div>
            <h1>From a rough thought to a <em>remarkable website.</em></h1>
            <p className="hero-lead">
              O-CD Wallah turns plain language into polished, editable websites. Build, refine, preview, and export from one focused workspace.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" to={destination}>
                Build your first site <ArrowUpRight size={18} />
              </Link>
              <a className="button button-ghost button-large" href="#how-it-works">See how it works</a>
            </div>
            <div className="hero-proof">
              <span><Check size={15} /> 5 free generations</span>
              <span><Check size={15} /> No card required</span>
              <span><Check size={15} /> Export your code</span>
            </div>
          </div>

          <div className="hero-product" aria-label="O-CD Wallah product preview">
            <div className="product-window">
              <div className="window-bar">
                <div className="window-dots"><span /><span /><span /></div>
                <div className="window-title">travel-journal / index.html</div>
                <div className="live-chip"><span /> Live</div>
              </div>
              <div className="window-body">
                <aside className="mock-sidebar">
                  <div className="mock-avatar">OW</div>
                  <span className="mock-line wide" />
                  <span className="mock-line" />
                  <div className="mock-divider" />
                  <span className="mock-file active">index.html</span>
                  <span className="mock-file">styles.css</span>
                  <span className="mock-file">script.js</span>
                </aside>
                <div className="mock-editor">
                  <div className="code-row"><span>01</span><code>&lt;main class=&quot;story&quot;&gt;</code></div>
                  <div className="code-row"><span>02</span><code>&nbsp;&nbsp;&lt;p class=&quot;kicker&quot;&gt;Field notes&lt;/p&gt;</code></div>
                  <div className="code-row highlight"><span>03</span><code>&nbsp;&nbsp;&lt;h1&gt;Go where wonder leads.&lt;/h1&gt;</code></div>
                  <div className="code-row"><span>04</span><code>&nbsp;&nbsp;&lt;button&gt;Explore stories&lt;/button&gt;</code></div>
                  <div className="code-row"><span>05</span><code>&lt;/main&gt;</code></div>
                </div>
                <div className="mock-preview">
                  <div className="preview-sky"><span className="preview-sun" /></div>
                  <div className="preview-card">
                    <span className="preview-label">Field notes · Vol. 04</span>
                    <strong>Go where<br />wonder leads.</strong>
                    <p>Stories from roads less expected.</p>
                    <button>Explore stories</button>
                  </div>
                </div>
              </div>
              <div className="prompt-float">
                <div className="prompt-icon"><Sparkles size={16} /></div>
                <div><span>Refining your site</span><strong>Make the hero feel more editorial…</strong></div>
                <span className="typing-dots"><i /><i /><i /></span>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip section-shell" aria-label="Product capabilities">
          <span>Multi-provider AI</span><i />
          <span>MongoDB</span><i />
          <span>Razorpay</span><i />
          <span>Render</span><i />
          <span>React</span>
        </section>

        <section className="feature-section section-shell" id="features">
          <div className="section-heading">
            <div className="eyebrow">The full creative loop</div>
            <h2>Everything between idea and “ship it.”</h2>
            <p>A serious builder experience with the speed of AI and the control of code.</p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => {
              const FeatureIcon = feature.icon
              return (
                <article className="feature-card" key={feature.title}>
                  <div className="feature-icon"><FeatureIcon size={20} /></div>
                  <h3>{feature.title}</h3>
                  <p>{feature.copy}</p>
                </article>
              )
            })}
          </div>
        </section>

        <section className="workflow-section" id="how-it-works">
          <div className="section-shell workflow-inner">
            <div className="workflow-copy">
              <div className="eyebrow">Built for momentum</div>
              <h2>Stay in flow from prompt to production.</h2>
              <div className="workflow-steps">
                <div><span>01</span><section><h3>Describe the outcome</h3><p>Share the audience, style, sections, and feeling you want.</p></section></div>
                <div><span>02</span><section><h3>Shape it in the studio</h3><p>Edit source, switch preview sizes, and ask AI for focused refinements.</p></section></div>
                <div><span>03</span><section><h3>Take the code with you</h3><p>Download a portable ZIP and deploy it anywhere you choose.</p></section></div>
              </div>
            </div>
            <div className="prompt-stack">
              {showcasePrompts.map((prompt, index) => (
                <div className={`prompt-card prompt-card-${index + 1}`} key={prompt}>
                  <div><MousePointer2 size={15} /><span>Prompt {index + 1}</span></div>
                  <p>{prompt}</p>
                  <span className="prompt-card-tag">Ready to build</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-section section-shell">
          <div className="cta-panel">
            <div className="cta-orbit" />
            <div className="eyebrow">Your next portfolio piece starts here</div>
            <h2>Build something worth showing.</h2>
            <p>Start free. Keep the code. Make it unmistakably yours.</p>
            <Link className="button button-light button-large" to={destination}>
              Open the studio <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
      </main>
      <footer className="site-footer section-shell">
        <div><strong>O-CD Wallah</strong><span>On-demand code design.</span></div>
        <nav><Link to="/pricing">Pricing</Link><Link to="/login">Sign in</Link><a href="mailto:hello@ocdwallah.dev">Contact</a></nav>
        <p>© {new Date().getFullYear()} O-CD Wallah.</p>
      </footer>
    </div>
  )
}

