import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { getTheme } from '../services/theme'
import Icon from '../components/Icons'
import { Row, Section, formatBytes } from './settings/ui'
import { AccountInfo, Security, Accounts, Notifications, Appearance, Help, Legal } from './settings/sections'

const THEME_LABEL = { system: 'Hệ thống', light: 'Sáng', dark: 'Tối' }

/** Dung luong bo nho dem (Cache Storage) uoc luong, va ham xoa. */
function useCache() {
  const [size, setSize] = useState(null)
  const measure = useCallback(async () => {
    try {
      const est = await navigator.storage.estimate()
      setSize(est.usageDetails?.caches ?? est.usage ?? 0)
    } catch { setSize(null) }
  }, [])
  useEffect(() => { measure() }, [measure])
  const clear = async () => {
    if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)))
    await measure()
  }
  return { size, clear }
}

export default function Settings({ user, onUserUpdate, onLogout, onSwitchAccount, onAddAccount }) {
  const navigate = useNavigate()
  const [settings, setSettings] = useState(null)
  const [toast, setToast] = useState('')
  const [loadErr, setLoadErr] = useState('')
  const [query, setQuery] = useState('')
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [confirmCache, setConfirmCache] = useState(false)
  const cache = useCache()

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2200) }

  const load = useCallback(() => {
    setLoadErr('')
    api.settings().then(setSettings).catch((e) => setLoadErr(e.message))
  }, [])
  useEffect(() => { load() }, [load])

  // Cap nhat tuc thi (optimistic), loi thi hoan tac
  const update = useCallback(async (key, value) => {
    const prev = settings?.[key]
    setSettings((s) => ({ ...s, [key]: value }))
    try { setSettings(await api.updateSettings({ [key]: value })) }
    catch (e) { setSettings((s) => ({ ...s, [key]: prev })); flash(e.message) }
  }, [settings])

  const tgl = (key) => ({ checked: !!settings?.[key], disabled: !settings, onChange: (v) => update(key, v) })

  const sections = [
    { title: 'Tài khoản', items: [
      { icon: 'user', label: 'Thông tin tài khoản', to: '/settings/account', kw: 'ten email ho so username' },
      { icon: 'shield', label: 'Bảo mật & Mật khẩu', to: '/settings/security', kw: 'doi mat khau password' },
      { icon: 'switch', label: 'Chuyển đổi tài khoản / Thêm tài khoản', to: '/settings/accounts', kw: 'dang nhap nhieu tai khoan' },
    ] },
    { title: 'Quyền riêng tư & nội dung video', items: [
      { icon: 'lock', label: 'Tài khoản riêng tư', desc: 'Chỉ người theo dõi mới xem được video và bài viết của bạn', toggle: tgl('privateAccount'), kw: 'rieng tu private' },
      { icon: 'heart', label: 'Cho phép người khác xem video đã tim', toggle: tgl('showLiked'), kw: 'thich like tim' },
      { icon: 'repost', label: 'Cho phép đăng lại video của bạn', desc: 'Người khác có thể đăng lại bài viết của bạn lên trang của họ', toggle: tgl('allowRepost'), kw: 'repost dang lai chia se' },
      { icon: 'bookmark', label: 'Quản lý bộ sưu tập video đã lưu', onClick: () => navigate(`/profile/${user.username}?tab=saved`), kw: 'luu saved' },
    ] },
    { title: 'Hiển thị & dữ liệu', items: [
      { icon: 'bell', label: 'Thông báo đẩy', to: '/settings/notifications', kw: 'thong bao notification' },
      { icon: getTheme() === 'dark' ? 'moon' : getTheme() === 'light' ? 'sun' : 'monitor', label: 'Giao diện (Sáng / Tối / Hệ thống)', value: THEME_LABEL[getTheme()], to: '/settings/appearance', kw: 'theme dark light sang toi' },
      { icon: 'broom', label: 'Xóa bộ nhớ đệm (Cache)', value: formatBytes(cache.size), onClick: () => setConfirmCache(true), kw: 'cache bo nho dung luong' },
    ] },
    { title: 'Hỗ trợ & pháp lý', items: [
      { icon: 'help', label: 'Trung tâm trợ giúp & Báo cáo sự cố', to: '/settings/help', kw: 'help bao cao loi' },
      { icon: 'doc', label: 'Điều khoản & Chính sách quyền riêng tư', to: '/settings/legal', kw: 'terms privacy phap ly' },
    ] },
  ]

  // Tim kiem: bo dau + khong phan biet hoa thuong, khop ca nhan & tu khoa
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
  const shown = useMemo(() => {
    const n = norm(query.trim())
    if (!n) return sections
    return sections
      .map((s) => ({ ...s, items: s.items.filter((i) => norm(`${i.label} ${i.desc || ''} ${i.kw || ''}`).includes(n)) }))
      .filter((s) => s.items.length)
    // eslint-disable-next-line
  }, [query, settings, cache.size])

  async function doClearCache() {
    setConfirmCache(false)
    try { await cache.clear(); flash('Đã xóa bộ nhớ đệm') } catch { flash('Không xóa được bộ nhớ đệm') }
  }

  const Hub = (
    <main className="container st-page">
      <header className="st-header">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Quay lại"><Icon name="back" size={24} /></button>
        <h1 className="st-title ellipsis">Cài đặt & Quyền riêng tư</h1>
      </header>

      <div className="st-search">
        <Icon name="search" size={18} />
        <input type="search" placeholder="Tìm kiếm cài đặt..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Tìm kiếm cài đặt" />
        {query && <button className="icon-btn" onClick={() => setQuery('')} aria-label="Xóa tìm kiếm"><Icon name="close" size={16} /></button>}
      </div>

      {loadErr && (
        <div className="card row" style={{ borderColor: 'var(--danger)' }}>
          <span className="error" style={{ flex: 1, margin: 0 }}>Không tải được cài đặt: {loadErr}. Hãy khởi động lại backend (để chạy migration V5) rồi thử lại.</span>
          <button className="btn small" onClick={load}>Thử lại</button>
        </div>
      )}
      {shown.length === 0 && <p className="muted st-empty">Không tìm thấy cài đặt nào cho “{query}”.</p>}
      {shown.map((s) => (
        <Section key={s.title} title={s.title}>{s.items.map((i) => <Row key={i.label} {...i} />)}</Section>
      ))}

      {!query && <button className="st-logout" onClick={() => setConfirmLogout(true)}>Đăng xuất khỏi tài khoản</button>}
      {!query && <p className="muted small st-version">Đăng nhập với @{user.username}</p>}

      {confirmLogout && (
        <div className="modal-backdrop" onClick={() => setConfirmLogout(false)}>
          <div className="card modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Đăng xuất?</h3>
            <p className="muted">Bạn sẽ cần đăng nhập lại để dùng @{user.username}.</p>
            <div className="modal-actions">
              <button className="btn secondary" onClick={() => setConfirmLogout(false)}>Hủy</button>
              <button className="btn danger" onClick={onLogout}>Đăng xuất</button>
            </div>
          </div>
        </div>
      )}
      {confirmCache && (
        <div className="modal-backdrop" onClick={() => setConfirmCache(false)}>
          <div className="card modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Xóa bộ nhớ đệm?</h3>
            <p className="muted">Dữ liệu tạm ({formatBytes(cache.size)}) sẽ bị xóa. Bạn vẫn giữ đăng nhập và mọi nội dung của mình.</p>
            <div className="modal-actions">
              <button className="btn secondary" onClick={() => setConfirmCache(false)}>Hủy</button>
              <button className="btn" onClick={doClearCache}>Xóa</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )

  return (
    <>
      <Routes>
        <Route index element={Hub} />
        <Route path="account" element={<AccountInfo user={user} settings={settings} onUserUpdate={onUserUpdate} />} />
        <Route path="security" element={<Security />} />
        <Route path="accounts" element={<Accounts user={user} onSwitch={onSwitchAccount} onAdd={onAddAccount} />} />
        <Route path="notifications" element={<Notifications settings={settings} update={update} />} />
        <Route path="appearance" element={<Appearance />} />
        <Route path="help" element={<Help user={user} />} />
        <Route path="legal" element={<Legal />} />
        <Route path="*" element={<Navigate to="/settings" replace />} />
      </Routes>
      {toast && <div className="toast-fixed">{toast}</div>}
    </>
  )
}
