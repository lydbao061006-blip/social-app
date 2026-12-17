import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../services/api'
import PostCard from '../components/PostCard'
import VideoGrid, { compact } from '../components/VideoGrid'
import Icon from '../components/Icons'
import { useCall } from '../components/CallManager'

const fixUrl = (u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`)

export default function Profile({ user, onLogout }) {
  const [searchParams] = useSearchParams()
  const { username } = useParams()
  const navigate = useNavigate()
  const { startCall, busy } = useCall()

  const [profile, setProfile] = useState(null)
  const [tab, setTab] = useState('videos')
  const [lists, setLists] = useState({})            // lists[tab] = { items, page, last, loaded }
  const [loadingTab, setLoadingTab] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ displayName: '', bio: '', website: '' })
  const [avatar, setAvatar] = useState(null)
  const [error, setError] = useState('')
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [vFile, setVFile] = useState(null)
  const [vCaption, setVCaption] = useState('')
  const [vPrivate, setVPrivate] = useState(false)
  const [uploading, setUploading] = useState(false)
  const menuRef = useRef(null)

  const pageOf = (d) => ({ items: d.content, last: d.page.number + 1 >= d.page.totalPages })
  const fetchers = {
    videos: async (p) => pageOf(await api.userVideos(username, p)),
    private: async (p) => pageOf(await api.myPrivateVideos(p)),
    posts: async (p) => pageOf(await api.userPosts(username, p)),
    liked: async (p) => { const d = await (username === user.username ? api.likedItems(p) : api.likedOf(username, p)); return { items: d.items, last: !d.hasNext } },
    saved: async (p) => { const d = await api.savedItems(p); return { items: d.items, last: !d.hasNext } },
  }

  const loadTab = useCallback(async (t, reset) => {
    setLoadingTab(true)
    try {
      const page = reset ? 0 : lists[t]?.page || 0
      const r = await fetchers[t](page)
      setLists((prev) => ({
        ...prev,
        [t]: { items: reset || !prev[t] ? r.items : [...prev[t].items, ...r.items], page: page + 1, last: r.last, loaded: true },
      }))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingTab(false)
    }
    // eslint-disable-next-line
  }, [username, lists])

  const setItems = (t, fn) => setLists((prev) => (prev[t] ? { ...prev, [t]: { ...prev[t], items: fn(prev[t].items) } } : prev))
  const invalidate = (...ts) => setLists((prev) => { const n = { ...prev }; ts.forEach((t) => delete n[t]); return n })

  useEffect(() => {
    setError('')
    setTab(['saved', 'liked'].includes(searchParams.get('tab')) && username === user.username ? searchParams.get('tab') : 'videos')
    setLists({})
    setShowUpload(false)
    setEditing(false)
    setMenu(false)
    api.profile(username)
      .then((p) => { setProfile(p); setForm({ displayName: p.displayName || '', bio: p.bio || '', website: p.website || '' }) })
      .catch((e) => setError(e.message))
    // eslint-disable-next-line
  }, [username])

  useEffect(() => {
    if (!profile) return
    if (!lists[tab]?.loaded) loadTab(tab, true)
    // eslint-disable-next-line
  }, [tab, profile])

  // dong menu khi bam ra ngoai
  useEffect(() => {
    const h = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200) }

  async function toggleFollow() {
    if (profile.followedByMe) await api.unfollow(username)
    else await api.follow(username)
    setProfile(await api.profile(username))
  }

  async function shareProfile() {
    const url = `${location.origin}/profile/${profile.username}`
    setMenu(false)
    try {
      if (navigator.share) await navigator.share({ title: `@${profile.username}`, url })
      else { await navigator.clipboard.writeText(url); flash('Da sao chep link ho so') }
    } catch { /* nguoi dung huy chia se */ }
  }

  async function save(e) {
    e.preventDefault()
    try {
      const avatarUrl = avatar ? (await api.uploadImage(avatar)).url : null
      const p = await api.updateProfile({ ...form, avatarUrl })
      setProfile(p)
      localStorage.setItem('user', JSON.stringify({ ...user, displayName: p.displayName, avatarUrl: p.avatarUrl }))
      setEditing(false)
      setAvatar(null)
    } catch (err) {
      setError(err.message)
    }
  }

  async function removePost(id) {
    if (!confirm('Xoa bai viet nay?')) return
    await api.deletePost(id)
    setItems('posts', (items) => items.filter((p) => p.id !== id))
  }

  async function removeVideo(id) {
    if (!confirm('Xoa video nay?')) return
    await api.deleteVideo(id)
    setItems('videos', (items) => items.filter((v) => v.id !== id))
    setItems('private', (items) => items.filter((v) => v.id !== id))
  }

  async function uploadVideo(e) {
    e.preventDefault()
    if (!vFile) return
    setUploading(true)
    try {
      await api.uploadVideo(vFile, vCaption, vPrivate)
      flash('Da tai len! Video se hien sau vai giay.')
      setShowUpload(false)
      setVFile(null); setVCaption(''); setVPrivate(false)
      const t = vPrivate ? 'private' : 'videos'
      setTimeout(() => loadTab(t, true), 4000)
    } catch (err) {
      flash(err.message)
    } finally {
      setUploading(false)
    }
  }

  // Doi quyen rieng tu tu trong trinh phat: chuyen video giua tab Video <-> Rieng tu
  function onPrivacyChange(video, isPrivate) {
    const from = isPrivate ? 'videos' : 'private'
    setItems(from, (items) => items.filter((v) => v.id !== video.id))
    invalidate(isPrivate ? 'private' : 'videos')
    flash(isPrivate ? 'Da chuyen sang rieng tu' : 'Da cong khai video')
  }

  // Trong tab "da luu": bo luu thi go khoi danh sach
  const onSavedChange = (item, saved) => {
    if (tab === 'saved' && !saved) {
      setItems('saved', (items) => items.filter((it) => !(it.type === 'VIDEO' && it.video.id === item.id)))
    }
  }

  if (error && !profile) return <main className="container"><div className="error">{error}</div></main>
  if (!profile) {
    return (
      <main className="container profile-page" aria-busy="true" aria-label="Dang tai ho so">
        <div className="pf-info">
          <div className="skeleton sk-avatar" />
          <div className="skeleton sk-line" style={{ width: 140, margin: '12px 0 18px' }} />
          <div className="skeleton sk-line" style={{ width: 240 }} />
        </div>
        <div className="vgrid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton sk-tile" />)}</div>
      </main>
    )
  }

  const tabs = [
    { id: 'videos', label: 'Video', icon: 'grid' },
    ...(profile.me ? [{ id: 'private', label: 'Rieng tu', icon: 'lock' }] : []),
    { id: 'posts', label: 'Bai viet & dang lai', icon: 'repost' },
    ...(profile.me ? [{ id: 'liked', label: 'Da thich', icon: 'heart' }, { id: 'saved', label: 'Da luu', icon: 'bookmark' }]
      : profile.canView && profile.likesPublic ? [{ id: 'liked', label: 'Da thich', icon: 'heart' }] : []),
  ]
  const locked = !profile.canView
  const cur = lists[tab]
  const emptyText = {
    videos: 'Chua co video.', private: 'Chua co video rieng tu.', posts: 'Chua co bai viet.',
    liked: profile.me ? 'Ban chua thich noi dung nao.' : 'Chua co noi dung da thich.', saved: 'Ban chua luu noi dung nao.',
  }[tab]
  const isVideoTab = tab === 'videos' || tab === 'private'
  const mixed = tab === 'liked' || tab === 'saved'
  const mixedVideos = mixed ? (cur?.items || []).filter((i) => i.type === 'VIDEO').map((i) => i.video) : []
  const mixedPosts = mixed ? (cur?.items || []).filter((i) => i.type === 'POST').map((i) => i.post) : []

  return (
    <main className="container profile-page">
      {/* Thanh tieu de */}
      <header className="pf-header">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Quay lai"><Icon name="back" size={24} /></button>
        <b className="pf-title ellipsis">@{profile.username}</b>
        <div className="pf-menu" ref={menuRef}>
          <button className="icon-btn" onClick={() => setMenu(!menu)} aria-label="Menu"><Icon name="menu" size={24} /></button>
          {menu && (
            <div className="dropdown">
              {profile.me ? (
                <>
                  <button onClick={() => { setEditing(true); setMenu(false) }}><Icon name="edit" size={18} /> Sua ho so</button>
                  <button onClick={shareProfile}><Icon name="share" size={18} /> Chia se ho so</button>
                  <button onClick={() => navigate('/settings')}><Icon name="gear" size={18} /> Cai dat</button>
                  <button onClick={onLogout}><Icon name="logout" size={18} /> Dang xuat</button>
                </>
              ) : (
                <>
                  <button onClick={() => navigate('/chat', { state: { openWith: profile.username } })}><Icon name="chat" size={18} /> Nhan tin</button>
                  <button disabled={busy} onClick={() => { setMenu(false); startCall(profile.username, false) }}><Icon name="phone" size={18} /> Goi thoai</button>
                  <button disabled={busy} onClick={() => { setMenu(false); startCall(profile.username, true) }}><Icon name="video" size={18} /> Goi video</button>
                  <button onClick={shareProfile}><Icon name="share" size={18} /> Chia se ho so</button>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Thong tin & chi so */}
      <section className="pf-info">
        <img className="avatar pf-avatar" src={profile.avatarUrl || '/avatar.svg'} alt="" />
        <h2>{profile.displayName || profile.username}</h2>

        <div className="pf-stats">
          <div><b>{compact(profile.following)}</b><span>Dang follow</span></div>
          <div><b>{compact(profile.followers)}</b><span>Follower</span></div>
          <div><b>{compact(profile.likesReceived)}</b><span>Thich</span></div>
          <div title={`${profile.viewsReceived ?? 0} luot xem`}><b>{compact(profile.viewsReceived)}</b><span>Luot xem</span></div>
        </div>

        <div className="pf-actions">
          {profile.me ? (
            <button className="btn secondary" onClick={() => setEditing(!editing)}>Sua ho so</button>
          ) : (
            <>
              <button className={`btn ${profile.followedByMe ? 'secondary' : ''}`} onClick={toggleFollow}>{profile.followedByMe ? 'Dang follow' : 'Follow'}</button>
              <button className="btn secondary" onClick={() => navigate('/chat', { state: { openWith: profile.username } })}>Nhan tin</button>
            </>
          )}
          <button className="btn secondary" onClick={shareProfile}>Chia se ho so</button>
        </div>

        {profile.bio && <p className="pf-bio">{profile.bio}</p>}
        {profile.website && (
          <a className="pf-link" href={fixUrl(profile.website)} target="_blank" rel="noreferrer noopener">
            <Icon name="link" size={16} /> {profile.website.replace(/^https?:\/\//i, '')}
          </a>
        )}
      </section>

      {editing && (
        <form className="card" onSubmit={save}>
          <input placeholder="Ten hien thi" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
          <textarea placeholder="Gioi thieu ban than" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          <input placeholder="Link website (vd. example.com)" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          <input type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files[0])} />
          <div className="row">
            <button className="btn">Luu</button>
            <button type="button" className="btn secondary" onClick={() => setEditing(false)}>Huy</button>
          </div>
        </form>
      )}

      {locked && (
        <div className="pf-private">
          <Icon name="lock" size={40} />
          <h3 style={{ margin: '0 0 4px', color: 'var(--text)' }}>Tai khoan nay la rieng tu</h3>
          <p style={{ margin: 0 }}>Theo doi @{profile.username} de xem video va bai viet.</p>
        </div>
      )}

      {/* Thanh tab */}
      {!locked && <div className="tabs pf-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} aria-label={t.label} title={t.label}
            className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={22} filled={tab === t.id && (t.id === 'liked' || t.id === 'saved')} />
          </button>
        ))}
      </div>}

      {profile.me && isVideoTab && (
        <>
          <button className="btn upload-btn" onClick={() => setShowUpload(!showUpload)}><Icon name="plus" size={18} /> Dang video</button>
          {showUpload && (
            <form className="card" onSubmit={uploadVideo}>
              <input type="file" accept="video/*" onChange={(e) => setVFile(e.target.files[0])} required />
              <textarea className="caption-input" rows={3} maxLength={500} placeholder="Tieu de / mo ta video..." value={vCaption} onChange={(e) => setVCaption(e.target.value)} />
              <div className="char-count">{vCaption.length}/500</div>
              <label className="row check"><input type="checkbox" style={{ width: 'auto' }} checked={vPrivate} onChange={(e) => setVPrivate(e.target.checked)} /> <Icon name="lock" size={16} /> Chi minh toi xem (rieng tu)</label>
              <button className="btn" disabled={uploading}>{uploading ? 'Dang tai len...' : 'Tai len'}</button>
            </form>
          )}
        </>
      )}

      {error && <div className="error">{error}</div>}
      {toast && <div className="toast-fixed">{toast}</div>}

      {!locked && isVideoTab && cur && (
        <VideoGrid videos={cur.items} me={user} onDelete={removeVideo} onPrivacyChange={onPrivacyChange} />
      )}

      {!locked && tab === 'posts' && cur?.items.map((p) => (
        <PostCard key={p.id} post={p} me={user} onDelete={removePost}
          onReposted={(np) => profile.me && setItems('posts', (items) => [np, ...items])} />
      ))}

      {!locked && mixed && cur && (
        <>
          {mixedVideos.length > 0 && <VideoGrid videos={mixedVideos} me={user} onSaveChange={onSavedChange} />}
          {mixedPosts.map((p) => (
            <PostCard key={p.id} post={p} me={user}
              onSaveChange={(saved) => tab === 'saved' && !saved && setItems('saved', (items) => items.filter((it) => !(it.type === 'POST' && it.post.id === p.id)))} />
          ))}
        </>
      )}

      {!locked && cur && !cur.last && <button className="btn secondary load-more" disabled={loadingTab} onClick={() => loadTab(tab, false)}>Xem them</button>}
      {!locked && cur?.loaded && cur.items.length === 0 && <p className="muted center" style={{ padding: 30 }}>{emptyText}</p>}
    </main>
  )
}
