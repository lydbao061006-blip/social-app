import { clearSession } from './session'

const BASE = '/api'

export const getToken = () => localStorage.getItem('token')

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let payload
  if (form) {
    payload = form
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: payload })
  } catch {
    throw new Error('Khong ket noi duoc may chu')
  }

  // Token con han nhung user khong con trong DB (vd. da xoa data/) -> dang xuat de dang nhap lai
  if (res.status === 404 && text404(await res.clone().text()) === 'Nguoi dung khong ton tai' && token) {
    clearSession()
    window.location.href = '/login'
    throw new Error('Tai khoan khong con ton tai, hay dang nhap lai')
  }
  if (res.status === 401) {
    clearSession()
    window.location.href = '/login'
    throw new Error('Phien dang nhap het han')
  }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = null }
  if (!res.ok) {
    throw new Error(data?.message ||
      (res.status >= 500 ? 'May chu chua san sang (backend co the chua chay)' : `Loi ${res.status}`))
  }
  return data
}

function text404(t) {
  try { return JSON.parse(t)?.message } catch { return null }
}

const q = (obj) => new URLSearchParams(obj).toString()

export const api = {
  // auth
  register: (b) => request('/auth/register', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),

  // users
  me: () => request('/users/me'),
  profile: (username) => request(`/users/${username}`),
  updateProfile: (b) => request('/users/me', { method: 'PUT', body: b }),
  follow: (username) => request(`/users/${username}/follow`, { method: 'POST' }),
  unfollow: (username) => request(`/users/${username}/follow`, { method: 'DELETE' }),
  searchUsers: (term) => request(`/users/search?${q({ q: term })}`),

  // cai dat
  settings: () => request('/users/me/settings'),
  updateSettings: (b) => request('/users/me/settings', { method: 'PUT', body: b }),
  changePassword: (currentPassword, newPassword) =>
    request('/users/me/password', { method: 'POST', body: { currentPassword, newPassword } }),
  likedOf: (username, page = 0) => request(`/library/liked/user/${username}?${q({ page })}`),

  // media
  uploadImage: (file) => {
    const form = new FormData()
    form.append('file', file)
    return request('/media/upload', { method: 'POST', form })
  },

  // posts / feed
  createPost: (b) => request('/posts', { method: 'POST', body: b }),
  deletePost: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
  userPosts: (username, page = 0) => request(`/posts/user/${username}?${q({ page })}`),
  followingFeed: (page = 0) => request(`/feed/posts?${q({ page, size: 10 })}`),
  forYou: (page = 0) => request(`/feed/videos?${q({ page, size: 5 })}`),

  // videos
  uploadVideo: (file, caption, isPrivate = false) => {
    const form = new FormData()
    form.append('file', file)
    form.append('caption', caption || '')
    form.append('private', isPrivate ? 'true' : 'false')
    return request('/videos', { method: 'POST', form })
  },
  myPrivateVideos: (page = 0) => request(`/videos/private?${q({ page, size: 12 })}`),
  setVideoPrivacy: (id, isPrivate) => request(`/videos/${id}/privacy`, { method: 'PUT', body: { isPrivate } }),
  userVideos: (username, page = 0) => request(`/videos/user/${username}?${q({ page, size: 12 })}`),
  deleteVideo: (id) => request(`/videos/${id}`, { method: 'DELETE' }),
  viewVideo: (id) => request(`/videos/${id}/view`, { method: 'POST' }),
  video: (id) => request(`/videos/${id}`),
  repostVideo: (id, content) => request(`/videos/${id}/repost`, { method: 'POST', body: { content: content || '' } }),

  // interactions (type = post | video)
  like: (type, id) => request(`/interactions/${type}/${id}/like`, { method: 'POST' }),
  comments: (type, id, page = 0) => request(`/interactions/${type}/${id}/comments?${q({ page })}`),
  addComment: (type, id, content) =>
    request(`/interactions/${type}/${id}/comments`, { method: 'POST', body: { content } }),
  deleteComment: (id) => request(`/interactions/comments/${id}`, { method: 'DELETE' }),
  save: (type, id) => request(`/interactions/${type}/${id}/save`, { method: 'POST' }),
  repost: (id, content) => request(`/posts/${id}/repost`, { method: 'POST', body: { content: content || '' } }),
  likedItems: (page = 0) => request(`/library/liked?${q({ page })}`),
  savedItems: (page = 0) => request(`/library/saved?${q({ page })}`),
  share: (type, id) => request(`/interactions/${type}/${id}/share`, { method: 'POST' }),

  // chat
  conversations: () => request('/chat/conversations'),
  openChat: (username) => request(`/chat/conversations/with/${username}`, { method: 'POST' }),
  messages: (id, page = 0, size = 50) => request(`/chat/conversations/${id}/messages?${q({ page, size })}`),
  markRead: (id) => request(`/chat/conversations/${id}/read`, { method: 'POST' }),

  // notes (ghi chu 24h)
  notes: () => request('/notes'),
  createNote: (content) => request('/notes', { method: 'POST', body: { content } }),
  deleteMyNote: () => request('/notes/mine', { method: 'DELETE' }),

  // notifications
  notifications: () => request('/notifications'),
  unreadCount: () => request('/notifications/unread-count'),
  readAllNotifications: () => request('/notifications/read-all', { method: 'POST' }),
}
