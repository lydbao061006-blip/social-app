import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

let client = null
const listeners = {}   // event -> Set<fn>

const emit = (event, data) => listeners[event]?.forEach((fn) => fn(data))

/** Dang ky lang nghe su kien: 'message' | 'typing' | 'notification' | 'presence' | 'call' | 'connected'. Tra ve ham huy. */
export function on(event, fn) {
  (listeners[event] ||= new Set()).add(fn)
  return () => listeners[event].delete(fn)
}

/** Ket noi STOMP mot lan cho ca ung dung (goi sau khi dang nhap). */
export function connect(token) {
  disconnect()
  client = new Client({
    webSocketFactory: () => new SockJS('/ws'),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    onConnect: () => {
      client.subscribe('/user/queue/messages', (f) => emit('message', JSON.parse(f.body)))
      client.subscribe('/user/queue/typing', (f) => emit('typing', JSON.parse(f.body)))
      client.subscribe('/user/queue/notifications', (f) => emit('notification', JSON.parse(f.body)))
      client.subscribe('/user/queue/call', (f) => emit('call', JSON.parse(f.body)))
      client.subscribe('/topic/presence', (f) => emit('presence', JSON.parse(f.body)))
      emit('connected')
    },
  })
  client.activate()
}

export function disconnect() {
  if (client) {
    client.deactivate()
    client = null
  }
}

export function sendMessage(receiverUsername, content) {
  if (!client?.connected) return false
  client.publish({
    destination: '/app/chat.send',
    body: JSON.stringify({ receiverUsername, content, type: 'TEXT' }),
  })
  return true
}

export function sendTyping(receiverUsername) {
  if (!client?.connected) return
  client.publish({
    destination: '/app/chat.typing',
    body: JSON.stringify({ receiverUsername }),
  })
}

/** Gui goi tin signaling cuoc goi: { to, type, callId, video, payload } */
export function sendCallSignal(signal) {
  if (!client?.connected) return false
  client.publish({ destination: '/app/call.signal', body: JSON.stringify(signal) })
  return true
}
