import { createContext, useContext, useState } from 'react'
import api from '../api/api.js'

/* oxlint-disable react/only-export-components */
const AuthContext = createContext(null)

const setAuthenticatedUser = async (data, setAuth) => {
  const { data: profile } = await api.get('/auth/me', {
    headers: { Authorization: `Bearer ${data.token}` },
  })

  setAuth({
    user: profile.user,
    token: data.token,
    role: profile.user.role,
  })

  return profile.user
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({
    user: null,
    token: null,
    role: null,
  })

  const login = async ({ email, password }) => {
    const { data } = await api.post('/auth/login', { email, password })
    return setAuthenticatedUser(data, setAuth)
  }

  const register = async ({ name, email, password }) => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
    })

    return setAuthenticatedUser(data, setAuth)
  }

  const logout = () => {
    setAuth({ user: null, token: null, role: null })
  }

  return (
    <AuthContext.Provider value={{ ...auth, login, register, logout }}>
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
