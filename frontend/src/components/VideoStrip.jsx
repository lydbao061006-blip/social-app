import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import Icon from './Icons'

/** Dai video de xuat tren bang tin: bam vao de luot tiep trong trang Reels. */
export default function VideoStrip() {
  const navigate = useNavigate()
  const [videos, setVideos] = useState([])

  useEffect(() => {
    api.forYou(0).then((d) => setVideos(d.content)).catch(() => {})
  }, [])

  if (videos.length === 0) return null
  return (
    <section className="video-strip">
      <div className="row">
        <b className="row" style={{ gap: 6 }}><Icon name="reels" size={20} /> Video cho ban</b>
        <span className="spacer" />
        <button className="link-btn" onClick={() => navigate('/reels')}>Luot them</button>
      </div>
      <div className="strip-scroll">
        {videos.map((v) => (
          <button key={v.id} className="strip-item" onClick={() => navigate('/reels', { state: { startId: v.id } })}>
            {v.thumbnailUrl
              ? <img src={v.thumbnailUrl} alt="" />
              : <video src={`${v.videoUrl}#t=0.1`} preload="metadata" muted playsInline />}
            <span className="strip-play"><Icon name="play" size={18} filled /></span>
            <span className="strip-cap ellipsis">@{v.author?.username}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
