import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { api } from './services/api'
import Login from './pages/Login'
import Feed from './pages/Feed'
import Reels from './pages/Reels'
import Chat from './pages/Chat'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import Icon from './components/Icons'
import { CallProvider } from './components/CallManager'
import { connect, disconnect, on } from './services/websocket'
import { rememberAccount, clearSession, leaveSession, activate } from './services/session'

export default function App() {
  const navigate = useNavigate()
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'))
  const [unread, setUnread] = useState(0)

  // Dem thong bao chua doc (poll 30s)
  useEffect(() => {
    if (!user) return
    const load = () => api.unreadCount().then((r) => setUnread(r.count)).catch(() => {})
    load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [user])

  // Ket noi WebSocket mot lan cho ca app (chat, thong bao, cuoc goi)
  useEffect(() => {
    if (!user) return
    connect(localStorage.getItem('token'))
    const off = on('notification', () => setUnread((n) => n + 1))
    return () => { off(); disconnect() }
  }, [user])

  // Phien dang nhap cu (truoc khi co "chuyen tai khoan") cung duoc nho vao danh sach
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (user && token) rememberAccount(user, token)
  }, [user])

  const onLogin = (data) => {
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    rememberAccount(data.user, data.token)
    setUser(data.user)
    navigate('/')
  }

  const logout = () => {
    clearSession()
    setUser(null)
    navigate('/login')
  }

  const onUserUpdate = (patch) => {
    const next = { ...user, ...patch }
    localStorage.setItem('user', JSON.stringify(next))
    rememberAccount(next, localStorage.getItem('token'))
    setUser(next)
  }

  // Chuyen sang tai khoan da luu: tai lai trang de ngat WebSocket/state cua tai khoan cu
  const switchAccount = (acc) => {
    activate(acc)
    window.location.href = '/'
  }

  const addAccount = () => {
    leaveSession()
    setUser(null)
    navigate('/login')
  }

  const openNotifications = async () => {
    try {
      const page = await api.notifications()
      const text = page.content
        .slice(0, 10)
        .map((n) => {
          const d = JSON.parse(n.data || '{}')
          const verb = { LIKE: 'da thich', COMMENT: 'da binh luan', SHARE: 'da chia se', FOLLOW: 'da theo doi ban' }[n.type]
          return `- ${d.fromUser} ${verb}${d.targetType ? ' ' + d.targetType.toLowerCase() + ' cua ban' : ''}`
        })
        .join('\n')
      alert(text || 'Chua co thong bao')
      await api.readAllNotifications()
      setUnread(0)
    } catch (e) {
      alert(e.message)
    }
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<Login onLogin={onLogin} onSwitch={switchAccount} />} />
      </Routes>
    )
  }

  return (
    <CallProvider user={user}>
      <nav className="nav" aria-label="Điều hướng chính">
        <Link to="/" className="brand">SocialApp</Link>
        <div className="nav-main">
          <NavLink to="/" end className="nav-link"><Icon name="home" /><span>Bang tin</span></NavLink>
          <NavLink to="/reels" className="nav-link"><Icon name="reels" /><span>Video</span></NavLink>
          <NavLink to="/chat" className="nav-link"><Icon name="chat" /><span>Tin nhan</span></NavLink>
          <NavLink to={`/profile/${user.username}`} className="nav-link"><Icon name="user" /><span>@{user.username}</span></NavLink>
        </div>
        <span className="spacer" />
        <button className="icon-btn nav-bell" onClick={openNotifications} aria-label="Thong bao" title="Thong bao">
          <Icon name="bell" />
          {unread > 0 && <span className="badge dot-badge">{unread}</span>}
        </button>
        <NavLink to="/settings" className="icon-btn nav-settings" aria-label="Cài đặt" title="Cài đặt"><Icon name="gear" /></NavLink>
        <button className="icon-btn" onClick={logout} aria-label="Dang xuat" title="Dang xuat"><Icon name="logout" /></button>
      </nav>
      <Routes>
        <Route path="/" element={<Feed user={user} />} />
        <Route path="/reels" element={<Reels user={user} />} />
        <Route path="/chat" element={<Chat user={user} />} />
        <Route path="/profile/:username" element={<Profile user={user} onLogout={logout} />} />
        <Route path="/settings/*" element={
          <Settings user={user} onUserUpdate={onUserUpdate} onLogout={logout}
            onSwitchAccount={switchAccount} onAddAccount={addAccount} />
        } />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </CallProvider>
  )
}
