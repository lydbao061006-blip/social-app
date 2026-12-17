import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../services/api'
import { on, sendMessage, sendTyping } from '../services/websocket'
import Icon from '../components/Icons'
import ChatBox from '../components/ChatBox'

export default function Chat({ user }) {
  const location = useLocation()
  const [convs, setConvs] = useState([])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [typing, setTyping] = useState(false)
  const [newChat, setNewChat] = useState('')
  const [error, setError] = useState('')

  const activeRef = useRef(null)
  const typingTimer = useRef(null)

  const loadConvs = () => api.conversations().then(setConvs).catch(() => {})

  useEffect(() => { activeRef.current = active }, [active])

  useEffect(() => {
    loadConvs()
    const offs = [
      on('message', (m) => {
        const a = activeRef.current
        if (a && a.id === m.conversationId) {
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))
          if (m.senderUsername !== user.username) api.markRead(a.id).catch(() => {})
        }
        loadConvs()
      }),
      on('typing', (t) => {
        if (activeRef.current?.partner?.username === t.from) {
          setTyping(true)
          clearTimeout(typingTimer.current)
          typingTimer.current = setTimeout(() => setTyping(false), 2000)
        }
      }),
      on('presence', () => loadConvs()),
    ]
    if (location.state?.openWith) openWith(location.state.openWith)
    return () => { offs.forEach((off) => off()); clearTimeout(typingTimer.current) }
    // eslint-disable-next-line
  }, [])

  async function openConv(c) {
    setActive(c)
    setTyping(false)
    const page = await api.messages(c.id, 0, 50)
    setMessages([...page.content].reverse())   // API tra moi nhat truoc -> dao lai
    loadConvs()
  }

  async function openWith(username) {
    try {
      setError('')
      const c = await api.openChat(username)
      await openConv(c)
    } catch (e) {
      setError(e.message)
    }
  }

  function startNew(e) {
    e.preventDefault()
    if (newChat.trim()) openWith(newChat.trim().toLowerCase())
    setNewChat('')
  }

  return (
    <main className="chat-layout">
      <aside className="chat-list">
        <form onSubmit={startNew} className="row">
          <input placeholder="Nhan cho @username..." value={newChat} onChange={(e) => setNewChat(e.target.value)} />
          <button className="btn small" aria-label="Mo tro chuyen"><Icon name="send" size={16} /></button>
        </form>
        {error && <div className="error">{error}</div>}

        {convs.map((c) => (
          <div key={c.id} className={`conv ${active?.id === c.id ? 'selected' : ''}`} onClick={() => openConv(c)}>
            <div className="row">
              <span className={`dot ${c.online ? 'on' : ''}`} />
              <b>{c.partner?.displayName || c.partner?.username}</b>
              <span className="spacer" />
              {c.unread > 0 && <span className="badge">{c.unread}</span>}
            </div>
            <div className="muted small ellipsis">{c.lastMessage || 'Chua co tin nhan'}</div>
          </div>
        ))}
      </aside>

      <section className="chat-main">
        {active ? (
          <ChatBox
            me={user}
            partner={active.partner}
            messages={messages}
            typing={typing}
            onSend={(text) => sendMessage(active.partner.username, text)}
            onTyping={() => sendTyping(active.partner.username)}
          />
        ) : (
          <p className="muted center" style={{ paddingTop: 80 }}>Chon mot cuoc tro chuyen hoac nhap @username de bat dau</p>
        )}
      </section>
    </main>
  )
}
