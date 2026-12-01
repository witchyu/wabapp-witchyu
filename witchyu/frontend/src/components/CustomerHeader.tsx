import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Instagram, MessageCircle, Moon, MoreHorizontal, Sun } from 'lucide-react'
import { SHOP } from '../data/shop'
import BottomSheet from './BottomSheet'
import { useTheme } from './ThemeProvider'
import { useChatSocket } from '../hooks/useChatSocket'

interface Props {
  title: string
  children?: React.ReactNode
}

export default function CustomerHeader({ title, children }: Props) {
  const nav = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { unread, notificationUnread } = useChatSocket()
  const [contact, setContact] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      <header
        className="sticky top-0 z-50 border-b border-line/60 bg-surface/95 px-5 pb-2 shadow-sm backdrop-blur-md sm:px-6 md:px-8 lg:px-10 xl:px-12"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + clamp(16px, 2vw, 28px))' }}
      >
        <div className="flex min-h-10 items-center justify-between gap-2">
          <h1 className="min-w-0 truncate font-display text-lg font-semibold sm:text-xl">
            {title}
          </h1>

          <div className="flex shrink-0 items-center">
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
        </div>

        {children}
      </header>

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
    </>
  )
}
