import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function LoginPage() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { login, register, token } = useAuth()
  const navigate = useNavigate()
  const isRegistering = mode === 'register'

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setErrors((currentErrors) => ({ ...currentErrors, [name]: '' }))
    setServerError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = {}
    const email = form.email.trim()

    if (isRegistering && form.name.trim().length < 2) {
      nextErrors.name = 'Enter your name (at least 2 characters).'
    }

    if (
      isRegistering &&
      !/^\+?[0-9][0-9()\-\s]{6,19}$/.test(form.phone.trim())
    ) {
      nextErrors.phone = 'Enter a valid phone number.'
    }

    if (!email) {
      nextErrors.email = 'Enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!form.password) {
      nextErrors.password = 'Enter your password.'
    } else if (form.password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.'
    } else if (new TextEncoder().encode(form.password).length > 72) {
      nextErrors.password = 'Keep your password within 72 UTF-8 bytes.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    setServerError('')

    try {
      const user = isRegistering
        ? await register({
            name: form.name.trim(),
            email,
            password: form.password,
            phone: form.phone.trim(),
          })
        : await login({ email, password: form.password })

      const homePath =
        user.role === 'admin'
          ? '/admin'
          : user.role === 'doctor'
            ? '/doctor'
            : '/my-appointments'
      navigate(homePath, { replace: true })
    } catch (error) {
      setServerError(
        error.response?.data?.message ||
          'Could not connect to MediSlot. Check that the backend is running.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const changeMode = (nextMode) => {
    setMode(nextMode)
    setErrors({})
    setServerError('')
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
        <h2 id="login-title">
          {isRegistering ? 'Create your patient account' : 'Sign in to continue'}
        </h2>
        <p className="muted-copy">
          {isRegistering
            ? 'Register to manage your clinic appointments.'
            : 'Sign in with your registered email and password.'}
        </p>

        <div className="auth-mode-switch" aria-label="Account action">
          <button
            aria-pressed={!isRegistering}
            className={!isRegistering ? 'auth-mode-active' : ''}
            onClick={() => changeMode('login')}
            type="button"
          >
            Sign in
          </button>
          <button
            aria-pressed={isRegistering}
            className={isRegistering ? 'auth-mode-active' : ''}
            onClick={() => changeMode('register')}
            type="button"
          >
            Create account
          </button>
        </div>

        <div className="demo-notice" role="note">
          <strong>Database-backed account:</strong> registration creates a
          patient account and the backend hashes its password. Doctor accounts
          are provisioned by a trusted administrator; you cannot choose your
          role here.
        </div>

        {token && (
          <p className="inline-notice" role="status">
            You are already signed in. Log out before signing into another
            account.
          </p>
        )}

        {serverError && (
          <p className="error-banner" role="alert">
            {serverError}
          </p>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {isRegistering && (
            <label className="field">
              <span>Full name</span>
              <input
                autoComplete="name"
                name="name"
                onChange={updateField}
                placeholder="Your name"
                type="text"
                value={form.name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'login-name-error' : undefined}
              />
              {errors.name && (
                <span className="field-error" id="login-name-error">
                  {errors.name}
                </span>
              )}
            </label>
          )}

          {isRegistering && (
            <label className="field">
              <span>Phone number</span>
              <input
                autoComplete="tel"
                name="phone"
                onChange={updateField}
                placeholder="Your phone number"
                type="tel"
                value={form.phone}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={
                  errors.phone ? 'login-phone-error' : undefined
                }
              />
              {errors.phone && (
                <span className="field-error" id="login-phone-error">
                  {errors.phone}
                </span>
              )}
            </label>
          )}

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
              autoComplete={
                isRegistering ? 'new-password' : 'current-password'
              }
              minLength="8"
              name="password"
              onChange={updateField}
              placeholder="At least 8 characters"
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

          <button
            className="button button-primary button-full"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? 'Please wait...'
              : isRegistering
                ? 'Create patient account'
                : 'Sign in'}
          </button>
        </form>

        <p className="login-footnote">
          The JWT is kept in React memory and is cleared on logout or page
          refresh. Sign in again after refreshing.
        </p>
      </section>
    </main>
  )
}

export default LoginPage
