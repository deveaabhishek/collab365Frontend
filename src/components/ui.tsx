import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

export function Button({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`rounded-xl bg-violet-600 px-4 py-2.5 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...props} />
}
export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 ${className}`} {...props} />
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${className}`}>{children}</section>
}
export function Notice({ children }: { children: ReactNode }) { return <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{children}</div> }
export function PageTitle({ title, description }: { title: string; description?: string }) { return <div className="mb-7"><h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>{description && <p className="mt-2 text-slate-600">{description}</p>}</div> }

export function Pagination({ page, hasNext, onChange }: { page: number; hasNext: boolean; onChange: (page: number) => void }) {
  return <nav aria-label="Pagination" className="mt-5 flex flex-wrap items-center gap-3">
    <Button disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</Button>
    <span>Page {page}</span>
    <Button disabled={!hasNext} onClick={() => onChange(page + 1)}>Next</Button>
  </nav>
}
