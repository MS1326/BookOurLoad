import { useState } from 'react'
import { ApiError } from '../api/client.js'
import { loginAccount, registerAccount } from '../api/auth.js'
import './AuthScreen.css'

function AuthScreen({ apiStatus, onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('shipper')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const details = Object.fromEntries(formData.entries())
    const request = mode === 'login'
      ? loginAccount({ email: details.email, password: details.password })
      : registerAccount({
          email: details.email,
          password: details.password,
          fullName: details.fullName,
          role,
          businessName: details.businessName,
        })

    try {
      const { user } = await request
      onAuthenticated(user)
    } catch (error) {
      console.error('Authentication request failed:', error)
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to reach the server. Check that the backend and database are running.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setErrorMessage('')
    setIsPasswordVisible(false)
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="auth-brand" href="/" aria-label="Trucklink home">
          <span className="auth-brand-mark" aria-hidden="true">T</span>
          <span>truck<span>link</span></span>
        </a>
        <span className="auth-kicker">TRANSPORT, CONNECTED</span>
        <h1 id="auth-title">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="auth-description">
          {mode === 'login'
            ? 'Sign in to manage your shipments and bookings.'
            : 'Join Trucklink to move your business forward.'}
        </p>

        <div className={`auth-connection auth-connection-${apiStatus}`} role="status" aria-live="polite">
          <span />
          {apiStatus === 'connected'
            ? 'API connected'
            : apiStatus === 'checking'
              ? 'Connecting to API…'
              : 'API unavailable. Start the backend and database.'}
        </div>

        <div className="auth-mode-tabs" role="tablist" aria-label="Account access">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'selected' : ''}
            onClick={() => switchMode('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'selected' : ''}
            onClick={() => switchMode('register')}
          >
            Create account
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label>
                Full name
                <input name="fullName" type="text" autoComplete="name" minLength={2} maxLength={120} required />
              </label>
              <label>
                Account type
                <select value={role} onChange={(event) => setRole(event.target.value)}>
                  <option value="shipper">Shipper</option>
                  <option value="transporter">Transporter</option>
                </select>
              </label>
              {role === 'transporter' && (
                <label>
                  Business name
                  <input name="businessName" type="text" minLength={2} maxLength={120} required />
                </label>
              )}
            </>
          )}
          <label>
            Email
            <input name="email" type="email" autoComplete="email" maxLength={254} required />
          </label>
          <div className="auth-password-group">
            <label htmlFor="auth-password">Password</label>
            <div className="auth-password-field">
              <input
                id="auth-password"
                name="password"
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' ? 6 : undefined}
                required
              />
              <button
                className="auth-password-toggle"
                type="button"
                aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
                aria-pressed={isPasswordVisible}
                onClick={() => setIsPasswordVisible((visible) => !visible)}
              >
                {isPasswordVisible ? 'Hide' : 'Show'}
              </button>
            </div>
            {mode === 'register' && <small>Use at least 6 characters.</small>}
          </div>
          {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}
          <button className="auth-submit" type="submit" disabled={isSubmitting || apiStatus !== 'connected'}>
            {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="auth-security-note">Your session is protected with a secure, HttpOnly cookie.</p>
      </section>
    </main>
  )
}

export default AuthScreen
