import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import Icon from './Icons'
import { CommentBox } from './PostCard'

/** Video dang the (co dieu khien phat) dung trong trang ca nhan, muc da thich / da luu. */
export default function VideoCard({ video, me, onDelete, onSaveChange, onPrivacyChange }) {
  const [liked, setLiked] = useState(video.likedByMe)
  const [likes, setLikes] = useState(video.likeCount)
  const [saved, setSaved] = useState(video.savedByMe)
  const [comments, setComments] = useState(video.commentCount)
  const [showComments, setShowComments] = useState(false)
  const [isPrivate, setIsPrivate] = useState(video.isPrivate)

  async function toggleLike() {
    const r = await api.like('video', video.id)
    setLiked(r.liked)
    setLikes(r.likeCount)
  }
  async function togglePrivacy() {
    const r = await api.setVideoPrivacy(video.id, !isPrivate)
    setIsPrivate(r.isPrivate)
    onPrivacyChange?.(r.isPrivate)
  }
  async function toggleSave() {
    const r = await api.save('video', video.id)
    setSaved(r.saved)
    onSaveChange?.(r.saved)
  }

  return (
    <article className="card post">
      <header className="row">
        <Link to={`/profile/${video.author?.username}`} className="row">
          <img className="avatar" src={video.author?.avatarUrl || '/avatar.svg'} alt="" />
          <div>
            <b>{video.author?.displayName || video.author?.username}</b>
            <div className="muted small">{new Date(video.createdAt).toLocaleString('vi-VN')}</div>
          </div>
        </Link>
        <span className="spacer" />
        {me?.username === video.author?.username && (
          <button className="icon-btn" onClick={togglePrivacy} aria-label="Doi quyen rieng tu" title={isPrivate ? 'Dang rieng tu - bam de cong khai' : 'Cong khai - bam de dat rieng tu'}>
            <Icon name={isPrivate ? 'lock' : 'unlock'} size={18} />
          </button>
        )}
        {me?.username === video.author?.username && onDelete && (
          <button className="icon-btn" onClick={() => onDelete(video.id)} aria-label="Xoa video" title="Xoa"><Icon name="trash" size={18} /></button>
        )}
      </header>
      {video.caption && <p className="content">{video.caption}</p>}
      <video className="post-video" src={video.videoUrl} poster={video.thumbnailUrl || undefined} controls playsInline preload="metadata" />
      <div className="stats muted small">{video.viewCount} luot xem · {likes} luot thich · {comments} binh luan</div>
      <div className="actions">
        <button className={liked ? 'active' : ''} onClick={toggleLike}><Icon name="heart" size={20} filled={liked} /> {liked ? 'Da thich' : 'Thich'}</button>
        <button onClick={() => setShowComments(!showComments)}><Icon name="comment" size={20} /> Binh luan</button>
        <button className={saved ? 'active' : ''} onClick={toggleSave}><Icon name="bookmark" size={20} filled={saved} /> {saved ? 'Da luu' : 'Luu'}</button>
      </div>
      {showComments && <CommentBox type="video" id={video.id} onAdded={() => setComments((c) => c + 1)} onRemoved={(n) => setComments((c) => Math.max(0, c - n))} />}
    </article>
  )
}
