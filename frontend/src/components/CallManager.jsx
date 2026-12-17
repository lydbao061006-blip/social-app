import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { on, sendCallSignal } from '../services/websocket'
import Icon from './Icons'

const CallContext = createContext({ startCall: () => {}, busy: false })
export const useCall = () => useContext(CallContext)

const RTC_CONFIG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] }
const RING_TIMEOUT_MS = 45000

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random())

function formatDuration(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0')
  const s = String(sec % 60).padStart(2, '0')
  return `${m}:${s}`
}

/** Phat tieng chuong don gian bang WebAudio (bo qua loi neu trinh duyet chan). */
function useRingtone(active) {
  useEffect(() => {
    if (!active) return
    let ctx, timer
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      const beep = () => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.frequency.value = 440
        gain.gain.setValueAtTime(0.0001, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.05)
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9)
        osc.connect(gain).connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 1)
      }
      beep()
      timer = setInterval(beep, 2200)
    } catch { /* khong sao */ }
    return () => { clearInterval(timer); ctx?.close().catch(() => {}) }
  }, [active])
}

export function CallProvider({ user, children }) {
  // call: null | { callId, peer, video, direction: 'out'|'in', status: 'ringing'|'connecting'|'active', notice? }
  const [call, setCall] = useState(null)
  const [remoteStream, setRemoteStream] = useState(null)
  const [localStream, setLocalStream] = useState(null)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const [seconds, setSeconds] = useState(0)

  const callRef = useRef(null)
  const pcRef = useRef(null)
  const localRef = useRef(null)
  const pendingIce = useRef([])
  const ringTimer = useRef(null)
  const noticeTimer = useRef(null)

  const update = (c) => { callRef.current = c; setCall(c) }

  const cleanup = useCallback((notice) => {
    clearTimeout(ringTimer.current)
    pcRef.current?.close()
    pcRef.current = null
    localRef.current?.getTracks().forEach((t) => t.stop())
    localRef.current = null
    pendingIce.current = []
    setLocalStream(null)
    setRemoteStream(null)
    setSeconds(0)
    setMicOn(true)
    setCamOn(true)
    const prev = callRef.current
    if (notice && prev) {
      update({ ...prev, status: 'ended', notice })
      clearTimeout(noticeTimer.current)
      noticeTimer.current = setTimeout(() => update(null), 2500)
    } else {
      update(null)
    }
  }, [])

  const signal = (type, extra = {}) => {
    const c = callRef.current
    if (!c) return
    sendCallSignal({ to: c.peer, callId: c.callId, video: c.video, type, ...extra })
  }

  async function getMedia(video) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Trinh duyet khong ho tro goi (can HTTPS hoac localhost)')
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { facingMode: 'user' } : false })
    } catch {
      throw new Error(video ? 'Khong truy cap duoc camera/micro' : 'Khong truy cap duoc micro')
    }
  }

  function createPeer() {
    const pc = new RTCPeerConnection(RTC_CONFIG)
    localRef.current?.getTracks().forEach((t) => pc.addTrack(t, localRef.current))
    pc.onicecandidate = (e) => e.candidate && signal('ice', { payload: e.candidate.toJSON() })
    pc.ontrack = (e) => setRemoteStream(e.streams[0])
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        clearTimeout(ringTimer.current)
        update({ ...callRef.current, status: 'active' })
      } else if (pc.connectionState === 'failed') {
        signal('end')
        cleanup('Mat ket noi')
      }
    }
    pcRef.current = pc
    return pc
  }

  async function flushIce() {
    const pc = pcRef.current
    if (!pc?.remoteDescription) return
    for (const c of pendingIce.current) await pc.addIceCandidate(c).catch(() => {})
    pendingIce.current = []
  }

  /** Bat dau cuoc goi toi `peer` (username). */
  const startCall = useCallback(async (peer, video = false) => {
    if (callRef.current) return
    try {
      const stream = await getMedia(video)
      localRef.current = stream
      setLocalStream(stream)
    } catch (e) {
      alert(e.message)
      return
    }
    update({ callId: newId(), peer, video, direction: 'out', status: 'ringing' })
    signal('invite')
    ringTimer.current = setTimeout(() => {
      signal('end')
      cleanup('Khong ai tra loi')
    }, RING_TIMEOUT_MS)
    // eslint-disable-next-line
  }, [])

  async function accept() {
    const c = callRef.current
    if (!c) return
    try {
      const stream = await getMedia(c.video)
      localRef.current = stream
      setLocalStream(stream)
    } catch (e) {
      signal('reject')
      cleanup(e.message)
      return
    }
    update({ ...c, status: 'connecting' })
    createPeer()
    signal('accept')
  }

  function reject() {
    signal('reject')
    cleanup()
  }

  function hangup() {
    signal('end')
    cleanup()
  }

  // ---- Nhan goi tin signaling tu may chu ----
  useEffect(() => {
    return on('call', async (s) => {
      const c = callRef.current

      if (s.type === 'invite') {
        if (c) {   // dang ban
          sendCallSignal({ to: s.from, callId: s.callId, type: 'busy' })
          return
        }
        update({ callId: s.callId, peer: s.from, video: s.video, direction: 'in', status: 'ringing' })
        return
      }

      // cac goi tin khac phai thuoc cuoc goi hien tai
      if (!c || (s.callId && s.callId !== c.callId)) return

      switch (s.type) {
        case 'offline': cleanup('Nguoi nhan khong online'); break
        case 'busy': cleanup('Nguoi nhan dang ban'); break
        case 'reject': cleanup('Cuoc goi bi tu choi'); break
        case 'end':
          cleanup(c.status === 'ringing' && c.direction === 'in' ? 'Cuoc goi nho' : 'Cuoc goi da ket thuc')
          break
        case 'accept': {   // nguoi goi: doi phuong da nhan -> tao offer
          clearTimeout(ringTimer.current)
          update({ ...c, status: 'connecting' })
          const pc = createPeer()
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          signal('offer', { payload: offer })
          break
        }
        case 'offer': {    // nguoi nhan: tra loi
          const pc = pcRef.current
          if (!pc) return
          await pc.setRemoteDescription(s.payload)
          await flushIce()
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)
          signal('answer', { payload: answer })
          break
        }
        case 'answer':
          await pcRef.current?.setRemoteDescription(s.payload)
          await flushIce()
          break
        case 'ice':
          if (pcRef.current?.remoteDescription) await pcRef.current.addIceCandidate(s.payload).catch(() => {})
          else pendingIce.current.push(s.payload)
          break
        default:
      }
    })
    // eslint-disable-next-line
  }, [])

  // dong ho cuoc goi
  useEffect(() => {
    if (call?.status !== 'active') return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [call?.status])

  // dong cuoc goi khi roi trang / dang xuat
  useEffect(() => () => {
    if (callRef.current) signal('end')
    cleanup()
    // eslint-disable-next-line
  }, [])

  useRingtone(call?.status === 'ringing' && call?.direction === 'in')

  function toggleMic() {
    const track = localRef.current?.getAudioTracks()[0]
    if (!track) return
    track.enabled = !track.enabled
    setMicOn(track.enabled)
  }
  function toggleCam() {
    const track = localRef.current?.getVideoTracks()[0]
    if (!track) return
    track.enabled = !track.enabled
    setCamOn(track.enabled)
  }

  return (
    <CallContext.Provider value={{ startCall, busy: !!call }}>
      {children}
      {call && (
        <CallOverlay
          call={call} me={user} seconds={seconds}
          localStream={localStream} remoteStream={remoteStream}
          micOn={micOn} camOn={camOn}
          onAccept={accept} onReject={reject} onHangup={hangup}
          onToggleMic={toggleMic} onToggleCam={toggleCam}
        />
      )}
    </CallContext.Provider>
  )
}

function StreamVideo({ stream, muted, className }) {
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.srcObject = stream || null }, [stream])
  return <video ref={ref} className={className} autoPlay playsInline muted={muted} />
}

function CallOverlay({ call, me, seconds, localStream, remoteStream, micOn, camOn, onAccept, onReject, onHangup, onToggleMic, onToggleCam }) {
  const incomingRinging = call.direction === 'in' && call.status === 'ringing'
  const showRemoteVideo = call.video && remoteStream && call.status === 'active'

  let statusText = ''
  if (call.status === 'ended') statusText = call.notice
  else if (call.status === 'active') statusText = formatDuration(seconds)
  else if (call.status === 'connecting') statusText = 'Dang ket noi...'
  else statusText = incomingRinging ? `Cuoc goi ${call.video ? 'video' : 'thoai'} den` : 'Dang do chuong...'

  return (
    <div className="call-overlay" role="dialog" aria-label="Cuoc goi">
      {showRemoteVideo && <StreamVideo stream={remoteStream} className="call-remote" />}
      {/* audio cho cuoc goi thoai (video da co am thanh rieng) */}
      {!call.video && remoteStream && <StreamVideo stream={remoteStream} className="call-audio" />}

      {!showRemoteVideo && (
        <div className="call-center">
          <div className="call-avatar"><Icon name="user" size={56} /></div>
          <h2>@{call.peer}</h2>
          <p className="muted">{statusText}</p>
        </div>
      )}
      {showRemoteVideo && <div className="call-topbar"><b>@{call.peer}</b> <span>{statusText}</span></div>}

      {call.video && localStream && call.status !== 'ended' && (
        <StreamVideo stream={localStream} muted className={`call-local ${camOn ? '' : 'off'}`} />
      )}

      <div className="call-controls">
        {incomingRinging ? (
          <>
            <button className="call-btn decline" onClick={onReject} aria-label="Tu choi"><Icon name="phoneOff" size={26} /></button>
            <button className="call-btn accept" onClick={onAccept} aria-label="Tra loi"><Icon name={call.video ? 'video' : 'phone'} size={26} /></button>
          </>
        ) : call.status === 'ended' ? null : (
          <>
            <button className={`call-btn ${micOn ? '' : 'off'}`} onClick={onToggleMic} aria-label="Micro"><Icon name={micOn ? 'mic' : 'micOff'} size={24} /></button>
            {call.video && (
              <button className={`call-btn ${camOn ? '' : 'off'}`} onClick={onToggleCam} aria-label="Camera"><Icon name={camOn ? 'video' : 'videoOff'} size={24} /></button>
            )}
            <button className="call-btn decline" onClick={onHangup} aria-label="Ket thuc"><Icon name="phoneOff" size={26} /></button>
          </>
        )}
      </div>
    </div>
  )
}
