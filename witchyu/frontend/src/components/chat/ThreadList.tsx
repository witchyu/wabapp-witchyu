import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ChatRole, ChatThread } from '../../types/chat'
import { dateShort } from '../../utils/format'
import { previewOf } from '../../utils/chat'

// รายการบทสนทนา (ใช้ร่วมกันทั้งฝั่งลูกค้าและแอดมิน)
export default function ThreadList({ threads, role, hrefOf, titleOf, avatarOf }: {
  threads: ChatThread[]
  role: ChatRole
  hrefOf: (t: ChatThread) => string
  titleOf: (t: ChatThread) => string
  avatarOf: (t: ChatThread) => ReactNode
}) {
  return (
    <ul className="grid gap-2">
      {threads.map((t) => (
        <li key={t.booking.id} className="min-w-0">
          <Link
            to={hrefOf(t)}
            className="group flex w-full min-w-0 min-h-[76px] items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-3 transition active:scale-[0.99] active:bg-raised"
          >
            <div className="shrink-0">
              {avatarOf(t)}
            </div>

            <div className="min-w-0 flex-1 overflow-hidden">
              {/* บรรทัดที่ 1: ชื่อผู้ใช้ + วันเวลา + Booking ID */}
              <div className="flex min-w-0 items-baseline gap-2">
                <span className={`min-w-0 flex-1 truncate font-medium ${t.unread > 0 ? 'text-ink' : ''}`}>
                  {titleOf(t)}
                </span>
                <span className="min-w-0 shrink text-[10px] text-mute truncate whitespace-nowrap">
                  {dateShort(t.booking.date)} {t.booking.time} · {t.booking.id}
                </span>
              </div>

              {/* บรรทัดที่ 2: ชื่อบริการ */}
              <div className="mt-0.5 truncate whitespace-nowrap text-xs text-mute">
                {t.booking.serviceName}
              </div>

              {/* บรรทัดที่ 3: ข้อความล่าสุด */}
              <div className={`mt-0.5 truncate whitespace-nowrap text-sm ${t.unread > 0 ? 'font-semibold text-ink' : 'text-mute'}`}>
                {t.lastMessage ? previewOf(t.lastMessage, role) : 'ยังไม่มีข้อความ — แตะเพื่อเริ่มคุย'}
              </div>
            </div>

            {t.unread > 0 && (
              <span
                className="grid h-6 min-w-[1.5rem] shrink-0 place-items-center rounded-full bg-gold px-1.5 text-xs font-bold text-night shadow-sm"
                aria-label={`ยังไม่อ่าน ${t.unread} ข้อความ`}
              >
                {t.unread > 99 ? '99+' : t.unread}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}
