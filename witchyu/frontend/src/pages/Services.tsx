import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ServiceCard from '../components/ServiceCard'
import { EmptyState } from '../components/states'
import { serviceCategoryId, serviceCategoryOptions } from '../data/services'
import { useServices } from '../hooks/useServices'
import { SearchX } from 'lucide-react'

export default function Services() {
  const nav = useNavigate()
  const { services } = useServices()
  const [group, setGroup] = useState('')
  const visibleGroups = useMemo(() => serviceCategoryOptions(services), [services])
  const activeGroup = visibleGroups.some((g) => g.id === group)
    ? group
    : visibleGroups[0]?.id ?? ''
  const list = useMemo(
    () => services.filter((s) => s.active && serviceCategoryId(s) === activeGroup),
    [services, activeGroup],
  )
  const hint = visibleGroups.find((g) => g.id === activeGroup)?.hint

  return (
    <div className="mx-auto w-full max-w-[1600px] pb-8">
      <section className="px-5 pt-5 lg:px-8 lg:pt-8">
        <h1 className="mt-2 font-display text-2xl font-semibold text-ink lg:text-3xl">เลือกบริการที่เหมาะกับคุณ</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-mute">เลือกหมวดหมู่เพื่อดูรายละเอียด ราคา และรูปแบบบริการก่อนเริ่มจองคิว</p>
      </section>
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto border-y border-line/70 bg-surface/50 px-5 py-3 lg:px-8">
        {visibleGroups.map((g) => (
          <button key={g.id} onClick={() => setGroup(g.id)} className={`h-11 shrink-0 rounded-xl border px-5 text-sm font-medium transition ${activeGroup === g.id ? 'border-gold/40 bg-gold/15 text-gold-soft shadow-sm' : 'border-line bg-raised/60 text-mute hover:border-gold/30 hover:text-ink'}`}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="px-5 pb-4 pt-3 lg:px-8">
        {hint && <p className="text-sm text-mute">{hint}</p>}
      </div>
      <div className="grid items-start gap-4 px-5 sm:grid-cols-2 xl:grid-cols-3 lg:px-8">
        {list.length === 0 && <EmptyState icon={<SearchX size={28} />} title="ยังไม่มีบริการในหมวดนี้" text="ลองเลือกหมวดอื่นดูนะ" />}
        {list.map((s) => (
          <ServiceCard key={s.id} svc={s} actionLabel="จองบริการนี้" onSelect={() => nav(`/booking?service=${s.id}`)} />
        ))}
      </div>
    </div>
  )
}
