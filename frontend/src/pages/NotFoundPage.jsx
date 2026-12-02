import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'

export default function NotFoundPage() {
  return (
    <main className="not-found-page">
      <Logo />
      <span>404</span>
      <h1>This page wandered off.</h1>
      <p>The idea might be good. The URL is not.</p>
      <Link className="button button-primary" to="/"><ArrowLeft size={17} /> Back home</Link>
    </main>
  )
}
