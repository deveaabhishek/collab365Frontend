import { Card } from './ui'

export function FeatureUnavailable({ title }: { title: string }) {
  return <Card><h2 className="text-xl font-semibold">{title}</h2><p className="mt-2 text-slate-600">This feature is currently being integrated and is not yet available.</p></Card>
}
