import { LoaderCircle } from 'lucide-react'
import Logo from './Logo.jsx'

export default function LoadingScreen({ label = 'Loading' }) {
  return (
    <main className="loading-screen">
      <Logo />
      <LoaderCircle className="spin" size={24} />
      <p>{label}</p>
    </main>
  )
}

