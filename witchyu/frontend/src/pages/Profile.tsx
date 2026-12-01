import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, LogOut, Trash2 } from 'lucide-react'
import CustomerHeader from '../components/CustomerHeader'
import BottomSheet from '../components/BottomSheet'
import Modal from '../components/Modal'
import { useBooking } from '../hooks/useBooking'
import { useToast } from '../hooks/useToast'
import { RELATIONSHIPS } from '../data/shop'
import type { CustomerInfo } from '../types'
import { useAuth } from '../hooks/useAuth'
import { customerAvatarApi, type AvatarId } from '../services/customerAvatar'

const input = 'h-12 w-full rounded-xl border border-line bg-night px-4 text-ink focus:border-gold focus:outline-none'

export default function Profile() {
  const nav = useNavigate()
  const toast = useToast()
  const { profile, setProfile, hasSavedCustomer, clearSavedCustomer } = useBooking()
  const { user, ready, logout } = useAuth()
  const [avatarId, setAvatarId] = useState<AvatarId>('live')
  const [selectedAvatarId, setSelectedAvatarId] = useState<AvatarId>('live')
  const [avatarLoading, setAvatarLoading] = useState(true)
  const [avatarSaving, setAvatarSaving] = useState(false)
  const [askClear, setAskClear] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<CustomerInfo>(profile)

  useEffect(() => {
    if (!ready) return

    let active = true
    setAvatarLoading(true)

    customerAvatarApi.get()
      .then(({ avatarId: savedAvatarId }) => {
        if (!active) return
        setAvatarId(savedAvatarId)
        setSelectedAvatarId(savedAvatarId)
      })
      .catch(() => {
        if (active) toast('โหลดรูปโปรไฟล์ไม่สำเร็จ', 'error')
      })
      .finally(() => {
        if (active) setAvatarLoading(false)
      })

    return () => {
      active = false
    }
  }, [ready, user?.id])

  const handleLogout = () => {
    logout()
    toast('ออกจากระบบแล้ว ข้อมูลการจองและโปรไฟล์ในอุปกรณ์ยังอยู่', 'success')
    nav('/')
  }
  const save = async () => {
    const age = Number(form.age)
    if (!form.nickname.trim() || !form.fullName.trim()) return toast('กรุณากรอกชื่อเล่นและชื่อจริง', 'error')
    if (!form.age || age < 1 || age > 120) return toast('กรุณากรอกอายุให้ถูกต้อง', 'error')

    setAvatarSaving(true)
    try {
      const savedAvatar = await customerAvatarApi.save(selectedAvatarId)
      setAvatarId(savedAvatar.avatarId)
      setProfile(form)
      setEditing(false)
      toast('บันทึกข้อมูลแล้ว', 'success')
    } catch {
      toast('บันทึกรูปโปรไฟล์ไม่สำเร็จ กรุณาลองอีกครั้ง', 'error')
    } finally {
      setAvatarSaving(false)
    }
  }

  const menu: { icon: ReactNode; label: string; onClick: () => void; soon?: boolean; disabled?: boolean }[] = [
    ...(user
      ? [{ icon: <LogOut size={20} />, label: 'ออกจากระบบ', onClick: handleLogout }]
      : []),
  ]

  return (
    <div>
      <CustomerHeader title="โปรไฟล์" />
      <div className="flex flex-col items-center px-5 pt-6">
        <div className="h-28 w-28 overflow-hidden rounded-full border-2 border-gold/50 bg-raised shadow-[0_0_24px_rgba(168,85,247,0.16)]">
          <img
            src={avatarId === 'live' ? '/live.png' : '/brak.png'}
            alt="รูปโปรไฟล์"
            className="h-full w-full object-cover"
          />
        </div>

        <h2 className="mt-4 text-center font-display text-xl font-semibold text-ink">
          {profile.fullName || 'ยังไม่ได้ตั้งชื่อ'}
        </h2>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-mute">
          <span>{profile.nickname || 'ยังไม่มีชื่อเล่น'}</span>
          <span className="text-gold/60">|</span>
          <span>อายุ {profile.age || '-'}</span>
          <span className="text-gold/60">|</span>
          <span>{profile.relationship || 'ไม่ระบุสถานะ'}</span>
        </div>

        {!user && (
          <span className="mt-3 rounded-full border border-gold/25 bg-gold/10 px-4 py-1.5 text-xs font-medium text-gold-soft">
            ใช้งานแบบ Guest
          </span>
        )}

        <button
          onClick={() => { setForm(profile); setSelectedAvatarId(avatarId); setEditing(true) }}
          disabled={!ready || avatarLoading || avatarSaving}
          className="mt-6 flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-2xl border border-gold/40 bg-gold/10 font-semibold text-gold-soft transition hover:bg-gold/20 active:scale-[.98]"
        >
          แก้ไขโปรไฟล์
        </button>
      </div>

      {!user && (
        <div className="mx-4 mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={() => nav('/login')}
            className="flex h-14 items-center justify-center rounded-2xl border border-gold/50 bg-gold/10 text-sm font-semibold text-gold-soft transition hover:bg-gold/20 active:scale-[.98]"
          >
            เข้าสู่ระบบ
          </button>
          <button
            onClick={() => nav('/register')}
            className="flex h-14 items-center justify-center rounded-2xl border border-gold/50 bg-gold/10 text-sm font-semibold text-gold-soft transition hover:bg-gold/20 active:scale-[.98]"
          >
            สมัครสมาชิก
          </button>
        </div>
      )}

      <ul className="mx-4 mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {menu.map((m) => (
          <li key={m.label}>
            <button onClick={m.onClick} disabled={m.disabled} className="flex h-14 w-full items-center gap-3 px-4 text-left active:bg-raised disabled:cursor-not-allowed disabled:opacity-60">
              <span className="text-gold">{m.icon}</span>
              <span className="flex-1">{m.label}</span>
              {m.soon && <span className="rounded-full bg-raised px-2 py-0.5 text-[11px] text-mute">เร็ว ๆ นี้</span>}
              <ChevronRight size={18} className="text-mute" />
            </button>
          </li>
        ))}
      </ul>

      <p className="mt-8 mb-4 text-center text-xs text-mute">
        Witchyu เวอร์ชั่น 1.2.2.22
      </p>

      <Modal
        open={askClear}
        danger
        title="ล้างข้อมูลที่บันทึกไว้?"
        confirmLabel="ล้างข้อมูล"
        cancelLabel="ไม่ล้าง"
        onCancel={() => setAskClear(false)}
        onConfirm={() => { clearSavedCustomer(); setAskClear(false); toast('ล้างข้อมูลที่บันทึกไว้แล้ว', 'success') }}
      >
        ข้อมูลที่จำไว้ในอุปกรณ์นี้จะถูกลบ (การจองที่ทำไปแล้วไม่ได้รับผลกระทบ)
      </Modal>

      <BottomSheet open={editing} title="แก้ไขโปรไฟล์" onClose={() => setEditing(false)}>
        <div className="grid gap-3">
          <input className={input} placeholder="ชื่อเล่น" value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
          <input className={input} placeholder="ชื่อจริง" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <input className={input} placeholder="อายุ" inputMode="numeric" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
          <div className="flex flex-wrap gap-2">
            {RELATIONSHIPS.map((r) => (
              <button key={r} onClick={() => setForm({ ...form, relationship: r })} className={`h-11 rounded-full px-4 text-sm ${form.relationship === r ? 'bg-gold font-semibold text-night' : 'bg-raised text-mute'}`}>{r}</button>
            ))}
          </div>

          <div className="mt-2">
            <p className="mb-2 text-sm font-medium text-ink">เลือกรูปโปรไฟล์</p>
            <div className="grid grid-cols-2 gap-3">
              {([
                { id: 'live', label: 'รูปโปรไฟล์ 1', src: '/live.png' },
                { id: 'brak', label: 'รูปโปรไฟล์ 2', src: '/brak.png' },
              ] as const).map((avatar) => (
                <button
                  key={avatar.id}
                  type="button"
                  aria-pressed={selectedAvatarId === avatar.id}
                  onClick={() => setSelectedAvatarId(avatar.id)}
                  className={`overflow-hidden rounded-2xl border-2 bg-raised text-center transition ${
                    selectedAvatarId === avatar.id
                      ? 'border-gold ring-2 ring-gold/20'
                      : 'border-line'
                  }`}
                >
                  <img src={avatar.src} alt={avatar.label} className="aspect-square w-full object-cover" />
                  <span className="block px-2 py-2 text-xs font-medium text-ink">{avatar.label}</span>
                  {selectedAvatarId === avatar.id && (
                    <span className="block pb-2 text-[11px] font-semibold text-gold">เลือกแล้ว</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={save}
            disabled={avatarSaving}
            className="mt-2 h-14 rounded-2xl bg-gold font-semibold text-night disabled:cursor-not-allowed disabled:opacity-60"
          >
            {avatarSaving ? 'กำลังบันทึก...' : 'บันทึก'}
          </button>

          <button
            onClick={() => hasSavedCustomer ? setAskClear(true) : toast('ยังไม่มีข้อมูลที่บันทึกไว้ในอุปกรณ์นี้', 'info')}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-bad/30 bg-bad/5 text-sm font-medium text-bad"
          >
            <Trash2 size={17} />
            ล้างข้อมูลที่บันทึกไว้
          </button>
        </div>
      </BottomSheet>
    </div>
  )
}
