export function fmtDate(v?: string | null) {
  if (!v) return '—'
  const d = new Date(v.length === 10 ? v + 'T00:00:00' : v)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
export function fmtDateTime(v?: string | null) {
  if (!v) return '—'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
export function fmtMoney(min?: number | null, max?: number | null) {
  const f = (n: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n)
  if (min != null && max != null) return `${f(min)} – ${f(max)}`
  if (min != null) return `from ${f(min)}`
  if (max != null) return `up to ${f(max)}`
  return '—'
}
export function isPast(v?: string | null) {
  if (!v) return false
  const d = new Date(v.length === 10 ? v + 'T23:59:59' : v)
  return d.getTime() < Date.now()
}

/**
 * Prepares a form object for Postgres: trims strings, turns '' into null and converts numeric columns.
 * (Sending '' to an integer/date column is what made several of the old forms fail.)
 */
export function toPayload(values: Record<string, unknown>, numeric: string[] = []) {
  const out: Record<string, unknown> = {}
  for (const [k, raw] of Object.entries(values)) {
    let v = typeof raw === 'string' ? raw.trim() : raw
    if (v === '' || v === undefined) v = null
    if (v !== null && numeric.includes(k)) {
      const n = Number(v)
      v = Number.isFinite(n) ? n : null
    }
    out[k] = v
  }
  return out
}

/** Reads a dotted path such as "profiles.full_name" from a row. */
export function pick(row: any, path: string): unknown {
  return path.split('.').reduce((o, k) => (o == null ? undefined : Array.isArray(o) ? o[0]?.[k] : o[k]), row)
}

export function errorText(e: unknown) {
  return e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as any).message) : String(e)
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return ''
  const cols = Object.keys(rows[0])
  const esc = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return [cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n')
}
export function downloadText(filename: string, text: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}
