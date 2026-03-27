export function truncAddr(a: string): string {
  if (!a || a.length < 14) return a || ''
  return a.slice(0, 6) + '...' + a.slice(-4)
}

export function formatNum(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return '0'
  if (Math.abs(n) >= 1) {
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

export function formatTimeDiff(ms: number): string {
  const s = Math.abs(ms) / 1000
  if (s < 60) return Math.round(s) + 's'
  const m = Math.floor(s / 60)
  const sec = Math.round(s % 60)
  return m + 'm' + sec + 's'
}

export function escapeHtml(s: string): string {
  if (!s) return ''
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function isRoundAmount(usd: number): boolean {
  const n = Math.round(usd)
  return n % 100 === 0
}

export function isIrregularAmount(amt: number): boolean {
  const n = Math.round(amt)
  return n % 100 !== 0
}
