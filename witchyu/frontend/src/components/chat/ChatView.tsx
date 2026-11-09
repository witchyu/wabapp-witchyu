import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, Loader2, MessageCircle, Send, WifiOff, X } from 'lucide-react'
import type { ChatRole } from '../../types/chat'
import type { useConversation } from '../../hooks/useConversation'
import { dayKey, dayLabel, lastReadOwnId, timeLabel } from '../../utils/chat'
import { ErrorState } from '../states'
import { bookingApi } from '../../services/bookingApi'
import { adminApi } from '../../services/adminApi'

type Conv = ReturnType<typeof useConversation>
interface Props {
  role: ChatRole
  conv: Conv
  title: string
  subtitle?: string
  bookingMeta?: string
  avatar: ReactNode
  onBack: () => void
  onDeleteMessage?: (message: import('../../types/chat').ChatMessage) => void
}

// ความสูงที่มองเห็นจริง (ลดลงเมื่อแป้นพิมพ์ขึ้นบน iPhone/iPad) กันช่องพิมพ์ถูกแป้นพิมพ์บัง
interface VisibleViewport {
  height: number
  offsetTop: number
}

function useVisibleViewport(): VisibleViewport | null {
  const [viewport, setViewport] = useState<VisibleViewport | null>(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return null
    return {
      height: window.visualViewport.height,
      offsetTop: window.visualViewport.offsetTop,
    }
  })

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return

    const update = () => {
      setViewport({
        height: vv.height,
        offsetTop: vv.offsetTop,
      })
    }

    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    window.addEventListener('resize', update)

    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return viewport
}

function PaymentProofAttachment({
  bookingId,
  proofId,
  role,
}: {
  bookingId: string
  proofId: string
  role: ChatRole
}) {
  const [src, setSrc] = useState('')
  const [failed, setFailed] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  useEffect(() => {
    let active = true
    let objectUrl = ''

    const load = async () => {
      try {
        const blob = role === 'admin'
          ? await adminApi.paymentProofImage(bookingId, proofId)
          : await bookingApi.paymentProofImage(bookingId, proofId)

        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
      } catch {
        if (active) setFailed(true)
      }
    }

    void load()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [bookingId, proofId, role])

  if (failed) {
    return <p className="mt-2 text-xs text-bad">โหลดภาพสลิปไม่สำเร็จ</p>
  }

  return (
    <>
      <div className="mt-2 max-w-[240px] overflow-hidden rounded-xl border border-line bg-surface">
        {src
          ? <button type="button" onClick={() => setLightboxOpen(true)} className="block w-full cursor-zoom-in" aria-label="ขยายภาพสลิป"><img src={src} alt="สลิปหลักฐานการชำระเงิน" className="block h-auto w-full object-contain" /></button>
          : <div className="px-3 py-4 text-center text-xs text-mute">กำลังโหลดภาพสลิป…</div>}
      </div>
      {lightboxOpen && src && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ภาพสลิปหลักฐานการชำระเงิน"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute left-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-black shadow-lg"
            aria-label="ปิดภาพ"
          >
            <X size={24} />
          </button>
          <img
            src={src}
            alt="สลิปหลักฐานการชำระเงิน"
            className="max-h-[88vh] max-w-full rounded-2xl object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  )
}

export default function ChatView({ role, conv, title, subtitle, bookingMeta, avatar, onBack, onDeleteMessage }: Props) {
  const { messages, status, error, reload, hasMore, loadingOlder, loadOlder, canSend, cannotSendReason, send, retry, notifyTyping, peerTyping, sendError, clearSendError, connected, peerOnline } = conv
  const [text, setText] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const atBottom = useRef(true)
  const anchor = useRef<number | null>(null)
  const lastCount = useRef(0)
  const viewport = useVisibleViewport()
  const readId = lastReadOwnId(messages, role)

  const scrollBottom = () => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight }

  // เลื่อนลงล่างเมื่อ: โหลดครั้งแรก / มีข้อความใหม่ขณะอยู่ล่างสุด / เราส่งเอง — ส่วนโหลดข้อความเก่าให้คงตำแหน่งเดิม
  useLayoutEffect(() => {
    const el = listRef.current
    if (!el) return
    if (anchor.current !== null) {
      el.scrollTop += el.scrollHeight - anchor.current
      anchor.current = null
    } else {
      const last = messages[messages.length - 1]
      const grew = messages.length > lastCount.current
      if (lastCount.current === 0 || (grew && (atBottom.current || last?.local))) scrollBottom()
    }
    lastCount.current = messages.length
  }, [messages])

  useLayoutEffect(() => {
    if (viewport !== null && atBottom.current) scrollBottom()
  }, [viewport])

  const olderClick = async () => {
    if (listRef.current) anchor.current = listRef.current.scrollHeight
    await loadOlder()
  }

  const submit = () => {
    const v = text
    if (!v.trim()) return
    setText('')
    send(v)
    inputRef.current?.focus()
    if (inputRef.current) inputRef.current.style.height = 'auto'
  }

  const onInput = (v: string) => {
    setText(v)
    if (sendError) clearSendError()
    if (v) notifyTyping()
    const el = inputRef.current
    if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 120)}px` }
  }

  let prevDay = ''
  return (
    <div
      className="fixed inset-x-0 top-0 z-40 mx-auto flex max-w-2xl flex-col bg-night"
      style={{
        height: viewport ? `${viewport.height}px` : '100dvh',
        transform: viewport ? `translateY(${viewport.offsetTop}px)` : undefined,
      }}
    >
      <header className="flex items-center gap-2 border-b border-line bg-night px-2 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}>
        <button onClick={onBack} aria-label="ย้อนกลับ" className="grid h-11 w-11 place-items-center rounded-full active:bg-raised"><ChevronLeft size={24} /></button>
        {avatar}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="min-w-0 truncate font-display text-base font-semibold leading-tight">{title}</h1>
            {bookingMeta && <span className="min-w-0 truncate whitespace-nowrap text-[11px] text-mute">{bookingMeta}</span>}
          </div>
          <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs text-mute">
            <span className={`h-2 w-2 shrink-0 rounded-full ${peerOnline ? 'bg-ok' : 'bg-mute/50'}`} />
            <span className="shrink-0">{peerOnline ? 'ออนไลน์' : 'ออฟไลน์'}</span>
            {subtitle && <span className="min-w-0 truncate whitespace-nowrap text-ellipsis">· {subtitle}</span>}
          </div>
        </div>
      </header>

      {!connected && (
        <div role="status" className="flex items-center justify-center gap-2 bg-warn/15 px-3 py-1.5 text-xs text-warn">
          <WifiOff size={14} />กำลังเชื่อมต่อใหม่… ข้อความที่ส่งยังบันทึกได้ แต่ข้อความใหม่อาจมาช้า
        </div>
      )}

      <div
  ref={listRef}
  onScroll={(e) => {
    const el = e.currentTarget
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }}
  className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 scroll-smooth"
  aria-live="polite"
>
        {status === 'loading' && <div className="flex h-full items-center justify-center text-mute"><Loader2 className="animate-spin text-gold" size={28} /></div>}
        {status === 'error' && <ErrorState title="โหลดข้อความไม่สำเร็จ" text={error} onRetry={reload} />}
        {status === 'ready' && (
          <>
            {hasMore && (
              <div className="mb-3 text-center">
                <button onClick={olderClick} disabled={loadingOlder} className="h-10 rounded-full bg-surface px-4 text-sm text-mute disabled:opacity-60">{loadingOlder ? 'กำลังโหลด…' : 'โหลดข้อความเก่า'}</button>
              </div>
            )}
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center text-mute">
                <div className="mb-3 grid h-16 w-16 place-items-center rounded-full bg-raised text-gold"><MessageCircle size={28} /></div>
                <p className="font-display text-base font-semibold text-ink">ยังไม่มีข้อความ</p>
                <p className="mt-1 text-sm">{role === 'customer' ? 'ทักทายหมอดูได้เลย' : 'เริ่มคุยกับลูกค้าได้เลย'}</p>
              </div>
            )}
            {messages.map((m) => {
              const mine = m.senderRole === role
              const key = dayKey(m.createdAt)
              const sep = key !== prevDay ? dayLabel(m.createdAt) : null
              prevDay = key
              return (
                <div key={m.clientMsgId ?? m.id}>
                  {sep && <div className="my-3 text-center text-xs text-mute">{sep}</div>}
                  <div className={`mb-2 flex min-w-0 max-w-full ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`flex min-w-0 max-w-[min(82%,calc(100vw-2rem))] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div className={`max-w-full [overflow-wrap:anywhere] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed shadow-sm ${mine ? 'rounded-br-md bg-gold text-night' : 'rounded-bl-md bg-raised text-ink'} ${m.local ? 'opacity-70' : ''}`}>{m.body}</div>
                      {m.paymentProofId && !m.local && (
                        <PaymentProofAttachment
                          bookingId={m.bookingId}
                          proofId={m.paymentProofId}
                          role={role}
                        />
                      )}
                      {role === 'admin' && !m.local && onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(m)}
                          className="mt-0.5 px-1 text-[11px] text-bad underline"
                        >
                          ลบข้อความ
                        </button>
                      )}
                      <div className="mt-0.5 flex items-center gap-1.5 px-1 text-[11px] text-mute">
                        {m.local === 'sending' && <span>กำลังส่ง…</span>}
                        {m.local === 'failed' && <button onClick={() => retry(m)} className="text-bad underline">ส่งไม่สำเร็จ — แตะเพื่อส่งใหม่</button>}
                        {!m.local && <span>{timeLabel(m.createdAt)}</span>}
                        {mine && m.id === readId && <span>· อ่านแล้ว</span>}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
            {peerTyping && (
              <div className="mb-2 flex justify-start" aria-label="อีกฝ่ายกำลังพิมพ์">
                <div className="flex gap-1 rounded-2xl rounded-bl-md bg-raised px-4 py-3">
                  {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-mute" style={{ animationDelay: `${i * 150}ms` }} />)}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {sendError && <div role="alert" className="bg-bad/10 px-4 py-1.5 text-center text-xs text-bad">{sendError}</div>}

      <div className="border-t border-line bg-surface px-3 pt-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)' }}>
        {status === 'ready' && !canSend ? (
          <p className="py-3 text-center text-sm text-mute">{cannotSendReason || 'ส่งข้อความไม่ได้ในขณะนี้'}</p>
        ) : (
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={text}
              rows={1}
              enterKeyHint="send"
              aria-label="พิมพ์ข้อความ"
              placeholder="พิมพ์ข้อความ…"
              disabled={status !== 'ready'}
              onChange={(e) => onInput(e.target.value)}
              onKeyDown={(e) => {
                // คอมพิวเตอร์: Enter ส่ง / Shift+Enter ขึ้นบรรทัดใหม่ — มือถือ: Enter ขึ้นบรรทัดใหม่ ใช้ปุ่มส่ง
                if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); submit() }
              }}
              className="max-h-[120px] min-h-[48px] flex-1 resize-none rounded-2xl border border-line bg-night px-4 py-3 text-[15px] leading-6 text-ink placeholder:text-mute/60 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold/40 disabled:opacity-60"
            />
            <button
              onClick={submit}
              disabled={!text.trim() || status !== 'ready'}
              aria-label="ส่งข้อความ"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold text-night shadow-sm transition active:scale-95 disabled:opacity-40"
            >
              <Send size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
