import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function LoginPage() {
  const [form, setForm] = useState({
    email: '',
    password: '',
    role: 'patient',
  })
  const [errors, setErrors] = useState({})
  const { login, token } = useAuth()
  const navigate = useNavigate()

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setErrors((currentErrors) => ({ ...currentErrors, [name]: '' }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const nextErrors = {}
    const email = form.email.trim()

    if (!email) {
      nextErrors.email = 'Enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!form.password) {
      nextErrors.password = 'Enter a password for the demonstration.'
    } else if (form.password.length < 6) {
      nextErrors.password = 'Use at least 6 characters.'
    }

    if (!form.role) {
      nextErrors.role = 'Choose a demonstration role.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    login(email, form.role)
    navigate(form.role === 'doctor' ? '/doctor' : '/my-appointments', {
      replace: true,
    })
  }

  return (
    <main className="page-shell login-layout">
      <section className="login-intro">
        <p className="eyebrow">Care, made easier</p>
        <h1>Your health deserves a better appointment experience.</h1>
        <p className="lead">
          Find a specialist, choose a convenient time, and keep your clinic
          visits organised in one place.
        </p>
        <div className="trust-note">
          <span className="trust-icon" aria-hidden="true">
            +
          </span>
          <span>Thoughtful care starts with a simple booking.</span>
        </div>
      </section>

      <section className="panel login-panel" aria-labelledby="login-title">
        <p className="eyebrow">Welcome to MediSlot</p>
        <h2 id="login-title">Sign in to continue</h2>
        <p className="muted-copy">
          Use the temporary practical-exam login to explore the interface.
        </p>

        <div className="demo-notice" role="note">
          <strong>Demonstration only:</strong> any valid email and a password
          with at least 6 characters will work. Choose a role to test patient
          or doctor access. This does not authenticate with a server and is not
          secure authentication.
        </div>

        {token && (
          <p className="inline-notice" role="status">
            You are already signed in. Log out before switching demonstration
            roles.
          </p>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>Email address</span>
            <input
              autoComplete="email"
              name="email"
              onChange={updateField}
              placeholder="you@example.com"
              type="email"
              value={form.email}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
            />
            {errors.email && (
              <span className="field-error" id="login-email-error">
                {errors.email}
              </span>
            )}
          </label>

          <label className="field">
            <span>Password</span>
            <input
              autoComplete="current-password"
              minLength="6"
              name="password"
              onChange={updateField}
              placeholder="At least 6 characters"
              type="password"
              value={form.password}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? 'login-password-error' : undefined
              }
            />
            {errors.password && (
              <span className="field-error" id="login-password-error">
                {errors.password}
              </span>
            )}
          </label>

          <label className="field">
            <span>Demonstration role</span>
            <select name="role" onChange={updateField} value={form.role}>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
            </select>
            {errors.role && <span className="field-error">{errors.role}</span>}
          </label>

          <button className="button button-primary button-full" type="submit">
            Continue as {form.role}
          </button>
        </form>

        <p className="login-footnote">
          Authentication for this page is held only in React state and resets
          when the page reloads.
        </p>
      </section>
    </main>
  )
}

export default LoginPage
