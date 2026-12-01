import { api } from './api'

export type AvatarId = 'live' | 'brak'

interface CustomerAvatarResponse {
  avatarId: AvatarId
}

export const customerAvatarApi = {
  get: () =>
    api.get<CustomerAvatarResponse>('/profile/avatar'),

  save: (avatarId: AvatarId) =>
    api.patch<CustomerAvatarResponse>('/profile/avatar', { avatarId }),
}
