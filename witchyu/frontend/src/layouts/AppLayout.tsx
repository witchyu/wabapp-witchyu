import { useState } from 'react'
import { useLocation, Outlet } from 'react-router-dom'
import BottomNav from '../components/BottomNav'

const HIDE_NAV = [/^\/payment\//, /^\/success\//, /^\/chat\/.+/]

export default function AppLayout() {
  const { pathname } = useLocation()
  const showNav = !HIDE_NAV.some((r) => r.test(pathname))
  const [navOpen, setNavOpen] = useState(true)

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-night text-ink">
      <main className={`mx-auto w-full ${showNav ? 'max-w-[1700px] pb-24' : 'pb-6'}`}>
        <Outlet context={{ navOpen, setNavOpen }} />
      </main>

      {showNav && <BottomNav open={navOpen} onToggle={() => setNavOpen((value) => !value)} showToggleInNav={pathname !== '/booking'} />}
    </div>
  )
}
