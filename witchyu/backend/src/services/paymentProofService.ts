import { prisma } from '../db'
import { AppError } from '../domain/errors'
import { toMessageDto } from '../domain/chat'
import { emitMessageNew } from '../socket/realtime'
import { safeCreateNotification } from './notificationService'
import {
  uploadPrivatePaymentProof,
  downloadPrivatePaymentProof,
  deletePrivatePaymentProof,
} from './cloudinaryService'

const MAX_FILE_SIZE = 2 * 1024 * 1024

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type UploadedProof = {
  buffer: Buffer
  mimetype: string
  originalname: string
  size: number
}

function detectImageType(buffer: Buffer): string | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) return 'image/jpeg'

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  ) return 'image/png'

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) return 'image/webp'

  return null
}

function validateFile(file: UploadedProof) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError(400, 'FILE_REQUIRED', 'กรุณาเลือกไฟล์สลิป')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new AppError(413, 'FILE_TOO_LARGE', 'ไฟล์ต้องมีขนาดไม่เกิน 2 MB')
  }

  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    throw new AppError(415, 'UNSUPPORTED_FILE', 'รองรับเฉพาะ JPG, PNG และ WebP')
  }

  const detectedType = detectImageType(file.buffer)

  if (!detectedType || detectedType !== file.mimetype) {
    throw new AppError(415, 'INVALID_IMAGE', 'ไฟล์ภาพไม่ถูกต้อง')
  }
}

function bookingSummaryDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(Date.UTC(year, month - 1, day, 12))
  return new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Bangkok',
  }).format(value)
}

function paymentBookingMessage(booking: {
  id: string
  serviceName: string
  questionCount: number | null
  date: string
  time: string
  price: number
  note: string
}) {
  const service = booking.questionCount
    ? `${booking.serviceName} (${booking.questionCount} คำถาม)`
    : booking.serviceName

  return [
    `เลขที่การจอง ${booking.id}`,
    `บริการ ${service}`,
    `วันที่ ${bookingSummaryDate(booking.date)}`,
    `เวลา ${booking.time} น.`,
    `ราคา ${booking.price} บาท`,
    `หมายเหตุ ${booking.note.trim() || '-'}`,
    '',
    'สลิปหลักฐานการชำระเงิน',
  ].join('\n')
}

function proofDto(proof: {
  id: string
  bookingId: string
  mimeType: string
  originalName: string
  size: number
  status: string
  submittedAt: Date
}) {
  return {
    id: proof.id,
    bookingId: proof.bookingId,
    mimeType: proof.mimeType,
    originalName: proof.originalName,
    size: proof.size,
    status: proof.status,
    submittedAt: proof.submittedAt,
  }
}

export async function uploadPaymentProof(
  bookingId: string,
  clientId: string,
  file: UploadedProof
) {
  validateFile(file)

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, user: { clientId } },
    include: {
      user: { select: { id: true, clientId: true } },
      paymentProofs: {
        where: { status: { in: ['pending', 'approved'] } },
        orderBy: { submittedAt: 'desc' },
        include: { message: true },
      },
    },
  })

  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'ไม่พบรายการจอง')
  }

  if (booking.status === 'confirmed' || booking.status === 'completed') {
    const existing = booking.paymentProofs.find(
      (proof) => proof.status === 'approved' && proof.message?.paymentProofId === proof.id,
    )
    if (existing) return proofDto(existing)
    throw new AppError(409, 'INVALID_BOOKING_STATUS', 'รายการจองนี้ไม่สามารถส่งสลิปได้')
  }

  if (booking.status !== 'pending_payment') {
    throw new AppError(409, 'INVALID_BOOKING_STATUS', 'รายการจองนี้ไม่สามารถส่งสลิปได้')
  }

  if (booking.paymentProofs.some((proof) => proof.status === 'pending')) {
    throw new AppError(409, 'PROOF_ALREADY_PENDING', 'มีสลิปรอตรวจสอบอยู่แล้ว')
  }

  const uploaded = await uploadPrivatePaymentProof(
    file.buffer,
    bookingId,
    file.mimetype,
  )

  let messageToEmit: ReturnType<typeof toMessageDto> | null = null
  let savedProof: ReturnType<typeof proofDto> | null = null

  try {
    const result = await prisma.$transaction(async (tx) => {
      const proof = await tx.paymentProof.create({
        data: {
          bookingId,
          mimeType: file.mimetype,
          data: null,
          storageProvider: 'cloudinary',
          cloudinaryPublicId: uploaded.publicId,
          cloudinaryResourceType: uploaded.resourceType,
          cloudinaryDeliveryType: uploaded.deliveryType,
          originalName: file.originalname.slice(0, 255),
          size: file.size,
          status: 'approved',
        },
        select: {
          id: true,
          bookingId: true,
          mimeType: true,
          originalName: true,
          size: true,
          status: true,
          submittedAt: true,
        },
      })

      const changed = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId: booking.userId,
          status: 'pending_payment',
        },
        data: { status: 'confirmed' },
      })

      if (changed.count !== 1) {
        throw new AppError(409, 'BOOKING_ALREADY_PROCESSED', 'รายการจองนี้ได้รับการดำเนินการแล้ว')
      }

      const message = await tx.message.create({
        data: {
          bookingId,
          senderRole: 'customer',
          userId: booking.user.id,
          body: paymentBookingMessage(booking),
          clientMsgId: `payment_${proof.id}`,
          paymentProofId: proof.id,
        },
      })

      return { proof, message }
    })

    messageToEmit = toMessageDto(result.message)
    savedProof = proofDto(result.proof)
  } catch (error) {
    try {
      await deletePrivatePaymentProof(uploaded.publicId, uploaded.resourceType)
    } catch (cleanupError) {
      console.error('[payment-proof] orphaned Cloudinary upload; cleanup required', {
        bookingId,
        publicId: uploaded.publicId,
        error: cleanupError instanceof Error ? cleanupError.message : String(cleanupError),
      })
    }

    const existing = await prisma.paymentProof.findFirst({
      where: {
        bookingId,
        status: 'approved',
        message: { isNot: null },
      },
      orderBy: { submittedAt: 'desc' },
    })

    if (existing) return proofDto(existing)
    throw error
  }

  if (messageToEmit) {
    emitMessageNew(bookingId, booking.user.clientId, messageToEmit)
    await safeCreateNotification({
      clientId: booking.user.clientId,
      type: 'payment',
      title: 'ชำระเงินสำเร็จ',
      message: `ยืนยันการจอง ${booking.id} เรียบร้อยแล้ว`,
      data: { bookingId: booking.id, paymentProofId: savedProof?.id },
    })
  }

  if (!savedProof) {
    throw new AppError(500, 'PROOF_SAVE_FAILED', 'บันทึกหลักฐานการชำระเงินไม่สำเร็จ')
  }

  return savedProof
}

type StoredProof = {
  mimeType: string
  data: Uint8Array | null
  storageProvider: string
  cloudinaryPublicId: string | null
  cloudinaryResourceType: string | null
  cloudinaryDeliveryType: string | null
}

async function readStoredProof(proof: StoredProof): Promise<Buffer> {
  if (proof.storageProvider === 'database') {
    if (!proof.data) {
      throw new AppError(404, 'PROOF_FILE_NOT_FOUND', 'ไม่พบไฟล์สลิป')
    }
    return Buffer.from(proof.data)
  }

  if (
    proof.storageProvider === 'cloudinary' &&
    proof.cloudinaryPublicId
  ) {
    return downloadPrivatePaymentProof(
      proof.cloudinaryPublicId,
      proof.mimeType,
      proof.cloudinaryResourceType ?? 'image',
      proof.cloudinaryDeliveryType ?? 'authenticated',
    )
  }

  throw new AppError(
    500,
    'INVALID_PROOF_STORAGE',
    'ข้อมูลตำแหน่งจัดเก็บสลิปไม่ถูกต้อง',
  )
}

async function deleteStoredProofFile(proof: StoredProof) {
  if (proof.storageProvider === 'database') return

  if (
    proof.storageProvider === 'cloudinary' &&
    proof.cloudinaryPublicId
  ) {
    await deletePrivatePaymentProof(
      proof.cloudinaryPublicId,
      proof.cloudinaryResourceType ?? 'image',
    )
    return
  }

  throw new AppError(
    500,
    'INVALID_PROOF_STORAGE',
    'ข้อมูลตำแหน่งจัดเก็บสลิปไม่ถูกต้อง',
  )
}

export async function getCustomerPaymentProofImage(
  bookingId: string,
  clientId: string,
  proofId: string,
) {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      user: { clientId },
    },
    select: { id: true },
  })

  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'ไม่พบรายการจอง')
  }

  const proof = await prisma.paymentProof.findFirst({
    where: { id: proofId, bookingId },
    select: {
      mimeType: true,
      data: true,
      storageProvider: true,
      cloudinaryPublicId: true,
      cloudinaryResourceType: true,
      cloudinaryDeliveryType: true,
    },
  })

  if (!proof) {
    throw new AppError(404, 'PROOF_NOT_FOUND', 'ไม่พบสลิป')
  }

  return {
    mimeType: proof.mimeType,
    data: await readStoredProof(proof),
  }
}

export async function getCustomerPaymentProof(
  bookingId: string,
  clientId: string
) {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      user: { clientId },
    },
    include: {
      paymentProofs: {
        orderBy: { submittedAt: 'desc' },
        select: {
          id: true,
          mimeType: true,
          originalName: true,
          size: true,
          status: true,
          submittedAt: true,
          reviewedAt: true,
          reviewNote: true,
        },
      },
    },
  })

  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'ไม่พบรายการจอง')
  }

  return booking.paymentProofs
}

export async function deleteCustomerPaymentProof(
  bookingId: string,
  clientId: string
) {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      user: { clientId },
    },
    include: {
      paymentProofs: {
        where: { status: 'pending' },
        orderBy: { submittedAt: 'desc' },
      },
    },
  })

  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'ไม่พบรายการจอง')
  }

  const proof = booking.paymentProofs[0]

  if (!proof) {
    throw new AppError(404, 'PROOF_NOT_FOUND', 'ไม่พบสลิปที่รอการตรวจสอบ')
  }

  await deleteStoredProofFile(proof)
  await prisma.paymentProof.delete({ where: { id: proof.id } })

  return { ok: true }
}

export async function deleteAdminPaymentProof(bookingId: string) {
  const proof = await prisma.paymentProof.findFirst({
    where: { bookingId },
    orderBy: { submittedAt: 'desc' },
  })

  if (!proof) throw new AppError(404, 'PROOF_NOT_FOUND', 'ไม่พบสลิป')

  await deleteStoredProofFile(proof)
  await prisma.paymentProof.delete({ where: { id: proof.id } })

  return { ok: true }
}

export async function getAdminPaymentProof(bookingId: string) {
  const proof = await prisma.paymentProof.findFirst({
    where: { bookingId },
    orderBy: { submittedAt: 'desc' },
  })

  if (!proof) throw new AppError(404, 'PROOF_NOT_FOUND', 'ไม่พบสลิป')

  return {
    ...proof,
    data: await readStoredProof(proof),
  }
}

/**
 * ลบหลักฐานการชำระเงินที่มีอายุครบตาม cutoff
 * ลบไฟล์จริงก่อน แล้วจึงลบข้อมูลในฐานข้อมูล
 * หากลบไฟล์ไม่สำเร็จ จะเก็บข้อมูลไว้เพื่อลองใหม่รอบถัดไป
 */
export async function cleanupExpiredPaymentProofs(cutoff: Date) {
  const expiredProofs = await prisma.paymentProof.findMany({
    where: {
      submittedAt: { lt: cutoff },
    },
    select: {
      id: true,
      mimeType: true,
      data: true,
      storageProvider: true,
      cloudinaryPublicId: true,
      cloudinaryResourceType: true,
      cloudinaryDeliveryType: true,
    },
  })

  let deleted = 0
  let failed = 0

  for (const proof of expiredProofs) {
    try {
      await deleteStoredProofFile(proof)
      await prisma.paymentProof.delete({
        where: { id: proof.id },
      })
      deleted += 1
    } catch (error) {
      failed += 1
      console.error('[payment-proof] retention deletion failed', {
        proofId: proof.id,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  return {
    checked: expiredProofs.length,
    deleted,
    failed,
  }
}


export async function getAdminPaymentProofImage(bookingId: string, proofId: string) {
  const proof = await prisma.paymentProof.findFirst({
    where: { id: proofId, bookingId },
    select: {
      mimeType: true,
      data: true,
      storageProvider: true,
      cloudinaryPublicId: true,
      cloudinaryResourceType: true,
      cloudinaryDeliveryType: true,
    },
  })

  if (!proof) {
    throw new AppError(404, 'PROOF_NOT_FOUND', 'ไม่พบสลิป')
  }

  return {
    mimeType: proof.mimeType,
    data: await readStoredProof(proof),
  }
}
