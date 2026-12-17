export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
export function collection(value: unknown): unknown[] {
  const data = record(value)
  const source = Array.isArray(value) ? value : data.items ?? data.results ?? data.categories ?? data.categoryIds ?? data.languageCodes ?? data.notifications ?? data.sessions ?? data.organizations ?? data.roles ?? data.tickets ?? data.messages ?? data.requests
  return Array.isArray(source) ? source : []
}
export function items(value: unknown): Record<string, unknown>[] {
  return collection(value).map(record)
}
export function label(value: unknown, fallback = '—'): string { return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback }
export function errorMessage(value: unknown): string { return value instanceof Error ? value.message : 'Something went wrong. Please try again.' }

export function hasNextPage(value: unknown, page: number, size: number, length: number) {
  const envelope = record(value)
  const total = envelope.total ?? record(envelope.pagination).total
  return typeof total === 'number' ? page * size < total : length >= size
}
