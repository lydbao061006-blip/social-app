import { useNavigate } from 'react-router-dom'
import Icon from '../../components/Icons'

export function Switch({ checked, onChange, disabled, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
      className="switch" onClick={(e) => { e.stopPropagation(); onChange(!checked) }} />
  )
}

/** Mot dong cai dat: dang link (>), toggle, hoac chi hien gia tri. */
export function Row({ icon, label, desc, value, to, onClick, toggle, danger }) {
  const navigate = useNavigate()
  const body = (
    <>
      {icon && <Icon name={icon} size={22} />}
      <span className="st-item-text">
        <b style={danger ? { color: 'var(--danger)' } : undefined}>{label}</b>
        {desc && <span>{desc}</span>}
      </span>
      {value != null && <span className="st-value">{value}</span>}
      {toggle ? <Switch {...toggle} label={label} /> : (to || onClick) && <Icon name="chevron" size={18} className="st-chevron" />}
    </>
  )
  if (toggle) {
    // Ca dong bam duoc de bat/tat, nhung chi cong tac moi la nut that (tranh long nut)
    return <div className="st-item" style={{ cursor: toggle.disabled ? 'default' : 'pointer' }}
      onClick={() => !toggle.disabled && toggle.onChange(!toggle.checked)}>{body}</div>
  }
  return <button type="button" className="st-item" onClick={onClick || (() => navigate(to))}>{body}</button>
}

export function Section({ title, children }) {
  return (
    <section className="st-section">
      {title && <h2 className="st-section-title">{title}</h2>}
      <div className="st-list">{children}</div>
    </section>
  )
}

export function SubPage({ title, children }) {
  const navigate = useNavigate()
  return (
    <main className="container st-page">
      <header className="st-header">
        <button className="icon-btn" onClick={() => navigate('/settings')} aria-label="Quay lại"><Icon name="back" size={24} /></button>
        <h1 className="st-title ellipsis">{title}</h1>
      </header>
      {children}
    </main>
  )
}

export const formatBytes = (b) => {
  if (b == null) return '—'
  if (b < 1024 * 1024) return `${Math.max(0, Math.round(b / 1024))} KB`
  if (b < 1024 ** 3) return `${(b / 1024 / 1024).toFixed(b < 100 * 1024 * 1024 ? 1 : 0)} MB`
  return `${(b / 1024 ** 3).toFixed(2)} GB`
}
