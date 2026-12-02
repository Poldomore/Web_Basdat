import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../Icon'
import './Account.css'

const fields = [
  { name: 'username', label: 'Username', placeholder: 'Choose a username', type: 'text', autoComplete: 'username', icon: 'M20 21H4v-2a8 8 0 0 1 16 0z M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z' },
  { name: 'email', label: 'Email', placeholder: 'Enter your email', type: 'email', autoComplete: 'email', icon: 'M3 5h18v14H3z M3 5l9 8 9-8' },
  { name: 'password', label: 'Password', placeholder: 'Enter your password', type: 'password' },
  { name: 'confirmation', label: 'Confirm Password', placeholder: 'Re-enter your password', type: 'password' },
]
const lock = 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3'
const eye = 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'
const eyeOff = 'm3 3 18 18 M10 6.2a12 12 0 0 1 2-.2c6 0 10 6 10 6a16 16 0 0 1-3.1 3.3 M6.2 6.9A17 17 0 0 0 2 12s4 6 10 6a11 11 0 0 0 5-1.2'
const previewMessage = 'Account services are unavailable in this preview.'
const passwordError = 'Passwords must match.'

function ProviderIcon({ provider }) {
  if (provider === 'Apple') {
    return (
      <Icon>
        <path fill="currentColor" d="M17.1 12.1c0-2 1.6-3 1.7-3.1-1-1.5-2.6-1.7-3.2-1.7-1.3-.2-2.6.8-3.3.8-.6 0-1.7-.8-2.9-.8-1.5 0-3 1-3.8 2.4-1.6 2.8-.4 6.9 1.2 9.1.8 1.1 1.7 2.2 2.9 2.1 1.1 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.1a9 9 0 0 0 1.3-2.7c-1.7-.7-2.7-2.1-2.7-4zM14.8 5.9c.7-.9 1.2-2 1.1-3.2-1 0-2.2.7-3 1.5-.7.7-1.3 1.9-1.2 3 1.2.1 2.3-.5 3.1-1.3z" />
      </Icon>
    )
  }

  return (
    <Icon viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.8-6.8C35.7 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M47 24.6c0-1.6-.1-3.2-.4-4.6H24v9h12.9a11 11 0 0 1-4.8 7.2l7.5 5.8C44 38 47 31.9 47 24.6z" />
      <path fill="#FBBC05" d="M10.5 28.6a14.6 14.6 0 0 1 0-9.2l-7.9-6.1a24.1 24.1 0 0 0 0 21.4z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.8-6c-2.2 1.5-5 2.3-8.1 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </Icon>
  )
}

export default function Account({ onClose }) {
  const dialog = useRef(null)
  const heading = useRef(null)
  const fieldId = useId()
  const [signup, setSignup] = useState(false)
  const [visible, setVisible] = useState({})
  const [message, setMessage] = useState('')
  const title = signup ? 'Sign Up' : 'Log In'
  const passwordsMismatch = message === passwordError

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    return () => modal.close()
  }, [])

  useEffect(() => {
    dialog.current.scrollTop = 0
    heading.current.focus({ preventScroll: true })
  }, [signup])

  function dismiss() {
    dialog.current.close()
    onClose()
  }

  function switchMode() {
    setSignup((current) => !current)
    setVisible({})
    setMessage('')
  }

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    if (signup && values.get('password') !== values.get('confirmation')) {
      setMessage(passwordError)
      form.elements.confirmation.focus()
      return
    }
    form.reset()
    setVisible({})
    setMessage(previewMessage)
  }

  return (
    <dialog ref={dialog} className="account" aria-labelledby="account-title" aria-describedby="account-intro"
      onCancel={(event) => { event.preventDefault(); dismiss() }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss() }}>
      <div className={`account-scene${signup ? ' account-scene-signup' : ''}`}>
        <div className="account-art" aria-hidden="true">
          <img className="account-poster" src="/assets/account-poster.webp" alt="" decoding="async" />
          <img className="account-logo" src="/assets/logo.webp?v=f1834fc5f6" alt="" width="480" height="160" />
          <p className="account-art-title"><span>{signup ? 'JOIN THE' : 'WELCOME'}</span><span>{signup ? 'CREW!' : 'BACK!'}</span></p>
        </div>

        <button className="account-close" type="button" aria-label="Close account" onClick={dismiss}>
          <Icon d="m5 5 14 14M19 5 5 19" />
        </button>

        <div className="account-panel">
          <h2 id="account-title" ref={heading} tabIndex={-1}>{title}</h2>
          <p id="account-intro" className="account-subtitle">
            {signup ? 'Create an account to start shopping.' : 'Access your account to continue shopping.'}
          </p>

          <form key={title} onSubmit={submit} onInput={() => { if (passwordsMismatch) setMessage('') }}>
            {(signup ? fields : fields.slice(1, 3)).map(({ name, label, type, icon, placeholder, autoComplete }) => {
              const id = `${fieldId}-${name}`
              const invalid = passwordsMismatch && name === 'confirmation'
              return (
                <div className="account-control" key={name}>
                  <label htmlFor={id}>{label}</label>
                  <div className="account-field">
                    <Icon d={icon || lock} />
                    <input id={id} name={name} required placeholder={placeholder}
                      aria-invalid={invalid || undefined} aria-describedby={invalid ? 'account-password-error' : undefined}
                      type={visible[name] ? 'text' : type}
                      autoComplete={autoComplete || (signup ? 'new-password' : 'current-password')} />
                    {type === 'password' && (
                      <button className="account-toggle" type="button"
                        aria-label={`${visible[name] ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                        onClick={() => setVisible((current) => ({ ...current, [name]: !current[name] }))}>
                        <Icon d={visible[name] ? eye : eyeOff} />
                      </button>
                    )}
                  </div>
                  {invalid && <p id="account-password-error" className="account-message account-field-error" role="alert">{passwordError}</p>}
                </div>
              )
            })}

            {!signup && (
              <button className="account-forgot account-text-button" type="button"
                onClick={() => setMessage('Password reset is unavailable in this preview.')}>Forgot password?</button>
            )}
            <button className="account-submit" type="submit">
              {title} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="account-message" role="status">{passwordsMismatch ? '' : message}</p>

          <div className="account-social-label">or continue with</div>
          <div className="account-social">
            {['Apple', 'Google'].map((provider) => (
              <button key={provider} type="button" onClick={() => setMessage(`${provider} sign-in is unavailable in this preview.`)}>
                <ProviderIcon provider={provider} /> {provider}
              </button>
            ))}
          </div>

          <p className="account-switch">
            {signup ? 'Already have an account?' : 'Don’t have an account?'}{' '}
            <button className="account-text-button" type="button" onClick={switchMode}>
              {signup ? 'Log In' : 'Sign Up'}
            </button>
          </p>

        </div>
      </div>
    </dialog>
  )
}
