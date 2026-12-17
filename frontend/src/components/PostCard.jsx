import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import Icon from './Icons'

const currentUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
}

/**
 * Khung binh luan dung chung cho bai viet va video. type = 'post' | 'video'.
 * Moi binh luan co nut thich; binh luan cua minh co nut xoa.
 * onAdded(): vua them 1 binh luan. onRemoved(n): vua xoa n binh luan.
 */
export function CommentBox({ type, id, onAdded, onRemoved }) {
  const [comments, setComments] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const me = currentUser()

  useEffect(() => {
    api.comments(type, id).then((page) => setComments(page.content)).catch(() => setComments([]))
  }, [type, id])

  async function submit(e) {
    e.preventDefault()
    if (!text.trim()) return
    setError('')
    try {
      const c = await api.addComment(type, id, text)
      setComments([c, ...(comments || [])])
      setText('')
      onAdded?.()
    } catch (err) {
      setError(err.message)
    }
  }

  async function toggleLike(c) {
    setError('')
    try {
      const r = await api.like('comment', c.id)
      setComments((list) => list.map((x) => (x.id === c.id ? { ...x, likedByMe: r.liked, likeCount: r.likeCount } : x)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(c) {
    if (!confirm('Xoa binh luan nay?')) return
    setError('')
    try {
      const r = await api.deleteComment(c.id)
      setComments((list) => list.filter((x) => x.id !== c.id && x.parentId !== c.id))
      onRemoved?.(r.removed ?? 1)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="comments">
      <form onSubmit={submit} className="row comment-form">
        <input placeholder="Viet binh luan..." value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} />
        <button className="btn small" aria-label="Gui"><Icon name="send" size={16} /></button>
      </form>
      {error && <div className="error small">{error}</div>}
      <div className="comment-list">
        {comments && comments.length === 0 && <p className="muted small comment-empty">Chua co binh luan nao.</p>}
        {(comments || []).map((c) => (
          <div key={c.id} className="comment">
            <img className="avatar" style={{ width: 32, height: 32 }} src={c.author?.avatarUrl || '/avatar.svg'} alt="" />
            <div className="comment-body">
              <div className="comment-meta">
                <Link to={`/profile/${c.author?.username}`}><b>{c.author?.displayName || c.author?.username}</b></Link>
                <span className="muted small">{new Date(c.createdAt).toLocaleString('vi-VN')}</span>
                {me?.username === c.author?.username && (
                  <button type="button" className="c-del" onClick={() => remove(c)} aria-label="Xoa binh luan" title="Xoa binh luan"><Icon name="trash" size={15} /></button>
                )}
              </div>
              <div className="comment-text">{c.content}</div>
            </div>
            <button type="button" className={`c-like ${c.likedByMe ? 'active' : ''}`} onClick={() => toggleLike(c)}
              aria-label={c.likedByMe ? 'Bo thich binh luan' : 'Thich binh luan'}>
              <Icon name="heart" size={18} filled={c.likedByMe} />
              <small>{c.likeCount}</small>
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function Author({ author, time, small }) {
  return (
    <Link to={`/profile/${author?.username}`} className="row">
      <img className="avatar" style={small ? { width: 32, height: 32 } : undefined} src={author?.avatarUrl || '/avatar.svg'} alt="" />
      <div>
        <b>{author?.displayName || author?.username}</b>
        <div className="muted small">{new Date(time).toLocaleString('vi-VN')}</div>
      </div>
    </Link>
  )
}

/**
 * onDelete(id): xoa bai cua minh. onReposted(post): bai dang lai vua tao.
 * onSaveChange(saved): goi khi bam luu / bo luu.
 */
export default function PostCard({ post, me, onDelete, onReposted, onSaveChange }) {
  const [liked, setLiked] = useState(post.likedByMe)
  const [likes, setLikes] = useState(post.likeCount)
  const [saved, setSaved] = useState(post.savedByMe)
  const [commentCount, setCommentCount] = useState(post.commentCount)
  const [shares, setShares] = useState(post.shareCount)
  const [reposts, setReposts] = useState(post.repostCount)
  const [showComments, setShowComments] = useState(false)
  const [reposting, setReposting] = useState(false)
  const [repostText, setRepostText] = useState('')
  const [busy, setBusy] = useState(false)

  async function toggleLike() {
    const r = await api.like('post', post.id)
    setLiked(r.liked)
    setLikes(r.likeCount)
  }

  async function toggleSave() {
    const r = await api.save('post', post.id)
    setSaved(r.saved)
    onSaveChange?.(r.saved)
  }

  async function share() {
    const r = await api.share('post', post.id)
    setShares(r.shareCount)
    navigator.clipboard?.writeText(`${location.origin}/posts/${post.id}`)
  }

  async function doRepost(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const np = await api.repost(post.id, repostText.trim())
      setReposts((n) => n + 1)
      setReposting(false)
      setRepostText('')
      onReposted?.(np)
    } catch (err) {
      alert(err.message)
    } finally {
      setBusy(false)
    }
  }

  const orig = post.repostOf
  const vid = post.repostVideo

  return (
    <article className="card post">
      <header className="row">
        {post.isRepost && <Icon name="repost" size={16} className="muted" />}
        <Author author={post.author} time={post.createdAt} />
        {post.isRepost && <span className="muted small">da dang lai</span>}
        <span className="spacer" />
        {me?.username === post.author?.username && onDelete && (
          <button className="icon-btn" onClick={() => onDelete(post.id)} aria-label="Xoa bai viet" title="Xoa"><Icon name="trash" size={18} /></button>
        )}
      </header>

      {post.content && <p className="content">{post.content}</p>}
      {post.imageUrl && <img className="post-img" src={post.imageUrl} alt="" />}

      {post.isRepost && (
        <div className="repost-box">
          {post.isVideoRepost ? (
            vid ? (
              <>
                <Author author={vid.author} time={vid.createdAt} small />
                {vid.caption && <p className="content">{vid.caption}</p>}
                <video className="post-video" src={vid.videoUrl} poster={vid.thumbnailUrl || undefined} controls playsInline preload="metadata" />
                <div className="muted small" style={{ marginTop: 6 }}>{vid.viewCount} luot xem</div>
              </>
            ) : (
              <p className="muted">Video goc da bi xoa hoac khong con cong khai.</p>
            )
          ) : orig ? (
            <>
              <Author author={orig.author} time={orig.createdAt} small />
              {orig.content && <p className="content">{orig.content}</p>}
              {orig.imageUrl && <img className="post-img" src={orig.imageUrl} alt="" />}
            </>
          ) : (
            <p className="muted">Bai viet goc da bi xoa.</p>
          )}
        </div>
      )}

      <div className="stats muted small">{likes} luot thich · {commentCount} binh luan · {reposts} dang lai · {shares} chia se</div>
      <div className="actions">
        <button className={liked ? 'active' : ''} onClick={toggleLike}><Icon name="heart" size={20} filled={liked} /> {liked ? 'Da thich' : 'Thich'}</button>
        <button onClick={() => setShowComments(!showComments)}><Icon name="comment" size={20} /> Binh luan</button>
        <button onClick={() => setReposting(!reposting)}><Icon name="repost" size={20} /> Dang lai</button>
        <button onClick={share}><Icon name="share" size={20} /> Chia se</button>
        <button className={saved ? 'active' : ''} onClick={toggleSave} aria-label={saved ? 'Bo luu' : 'Luu'}><Icon name="bookmark" size={20} filled={saved} /> {saved ? 'Da luu' : 'Luu'}</button>
      </div>

      {reposting && (
        <form className="row repost-form" onSubmit={doRepost}>
          <input autoFocus placeholder="Them loi binh (khong bat buoc)..." value={repostText} onChange={(e) => setRepostText(e.target.value)} maxLength={500} />
          <button className="btn small" disabled={busy}>{busy ? '...' : 'Dang lai'}</button>
        </form>
      )}
      {showComments && <CommentBox type="post" id={post.id} onAdded={() => setCommentCount((c) => c + 1)} onRemoved={(n) => setCommentCount((c) => Math.max(0, c - n))} />}
    </article>
  )
}
