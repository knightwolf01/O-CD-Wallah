import { CodeXml } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Logo({ compact = false, to = '/' }) {
  return (
    <Link className="brand" to={to} aria-label="O-CD Wallah home">
      <span className="brand-mark" aria-hidden="true"><CodeXml size={18} strokeWidth={1.5} /></span>
      {!compact && <span className="brand-copy"><strong>O-CD Wallah</strong></span>}
    </Link>
  )
}
