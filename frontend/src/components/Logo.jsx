import { Link } from 'react-router-dom'

export default function Logo({ compact = false, to = '/' }) {
  return (
    <Link className="brand" to={to} aria-label="O-CD Wallah home">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
      </span>
      {!compact && (
        <span className="brand-copy">
          <strong>O-CD</strong>
          <span>Wallah</span>
        </span>
      )}
    </Link>
  )
}

