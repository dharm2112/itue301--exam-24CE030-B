import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth()
  const homePath =
    role === 'admin'
      ? '/admin'
      : role === 'doctor'
        ? '/doctor'
        : '/my-appointments'

  if (!token) {
    return <Navigate to="/" replace />
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to={homePath} replace />
  }

  return children
}

export default ProtectedRoute
