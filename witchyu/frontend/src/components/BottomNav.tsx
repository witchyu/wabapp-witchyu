import { NavLink } from 'react-router-dom'
import {
  CalendarPlus,
  ClipboardList,
  Home,
  User,
} from 'lucide-react'

const LEFT_ITEMS = [
  { to: '/', label: 'หน้าแรก', icon: Home, end: true },
  { to: '/booking', label: 'จองคิว', icon: CalendarPlus },
]

const RIGHT_ITEMS = [
  { to: '/bookings', label: 'รายการจอง', icon: ClipboardList },
  { to: '/profile', label: 'โปรไฟล์', icon: User },
]

function NavItem({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string
  label: string
  icon: typeof Home
  end?: boolean
}) {
  return (
    <li className="min-w-0 flex-1">
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          `relative flex h-14 flex-col items-center justify-center gap-1 text-[10px] transition-colors sm:text-[11px] ${
            isActive
              ? 'text-gold'
              : 'text-mute hover:bg-raised hover:text-ink'
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span className="absolute top-0 h-0.5 w-7 bg-gold" />
            )}
            <Icon size={21} strokeWidth={isActive ? 2.4 : 1.8} />
            <span className={isActive ? 'font-semibold' : ''}>
              {label}
            </span>
          </>
        )}
      </NavLink>
    </li>
  )
}

export default function BottomNav({
  open,
  onToggle,
  showToggleInNav,
}: {
  open: boolean
  onToggle: () => void
  showToggleInNav: boolean
}) {

  return (
    <nav
      className={`fixed inset-x-0 bottom-0 z-40 w-full pb-[max(env(safe-area-inset-bottom),12px)] transition-all duration-500 ease-in-out ${
        open || showToggleInNav
          ? 'pointer-events-auto border-t border-line/80 bg-surface/95 shadow-[0_-8px_24px_rgba(0,0,0,0.16)] backdrop-blur-xl'
          : 'pointer-events-none border-transparent bg-transparent shadow-none backdrop-blur-none'
      }`}
      aria-label="เมนูหลัก"
    >
      <ul className="flex w-full items-center overflow-hidden">
        <li
          className={`min-w-0 flex-1 origin-right transition-all duration-500 ease-in-out ${
            open
              ? 'translate-x-0 scale-x-100 opacity-100'
              : 'pointer-events-none translate-x-[45%] scale-x-0 opacity-0'
          }`}
          aria-hidden={!open}
        >
          <ul className="flex w-full items-center">
            {LEFT_ITEMS.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </ul>
        </li>

        <li className="flex h-14 w-16 shrink-0 items-center justify-center">
          {(open || showToggleInNav) && (
            <button
              type="button"
              onClick={onToggle}
              aria-label={open ? 'พับเมนู' : 'ขยายเมนู'}
              aria-expanded={open}
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-gold/70 transition-all duration-300 hover:border-gold hover:scale-105 active:scale-95"
            >
              <span className="h-2 w-2 rounded-full bg-gold" />
            </button>
          )}
        </li>

        <li
          className={`min-w-0 flex-1 origin-left transition-all duration-500 ease-in-out ${
            open
              ? 'translate-x-0 scale-x-100 opacity-100'
              : 'pointer-events-none -translate-x-[45%] scale-x-0 opacity-0'
          }`}
          aria-hidden={!open}
        >
          <ul className="flex w-full items-center">
            {RIGHT_ITEMS.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </ul>
        </li>
      </ul>
    </nav>
  )
}
