const origin = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3000'
const version = import.meta.env.VITE_API_VERSION || '/api/v1'

export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'Collabs Moves 365',
  apiBaseUrl: origin.replace(/\/+$/, ''),
  apiVersion: `/${version.replace(/^\/+|\/+$/g, '')}`,
}
