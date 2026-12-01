import type { Request } from 'express'
import { AppError } from '../domain/errors'
import { asyncHandler } from '../middleware/asyncHandler'
import * as avatars from '../services/customerAvatarService'

const clientId = (req: Request) => req.clientId as string

export const get = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store')
  res.json(await avatars.getAvatar(clientId(req)))
})

export const save = asyncHandler(async (req, res) => {
  const body = req.body

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'VALIDATION', 'ข้อมูลไม่ถูกต้อง')
  }

  if (body.avatarId !== 'live' && body.avatarId !== 'brak') {
    throw new AppError(400, 'INVALID_AVATAR', 'กรุณาเลือกรูปโปรไฟล์ที่รองรับ')
  }

  res.json(await avatars.saveAvatar(clientId(req), body.avatarId))
})
