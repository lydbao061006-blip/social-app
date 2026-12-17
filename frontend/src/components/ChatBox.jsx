import { useEffect, useRef, useState } from 'react'
import Icon from './Icons'
import { useCall } from './CallManager'

export default function ChatBox({ me, partner, messages, typing, onSend, onTyping }) {
  const [text, setText] = useState('')
  const bottom = useRef(null)
  const lastTyping = useRef(0)
  const { startCall, busy } = useCall()

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  function submit(e) {
    e.preventDefault()
    if (!text.trim()) return
    onSend(text.trim())
    setText('')
  }

  function change(e) {
    setText(e.target.value)
    const now = Date.now()
    if (now - lastTyping.current > 1500) {   // gioi han tan suat gui "dang go"
      lastTyping.current = now
      onTyping?.()
    }
  }

  return (
    <div className="chatbox">
      <header className="chat-header">
        <div>
          <b>{partner.displayName || partner.username}</b> <span className="muted small">@{partner.username}</span>
        </div>
        <span className="spacer" />
        <button className="icon-btn" disabled={busy} onClick={() => startCall(partner.username, false)} aria-label="Goi thoai" title="Goi thoai"><Icon name="phone" /></button>
        <button className="icon-btn" disabled={busy} onClick={() => startCall(partner.username, true)} aria-label="Goi video" title="Goi video"><Icon name="video" /></button>
      </header>

      <div className="chat-messages">
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.senderUsername === me.username ? 'mine' : 'theirs'}`}>
            {m.content}
            <div className="time">{new Date(m.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
        ))}
        {typing && <div className="muted small">{partner.username} dang nhap...</div>}
        <div ref={bottom} />
      </div>

      <form className="chat-input row" onSubmit={submit}>
        <input placeholder="Nhap tin nhan..." value={text} onChange={change} />
        <button className="btn" aria-label="Gui"><Icon name="send" size={18} /></button>
      </form>
    </div>
  )
}
