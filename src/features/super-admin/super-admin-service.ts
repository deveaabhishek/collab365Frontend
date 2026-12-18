import { api, path } from '../../api/client'

export type PlatformSetting = { key: string; value: string | number; version: number; updatedAt: string }

export const superAdminService = {
  async settings(signal?: AbortSignal): Promise<PlatformSetting[]> {
    const response = await api.get<{ data: PlatformSetting[] }>(path('/super-admin/settings'), { signal })
    if (!Array.isArray(response.data?.data)) throw new Error('Invalid settings response')
    return response.data.data
  },
  async updateSetting(input: { key: string; value: string | number; expectedVersion: number; reason: string }): Promise<PlatformSetting> {
    const response = await api.put<{ data: PlatformSetting }>(path('/super-admin/settings'), input)
    if (!response.data?.data?.key) throw new Error('Invalid settings response')
    return response.data.data
  },
}
