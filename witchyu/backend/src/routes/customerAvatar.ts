import { Router } from 'express'
import * as avatar from '../controllers/customerAvatarController'
import { requireClientId } from '../middleware/clientId'

export const customerAvatarRoutes = Router()

customerAvatarRoutes.use(requireClientId)
customerAvatarRoutes.get('/', avatar.get)
customerAvatarRoutes.patch('/', avatar.save)
