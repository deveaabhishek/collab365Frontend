let accessToken: string | null = null
let refreshToken: string | null = null

export const tokens = {
  getAccess: () => accessToken,
  getRefresh: () => refreshToken,
  set(value: { accessToken: string; refreshToken?: string }) {
    accessToken = value.accessToken
    if (value.refreshToken) refreshToken = value.refreshToken
  },
  clear() { accessToken = null; refreshToken = null },
}
