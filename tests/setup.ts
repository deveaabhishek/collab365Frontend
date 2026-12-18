import '@testing-library/jest-dom/vitest'

// jsdom fixtures use one document on a trusted test origin. Browser tests
// exercise native lock ownership, storage, and copied-tab isolation.
Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
Object.defineProperty(navigator, 'locks', {
  configurable: true,
  value: {
    async request<T>(name: string, _options: LockOptions, callback: LockGrantedCallback<T>) {
      return callback({ name, mode: 'exclusive' })
    },
  },
})
