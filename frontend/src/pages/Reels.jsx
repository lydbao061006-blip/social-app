import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { api } from '../services/api'
import VideoPlayer from '../components/VideoPlayer'
import Icon from '../components/Icons'

export default function Reels({ user }) {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const sharedId = searchParams.get('v')   // lien ket chia se: /reels?v=ID
  const [muted, setMuted] = useState(true)
  const scrolledToStart = useRef(false)
  const [videos, setVideos] = useState([])
  const [done, setDone] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [file, setFile] = useState(null)
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState('')

  const pageRef = useRef(0)
  const loadingRef = useRef(false)
  const doneRef = useRef(false)
  const sentinel = useRef(null)
  const container = useRef(null)

  const loadMore = useCallback(async () => {
    if (loadingRef.current || doneRef.current) return
    loadingRef.current = true
    try {
      const data = await api.forYou(pageRef.current)
      setVideos((prev) => {
        const seen = new Set(prev.map((v) => v.id))
        return [...prev, ...data.content.filter((v) => !seen.has(v.id))]
      })
      pageRef.current += 1
      if (data.page.number + 1 >= data.page.totalPages) {
        doneRef.current = true
        setDone(true)
      }
    } catch (e) {
      setMsg(e.message)
    } finally {
      loadingRef.current = false
    }
  }, [])

  useEffect(() => {
    const obs = new IntersectionObserver((entries) => entries[0].isIntersecting && loadMore(), {
      root: container.current,
      rootMargin: '600px',
    })
    if (sentinel.current) obs.observe(sentinel.current)
    return () => obs.disconnect()
  }, [loadMore])

  // Mo lien ket chia se: dua video do len dau danh sach
  useEffect(() => {
    if (!sharedId) return
    api.video(sharedId)
      .then((v) => setVideos((prev) => (prev.some((x) => x.id === v.id) ? prev : [v, ...prev])))
      .catch(() => setMsg('Khong tim thay video hoac video khong con cong khai'))
  }, [sharedId])

  // Mo tu dai video o bang tin (hoac lien ket chia se): nhay toi video do
  useEffect(() => {
    const id = location.state?.startId || sharedId
    if (!id || scrolledToStart.current) return
    const el = document.getElementById(`reel-${id}`)
    if (el) {
      scrolledToStart.current = true
      el.scrollIntoView()
    }
  }, [videos, location.state, sharedId])

  const step = useCallback((dir) => {
    const c = container.current
    if (c) c.scrollBy({ top: dir * c.clientHeight, behavior: 'smooth' })
  }, [])

  // Phim mui ten len/xuong (hoac K/J) de chuyen video
  useEffect(() => {
    const onKey = (e) => {
      if (/input|textarea/i.test(e.target.tagName)) return
      if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); step(1) }
      if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); step(-1) }
      if (e.key === 'm') setMuted((m) => !m)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step])

  async function upload(e) {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    setMsg('')
    try {
      await api.uploadVideo(file, caption)
      setMsg('Da tai len! Video se hien trong feed sau khi xu ly xong (vai giay).')
      setShowUpload(false)
      setFile(null)
      setCaption('')
    } catch (err) {
      setMsg(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="reels-wrap">
      <button className="btn upload-fab" onClick={() => setShowUpload(!showUpload)}><Icon name="plus" size={18} /> Dang video</button>

      <div className="reel-nav">
        <button onClick={() => step(-1)} aria-label="Video truoc" title="Video truoc"><Icon name="up" size={24} /></button>
        <button onClick={() => step(1)} aria-label="Video tiep theo" title="Video tiep theo"><Icon name="down" size={24} /></button>
      </div>

      {showUpload && (
        <form className="card upload-form" onSubmit={upload}>
          <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files[0])} required />
          <textarea className="caption-input" rows={3} maxLength={500} placeholder="Tieu de / mo ta video..." value={caption} onChange={(e) => setCaption(e.target.value)} />
          <div className="char-count">{caption.length}/500</div>
          <button className="btn" disabled={uploading}>{uploading ? 'Dang tai len...' : 'Tai len'}</button>
        </form>
      )}
      {msg && <div className="toast">{msg}</div>}

      <div className="reels" ref={container}>
        {videos.map((v) => <VideoPlayer key={v.id} video={v} me={user} muted={muted} onToggleMute={() => setMuted((m) => !m)} />)}
        {done && videos.length === 0 && <p className="muted center" style={{ paddingTop: 80 }}>Chua co video nao. Hay la nguoi dau tien dang video!</p>}
        <div ref={sentinel} style={{ height: 1 }} />
      </div>
    </div>
  )
}
