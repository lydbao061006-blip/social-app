export const THEMES = ['system', 'light', 'dark']
export const getTheme = () => localStorage.getItem('theme') || 'system'

const resolve = (t) => (t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t)

export function applyTheme(t = getTheme()) {
  document.documentElement.setAttribute('data-theme', resolve(t))
}

export function setTheme(t) {
  localStorage.setItem('theme', t)
  applyTheme(t)
}

// Che do "He thong": tu doi khi he dieu hanh doi sang/toi
export function watchSystemTheme() {
  const mq = matchMedia('(prefers-color-scheme: light)')
  const h = () => { if (getTheme() === 'system') applyTheme('system') }
  mq.addEventListener('change', h)
  return () => mq.removeEventListener('change', h)
}
