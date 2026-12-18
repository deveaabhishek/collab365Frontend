import { path } from '../../api/client'
import { apiConfig } from '../../config/env'

export const directoryEndpoint = path('/admin/users')
export const secureDirectoryOrigin = () => new URL(apiConfig.baseUrl).protocol === 'https:'
