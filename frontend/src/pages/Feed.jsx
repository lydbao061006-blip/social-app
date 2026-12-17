import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../services/api'
import PostCard from '../components/PostCard'
import NotesBar from '../components/NotesBar'
import VideoStrip from '../components/VideoStrip'
import Icon from '../components/Icons'

export default function Feed({ user }) {
  const [posts, setPosts] = useState([])
  const [done, setDone] = useState(false)
  const [content, setContent] = useState('')
  const [image, setImage] = useState(null)
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')

  const pageRef = useRef(0)
  const loadingRef = useRef(false)
  const doneRef = useRef(false)
  const sentinel = useRef(null)

  const loadMore = useCallback(async () => {
    if (loadingRef.current || doneRef.current) return
    loadingRef.current = true
    try {
      const data = await api.followingFeed(pageRef.current)
      setPosts((prev) => [...prev, ...data.content])
      pageRef.current += 1
      if (data.page.number + 1 >= data.page.totalPages) {
        doneRef.current = true
        setDone(true)
      }
    } catch (e) {
      setError(e.message)
    } finally {
      loadingRef.current = false
    }
  }, [])

  // Cuon vo han: khi phan tu sentinel xuat hien thi tai trang tiep
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => entries[0].isIntersecting && loadMore(), { rootMargin: '300px' })
    if (sentinel.current) obs.observe(sentinel.current)
    return () => obs.disconnect()
  }, [loadMore])

  async function submit(e) {
    e.preventDefault()
    if (!content.trim() && !image) return
    setPosting(true)
    setError('')
    try {
      const imageUrl = image ? (await api.uploadImage(image)).url : null
      const post = await api.createPost({ content, imageUrl })
      setPosts((prev) => [post, ...prev])
      setContent('')
      setImage(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setPosting(false)
    }
  }

  async function remove(id) {
    if (!confirm('Xoa bai viet nay?')) return
    await api.deletePost(id)
    setPosts((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <main className="container">
      <NotesBar user={user} />
      <form className="card" onSubmit={submit}>
        <textarea placeholder={`${user.displayName || user.username} oi, ban dang nghi gi?`} value={content} onChange={(e) => setContent(e.target.value)} rows={3} />
        <div className="row">
          <label className="file-btn"><Icon name="image" size={20} /> {image ? image.name : 'Anh'}
            <input type="file" accept="image/*" hidden onChange={(e) => setImage(e.target.files[0])} />
          </label>
          <span className="spacer" />
          <button className="btn" disabled={posting}>{posting ? 'Dang dang...' : 'Dang'}</button>
        </div>
        {error && <div className="error">{error}</div>}
      </form>

      <VideoStrip />

      {posts.map((p) => <PostCard key={p.id} post={p} me={user} onDelete={remove} onReposted={(np) => setPosts((prev) => [np, ...prev])} />)}
      {done && posts.length === 0 && <p className="muted center">Chua co bai viet. Hay dang bai hoac theo doi ban be!</p>}
      <div ref={sentinel} style={{ height: 1 }} />
    </main>
  )
}
