import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function NavBar() {
  const { user, token, role, logout } = useAuth()
  const homePath =
    role === 'admin'
      ? '/admin'
      : role === 'doctor'
        ? '/doctor'
        : role
          ? '/my-appointments'
          : '/'

  return (
    <header className="site-header">
      <div className="nav-container">
        <Link className="brand" to={homePath} aria-label="MediSlot home">
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          <span>
            Medi<span className="brand-accent">Slot</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          {!token && (
            <Link className="nav-link" to="/">
              Sign in
            </Link>
          )}

          {token && role === 'patient' && (
            <>
              <Link className="nav-link" to="/book">
                Book appointment
              </Link>
              <Link className="nav-link" to="/my-appointments">
                My appointments
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link className="nav-link" to="/doctor">
              Doctor panel
            </Link>
          )}

          {token && role === 'admin' && (
            <Link className="nav-link" to="/admin">
              Admin panel
            </Link>
          )}

          {token && (
            <>
              <span className="nav-user">
                {user.name} <span className="role-label">{role}</span>
              </span>
              <button className="button button-outline button-small" onClick={logout}>
                Log out
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

export default NavBar
