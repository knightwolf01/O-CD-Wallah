import { ArrowRight, Check, CreditCard, LoaderCircle, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import SiteHeader from '../components/SiteHeader.jsx'
import { useAuth } from '../hooks/useAuth.js'

const fallbackPlans = [
  { id: 'free', name: 'Starter', displayPrice: 'Free', credits: 5, description: 'Explore the builder and ship your first ideas.', features: ['5 AI generations', 'Live responsive preview', 'Code editing', 'ZIP export'] },
  { id: 'pro', name: 'Pro Pack', displayPrice: '₹799', credits: 100, description: 'A focused credit pack for freelancers and builders.', features: ['100 AI generations', 'Unlimited saved projects', 'Priority generation', 'Commercial exports'] },
  { id: 'studio', name: 'Studio Pack', displayPrice: '₹1,499', credits: 300, description: 'More runway for teams, portfolios, and client work.', features: ['300 AI generations', 'Everything in Pro', 'Best value per build', 'Early feature access'] },
]

let razorpayLoader
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve()
  if (razorpayLoader) return razorpayLoader
  razorpayLoader = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = resolve
    script.onerror = () => reject(new Error('Could not load Razorpay Checkout.'))
    document.body.appendChild(script)
  })
  return razorpayLoader
}

export default function PricingPage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [plans, setPlans] = useState(fallbackPlans)
  const [buying, setBuying] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    api('/api/billing/plans').then((data) => setPlans(data.plans)).catch(() => undefined)
  }, [])

  const buy = async (plan) => {
    if (!user) {
      navigate('/login', { state: { from: '/pricing' } })
      return
    }
    if (plan.id === 'free') {
      navigate('/app')
      return
    }
    setMessage('')
    setBuying(plan.id)
    try {
      await loadRazorpay()
      const data = await api('/api/billing/order', { method: 'POST', body: { plan: plan.id } })
      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'O-CD Wallah',
        description: `${data.plan.name} · ${data.plan.credits} credits`,
        order_id: data.order.id,
        prefill: { name: user.name, email: user.email },
        theme: { color: '#86f35f' },
        modal: { ondismiss: () => setBuying('') },
        handler: async (paymentResponse) => {
          try {
            const verification = await api('/api/billing/verify', { method: 'POST', body: paymentResponse })
            setUser(verification.user)
            setMessage(`${data.plan.credits} credits were added to your account.`)
          } catch (verificationError) {
            setMessage(verificationError.message)
          } finally {
            setBuying('')
          }
        },
      })
      checkout.on('payment.failed', (failure) => {
        setMessage(failure.error?.description || 'Payment failed. Please try again.')
        setBuying('')
      })
      checkout.open()
    } catch (requestError) {
      setMessage(requestError.message)
      setBuying('')
    }
  }

  return (
    <div className="pricing-page">
      <SiteHeader />
      <main className="pricing-main section-shell">
        <div className="pricing-hero">
          <div className="eyebrow"><Sparkles size={14} /> Simple credit packs</div>
          <h1>Pay for momentum,<br /><em>not another subscription.</em></h1>
          <p>Credits never expire. One generation or refinement uses one credit.</p>
          {user && <div className="current-balance"><Zap size={15} /> You currently have <strong>{user.credits} credits</strong></div>}
        </div>

        {message && <div className="pricing-message" role="status">{message}</div>}

        <div className="pricing-grid">
          {plans.map((plan) => (
            <article className={`pricing-card ${plan.id === 'pro' ? 'pricing-card-featured' : ''}`} key={plan.id}>
              {plan.id === 'pro' && <div className="popular-tag">Most popular</div>}
              <header><span>{plan.name}</span><p>{plan.description}</p></header>
              <div className="price-line"><strong>{plan.displayPrice}</strong>{plan.id !== 'free' && <small>one time</small>}</div>
              <div className="credits-line"><Zap size={16} /> {plan.credits} generation credits</div>
              <ul>{plan.features.map((feature) => <li key={feature}><Check size={16} /> {feature}</li>)}</ul>
              <button className={`button ${plan.id === 'pro' ? 'button-primary' : 'button-quiet'} button-large`} onClick={() => buy(plan)} disabled={buying === plan.id}>
                {buying === plan.id ? <LoaderCircle className="spin" size={17} /> : plan.id === 'free' ? 'Start free' : `Get ${plan.name}`} <ArrowRight size={17} />
              </button>
            </article>
          ))}
        </div>

        <div className="pricing-assurance">
          <div><ShieldCheck size={22} /><span><strong>Verified checkout</strong>Payments are processed by Razorpay. Card details never touch our server.</span></div>
          <div><CreditCard size={22} /><span><strong>Clear billing</strong>One-time credit packs with no automatic renewal or hidden commitment.</span></div>
        </div>

        <section className="pricing-faq">
          <div><span>FAQ</span><h2>A few useful details.</h2></div>
          <article><h3>What counts as one credit?</h3><p>Creating a new website or asking AI to make a complete refinement uses one credit. Editing and saving code yourself is always free.</p></article>
          <article><h3>Do credits expire?</h3><p>No. Purchased credits stay with your account until you use them.</p></article>
          <article><h3>Can I use the generated code commercially?</h3><p>Paid packs include commercial exports. You are responsible for reviewing generated output and any content you add.</p></article>
        </section>
      </main>
      <footer className="pricing-footer"><span>Ready to turn the idea into something real?</span><Link className="button button-light" to={user ? '/app' : '/signup'}>Open the studio <ArrowRight size={17} /></Link></footer>
    </div>
  )
}
