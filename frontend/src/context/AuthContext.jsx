import { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import AuthContext from './auth-context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api('/api/auth/me')
      .then((data) => active && setUser(data.user))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    setUser,
    async login(credentials) {
      const data = await api('/api/auth/login', { method: 'POST', body: credentials })
      setUser(data.user)
      return data.user
    },
    async register(details) {
      const data = await api('/api/auth/register', { method: 'POST', body: details })
      setUser(data.user)
      return data.user
    },
    async logout() {
      await api('/api/auth/logout', { method: 'POST' })
      setUser(null)
    },
  }), [loading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

