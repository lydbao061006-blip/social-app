import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import { getAccounts, forgetAccount } from '../../services/session'
import { THEMES, getTheme, setTheme } from '../../services/theme'
import Icon from '../../components/Icons'
import { Row, Section, SubPage, Switch } from './ui'

// Dia chi nhan bao cao su co - DOI thanh dia chi that cua ban
export const SUPPORT_EMAIL = 'support@example.com'

/* ---------- Thông tin tài khoản ---------- */
export function AccountInfo({ user, settings, onUserUpdate }) {
  const [name, setName] = useState('')
  const [msg, setMsg] = useState({ ok: '', err: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (settings) setName(settings.displayName || '') }, [settings])

  async function save(e) {
    e.preventDefault()
    setBusy(true); setMsg({ ok: '', err: '' })
    try {
      const p = await api.updateProfile({ displayName: name })
      onUserUpdate({ displayName: p.displayName })
      setMsg({ ok: 'Đã lưu thay đổi', err: '' })
    } catch (err) { setMsg({ ok: '', err: err.message }) } finally { setBusy(false) }
  }

  return (
    <SubPage title="Thông tin tài khoản">
      <form className="card st-form" onSubmit={save}>
        <label>Tên người dùng<input value={`@${user.username}`} readOnly /></label>
        <label>Email<input value={settings?.email || '...'} readOnly /></label>
        <label>Tên hiển thị<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /></label>
        <label>Ngày tham gia<input readOnly value={settings?.createdAt ? new Date(settings.createdAt).toLocaleDateString('vi-VN') : '...'} /></label>
        {msg.err && <div className="error">{msg.err}</div>}
        {msg.ok && <div className="st-ok">{msg.ok}</div>}
        <button className="btn" disabled={busy || !name.trim() || name === settings?.displayName}>{busy ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
      </form>
      <p className="st-note">Ảnh đại diện, tiểu sử và link website chỉnh trong <b>Sửa hồ sơ</b> ở trang cá nhân.</p>
    </SubPage>
  )
}

/* ---------- Bảo mật & Mật khẩu ---------- */
export function Security() {
  const [f, setF] = useState({ cur: '', next: '', again: '' })
  const [msg, setMsg] = useState({ ok: '', err: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setMsg({ ok: '', err: '' })
    if (f.next.length < 6) return setMsg({ ok: '', err: 'Mật khẩu mới cần ít nhất 6 ký tự' })
    if (f.next !== f.again) return setMsg({ ok: '', err: 'Mật khẩu nhập lại không khớp' })
    setBusy(true)
    try {
      await api.changePassword(f.cur, f.next)
      setF({ cur: '', next: '', again: '' })
      setMsg({ ok: 'Đã đổi mật khẩu', err: '' })
    } catch (err) { setMsg({ ok: '', err: err.message }) } finally { setBusy(false) }
  }

  return (
    <SubPage title="Bảo mật & Mật khẩu">
      <form className="card st-form" onSubmit={submit}>
        <b>Đổi mật khẩu</b>
        <label>Mật khẩu hiện tại<input type="password" autoComplete="current-password" value={f.cur} onChange={set('cur')} required /></label>
        <label>Mật khẩu mới (≥ 6 ký tự)<input type="password" autoComplete="new-password" value={f.next} onChange={set('next')} required /></label>
        <label>Nhập lại mật khẩu mới<input type="password" autoComplete="new-password" value={f.again} onChange={set('again')} required /></label>
        {msg.err && <div className="error">{msg.err}</div>}
        {msg.ok && <div className="st-ok">{msg.ok}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Đang đổi...' : 'Đổi mật khẩu'}</button>
      </form>
    </SubPage>
  )
}

/* ---------- Chuyển đổi tài khoản ---------- */
export function Accounts({ user, onSwitch, onAdd }) {
  const [list, setList] = useState(getAccounts)
  const remove = (u) => { if (confirm(`Xóa @${u} khỏi thiết bị này?`)) { forgetAccount(u); setList(getAccounts()) } }
  return (
    <SubPage title="Chuyển đổi tài khoản">
      <Section>
        {list.map((a) => (
          <div className="acc-row" key={a.username}>
            <img className="avatar" src={a.avatarUrl || '/avatar.svg'} alt="" />
            <div className="grow">
              <b className="ellipsis" style={{ display: 'block' }}>{a.displayName || a.username}
                {a.username === user.username && <span className="tag-active">Đang dùng</span>}</b>
              <span className="muted small">@{a.username}</span>
            </div>
            {a.username === user.username
              ? <Icon name="check" size={20} className="st-chevron" />
              : <>
                  <button className="btn small secondary" onClick={() => onSwitch(a)}>Chuyển</button>
                  <button className="icon-btn" onClick={() => remove(a.username)} aria-label={`Xóa @${a.username}`}><Icon name="close" size={18} /></button>
                </>}
          </div>
        ))}
        <Row icon="plus" label="Thêm tài khoản" onClick={onAdd} />
      </Section>
      <p className="st-note">Phiên đăng nhập được lưu trên thiết bị này để bạn chuyển nhanh mà không cần nhập lại mật khẩu. Hãy xóa tài khoản khỏi danh sách nếu dùng máy chung.</p>
    </SubPage>
  )
}

/* ---------- Thông báo đẩy ---------- */
export function Notifications({ settings, update }) {
  const t = (key, label, desc) => ({
    icon: null, label, desc,
    toggle: { checked: !!settings?.[key], disabled: !settings, onChange: (v) => update(key, v) },
  })
  const items = [
    t('notifyLike', 'Lượt thích', 'Khi ai đó thích video hoặc bài viết của bạn'),
    t('notifyComment', 'Bình luận', 'Khi ai đó bình luận nội dung của bạn'),
    t('notifyShare', 'Chia sẻ', 'Khi ai đó chia sẻ nội dung của bạn'),
    t('notifyFollow', 'Người theo dõi mới', 'Khi có người bắt đầu theo dõi bạn'),
  ]
  return (
    <SubPage title="Thông báo đẩy">
      <Section>{items.map((i) => <Row key={i.label} {...i} />)}</Section>
      <p className="st-note">Thông báo bị tắt sẽ không được tạo và không hiện trên chuông thông báo.</p>
    </SubPage>
  )
}

/* ---------- Giao diện ---------- */
export function Appearance() {
  const [theme, setT] = useState(getTheme())
  const opts = { system: ['Hệ thống', 'monitor', 's-system'], light: ['Sáng', 'sun', 's-light'], dark: ['Tối', 'moon', 's-dark'] }
  const pick = (t) => { setTheme(t); setT(t) }
  return (
    <SubPage title="Giao diện">
      <div className="theme-grid" role="radiogroup" aria-label="Giao diện">
        {THEMES.map((t) => (
          <button key={t} role="radio" aria-checked={theme === t} className={`theme-opt ${theme === t ? 'active' : ''}`} onClick={() => pick(t)}>
            <span className={`swatch ${opts[t][2]}`}><Icon name={opts[t][1]} size={24} /></span>
            <span>{opts[t][0]}</span>
          </button>
        ))}
      </div>
      <p className="st-note">“Hệ thống” sẽ tự chuyển Sáng/Tối theo cài đặt của thiết bị.</p>
    </SubPage>
  )
}

/* ---------- Trợ giúp & báo cáo sự cố ---------- */
const FAQ = [
  ['Làm sao để đăng video riêng tư?', 'Khi đăng video, tích “Chỉ mình tôi xem”. Với video đã đăng, mở video và đổi quyền riêng tư; video sẽ chuyển sang tab Riêng tư.'],
  ['Tài khoản riêng tư nghĩa là gì?', 'Chỉ những người bạn cho phép theo dõi mới xem được video và bài viết của bạn. Hồ sơ cơ bản vẫn hiển thị.'],
  ['Vì sao video của tôi chưa hiện?', 'Video cần vài giây để xử lý sau khi tải lên. Nếu quá lâu, thử tải lại trang hoặc dùng file MP4 nhỏ hơn.'],
  ['Cuộc gọi không có tiếng/hình?', 'Cần truy cập qua HTTPS hoặc localhost và cho phép trình duyệt dùng camera/micro.'],
]
export function Help({ user }) {
  const [text, setText] = useState('')
  const send = (e) => {
    e.preventDefault()
    const body = `${text}\n\n—\nTài khoản: @${user.username}\nTrình duyệt: ${navigator.userAgent}`
    location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Báo cáo sự cố')}&body=${encodeURIComponent(body)}`
  }
  return (
    <SubPage title="Trung tâm trợ giúp">
      <Section title="Câu hỏi thường gặp">
        {FAQ.map(([q, a]) => (
          <details className="faq" key={q}><summary>{q}<Icon name="down" size={18} /></summary><p>{a}</p></details>
        ))}
      </Section>
      <form className="card st-form" onSubmit={send}>
        <b>Báo cáo sự cố</b>
        <textarea rows={4} placeholder="Mô tả vấn đề bạn gặp phải..." value={text} onChange={(e) => setText(e.target.value)} required />
        <button className="btn">Gửi báo cáo qua email</button>
      </form>
    </SubPage>
  )
}

/* ---------- Điều khoản & chính sách ---------- */
export function Legal() {
  return (
    <SubPage title="Điều khoản & Chính sách">
      <div className="card legal">
        <p className="muted small">Bản mẫu — hãy thay bằng nội dung pháp lý chính thức của dịch vụ trước khi phát hành.</p>
        <h3>Điều khoản sử dụng</h3>
        <p>Bằng việc dùng ứng dụng, bạn đồng ý không đăng nội dung vi phạm pháp luật, xâm phạm bản quyền hoặc quấy rối người khác. Chúng tôi có thể gỡ nội dung và khóa tài khoản vi phạm.</p>
        <h3>Chính sách quyền riêng tư</h3>
        <ul>
          <li>Dữ liệu thu thập: thông tin tài khoản, nội dung bạn đăng, tương tác (thích, bình luận, theo dõi) và tin nhắn.</li>
          <li>Mục đích: vận hành dịch vụ, gợi ý nội dung và gửi thông báo theo cài đặt của bạn.</li>
          <li>Bạn kiểm soát ai xem nội dung của mình tại Cài đặt → Quyền riêng tư.</li>
          <li>Liên hệ để yêu cầu xóa dữ liệu qua mục Trung tâm trợ giúp.</li>
        </ul>
      </div>
    </SubPage>
  )
}
