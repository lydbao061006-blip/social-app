import { useState } from 'react'
import { api } from '../services/api'
import { getAccounts } from '../services/session'

export default function Login({ onLogin, onSwitch }) {
  const saved = getAccounts()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ identifier: '', username: '', email: '', displayName: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data =
        mode === 'login'
          ? await api.login({ identifier: form.identifier, password: form.password })
          : await api.register({
              username: form.username,
              email: form.email,
              displayName: form.displayName,
              password: form.password,
            })
      onLogin(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth" onSubmit={submit}>
        <h1>SocialApp</h1>
        <p className="muted">{mode === 'login' ? 'Dang nhap de tiep tuc' : 'Tao tai khoan moi'}</p>

        {saved.length > 0 && onSwitch && (
          <div className="col" style={{ marginBottom: 6 }}>
            <span className="muted small">Tài khoản đã lưu trên thiết bị</span>
            {saved.map((a) => (
              <button type="button" key={a.username} className="st-item" style={{ border: '1px solid var(--line)', borderRadius: 10 }} onClick={() => onSwitch(a)}>
                <img className="avatar" src={a.avatarUrl || '/avatar.svg'} alt="" />
                <span className="st-item-text"><b>{a.displayName || a.username}</b><span>@{a.username}</span></span>
              </button>
            ))}
          </div>
        )}

        {mode === 'login' ? (
          <input placeholder="Ten dang nhap hoac email" value={form.identifier} onChange={set('identifier')} required />
        ) : (
          <>
            <input placeholder="Ten dang nhap" value={form.username} onChange={set('username')} required />
            <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
            <input placeholder="Ten hien thi" value={form.displayName} onChange={set('displayName')} />
          </>
        )}
        <input type="password" placeholder="Mat khau (>= 6 ky tu)" value={form.password} onChange={set('password')} required />

        {error && <div className="error">{error}</div>}
        <button className="btn" disabled={loading}>{loading ? '...' : mode === 'login' ? 'Dang nhap' : 'Dang ky'}</button>

        <button type="button" className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
          {mode === 'login' ? 'Chua co tai khoan? Dang ky' : 'Da co tai khoan? Dang nhap'}
        </button>
      </form>
    </div>
  )
}
