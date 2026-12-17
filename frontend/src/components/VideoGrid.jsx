import { useState } from 'react'
import Icon from './Icons'
import VideoCard from './VideoCard'

export function compact(n) {
  n = Number(n) || 0
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`
  return String(n)
}

/** Luoi video 3 cot, ti le 9:16, hien luot xem (icon con mat). Bam vao de mo trinh phat. */
export default function VideoGrid({ videos, me, onDelete, onSaveChange, onPrivacyChange }) {
  const [open, setOpen] = useState(null)

  return (
    <>
      <div className="vgrid">
        {videos.map((v) => (
          <button key={v.id} className="vtile" onClick={() => setOpen(v)} aria-label="Mo video">
            {v.thumbnailUrl
              ? <img src={v.thumbnailUrl} alt="" loading="lazy" />
              : <video src={`${v.videoUrl}#t=0.1`} preload="metadata" muted playsInline />}
            {v.isPrivate && <span className="vtile-lock"><Icon name="lock" size={14} /></span>}
            <span className="vtile-views" title="Luot xem" aria-label={`${v.viewCount} luot xem`}><Icon name="eye" size={14} /> {compact(v.viewCount)}</span>
          </button>
        ))}
      </div>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(null)}>
          <div className="video-modal" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn video-modal-close" onClick={() => setOpen(null)} aria-label="Dong"><Icon name="close" size={22} /></button>
            <VideoCard
              video={open} me={me}
              onDelete={onDelete && ((id) => { onDelete(id); setOpen(null) })}
              onSaveChange={(s) => onSaveChange?.(open, s)}
              onPrivacyChange={(p) => { onPrivacyChange?.(open, p); setOpen(null) }}
            />
          </div>
        </div>
      )}
    </>
  )
}
