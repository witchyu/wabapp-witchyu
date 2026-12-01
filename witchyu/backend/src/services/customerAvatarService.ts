import { prisma } from '../db'

export type AvatarId = 'live' | 'brak'

export async function getAvatar(clientId: string) {
  const avatar = await prisma.customerAvatar.findUnique({
    where: { clientId },
    select: { avatarId: true },
  })

  return { avatarId: avatar?.avatarId ?? 'live' }
}

export async function saveAvatar(clientId: string, avatarId: AvatarId) {
  const avatar = await prisma.customerAvatar.upsert({
    where: { clientId },
    create: { clientId, avatarId },
    update: { avatarId },
    select: { avatarId: true },
  })

  return { avatarId: avatar.avatarId }
}
