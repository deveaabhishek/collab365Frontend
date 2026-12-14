import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <main className="mx-auto max-w-xl px-5 py-20"><h1 className="text-3xl font-bold">Something went wrong</h1><p className="mt-3 text-slate-600">Reload the page to try again.</p></main> : this.props.children }
}
