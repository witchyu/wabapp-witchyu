import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CalendarPlus, Clock, Instagram, MessageCircle, Moon, MoreHorizontal, Phone, Sparkles, Sun } from 'lucide-react'
import { SHOP } from '../data/shop'
import { bookingApi } from '../services/bookingApi'
import type { DaySlots } from '../types'
import { getServices } from '../data/services'
import BottomSheet from '../components/BottomSheet'
import { useTheme } from '../components/ThemeProvider'
import { useChatSocket } from '../hooks/useChatSocket'
import { addDays, dateShort, dayShort, toISO } from '../utils/format'

export default function Home() {
  const nav = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { unread, notificationUnread } = useChatSocket()
  const [contact, setContact] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [queue, setQueue] = useState<DaySlots | null>(null)
  const [queueError, setQueueError] = useState('')
  const [queueLoading, setQueueLoading] = useState(true)

  const todayISO = toISO(new Date())
  const [selectedDate, setSelectedDate] = useState(todayISO)
  const days = Array.from(
    { length: Math.min(7, Math.max(1, SHOP.bookingDays || 7)) },
    (_, i) => toISO(addDays(new Date(`${todayISO}T12:00:00`), i)),
  )
  useEffect(() => {
    let active = true
    setQueueLoading(true)
    setQueueError('')
    setQueue(null)
    bookingApi.slots(selectedDate, [], 'display')
      .then((data) => { if (active) setQueue(data) })
      .catch(() => { if (active) setQueueError('ไม่สามารถโหลดสถานะคิวได้') })
      .finally(() => { if (active) setQueueLoading(false) })
    return () => { active = false }
  }, [selectedDate])

  const open = SHOP.openNow
  const featured = getServices().filter((s) => s.active && s.recommended)

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      <header
        className="sticky top-0 z-50 grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-surface/95 px-5 pb-2 shadow-sm backdrop-blur-md sm:px-6 md:px-8 lg:px-10 xl:px-12"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + clamp(16px, 2vw, 28px))' }}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <img src="/icon.png" alt="Witchyu" className="h-9 w-9 shrink-0 rounded-xl object-cover sm:h-10 sm:w-10" />
          <span className="truncate font-display text-base font-semibold tracking-wide sm:text-xl">Witchyu</span>
        </div>

        <span className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-medium sm:gap-2 sm:px-3 sm:text-xs ${open ? 'bg-ok/15 text-ok' : 'bg-bad/15 text-bad'}`}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${open ? 'bg-ok' : 'bg-bad'}`} />
          {open ? 'ร้านเปิด' : 'ร้านปิด'}
        </span>

        <div className="flex items-center justify-self-end">
          <button
            type="button"
            onClick={() => nav('/chat')}
            aria-label="แชต"
            className="relative grid h-9 w-9 place-items-center rounded-full text-ink transition-colors hover:bg-raised sm:h-10 sm:w-10"
          >
            <MessageCircle size={20} />
            {unread > 0 && (
              <span className="absolute right-0 top-0 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-bad px-1 text-[10px] font-semibold text-white">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => nav('/notifications')}
            aria-label="การแจ้งเตือน"
            className="relative grid h-9 w-9 place-items-center rounded-full text-ink transition-colors hover:bg-raised sm:h-10 sm:w-10"
          >
            <Bell size={20} />
            {notificationUnread > 0 && (
              <span className="absolute right-0 top-0 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-bad px-1 text-[10px] font-semibold text-white">
                {notificationUnread > 99 ? '99+' : notificationUnread}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((current) => !current)}
              aria-label="เมนูเพิ่มเติม"
              aria-expanded={menuOpen}
              className="grid h-9 w-9 place-items-center rounded-full text-ink transition-colors hover:bg-raised sm:h-10 sm:w-10"
            >
              <MoreHorizontal size={22} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-48 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    toggleTheme()
                    setMenuOpen(false)
                  }}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors hover:bg-raised"
                >
                  {theme === 'dark' ? <Sun size={18} className="text-gold" /> : <Moon size={18} className="text-gold" />}
                  {theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    setContact(true)
                  }}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors hover:bg-raised"
                >
                  <MessageCircle size={18} className="text-gold" />
                  ติดต่อเรา
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-5 px-5 pt-4 sm:px-6 md:px-8 lg:gap-6 lg:px-10 xl:px-12 lg:pt-6">
      <section className="min-w-0 rounded-2xl border border-gold/30 bg-gradient-to-br from-raised via-surface to-night p-4 text-center sm:p-5 lg:p-6">
        <p className="text-xs text-mute">สถานะคิวประจำวัน</p>

        <div className="mt-3 grid grid-cols-[minmax(0,1.35fr)_1px_minmax(0,1fr)] items-stretch gap-2 sm:gap-4">
          <div className="min-w-0">
            <div className="no-scrollbar -mx-1 flex justify-start gap-1.5 overflow-x-auto px-1 pb-1 sm:justify-center sm:gap-2">
              {days.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ${
                    selectedDate === d ? 'bg-gold text-night' : 'bg-raised text-ink'
                  }`}
                >
                  <span className={`text-[10px] ${selectedDate === d ? 'text-night/70' : 'text-mute'}`}>
                    {d === todayISO ? 'วันนี้' : dayShort(d)}
                  </span>
                  <span className="mt-0.5 text-xs font-semibold">{dateShort(d)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="w-px bg-line" aria-hidden="true" />

          <div className="flex min-w-0 flex-col justify-center px-1 text-center sm:px-2">
            <p className="mb-1 text-[10px] text-mute sm:text-xs">เวลาทำการ</p>
            <p className="break-words text-xs leading-relaxed text-ink sm:text-sm">
              {SHOP.hoursLabel || 'ยังไม่ได้กำหนดเวลาทำการ'}
            </p>
          </div>
        </div>

        {queueLoading ? (
          <p className="py-3 text-xs text-mute">กำลังโหลดสถานะคิว...</p>
        ) : queueError ? (
          <p className="py-3 text-xs text-bad">{queueError}</p>
        ) : queue?.closed ? (
          <p className="mt-2 rounded-xl bg-bad/10 px-3 py-2 text-xs text-bad">
            {queue.reason || 'วันนี้ปิดให้บริการ'}
          </p>
        ) : queue?.slots.length ? (
          <div className="mt-3 grid grid-cols-6 gap-2 sm:gap-3">
            {queue.slots.map((slot) => (
              <div
                key={slot.time}
                className="flex min-w-0 flex-col items-center justify-center rounded-lg border border-line bg-surface px-0.5 py-2 text-center"
              >
                <span className="text-[10px] font-semibold sm:text-xs">{slot.time}</span>
                <span className={`mt-0.5 text-[10px] sm:text-[11px] ${
                  slot.status === 'available' ? 'text-ok' : 'text-mute'
                }`}>
                  {slot.status === 'available' ? 'ว่าง' : slot.status === 'full' ? 'เต็ม' : 'ปิด'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-3 text-xs text-mute">ไม่มีช่วงเวลาให้บริการวันนี้</p>
        )}
      </section>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
      <section className="overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-raised via-surface to-night p-5">
        <button onClick={() => nav('/booking')} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gold text-base font-semibold text-night active:scale-[.98]">
          <CalendarPlus size={20} />จองคิว
        </button>
      </section>

      <a
        href="https://www.instagram.com/witchyu_2006?xtok=MTY1dzFwYTZxcHg2Ng%3D%3D&utm_source=qr"
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-[60px] items-center justify-center gap-3 rounded-2xl border border-gold/40 bg-gold px-4 py-3 font-semibold text-white active:scale-[.98]"
      >
        <Instagram size={22} />
        ติดต่อ Witchyu ผ่าน Instagram
      </a>

      </div>
      </div>

      <section className="mt-7 px-5 sm:px-6 md:px-8 lg:px-10 xl:px-12">
        <h2 className="font-display text-lg font-semibold">บริการของเรา</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { icon: Sparkles, label: 'ดูดวงแบบคำถาม', sub: 'เริ่มต้น 29 บาท', to: '/services' },
            { icon: Phone, label: 'ดูดวงผ่านสาย', sub: 'เริ่มต้น 99 บาท', to: '/services' },
            { icon: MessageCircle, label: 'แชตกับหมอดู', sub: 'คุยต่อได้หลังจองคิว', to: '/chat' },
          ].map(({ icon: Icon, label, sub, to }) => (
            <button key={label} onClick={() => nav(to)} className="flex min-h-[64px] items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3 text-left active:bg-raised">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/10 text-gold"><Icon size={22} /></span>
              <span><span className="block font-medium">{label}</span><span className="text-sm text-mute">{sub}</span></span>
            </button>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mt-7 px-5 sm:px-6 md:px-8 lg:px-10 xl:px-12">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">บริการแนะนำ</h2>
            <button onClick={() => nav('/services')} className="h-10 text-sm text-gold">ดูทั้งหมด</button>
          </div>
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto">
            {featured.map((s) => (
              <button key={s.id} onClick={() => nav(`/booking?service=${s.id}`)} className="w-44 shrink-0 rounded-2xl border border-line bg-surface p-4 text-left active:bg-raised">
                <div className="font-semibold">{s.name}</div>
                <div className="mt-1 line-clamp-2 text-xs text-mute">{s.desc}</div>
                <div className="mt-3 font-display text-lg text-gold">{s.price} <span className="text-xs text-mute">บาท</span></div>
              </button>
            ))}
          </div>
        </section>
      )}

      <BottomSheet open={contact} title="ติดต่อเรา" onClose={() => setContact(false)}>
        <p className="text-sm text-mute">เวลาทำการ: {SHOP.hoursLabel}</p>
        <a
          href="https://www.instagram.com/witchyu_2006?xtok=MTY1dzFwYTZxcHg2Ng%3D%3D&utm_source=qr"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex h-12 items-center justify-center gap-2 rounded-2xl border border-gold/40 bg-gold font-semibold text-white"
        >
          <Instagram size={18} /> Instagram @witchyu_2006
        </a>
        <button onClick={() => { setContact(false); nav('/chat') }} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gold font-semibold text-night">
          <MessageCircle size={18} />ไปที่แชต
        </button>
      </BottomSheet>
    </div>
  )
}
