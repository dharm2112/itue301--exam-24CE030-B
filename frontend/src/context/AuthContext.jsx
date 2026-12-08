import { createContext, useContext, useState } from 'react'

/* oxlint-disable react/only-export-components */
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({
    user: null,
    token: null,
    role: null,
  })

  const login = (email, role) => {
    if (role !== 'patient' && role !== 'doctor') {
      throw new Error('Choose a patient or doctor demonstration role.')
    }

    const normalizedEmail = email.trim().toLowerCase()
    const displayName = normalizedEmail.split('@')[0]

    setAuth({
      user: { email: normalizedEmail, name: displayName },
      token: `demo-token-${role}-${Date.now()}`,
      role,
    })
  }

  const logout = () => {
    setAuth({ user: null, token: null, role: null })
  }

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }

  return context
}
