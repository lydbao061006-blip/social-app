import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { CommentBox } from './PostCard'
import Icon from './Icons'

export default function VideoPlayer({ video, me, muted, onToggleMute }) {
  const wrapRef = useRef(null)
  const videoRef = useRef(null)
  const viewed = useRef(false)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [liked, setLiked] = useState(video.likedByMe)
  const [likes, setLikes] = useState(video.likeCount)
  const [comments, setComments] = useState(video.commentCount)
  const [shares, setShares] = useState(video.shareCount)
  const [saved, setSaved] = useState(video.savedByMe)
  const [showComments, setShowComments] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [reposted, setReposted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const shareRef = useRef(null)
  const isMine = me?.username === video.author?.username

  // Tu dong phat khi video nam trong khung nhin, dung khi cuon di
  useEffect(() => {
    const el = videoRef.current
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().catch(() => {})
          if (!viewed.current) {
            viewed.current = true
            api.viewVideo(video.id).catch(() => {})
          }
        } else {
          el.pause()
        }
      },
      { threshold: 0.7 }
    )
    obs.observe(wrapRef.current)
    return () => obs.disconnect()
  }, [video.id])

  async function toggleLike() {
    const r = await api.like('video', video.id)
    setLiked(r.liked)
    setLikes(r.likeCount)
  }

  async function toggleSave() {
    const r = await api.save('video', video.id)
    setSaved(r.saved)
  }

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200) }

  // Dong menu chia se khi bam ra ngoai
  useEffect(() => {
    if (!showShare) return
    const h = (e) => { if (shareRef.current && !shareRef.current.contains(e.target)) setShowShare(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [showShare])

  async function copyLink() {
    setShowShare(false)
    try {
      const r = await api.share('video', video.id)
      setShares(r.shareCount)
      await navigator.clipboard?.writeText(`${location.origin}/reels?v=${video.id}`)
      flash('Da sao chep lien ket')
    } catch (err) {
      flash(err.message)
    }
  }

  // Dang lai video len trang ca nhan cua minh
  async function repost() {
    if (busy) return
    setBusy(true)
    try {
      await api.repostVideo(video.id)
      setReposted(true)
      setShowShare(false)
      flash('Da dang lai len trang ca nhan cua ban')
    } catch (err) {
      setShowShare(false)
      flash(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="reel" ref={wrapRef} id={`reel-${video.id}`}>
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.thumbnailUrl || undefined}
        loop
        muted={muted}
        playsInline
        onClick={() => (videoRef.current.paused ? videoRef.current.play() : videoRef.current.pause())}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(e) => setProgress(e.target.duration ? e.target.currentTime / e.target.duration : 0)}
      />
      {paused && <div className="reel-pause"><Icon name="play" size={56} filled /></div>}
      <div className="reel-progress"><div style={{ width: `${progress * 100}%` }} /></div>

      <div className="reel-info">
        <Link to={`/profile/${video.author?.username}`}><b>@{video.author?.username}</b></Link>
        <p>{video.caption}</p>
        <span className="small">{video.viewCount} luot xem</span>
      </div>

      <div className="reel-actions">
        <button className={liked ? 'active' : ''} onClick={toggleLike} aria-label="Thich"><Icon name="heart" size={26} filled={liked} /><small>{likes}</small></button>
        <button onClick={() => { setShowComments(!showComments); setShowShare(false) }} aria-label="Binh luan"><Icon name="comment" size={26} /><small>{comments}</small></button>
        <button className={saved ? 'active' : ''} onClick={toggleSave} aria-label={saved ? 'Bo luu' : 'Luu'}><Icon name="bookmark" size={26} filled={saved} /><small>{saved ? 'Da luu' : 'Luu'}</small></button>
        <button className={showShare ? 'active' : ''} onClick={() => { setShowShare(!showShare); setShowComments(false) }} aria-label="Chia se" aria-haspopup="menu" aria-expanded={showShare}><Icon name="share" size={26} /><small>{shares}</small></button>
        <button onClick={onToggleMute} aria-label={muted ? 'Bat tieng' : 'Tat tieng'}><Icon name={muted ? 'mute' : 'volume'} size={26} /></button>
      </div>

      {showShare && (
        <div className="share-menu" role="menu" ref={shareRef}>
          <button role="menuitem" onClick={copyLink}><Icon name="link" size={20} /> Sao chep lien ket</button>
          {!isMine && (
            <button role="menuitem" onClick={repost} disabled={busy || reposted}>
              <Icon name="repost" size={20} />
              <span>{reposted ? 'Da dang lai' : 'Dang lai'}<small>Hien tren trang ca nhan cua ban</small></span>
            </button>
          )}
        </div>
      )}
      {toast && <div className="reel-toast">{toast}</div>}

      {showComments && (
        <div className="reel-comments">
          <div className="rc-head">
            <b>Binh luan ({comments})</b>
            <button className="icon-btn" onClick={() => setShowComments(false)} aria-label="Dong"><Icon name="close" size={20} /></button>
          </div>
          <CommentBox type="video" id={video.id} onAdded={() => setComments((c) => c + 1)} onRemoved={(n) => setComments((c) => Math.max(0, c - n))} />
        </div>
      )}
    </section>
  )
}
