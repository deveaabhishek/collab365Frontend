export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
export function items(value: unknown): Record<string, unknown>[] {
  const source = Array.isArray(value) ? value : record(value).items ?? record(value).results ?? record(value).categories ?? record(value).notifications ?? record(value).sessions ?? record(value).organizations ?? record(value).roles
  return Array.isArray(source) ? source.map(record) : []
}
export function label(value: unknown, fallback = '—'): string { return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback }
export function errorMessage(value: unknown): string { return value instanceof Error ? value.message : 'Something went wrong. Please try again.' }
