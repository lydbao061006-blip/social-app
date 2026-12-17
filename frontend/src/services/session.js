// Quan ly phien dang nhap + danh sach tai khoan da luu tren thiet bi (de chuyen doi nhanh).
const ACC = 'accounts'

export const getAccounts = () => {
  try { return JSON.parse(localStorage.getItem(ACC) || '[]') } catch { return [] }
}
const saveAccounts = (list) => localStorage.setItem(ACC, JSON.stringify(list))

export const currentUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
}

/** Luu/cap nhat tai khoan (kem token) vao danh sach, dua len dau. */
export function rememberAccount(user, token) {
  const rest = getAccounts().filter((a) => a.username !== user.username)
  saveAccounts([{ username: user.username, displayName: user.displayName, avatarUrl: user.avatarUrl, token }, ...rest])
}

export function forgetAccount(username) {
  saveAccounts(getAccounts().filter((a) => a.username !== username))
}

/** Dat tai khoan dang dung (khong dong cac tai khoan khac). */
export function activate(account) {
  localStorage.setItem('token', account.token)
  localStorage.setItem('user', JSON.stringify({
    username: account.username, displayName: account.displayName, avatarUrl: account.avatarUrl,
  }))
}

/** Xoa phien hien tai + bo tai khoan do khoi danh sach; giu giao dien & cac tai khoan khac. */
export function clearSession() {
  const u = currentUser()
  if (u) forgetAccount(u.username)
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

/** Roi phien hien tai nhung GIU tai khoan trong danh sach (de them / chuyen tai khoan). */
export function leaveSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}
