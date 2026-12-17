import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import Icon from './Icons'

const MAX = 280

/** Dai ghi chu: o dau la ghi chu cua minh (bam de dang/sua), tiep theo la cua nguoi minh theo doi. Het han sau 24h. */
export default function NotesBar({ user }) {
  const navigate = useNavigate()
  const [notes, setNotes] = useState([])
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = () => api.notes().then(setNotes).catch(() => {})
  useEffect(() => { load() }, [])

  const mine = notes.find((n) => n.mine)
  const others = notes.filter((n) => !n.mine)

  function openEditor() {
    setText(mine?.content || '')
    setError('')
    setEditing(true)
  }

  async function save(e) {
    e.preventDefault()
    if (!text.trim()) return
    setSaving(true)
    setError('')
    try {
      await api.createNote(text.trim())
      setEditing(false)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    await api.deleteMyNote()
    setEditing(false)
    await load()
  }

  return (
    <section className="notes-bar">
      <div className="notes-scroll">
        <button className="note-item" onClick={openEditor} aria-label="Dang ghi chu">
          <div className={`note-bubble ${mine ? '' : 'empty'}`}>
            {mine ? mine.content : <><Icon name="plus" size={14} /> Ghi chu</>}
          </div>
          <img className="avatar" src={user.avatarUrl || '/avatar.svg'} alt="" />
          <span className="small">Ghi chu cua ban</span>
        </button>

        {others.map((n) => (
          <button key={n.id} className="note-item" onClick={() => navigate(`/profile/${n.author?.username}`)}>
            <div className="note-bubble">{n.content}</div>
            <img className="avatar" src={n.author?.avatarUrl || '/avatar.svg'} alt="" />
            <span className="small ellipsis">{n.author?.displayName || n.author?.username}</span>
          </button>
        ))}
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(false)}>
          <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <div className="row">
              <b>Ghi chu cua ban</b>
              <span className="spacer" />
              <button type="button" className="icon-btn" onClick={() => setEditing(false)} aria-label="Dong"><Icon name="close" size={20} /></button>
            </div>
            <textarea
              autoFocus rows={4} maxLength={MAX}
              placeholder="Chia se dieu gi do ngan gon... (hien thi 24 gio)"
              value={text} onChange={(e) => setText(e.target.value)}
            />
            <div className="row">
              <span className="muted small">{text.length}/{MAX}</span>
              <span className="spacer" />
              {mine && <button type="button" className="btn secondary small" onClick={remove}><Icon name="trash" size={16} /> Xoa</button>}
              <button className="btn small" disabled={saving || !text.trim()}>{saving ? 'Dang luu...' : 'Chia se'}</button>
            </div>
            {error && <div className="error">{error}</div>}
          </form>
        </div>
      )}
    </section>
  )
}
