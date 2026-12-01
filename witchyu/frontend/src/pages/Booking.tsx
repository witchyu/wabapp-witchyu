import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, useOutletContext } from 'react-router-dom'
import { CalendarX, ChevronLeft, ChevronRight, ListChecks, Loader2, X } from 'lucide-react'
import StepInfo from '../components/booking/StepInfo'
import StepService from '../components/booking/StepService'
import StepDateTime from '../components/booking/StepDateTime'
import StepNote from '../components/booking/StepNote'
import StepSummary from '../components/booking/StepSummary'
import { EmptyState } from '../components/states'
import PageHeader from '../components/PageHeader'
import { useBooking } from '../hooks/useBooking'
import { useToast } from '../hooks/useToast'
import { getService, selectionTotal } from '../data/services'
import { validateCustomer, validateSelection } from '../utils/bookingRules'
import { SHOP } from '../data/shop'

const TITLES = ['ข้อมูลผู้จอง', 'เลือกบริการ', 'วันและเวลา', 'หมายเหตุ', 'สรุปการจอง']

export default function Booking() {
  const nav = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const { navOpen, setNavOpen } = useOutletContext<{
    navOpen: boolean
    setNavOpen: (open: boolean) => void
  }>()
  const { draft, patchDraft, setMulti, resetDraft, createBooking, setProfile } = useBooking()
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  // มาจากหน้า Services/Home พร้อมบริการที่เลือกไว้แล้ว
  useEffect(() => {
    const id = params.get('service')
    if (id && getService(id)) patchDraft({ serviceIds: [id], multi: false, time: '' })
  }, [params, patchDraft])

  if (!SHOP.isOpen) {
    return (
      <div>
        <PageHeader title="จองคิว" back="/" />
        <EmptyState icon={<CalendarX size={28} />} title="ขณะนี้ร้านปิดรับจองคิว" text="กลับมาดูอีกครั้งตอนร้านเปิดนะ" />
      </div>
    )
  }

  const validate = (): string | null => {
    if (step === 0) return validateCustomer(draft.customer)
    if (step === 1) return validateSelection(draft)
    if (step === 2) return draft.time ? null : 'กรุณาเลือกเวลา'
    return null
  }

  const next = () => {
    const err = validate()
    if (err) return toast(err, 'error')
    // ผ่านขั้นข้อมูลผู้จองแล้วและติ๊ก "จำข้อมูลของฉัน" → จำไว้ในอุปกรณ์นี้ทันที (ไม่ต้องรอจองสำเร็จ)
    if (step === 0 && draft.remember) {
      setProfile({ ...draft.customer, nickname: draft.customer.nickname.trim(), fullName: draft.customer.fullName.trim() })
    }
    setStep((s) => s + 1)
  }

  const back = () => (step === 0 ? nav(-1) : setStep((s) => s - 1))

  // เซิร์ฟเวอร์ตรวจซ้ำทั้งหมด (ข้อมูล บริการ ราคา รอบว่าง) ก่อนสร้างการจองจริง
  const confirm = async () => {
    if (submitting) return
    setSubmitting(true)
    const result = await createBooking()
    setSubmitting(false)
    if (!result.ok) {
      toast(result.error, 'error')
      setStep(result.step)
      return
    }
    resetDraft()
    nav(`/payment/${result.booking.id}`, { replace: true })
  }

  const last = step === TITLES.length - 1

  return (
    <div className="min-h-screen pb-40 lg:pb-28">
      <header className="sticky top-0 z-20 border-b border-line bg-night/90 px-4 pb-4 backdrop-blur lg:px-8" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <button onClick={back} aria-label="ย้อนกลับ" className="grid h-11 w-11 place-items-center rounded-full active:bg-raised"><ChevronLeft size={24} /></button>
          <div className="flex-1">
            <div className="text-xs text-mute">ขั้นตอนที่ {step + 1} จาก {TITLES.length}</div>
            <h1 className="font-display text-lg font-semibold">{TITLES[step]}</h1>
          </div>
          {step === 1 && (draft.multi ? (
            <button onClick={() => setMulti(false)} className="flex h-11 items-center gap-1.5 rounded-full bg-raised px-4 text-sm font-medium"><X size={16} />ยกเลิก</button>
          ) : (
            <button onClick={() => setMulti(true)} className="flex h-11 items-center gap-1.5 rounded-full bg-gold px-4 text-sm font-semibold text-night"><ListChecks size={16} />เลือกหลายรายการ</button>
          ))}
        </div>
        <div className="mx-auto mt-4 flex max-w-6xl gap-2 px-2" aria-hidden>
          {TITLES.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? 'bg-gold' : 'bg-line'}`} />)}
        </div>
      </header>

      <div className={`mx-auto w-full px-5 pb-8 pt-6 lg:px-8 lg:pt-8 ${step === 1 ? 'max-w-6xl' : 'max-w-3xl'}`}>
        {step === 0 && <StepInfo />}
        {step === 1 && <StepService />}
        {step === 2 && <StepDateTime />}
        {step === 3 && <StepNote />}
        {step === 4 && <StepSummary />}
      </div>

      <div
        className={`fixed inset-x-0 ${
          navOpen
            ? 'bottom-[calc(64px+env(safe-area-inset-bottom,0px))]'
            : 'bottom-[env(safe-area-inset-bottom,0px)]'
        } z-40 border-t border-line bg-surface/95 px-4 pt-3 shadow-[0_-12px_40px_rgba(0,0,0,0.18)] backdrop-blur lg:bottom-0 lg:px-8`}
        style={{ paddingBottom: '12px' }}
      >
        <div className={`mx-auto w-full ${step === 1 ? 'max-w-6xl' : 'max-w-3xl'}`}>
          {step >= 1 && draft.serviceIds.length > 0 && (
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-mute">เลือกแล้ว {draft.serviceIds.length} รายการ</span>
              <span className="font-semibold text-gold">รวม {selectionTotal(draft.serviceIds, draft.questionCount)} บาท</span>
            </div>
          )}
          <div className={`grid gap-3 ${navOpen ? "grid-cols-2" : "grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)]"}`}>
            <button
              type="button"
              disabled={submitting}
              onClick={back}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-raised text-base font-semibold text-ink active:scale-[.98] disabled:opacity-70"
            >
              <ChevronLeft size={20} />
              ก่อนหน้า
            </button>
            {!navOpen && (
              <button
                type="button"
                onClick={() => setNavOpen(true)}
                aria-label="ขยายเมนู"
                aria-expanded={false}
                className="flex h-11 w-11 self-center items-center justify-center justify-self-center rounded-full border-2 border-gold/70 transition-all duration-300 hover:border-gold hover:scale-105 active:scale-95"
              >
                <span className="h-2 w-2 rounded-full bg-gold" />
              </button>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={last ? confirm : next}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-gold text-base font-semibold text-night active:scale-[.98] disabled:opacity-70"
            >
              {submitting ? <><Loader2 className="animate-spin" size={20} />กำลังจอง</> : last ? 'ยืนยันการจอง' : <>ถัดไป<ChevronRight size={20} /></>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
